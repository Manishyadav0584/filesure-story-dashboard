import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import { Info, Scale, Layers } from "lucide-react";
import {
  formatOriginalAmount,
  moneyLakhsAxis,
  moneyLakhsTooltip,
  percentage,
} from "../utils/filings";

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;

  if (row?.missing) {
    return (
      <div className="chart-tooltip">
        <div className="chart-tooltip-header">
          <strong>FY {label}</strong>
          <span className="tooltip-badge tooltip-badge-warn">No filing</span>
        </div>
        <p className="tooltip-missing-text">
          No accounts filing exists for FY{label}. Left blank so missing data is
          never mistaken for zero.
        </p>
      </div>
    );
  }

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-header">
        <strong>FY {label}</strong>
        {row?.sourceId && (
          <span className="tooltip-badge">
            {row.sourceId}
            {row.note ? ` · ${row.note}` : ""}
          </span>
        )}
      </div>

      <div className="chart-tooltip-rows">
        {payload.map((entry) => {
          const isRev = entry.dataKey === "revenue";
          const rawVal = isRev ? row.rawRevenue : row.rawProfit;
          return (
            <div className="chart-tooltip-row" key={entry.dataKey}>
              <span className="tooltip-series">
                <i
                  className="tooltip-dot"
                  style={{
                    background:
                      entry.dataKey === "profit" && Number(entry.value) < 0
                        ? "#dc2626"
                        : entry.color,
                  }}
                />
                {isRev ? "Revenue" : "Net Profit"}
              </span>
              <span className="tooltip-val-group">
                <strong>{moneyLakhsTooltip(entry.value)}</strong>
                {row?.unit && (
                  <small>Source: {formatOriginalAmount(rawVal, row.unit)}</small>
                )}
              </span>
            </div>
          );
        })}

        {row?.margin !== null && row?.margin !== undefined && (
          <div className="chart-tooltip-divider">
            <span>Profit Margin</span>
            <strong className={row.margin < 0 ? "text-negative" : "text-positive"}>
              {percentage(row.margin)}
            </strong>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FinancialCharts({ chartData, missingYears, yearlyAccounts }) {
  const [chartMode, setChartMode] = useState("both");
  const [scaleMode, setScaleMode] = useState("dual");

  const useDualAxis = chartMode === "both" && scaleMode === "dual";

  const hasNegativeProfit = chartData.some(
    (d) => d.profit !== null && d.profit < 0
  );

  const avgMargin = (() => {
    const valid = yearlyAccounts.filter((a) => a.margin !== null);
    if (!valid.length) return null;
    return valid.reduce((sum, a) => sum + a.margin, 0) / valid.length;
  })();

  const peakRevenue = yearlyAccounts.reduce(
    (max, a) => (!max || a.revenueLakhs > max.revenueLakhs ? a : max),
    null
  );

  const profitableYears = yearlyAccounts.filter((a) => a.profitLakhs > 0).length;

  return (
    <section className="panel" id="financials" aria-labelledby="financials-title">
      <div className="panel-heading">
        <div>
          <div className="section-kicker">FINANCIAL ANALYTICS</div>
          <h2 id="financials-title">Revenue &amp; Profit Performance</h2>
          <p>
            Derived from unique, latest-dated accounts filings normalized to
            Indian lakhs (₹ L) for direct comparison.
          </p>
        </div>

        <div className="chart-controls">
          <div className="chart-switch" role="tablist" aria-label="Chart metric view">
            {[
              { id: "revenue", label: "Revenue" },
              { id: "profit", label: "Profit" },
              { id: "both", label: "Both" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={chartMode === tab.id}
                className={chartMode === tab.id ? "active" : ""}
                onClick={() => setChartMode(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {chartMode === "both" && (
            <button
              type="button"
              className="scale-toggle"
              onClick={() =>
                setScaleMode((prev) => (prev === "dual" ? "shared" : "dual"))
              }
              title="Toggle between dual Y-axis (easier to read smaller profits) and shared Y-axis (true proportion)"
              aria-pressed={scaleMode === "dual"}
            >
              {scaleMode === "dual" ? <Layers size={14} /> : <Scale size={14} />}
              <span>{scaleMode === "dual" ? "Dual axis" : "Shared scale"}</span>
            </button>
          )}
        </div>
      </div>

      <div className="chart-legend-bar" aria-label="Chart legend">
        {(chartMode === "revenue" || chartMode === "both") && (
          <span className="legend-chip">
            <i className="legend-swatch swatch-revenue" />
            Revenue{useDualAxis ? " (left axis)" : ""}
          </span>
        )}
        {(chartMode === "profit" || chartMode === "both") && (
          <>
            <span className="legend-chip">
              <i className="legend-swatch swatch-profit" />
              Profit{useDualAxis ? " (right axis)" : ""}
            </span>
            {hasNegativeProfit && (
              <span className="legend-chip">
                <i className="legend-swatch swatch-loss" />
                Net loss
              </span>
            )}
          </>
        )}
        {missingYears.length > 0 && (
          <span className="legend-chip legend-chip-muted">
            <i className="legend-swatch swatch-missing" />
            Missing year (gap)
          </span>
        )}
      </div>

      <div className="chart-container" role="img" aria-label={`Bar chart showing ${chartMode} by financial year`}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={260}>
          <BarChart
            data={chartData}
            margin={{
              top: 12,
              right: useDualAxis ? 14 : 12,
              left: 4,
              bottom: 6,
            }}
            barGap={4}
            barCategoryGap="24%"
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e6ebf3"
            />
            <XAxis
              dataKey="year"
              tick={{ fill: "#475569", fontSize: 12, fontWeight: 500 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
              tickFormatter={(val) =>
                missingYears.includes(val) ? `${val}*` : val
              }
            />

            {useDualAxis ? (
              <>
                <YAxis
                  yAxisId="rev"
                  orientation="left"
                  tickFormatter={moneyLakhsAxis}
                  tick={{ fill: "#1e40af", fontSize: 11, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  width={62}
                />
                <YAxis
                  yAxisId="prof"
                  orientation="right"
                  tickFormatter={moneyLakhsAxis}
                  tick={{ fill: "#0f766e", fontSize: 11, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  width={62}
                />
                <ReferenceLine yAxisId="rev" y={0} stroke="#cbd5e1" />
                <ReferenceLine
                  yAxisId="prof"
                  y={0}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                />
              </>
            ) : (
              <>
                <YAxis
                  yAxisId="single"
                  tickFormatter={moneyLakhsAxis}
                  tick={{ fill: "#64748b", fontSize: 11, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  width={62}
                />
                <ReferenceLine yAxisId="single" y={0} stroke="#94a3b8" />
              </>
            )}

            <Tooltip
              cursor={{ fill: "rgba(37, 84, 217, 0.05)" }}
              content={<CustomTooltip />}
            />

            {(chartMode === "revenue" || chartMode === "both") && (
              <Bar
                yAxisId={useDualAxis ? "rev" : "single"}
                dataKey="revenue"
                name="Revenue"
                fill="#2554d9"
                radius={[5, 5, 0, 0]}
                maxBarSize={chartMode === "both" ? 30 : 48}
                isAnimationActive={true}
                animationDuration={400}
              />
            )}

            {(chartMode === "profit" || chartMode === "both") && (
              <Bar
                yAxisId={useDualAxis ? "prof" : "single"}
                dataKey="profit"
                name="Profit"
                fill="#0d9488"
                radius={[5, 5, 0, 0]}
                maxBarSize={chartMode === "both" ? 30 : 48}
                isAnimationActive={true}
                animationDuration={400}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={`profit-${entry.year}`}
                    fill={
                      entry.profit !== null && entry.profit < 0
                        ? "#dc2626"
                        : "#0d9488"
                    }
                  />
                ))}
              </Bar>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-highlights">
        <div className="chart-highlight-item">
          <span>Peak Reported Revenue</span>
          <strong>
            {peakRevenue
              ? `${moneyLakhsTooltip(peakRevenue.revenueLakhs).split(" (")[0]} · FY${peakRevenue.financial_year}`
              : "—"}
          </strong>
        </div>
        <div className="chart-highlight-item">
          <span>Profitable Reporting Years</span>
          <strong>
            {profitableYears} of {yearlyAccounts.length} years
          </strong>
        </div>
        <div className="chart-highlight-item">
          <span>Simple Avg. Profit Margin</span>
          <strong>{avgMargin !== null ? percentage(avgMargin) : "—"}</strong>
        </div>
        <div className="chart-highlight-item">
          <span>Scale Mode</span>
          <strong>
            {chartMode === "both"
              ? scaleMode === "dual"
                ? "Dual axis (readable profits)"
                : "Shared axis (true ratio)"
              : "Single metric scale"}
          </strong>
        </div>
      </div>

      <div className="chart-note">
        <Info size={16} />
        <span>
          {missingYears.length > 0
            ? `*FY${missingYears.join(", FY")} has no accounts filing in the supplied dataset and is kept blank chronologically rather than set to zero. `
            : ""}
          {useDualAxis
            ? "Dual-axis mode plots revenue on the left axis and profit on the right axis so smaller profit/loss bars remain easy to read. Switch to Shared scale to compare true proportions."
            : "FY2023–24 revenue appears as 8.91 lakhs in the raw dataset and should be verified against source statements before drawing trend conclusions."}
        </span>
      </div>
    </section>
  );
}
