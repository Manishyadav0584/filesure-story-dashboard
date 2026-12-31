import { useMemo, useState } from "react";
import {
  Search,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  X,
  ArrowRight,
  FileJson,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import {
  formatDate,
  formatOriginalAmount,
  getFilingKeyMetric,
  isNonIsoDate,
  money,
  toLakhs,
  yearOrder,
} from "../utils/filings";

function stripInternalFields(filing) {
  const clean = { ...filing };
  delete clean.originalIndex;
  return clean;
}

export default function FilingExplorer({
  analysis,
  search,
  setSearch,
  typeFilter,
  setTypeFilter,
  yearFilter,
  setYearFilter,
  statusFilter,
  setStatusFilter,
}) {
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const filingTypes = useMemo(
    () => [...new Set(analysis.indexedFilings.map((f) => f.form))].sort(),
    [analysis.indexedFilings]
  );

  const filingYears = useMemo(
    () =>
      [
        ...new Set(
          analysis.indexedFilings.map(
            (f) => f.financial_year || "General filing"
          )
        ),
      ].sort((a, b) => {
        if (a === "General filing") return 1;
        if (b === "General filing") return -1;
        return yearOrder(a) - yearOrder(b);
      }),
    [analysis.indexedFilings]
  );

  const filteredFilings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return analysis.indexedFilings.filter((f) => {
      const searchable = [
        f.id,
        f.form,
        f.financial_year || "general filing",
        f.note || "",
        f.lender || "",
        f.name || "",
        ...(f.directors || []),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !q || searchable.includes(q);
      const matchesType =
        typeFilter === "All filing types" || f.form === typeFilter;
      const matchesYear =
        yearFilter === "All years" ||
        (f.financial_year || "General filing") === yearFilter;

      let matchesStatus = true;
      if (statusFilter === "duplicates") {
        matchesStatus = analysis.duplicateIdSet.has(f.id);
      } else if (statusFilter === "revisions") {
        matchesStatus =
          analysis.selectedRevisionIds.has(f.id) ||
          analysis.supersededAccountsIds.has(f.id);
      } else if (statusFilter === "flagged") {
        matchesStatus = analysis.flaggedFilingIds.has(f.id);
      } else if (statusFilter === "accounts") {
        matchesStatus = f.form?.toLowerCase() === "accounts";
      }

      return matchesSearch && matchesType && matchesYear && matchesStatus;
    });
  }, [analysis, search, typeFilter, yearFilter, statusFilter]);

  const hasActiveFilters =
    search.trim() !== "" ||
    typeFilter !== "All filing types" ||
    yearFilter !== "All years" ||
    statusFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("All filing types");
    setYearFilter("All years");
    setStatusFilter("all");
  };

  const handleCopyJson = async (filing) => {
    const text = JSON.stringify(stripInternalFields(filing), null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(filing.originalIndex);
      setTimeout(() => {
        setCopiedIndex((curr) =>
          curr === filing.originalIndex ? null : curr
        );
      }, 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts; ignore silently.
    }
  };

  return (
    <section
      className="panel explorer-panel"
      id="filings"
      aria-labelledby="explorer-title"
    >
      <div className="panel-heading">
        <div>
          <div className="section-kicker">SOURCE RECORDS</div>
          <h2 id="explorer-title">Filing Explorer</h2>
          <p>
            All {analysis.totalOriginalRecords} original filing records are
            preserved. Expand any record to inspect its raw JSON payload and
            data tags.
          </p>
        </div>
        <div className="explorer-count-pills">
          <span className="pill-neutral">
            {analysis.totalOriginalRecords} original
          </span>
          <span className="pill-blue">
            {analysis.totalUniqueIds} unique IDs
          </span>
        </div>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search filings by ID, form type, financial year, director or lender"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID (e.g. S1081), form, FY, lender or name..."
          />
          {search && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <select
          aria-label="Filter by filing type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option>All filing types</option>
          {filingTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by financial year"
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
        >
          <option>All years</option>
          {filingYears.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by record status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="flagged">Flagged records</option>
          <option value="duplicates">Duplicate IDs</option>
          <option value="revisions">Revised / Superseded</option>
          <option value="accounts">Accounts only</option>
        </select>
      </div>

      <div className="results-bar">
        <p className="results-caption">
          Showing <strong>{filteredFilings.length}</strong> of{" "}
          <strong>{analysis.totalOriginalRecords}</strong> original records
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            className="reset-filters-btn"
            onClick={clearFilters}
          >
            <RotateCcw size={13} />
            Reset filters
          </button>
        )}
      </div>

      <div className="filing-table-head" aria-hidden="true">
        <span>ID</span>
        <span>Form &amp; Period</span>
        <span>Key Figure</span>
        <span>Filed Date</span>
        <span>Status</span>
        <span />
      </div>

      <div className="filing-list">
        {filteredFilings.map((filing) => {
          const isDuplicate = analysis.duplicateIdSet.has(filing.id);
          const isSelectedRev = analysis.selectedRevisionIds.has(filing.id);
          const isSuperseded = analysis.supersededAccountsIds.has(filing.id);
          const isChronoFlag = analysis.chronologyFlagIds.has(filing.id);
          const isExpanded = expandedIndex === filing.originalIndex;
          const isCopied = copiedIndex === filing.originalIndex;
          const metric = getFilingKeyMetric(filing);
          const nonIso = isNonIsoDate(filing.filed);

          return (
            <div
              className={`filing-record ${
                isDuplicate ? "record-duplicate" : ""
              } ${isSuperseded ? "record-superseded" : ""} ${
                isSelectedRev ? "record-selected-rev" : ""
              } ${isExpanded ? "record-expanded" : ""}`}
              key={`${filing.id}-${filing.originalIndex}`}
            >
              <button
                type="button"
                className="filing-row"
                aria-expanded={isExpanded}
                aria-controls={`filing-detail-${filing.originalIndex}`}
                onClick={() =>
                  setExpandedIndex(isExpanded ? null : filing.originalIndex)
                }
              >
                <div className="filing-id-cell">
                  <span className="filing-id">{filing.id}</span>
                  <span className="filing-seq">#{filing.originalIndex + 1}</span>
                </div>

                <div className="filing-main">
                  <strong>{filing.form}</strong>
                  <span>
                    {filing.financial_year
                      ? `FY ${filing.financial_year}`
                      : "General filing"}
                    {filing.note ? ` · ${filing.note}` : ""}
                  </span>
                </div>

                <div className="filing-metric">
                  {metric ? (
                    <>
                      <strong>
                        {metric.value}
                      </strong>
                      <span>
                        {metric.label}
                        {metric.sub ? ` · ${metric.sub}` : ""}
                      </span>
                    </>
                  ) : (
                    <span className="muted-dash">—</span>
                  )}
                </div>

                <div className="filing-date">
                  <strong>{formatDate(filing.filed)}</strong>
                  {nonIso && (
                    <span className="date-raw-hint">Raw: {filing.filed}</span>
                  )}
                </div>

                <div className="filing-badges">
                  {isDuplicate && (
                    <span className="badge badge-amber">Duplicate ID</span>
                  )}
                  {isSelectedRev && (
                    <span className="badge badge-blue">Selected Revised</span>
                  )}
                  {isSuperseded && (
                    <span className="badge badge-slate">Earlier Filing</span>
                  )}
                  {isChronoFlag && (
                    <span className="badge badge-red">Date Conflict</span>
                  )}
                  {!isDuplicate &&
                    !isSelectedRev &&
                    !isSuperseded &&
                    !isChronoFlag && (
                      <span className="badge badge-clean">Recorded</span>
                    )}
                </div>

                <span className="expand-icon" aria-hidden="true">
                  {isExpanded ? (
                    <ChevronUp size={18} />
                  ) : (
                    <ChevronDown size={18} />
                  )}
                </span>
              </button>

              {isExpanded && (
                <div
                  className="filing-detail"
                  id={`filing-detail-${filing.originalIndex}`}
                >
                  <div className="detail-meta-strip">
                    <div className="detail-meta-item">
                      <span>Source Record</span>
                      <strong>
                        Row {filing.originalIndex + 1} of{" "}
                        {analysis.totalOriginalRecords}
                      </strong>
                    </div>
                    <div className="detail-meta-item">
                      <span>Raw Filed Value</span>
                      <strong>{filing.filed}</strong>
                    </div>
                    {filing.unit && (
                      <div className="detail-meta-item">
                        <span>Reported Unit</span>
                        <strong className="capitalize">{filing.unit}</strong>
                      </div>
                    )}
                    {filing.revenue !== undefined && (
                      <div className="detail-meta-item">
                        <span>Normalized Revenue</span>
                        <strong>{money(toLakhs(filing.revenue, filing.unit))}</strong>
                      </div>
                    )}
                    {filing.profit !== undefined && (
                      <div className="detail-meta-item">
                        <span>Normalized Profit</span>
                        <strong>{money(toLakhs(filing.profit, filing.unit))}</strong>
                      </div>
                    )}
                  </div>

                  {(isDuplicate || isSuperseded || isSelectedRev || isChronoFlag) && (
                    <div className="detail-notice">
                      <AlertTriangle size={14} />
                      <span>
                        {isDuplicate &&
                          "Duplicate filing ID: retained here for auditability and counted once in financial calculations. "}
                        {isSuperseded &&
                          "Earlier filing: superseded in charts and summaries by the later revised filing for the same financial year. "}
                        {isSelectedRev &&
                          "Selected revision: chosen for charts and timeline because it carries the latest filing date for its financial year. "}
                        {isChronoFlag &&
                          "Chronology flag: repayment date precedes loan registration date in the supplied records."}
                      </span>
                    </div>
                  )}

                  <div className="detail-heading">
                    <h4>
                      <FileJson size={14} />
                      Original JSON record
                    </h4>
                    <button
                      type="button"
                      className="copy-json-btn"
                      onClick={() => handleCopyJson(filing)}
                    >
                      {isCopied ? <Check size={13} /> : <Copy size={13} />}
                      {isCopied ? "Copied" : "Copy JSON"}
                    </button>
                  </div>
                  <pre>
                    {JSON.stringify(stripInternalFields(filing), null, 2)}
                  </pre>
                </div>
              )}
            </div>
          );
        })}

        {filteredFilings.length === 0 && (
          <div className="empty-state">
            <Search size={26} />
            <strong>No matching filings found</strong>
            <span>
              Try adjusting your search query or clearing active filters.
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                className="empty-reset-btn"
                onClick={clearFilters}
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      {analysis.multipleAccounts.length > 0 && (
        <div className="revision-section">
          {analysis.multipleAccounts.map(([year, records, chosen]) => {
            const revDiff =
              chosen.revenueLakhs - records[0].revenueLakhs;
            const profitDiff =
              chosen.profitLakhs - records[0].profitLakhs;
            return (
              <div className="revision-group" key={year}>
                <div className="revision-heading">
                  <div className="section-kicker">
                    ACCOUNTS REVISION COMPARISON
                  </div>
                  <h3>FY {year} · Earlier vs. Selected Revised Filing</h3>
                  <p>
                    Both accounts records are preserved in the Explorer. The
                    latest dated filing (<strong>{chosen.id}</strong>) is
                    selected for dashboard calculations and charts.
                  </p>
                </div>

                <div className="revision-grid">
                  {records.map((record) => {
                    const isSelected = record.id === chosen.id;
                    return (
                      <div
                        className={`revision-card ${
                          isSelected ? "selected-revision" : "earlier-revision"
                        }`}
                        key={record.id}
                      >
                        <div className="revision-card-top">
                          <span
                            className={`badge ${
                              isSelected ? "badge-blue" : "badge-slate"
                            }`}
                          >
                            {isSelected
                              ? "Selected for dashboard"
                              : "Earlier filing (retained)"}
                          </span>
                          {record.note && (
                            <span className="revision-note-tag">
                              {record.note}
                            </span>
                          )}
                        </div>
                        <h4>{record.id}</h4>
                        <p className="revision-filed">
                          Filed: {formatDate(record.filed)}
                        </p>

                        <div className="revision-value">
                          <span>Reported Revenue</span>
                          <strong>
                            {money(toLakhs(record.revenue, record.unit))}
                          </strong>
                        </div>
                        <div className="revision-value">
                          <span>Reported Profit</span>
                          <strong>
                            {money(toLakhs(record.profit, record.unit))}
                          </strong>
                        </div>
                        <div className="revision-value">
                          <span>Raw Source Values</span>
                          <span className="revision-raw">
                            {formatOriginalAmount(record.revenue, record.unit)} /{" "}
                            {formatOriginalAmount(record.profit, record.unit)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="revision-delta-bar">
                  <ArrowRight size={14} />
                  <span>
                    Revision impact ({records[0].id} → {chosen.id}): Revenue{" "}
                    <strong>
                      {revDiff >= 0 ? "+" : ""}
                      {money(revDiff)}
                    </strong>
                    , Profit{" "}
                    <strong>
                      {profitDiff >= 0 ? "+" : ""}
                      {money(profitDiff)}
                    </strong>
                    . Selection rule: latest filing date per financial year.
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
