import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  TrendingUp,
  TrendingDown,
  Wallet,
  FileText,
  AlertTriangle,
  ShieldCheck,
  Users,
  Calendar,
  Landmark,
  UserPlus,
  UserMinus,
  ArrowUpRight,
  RefreshCw,
  CheckCircle2,
  Eye,
  Clock,
  Layers,
} from "lucide-react";
import FinancialCharts from "./components/FinancialCharts.jsx";
import FilingExplorer from "./components/FilingExplorer.jsx";
import {
  analyzeFilings,
  formatDate,
  formatInrCompact,
  formatOriginalAmount,
  money,
  percentage,
  yearOrder,
} from "./utils/filings.js";
import "./App.css";

const SEVERITY_META = {
  high: { label: "High priority review", className: "sev-high" },
  medium: { label: "Review recommended", className: "sev-medium" },
  info: { label: "Informational", className: "sev-info" },
};

function App() {
  const [companyMeta, setCompanyMeta] = useState({ company: "", note: "" });
  const [filings, setFilings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Quality filter state
  const [issueFilter, setIssueFilter] = useState("all");

  // Explorer filter state (lifted so timeline / quality cards can jump straight to a filing)
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All filing types");
  const [yearFilter, setYearFilter] = useState("All years");
  const [statusFilter, setStatusFilter] = useState("all");

  const [reloadToken, setReloadToken] = useState(0);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError("");
    setReloadToken((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/filings.json", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Could not load filings.json (HTTP ${response.status})`);
        }
        return response.json();
      })
      .then((data) => {
        setCompanyMeta({
          company: data.company || "Company Name Unavailable",
          note: data.note || "",
        });
        setFilings(Array.isArray(data.filings) ? data.filings : []);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Unexpected error while loading filings.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [reloadToken]);

  const analysis = useMemo(() => analyzeFilings(filings), [filings]);

  const jumpToFiling = useCallback((filingId) => {
    setSearch(filingId);
    setTypeFilter("All filing types");
    setYearFilter("All years");
    setStatusFilter("all");
    const el = document.getElementById("filings");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const filteredIssues = useMemo(() => {
    if (!analysis) return [];
    if (issueFilter === "all") return analysis.issues;
    return analysis.issues.filter((i) => i.classification === issueFilter);
  }, [analysis, issueFilter]);

  if (loading) {
    return (
      <main className="app-shell">
        <div className="dashboard loading-skeleton" role="status" aria-live="polite">
          <div className="skeleton-topbar" />
          <div className="skeleton-hero">
            <div className="skeleton-line w-24" />
            <div className="skeleton-line w-60 h-lg" />
            <div className="skeleton-line w-45" />
          </div>
          <div className="skeleton-card h-24" />
          <div className="stats-grid">
            <div className="skeleton-card h-32" />
            <div className="skeleton-card h-32" />
            <div className="skeleton-card h-32" />
            <div className="skeleton-card h-32" />
          </div>
          <div className="skeleton-card h-80" />
          <span className="sr-only">Loading company filings…</span>
        </div>
      </main>
    );
  }

  if (error || !analysis) {
    return (
      <main className="error-screen" role="alert">
        <div className="error-card">
          <div className="error-icon-wrap">
            <AlertTriangle size={28} />
          </div>
          <h2>Unable to load company intelligence</h2>
          <p>{error || "No filing records were found in the supplied dataset."}</p>
          <p className="error-hint">
            Ensure <code>public/filings.json</code> is present and contains valid JSON.
          </p>
          <button type="button" className="retry-btn" onClick={handleRetry}>
            <RefreshCw size={15} />
            Retry loading
          </button>
        </div>
      </main>
    );
  }

  const companyName = companyMeta.company || "Tarangini Packaging Private Limited";
  const latestShareholders = analysis.annualReturns[0] || null;
  const totalEquityRaised = analysis.shareAllotments.reduce(
    (sum, item) => sum + Number(item.raised_inr || 0),
    0
  );
  const reportingYearsSpan =
    analysis.yearlyAccounts.length > 0
      ? `FY${analysis.yearlyAccounts[0].financial_year} – FY${analysis.latest.financial_year}`
      : "—";

  const latestIsHighVariance =
    analysis.latestRevenueChange !== null &&
    Math.abs(analysis.latestRevenueChange) > 300;

  return (
    <div className="app-root">
      <header className="topbar-sticky">
        <div className="topbar-inner">
          <a href="#overview" className="brand" aria-label="FileSure home">
            <span className="brand-mark">
              <Building2 size={18} />
            </span>
            <span className="brand-wordmark">FileSure</span>
            <span className="brand-divider" aria-hidden="true" />
            <span className="brand-sub">Intelligence</span>
          </a>

          <nav className="topnav" aria-label="Dashboard sections">
            <a href="#overview">Overview</a>
            <a href="#financials">Financials</a>
            <a href="#timeline">Timeline</a>
            <a href="#company">Company</a>
            <a href="#quality">Data Quality</a>
            <a href="#filings">Filings</a>
          </nav>

          <div className="topbar-status">
            <span className="status-dot" aria-hidden="true" />
            <span>Demo Dataset</span>
          </div>
        </div>
      </header>

      <main className="app-shell" id="overview">
        <div className="dashboard">
          {/* Hero */}
          <section className="hero">
            <div className="eyebrow">
              <span>COMPANY INTELLIGENCE</span>
              <span className="eyebrow-sep">·</span>
              <span>{companyMeta.note ? "FICTIONAL DATASET" : "FILINGS ANALYSIS"}</span>
            </div>
            <div className="hero-row">
              <div>
                <h1>Financial clarity from raw filings.</h1>
                <p className="hero-description">
                  Structured performance trends, corporate events, and automated
                  data-quality checks derived directly from{" "}
                  <strong>{analysis.totalOriginalRecords}</strong> statutory
                  filing records.
                </p>
              </div>
              <div className="hero-meta-badge">
                <Calendar size={14} />
                <span>{reportingYearsSpan}</span>
              </div>
            </div>
          </section>

          {/* Company Profile Card */}
          <section className="company-card" aria-label="Company profile">
            <div className="company-identity">
              <div className="company-avatar" aria-hidden="true">
                {companyName
                  .split(" ")
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase()}
              </div>
              <div>
                <div className="company-kicker-row">
                  <span className="section-kicker">COMPANY PROFILE</span>
                  <span className="entity-pill">INDIA · PRIVATE LIMITED</span>
                </div>
                <h2>{companyName}</h2>
                <div className="company-meta-line">
                  <span>
                    <Calendar size={13} />
                    Incorporated {formatDate(analysis.incorporation?.filed)}
                  </span>
                  <span className="meta-dot" aria-hidden="true">•</span>
                  <span>
                    <Users size={13} />
                    {analysis.directorInfo.current.length} active directors
                  </span>
                  <span className="meta-dot" aria-hidden="true">•</span>
                  <span>
                    <FileText size={13} />
                    {analysis.units.length} reported units ({analysis.units.join(", ")})
                  </span>
                </div>
              </div>
            </div>

            <div className="company-quick-facts">
              <div className="quick-fact">
                <span>Auth. / Init. Capital</span>
                <strong>
                  {analysis.incorporation?.capital_inr !== undefined
                    ? formatInrCompact(analysis.incorporation.capital_inr)
                    : "—"}
                </strong>
              </div>
              <div className="quick-fact">
                <span>Equity Raised</span>
                <strong>
                  {totalEquityRaised > 0
                    ? formatInrCompact(totalEquityRaised)
                    : "—"}
                </strong>
              </div>
              <div className="quick-fact">
                <span>Shareholders</span>
                <strong>
                  {latestShareholders?.shareholders ?? "—"}{" "}
                  {latestShareholders?.financial_year && (
                    <small>FY{latestShareholders.financial_year}</small>
                  )}
                </strong>
              </div>
            </div>
          </section>

          {/* KPI Summary Cards */}
          <section className="stats-grid" aria-label="Financial summary metrics">
            <article className="stat-card stat-card-primary">
              <div className="stat-top">
                <span>Latest Revenue</span>
                <span className="stat-icon-box icon-blue">
                  <TrendingUp size={16} />
                </span>
              </div>
              <div className="stat-value">
                {money(analysis.latest?.revenueLakhs)}
              </div>
              <div className="stat-footer">
                <span className="stat-period">
                  FY{analysis.latest?.financial_year} ·{" "}
                  {analysis.latest?.id}
                </span>
                {analysis.latestRevenueChange !== null && (
                  <span
                    className={`delta-chip ${
                      latestIsHighVariance
                        ? "delta-warn"
                        : analysis.latestRevenueChange >= 0
                        ? "delta-up"
                        : "delta-down"
                    }`}
                    title={
                      latestIsHighVariance
                        ? "Follows an unusually low prior-year figure; verify source data."
                        : "Change vs previous available reporting year"
                    }
                  >
                    {percentage(analysis.latestRevenueChange)}
                  </span>
                )}
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-top">
                <span>Latest Profit</span>
                <span className="stat-icon-box icon-teal">
                  <Wallet size={16} />
                </span>
              </div>
              <div
                className={`stat-value ${
                  (analysis.latest?.profitLakhs ?? 0) < 0 ? "text-negative" : ""
                }`}
              >
                {money(analysis.latest?.profitLakhs)}
              </div>
              <div className="stat-footer">
                <span className="stat-period">
                  FY{analysis.latest?.financial_year}
                </span>
                {analysis.latest?.margin !== null &&
                  analysis.latest?.margin !== undefined && (
                    <span className="delta-chip delta-teal">
                      {percentage(analysis.latest.margin, { signed: false })} margin
                    </span>
                  )}
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-top">
                <span>Filing Records</span>
                <span className="stat-icon-box icon-navy">
                  <FileText size={16} />
                </span>
              </div>
              <div className="stat-value">{analysis.totalOriginalRecords}</div>
              <div className="stat-footer">
                <span className="stat-period">
                  {analysis.totalUniqueIds} unique IDs ·{" "}
                  {analysis.duplicateIds.length} duplicate
                </span>
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-top">
                <span>Data Quality Checks</span>
                <span className="stat-icon-box icon-amber">
                  <AlertTriangle size={16} />
                </span>
              </div>
              <div className="stat-value">{analysis.issues.length}</div>
              <div className="stat-footer">
                <span className="stat-period">
                  {analysis.confirmedCount} facts · {analysis.potentialCount} signals
                </span>
              </div>
            </article>
          </section>

          {/* Financial Charts */}
          <FinancialCharts
            chartData={analysis.chartData}
            missingYears={analysis.missingYears}
            yearlyAccounts={analysis.yearlyAccounts}
          />

          {/* Year-by-Year Financial Storytelling */}
          <section
            className="panel"
            id="timeline"
            aria-labelledby="timeline-title"
          >
            <div className="panel-heading">
              <div>
                <div className="section-kicker">FINANCIAL STORYTELLING</div>
                <h2 id="timeline-title">Year-by-Year Company Performance</h2>
                <p>
                  Chronological narrative from available accounts filings, with
                  missing years preserved in sequence.
                </p>
              </div>
              <div className="timeline-summary-pill">
                <Layers size={14} />
                <span>
                  {analysis.yearlyAccounts.length} reported ·{" "}
                  {analysis.missingYears.length} missing
                </span>
              </div>
            </div>

            <div className="timeline">
              {analysis.timelineEntries.map((entry, index) => {
                if (entry.type === "missing") {
                  return (
                    <article
                      className="timeline-item missing-year"
                      key={entry.year}
                    >
                      <div className="timeline-marker missing-marker" />
                      <div className="timeline-card missing-card">
                        <div className="timeline-title-row">
                          <div className="timeline-year-group">
                            <h3>FY {entry.year}</h3>
                            <span className="badge badge-amber">
                              Missing Filing
                            </span>
                          </div>
                          <span className="missing-dash-pill">
                            Not treated as zero
                          </span>
                        </div>
                        <p className="missing-message">
                          No accounts filing for FY{entry.year} was included in
                          the supplied records. Financial performance for this
                          year cannot be determined and is omitted from
                          calculations rather than assumed to be zero.
                        </p>
                      </div>
                    </article>
                  );
                }

                const item = entry.item;
                const previousEntry = analysis.timelineEntries
                  .slice(0, index)
                  .filter((e) => e.type === "account")
                  .at(-1);
                const previous = previousEntry?.item;

                const yearGap = previous
                  ? yearOrder(item.financial_year) -
                    yearOrder(previous.financial_year)
                  : 1;

                const revChange =
                  previous && previous.revenueLakhs !== 0
                    ? ((item.revenueLakhs - previous.revenueLakhs) /
                        Math.abs(previous.revenueLakhs)) *
                      100
                    : null;

                const movementNote = analysis.movements.find(
                  (m) => m.year === item.financial_year
                );
                const isSelectedRev = analysis.selectedRevisionIds.has(item.id);
                const isDuplicate = analysis.duplicateIdSet.has(item.id);
                const isLikelyUnitDrop =
                  movementNote &&
                  movementNote.change < 0 &&
                  item.unit?.toLowerCase() === "lakhs" &&
                  item.revenue < 20;
                const followsLowBase =
                  previous &&
                  analysis.movements.some(
                    (m) => m.year === previous.financial_year && m.change < 0
                  );

                return (
                  <article className="timeline-item" key={item.financial_year}>
                    <div
                      className={`timeline-marker ${
                        item.profitLakhs < 0 ? "marker-loss" : ""
                      }`}
                    />
                    <div className="timeline-card">
                      <div className="timeline-title-row">
                        <div className="timeline-year-group">
                          <h3>FY {item.financial_year}</h3>
                          {isSelectedRev && (
                            <span className="badge badge-blue">
                              Revised Filing Selected
                            </span>
                          )}
                          {isDuplicate && (
                            <span className="badge badge-amber">
                              Deduplicated ID
                            </span>
                          )}
                          {item.unit && item.unit.toLowerCase() !== "lakhs" && (
                            <span className="unit-tag">
                              Raw unit: {item.unit}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          className="source-link-btn"
                          onClick={() => jumpToFiling(item.id)}
                          title={`Inspect filing ${item.id} in Filing Explorer`}
                        >
                          <span>Source: {item.id}</span>
                          <ArrowUpRight size={13} />
                        </button>
                      </div>

                      <div className="financial-values">
                        <div>
                          <span>Revenue (normalized)</span>
                          <strong>{money(item.revenueLakhs)}</strong>
                          <small className="raw-sub">
                            Reported: {formatOriginalAmount(item.revenue, item.unit)}
                          </small>
                        </div>
                        <div>
                          <span>Net Profit / Loss</span>
                          <strong
                            className={
                              item.profitLakhs < 0 ? "text-negative" : "text-positive"
                            }
                          >
                            {money(item.profitLakhs)}
                          </strong>
                          <small className="raw-sub">
                            Reported: {formatOriginalAmount(item.profit, item.unit)}
                          </small>
                        </div>
                        <div>
                          <span>Profit Margin</span>
                          <strong
                            className={
                              item.margin < 0 ? "text-negative" : ""
                            }
                          >
                            {item.margin !== null ? percentage(item.margin) : "—"}
                          </strong>
                          <small className="raw-sub">
                            {item.profitLakhs < 0 ? "Operating loss year" : "Profitable year"}
                          </small>
                        </div>
                        <div>
                          <span>
                            {previous
                              ? yearGap > 1
                                ? `vs. FY${previous.financial_year} (${yearGap}y gap)`
                                : `YoY vs. FY${previous.financial_year}`
                              : "Baseline Year"}
                          </span>
                          <strong
                            className={
                              revChange === null
                                ? ""
                                : revChange >= 0
                                ? "text-positive"
                                : "text-negative"
                            }
                          >
                            {revChange !== null ? (
                              <span className="inline-delta">
                                {revChange >= 0 ? (
                                  <TrendingUp size={14} />
                                ) : (
                                  <TrendingDown size={14} />
                                )}
                                {percentage(revChange)}
                              </span>
                            ) : (
                              "First filing"
                            )}
                          </strong>
                          <small className="raw-sub">
                            Filed {formatDate(item.filed)}
                          </small>
                        </div>
                      </div>

                      <p className="story-text">
                        {!previous
                          ? `First available accounts filing in the dataset. Reported revenue was ${money(
                              item.revenueLakhs
                            )} with a ${
                              item.profitLakhs < 0 ? "net loss" : "net profit"
                            } of ${money(item.profitLakhs)}.`
                          : `Compared with the prior available year (FY${
                              previous.financial_year
                            }${
                              yearGap > 1 ? `, spanning a ${yearGap}-year gap` : ""
                            }), reported revenue ${
                              revChange >= 0 ? "rose" : "declined"
                            } by ${percentage(revChange, { signed: false })} to ${money(
                              item.revenueLakhs
                            )}, with ${
                              item.profitLakhs < 0 ? "a net loss" : "net profit"
                            } of ${money(item.profitLakhs)}.`}
                        {isSelectedRev
                          ? ` Uses revised filing ${item.id} instead of the earlier FY${item.financial_year} filing.`
                          : ""}
                      </p>

                      {isLikelyUnitDrop && (
                        <div className="caution-banner">
                          <AlertTriangle size={14} />
                          <span>
                            <strong>Unit check recommended:</strong> Raw value is{" "}
                            {formatOriginalAmount(item.revenue, item.unit)}{" "}
                            immediately after a crores-denominated filing in FY
                            {previous?.financial_year}. Verify against the
                            original financial statement before interpreting as
                            a contraction.
                          </span>
                        </div>
                      )}

                      {followsLowBase && movementNote && movementNote.change > 0 && (
                        <div className="caution-banner">
                          <AlertTriangle size={14} />
                          <span>
                            <strong>Base-effect caution:</strong> This large
                            percentage swing follows an unusually low reported
                            figure in FY{previous?.financial_year}. Confirm the
                            source unit and statement figures before treating
                            this as organic growth.
                          </span>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Company Information & Leadership */}
          <section
            className="panel"
            id="company"
            aria-labelledby="company-title"
          >
            <div className="panel-heading">
              <div>
                <div className="section-kicker">CORPORATE &amp; GOVERNANCE</div>
                <h2 id="company-title">Company Information &amp; Directors</h2>
                <p>
                  Shareholding, board composition, capital raises, and loan
                  activity reconstructed from statutory filings.
                </p>
              </div>
            </div>

            <div className="corp-grid">
              {/* Board / Directors Card */}
              <div className="corp-card corp-card-wide">
                <div className="corp-card-head">
                  <div className="corp-icon-wrap">
                    <Users size={16} />
                  </div>
                  <h3>Board &amp; Director History</h3>
                </div>

                <div className="director-columns">
                  <div>
                    <span className="mini-label">Current Directors (Derived)</span>
                    <div className="director-list">
                      {analysis.directorInfo.current.map((name) => (
                        <div className="director-chip active-director" key={name}>
                          <span className="dir-avatar">
                            {name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </span>
                          <div>
                            <strong>{name}</strong>
                            <small>
                              {analysis.directorInfo.original.includes(name)
                                ? "Founding director"
                                : "Joined later"}
                            </small>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="mini-label">Former Directors</span>
                    <div className="director-list">
                      {analysis.directorInfo.former.length > 0 ? (
                        analysis.directorInfo.former.map((name) => (
                          <div className="director-chip former-director" key={name}>
                            <span className="dir-avatar dir-avatar-muted">
                              {name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </span>
                            <div>
                              <strong>{name}</strong>
                              <small>Resigned / departed</small>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="muted-note">No director departures recorded.</p>
                      )}
                    </div>
                  </div>
                </div>

                {analysis.directorInfo.events.length > 0 && (
                  <div className="event-log">
                    <span className="mini-label">Director Movement Log</span>
                    {analysis.directorInfo.events.map((evt) => {
                      const isLeft = /left/i.test(evt.form || "");
                      return (
                        <div className="event-row" key={evt.id}>
                          <span
                            className={`event-icon ${
                              isLeft ? "evt-left" : "evt-joined"
                            }`}
                          >
                            {isLeft ? (
                              <UserMinus size={13} />
                            ) : (
                              <UserPlus size={13} />
                            )}
                          </span>
                          <span className="event-text">
                            <strong>{evt.name}</strong>{" "}
                            {isLeft ? "left the board" : "joined the board"}
                          </span>
                          <span className="event-date">
                            {formatDate(evt.filed)}
                          </span>
                          <button
                            type="button"
                            className="inline-id-btn"
                            onClick={() => jumpToFiling(evt.id)}
                          >
                            {evt.id}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Shareholders & Equity */}
              <div className="corp-card">
                <div className="corp-card-head">
                  <div className="corp-icon-wrap">
                    <Building2 size={16} />
                  </div>
                  <h3>Shareholders &amp; Capital</h3>
                </div>

                <div className="corp-stat-row">
                  <div>
                    <span className="mini-label">Latest Shareholders</span>
                    <div className="big-inline-num">
                      {latestShareholders?.shareholders ?? "—"}
                    </div>
                    <small className="muted-sub">
                      As of FY{latestShareholders?.financial_year || "—"} (
                      {latestShareholders?.id || "N/A"})
                    </small>
                  </div>
                  <div>
                    <span className="mini-label">Incorporation Capital</span>
                    <div className="big-inline-num">
                      {analysis.incorporation?.capital_inr !== undefined
                        ? formatInrCompact(analysis.incorporation.capital_inr)
                        : "—"}
                    </div>
                    <small className="muted-sub">
                      {formatDate(analysis.incorporation?.filed)}
                    </small>
                  </div>
                </div>

                {analysis.annualReturns.length > 0 && (
                  <div className="compact-list">
                    <span className="mini-label">Annual Return History</span>
                    {[...analysis.annualReturns].reverse().map((ar) => (
                      <div className="compact-row" key={ar.id}>
                        <span>FY {ar.financial_year}</span>
                        <strong>{ar.shareholders} shareholders</strong>
                        <button
                          type="button"
                          className="inline-id-btn"
                          onClick={() => jumpToFiling(ar.id)}
                        >
                          {ar.id}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {analysis.shareAllotments.map((sa) => (
                  <div className="capital-event-box" key={sa.id}>
                    <div>
                      <strong>Share Allotment ({sa.id})</strong>
                      <small>
                        {Number(sa.shares || 0).toLocaleString("en-IN")} shares ·{" "}
                        {formatDate(sa.filed)}
                      </small>
                    </div>
                    <span className="amount-pill">
                      {formatInrCompact(sa.raised_inr)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Loan Activity */}
              <div className="corp-card">
                <div className="corp-card-head">
                  <div className="corp-icon-wrap">
                    <Landmark size={16} />
                  </div>
                  <h3>Loan &amp; Charge Activity</h3>
                </div>

                {analysis.loanRegistrations.length === 0 &&
                analysis.loanRepayments.length === 0 ? (
                  <p className="muted-note">No loan filings present.</p>
                ) : (
                  <div className="loan-list">
                    {[
                      ...analysis.loanRegistrations.map((l) => ({
                        ...l,
                        kind: "Registered",
                      })),
                      ...analysis.loanRepayments.map((l) => ({
                        ...l,
                        kind: "Repaid",
                      })),
                    ].map((loan) => {
                      const flagged = analysis.chronologyFlagIds.has(loan.id);
                      return (
                        <div
                          className={`loan-item ${flagged ? "loan-flagged" : ""}`}
                          key={loan.id}
                        >
                          <div className="loan-item-top">
                            <strong>
                              {loan.lender || "Unspecified Lender"}
                            </strong>
                            <span
                              className={`badge ${
                                loan.kind === "Registered"
                                  ? "badge-blue"
                                  : "badge-teal"
                              }`}
                            >
                              {loan.kind}
                            </span>
                          </div>
                          <div className="loan-item-meta">
                            <span>{formatInrCompact(loan.amount_inr)}</span>
                            <span className="meta-dot">•</span>
                            <span>{formatDate(loan.filed)}</span>
                            <button
                              type="button"
                              className="inline-id-btn"
                              onClick={() => jumpToFiling(loan.id)}
                            >
                              {loan.id}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {analysis.chronologyConflicts.length > 0 && (
                  <div className="caution-banner mt-sm">
                    <Clock size={14} />
                    <span>
                      Repayment date precedes registration date. Treated as a{" "}
                      <strong>potential date discrepancy</strong> pending
                      source document verification.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Data Quality Intelligence */}
          <section
            className="panel"
            id="quality"
            aria-labelledby="quality-title"
          >
            <div className="panel-heading">
              <div>
                <div className="section-kicker">DATA QUALITY INTELLIGENCE</div>
                <h2 id="quality-title">Anomalies &amp; Data Integrity Checks</h2>
                <p>
                  Distinguishes confirmed dataset facts (such as duplicate IDs
                  and missing years) from potential anomalies requiring source
                  review.
                </p>
              </div>

              <div className="quality-filter-tabs" role="tablist" aria-label="Filter data quality checks">
                {[
                  { id: "all", label: `All (${analysis.issues.length})` },
                  {
                    id: "confirmed",
                    label: `Confirmed facts (${analysis.confirmedCount})`,
                  },
                  {
                    id: "potential",
                    label: `Potential issues (${analysis.potentialCount})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={issueFilter === tab.id}
                    className={issueFilter === tab.id ? "active" : ""}
                    onClick={() => setIssueFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="quality-legend">
              <div className="quality-legend-item">
                <CheckCircle2 size={14} className="text-navy" />
                <span>
                  <strong>Confirmed fact:</strong> Directly observable in the
                  JSON structure (duplicates, revisions, missing period, mixed
                  units).
                </span>
              </div>
              <div className="quality-legend-item">
                <Eye size={14} className="text-amber" />
                <span>
                  <strong>Potential issue:</strong> Statistical outlier or date
                  conflict that warrants human verification.
                </span>
              </div>
            </div>

            <div className="issues-grid">
              {filteredIssues.map((issue) => {
                const sev = SEVERITY_META[issue.severity] || SEVERITY_META.info;
                const isConfirmed = issue.classification === "confirmed";
                return (
                  <article
                    className={`issue-card ${sev.className}`}
                    key={issue.id}
                  >
                    <div className="issue-card-top">
                      <div className="issue-card-badges">
                        <span
                          className={`badge ${
                            isConfirmed ? "badge-blue" : "badge-amber"
                          }`}
                        >
                          {isConfirmed ? "Confirmed Fact" : "Potential Issue"}
                        </span>
                        <span className="category-chip">{issue.category}</span>
                      </div>
                      <span className={`sev-pill ${sev.className}`}>
                        {sev.label}
                      </span>
                    </div>

                    <h3>{issue.title}</h3>
                    <p className="issue-desc">{issue.description}</p>

                    <div className="issue-why">
                      <strong>Why it matters:</strong> {issue.whyItMatters}
                    </div>

                    {issue.affectedIds && issue.affectedIds.length > 0 && (
                      <div className="issue-affected">
                        <span>Affected filings:</span>
                        <div className="affected-chips">
                          {issue.affectedIds.slice(0, 6).map((fid) => (
                            <button
                              type="button"
                              key={fid}
                              className="inline-id-btn"
                              onClick={() => jumpToFiling(fid)}
                            >
                              {fid}
                            </button>
                          ))}
                          {issue.affectedIds.length > 6 && (
                            <span className="more-chip">
                              +{issue.affectedIds.length - 6} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="validation-footnote">
              <ShieldCheck size={16} />
              <span>
                These checks surface data hygiene and review signals derived
                purely from the supplied filings. They do <strong>not</strong>{" "}
                establish fraud, error, or wrongdoing.
              </span>
            </div>
          </section>

          {/* Filing Explorer */}
          <FilingExplorer
            analysis={analysis}
            search={search}
            setSearch={setSearch}
            typeFilter={typeFilter}
            setTypeFilter={setTypeFilter}
            yearFilter={yearFilter}
            setYearFilter={setYearFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
          />

          {/* Footer */}
          <footer className="footer">
            <div className="footer-inner">
              <div className="footer-brand">
                <span className="brand-mark brand-mark-sm">
                  <Building2 size={15} />
                </span>
                <strong>FileSure</strong>
              </div>
              <p>
                Company intelligence preview powered by{" "}
                <code>public/filings.json</code>. {companyMeta.note} Flagged
                items are signals for review, not allegations of fraud or
                wrongdoing.
              </p>
              <span className="footer-meta">
                COMPANY INTELLIGENCE PLATFORM · DEMO
              </span>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
