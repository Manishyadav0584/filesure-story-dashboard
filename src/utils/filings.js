export function parseDate(value) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  const slashMatch = String(value).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    return new Date(
      Number(slashMatch[3]),
      Number(slashMatch[2]) - 1,
      Number(slashMatch[1])
    );
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value) {
  const date = parseDate(value);
  if (!date || Number.isNaN(date.getTime())) return value || "Not available";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function isNonIsoDate(value) {
  return Boolean(value) && !/^\d{4}-\d{2}-\d{2}$/.test(String(value));
}

export function toLakhs(value, unit = "lakhs") {
  const num = Number(value);
  if (Number.isNaN(num)) return 0;
  const u = String(unit).toLowerCase();
  if (u.includes("rupee") || u === "inr") return num / 100000;
  if (u.includes("crore")) return num * 100;
  return num;
}

export function money(value) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Not available";
  }
  const abs = Math.abs(value);
  const formatted =
    abs >= 100
      ? `₹${(abs / 100).toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} Cr`
      : `₹${abs.toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} L`;
  return value < 0 ? `-${formatted}` : formatted;
}

export function moneyLakhsAxis(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return "";
  if (num === 0) return "₹0";
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  if (abs >= 1000) return `${sign}₹${(abs / 100).toFixed(1)}Cr`;
  if (abs >= 100) return `${sign}₹${(abs / 100).toFixed(1)}Cr`;
  return `${sign}₹${abs.toFixed(0)}L`;
}

export function moneyLakhsTooltip(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "No filing";
  }
  const num = Number(value);
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  const lak = `${sign}₹${abs.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} L`;
  if (abs >= 100) {
    return `${lak} (${sign}₹${(abs / 100).toFixed(2)} Cr)`;
  }
  return lak;
}

export function formatInrCompact(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "Not available";
  }
  return money(toLakhs(value, "rupees"));
}

export function formatOriginalAmount(value, unit = "lakhs") {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  const num = Number(value);
  const formatted = num.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
  return `${formatted} ${unit}`;
}

export function percentage(value, { signed = true } = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  const num = Number(value);
  const sign = num < 0 ? "-" : signed && num > 0 ? "+" : "";
  return `${sign}${Math.abs(num).toLocaleString("en-IN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function yearOrder(year) {
  return year && /^\d{4}-\d{2}$/.test(year)
    ? Number(year.slice(0, 4))
    : 9999;
}

export function formatFinancialYear(startYear) {
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

export function getFilingKeyMetric(filing) {
  if (filing.revenue !== undefined && filing.profit !== undefined) {
    return {
      label: "Rev",
      value: money(toLakhs(filing.revenue, filing.unit)),
      sub: `Profit ${money(toLakhs(filing.profit, filing.unit))}`,
    };
  }
  if (filing.capital_inr !== undefined) {
    return {
      label: "Capital",
      value: formatInrCompact(filing.capital_inr),
      sub: filing.directors ? `${filing.directors.length} initial directors` : null,
    };
  }
  if (filing.raised_inr !== undefined) {
    return {
      label: "Raised",
      value: formatInrCompact(filing.raised_inr),
      sub: filing.shares
        ? `${Number(filing.shares).toLocaleString("en-IN")} shares`
        : null,
    };
  }
  if (filing.amount_inr !== undefined) {
    return {
      label: "Loan",
      value: formatInrCompact(filing.amount_inr),
      sub: filing.lender || null,
    };
  }
  if (filing.shareholders !== undefined) {
    return {
      label: "Shareholders",
      value: `${filing.shareholders}`,
      sub: "Annual return count",
    };
  }
  if (filing.name) {
    return {
      label: /left/i.test(filing.form || "") ? "Departed" : "Appointed",
      value: filing.name,
      sub: null,
    };
  }
  return null;
}

export function analyzeFilings(filings = []) {
  if (!filings.length) return null;

  // Tag every original record with its original 0-based index so all 19 records
  // stay uniquely addressable even after filtering or sorting.
  const indexedFilings = filings.map((filing, originalIndex) => ({
    ...filing,
    originalIndex,
  }));

  // Deduplicate only for calculations; all original records remain in Explorer.
  const uniqueMap = new Map();
  const idGroups = new Map();

  indexedFilings.forEach((filing) => {
    const group = idGroups.get(filing.id) || [];
    group.push(filing);
    idGroups.set(filing.id, group);

    const existing = uniqueMap.get(filing.id);
    if (!existing) {
      uniqueMap.set(filing.id, filing);
    } else {
      const oldDate = parseDate(existing.filed)?.getTime() || 0;
      const newDate = parseDate(filing.filed)?.getTime() || 0;
      if (newDate > oldDate) uniqueMap.set(filing.id, filing);
    }
  });

  const uniqueFilings = [...uniqueMap.values()];

  const duplicateEntries = [...idGroups.entries()].filter(
    ([, records]) => records.length > 1
  );
  const duplicateIds = duplicateEntries.map(([id]) => id);
  const duplicateIdSet = new Set(duplicateIds);

  // Extract all accounts filings with normalized lakh figures.
  const accounts = uniqueFilings
    .filter(
      (f) =>
        f.form?.toLowerCase() === "accounts" &&
        f.financial_year &&
        f.revenue !== undefined &&
        f.profit !== undefined
    )
    .map((f) => {
      const revenueLakhs = toLakhs(f.revenue, f.unit);
      const profitLakhs = toLakhs(f.profit, f.unit);
      const margin = revenueLakhs !== 0 ? (profitLakhs / revenueLakhs) * 100 : null;
      return {
        ...f,
        revenueLakhs,
        profitLakhs,
        margin,
      };
    });

  // Group distinct accounts filings by financial year.
  const accountsByYearMap = accounts.reduce((map, f) => {
    const list = map.get(f.financial_year) || [];
    list.push(f);
    map.set(f.financial_year, list);
    return map;
  }, new Map());

  // Select the latest dated accounts filing for each financial year.
  const selectedByYear = new Map();
  const supersededAccountsIds = new Set();
  const selectedRevisionIds = new Set();
  const multipleAccounts = [];

  accountsByYearMap.forEach((records, year) => {
    const sorted = [...records].sort(
      (a, b) =>
        (parseDate(a.filed)?.getTime() || 0) -
        (parseDate(b.filed)?.getTime() || 0)
    );
    const chosen = sorted[sorted.length - 1];
    selectedByYear.set(year, chosen);

    if (sorted.length > 1) {
      multipleAccounts.push([year, sorted, chosen]);
      selectedRevisionIds.add(chosen.id);
      sorted.slice(0, -1).forEach((rec) => supersededAccountsIds.add(rec.id));
    }
  });

  const yearlyAccounts = [...selectedByYear.values()].sort(
    (a, b) => yearOrder(a.financial_year) - yearOrder(b.financial_year)
  );

  // Dynamically identify missing financial years between earliest and latest.
  const missingYears = [];
  if (yearlyAccounts.length >= 2) {
    const minStart = yearOrder(yearlyAccounts[0].financial_year);
    const maxStart = yearOrder(
      yearlyAccounts[yearlyAccounts.length - 1].financial_year
    );
    for (let y = minStart; y <= maxStart; y++) {
      const fy = formatFinancialYear(y);
      if (!selectedByYear.has(fy)) {
        missingYears.push(fy);
      }
    }
  }

  // Distinct units used across accounts filings.
  const unitMap = accounts.reduce((map, f) => {
    const u = String(f.unit || "lakhs").toLowerCase();
    const list = map.get(u) || [];
    list.push(`${f.id} (FY${f.financial_year})`);
    map.set(u, list);
    return map;
  }, new Map());
  const units = [...unitMap.keys()];

  // Detect unusual year-over-year revenue swings.
  const movements = [];
  for (let i = 1; i < yearlyAccounts.length; i++) {
    const previous = yearlyAccounts[i - 1];
    const current = yearlyAccounts[i];
    if (previous.revenueLakhs !== 0) {
      const change =
        ((current.revenueLakhs - previous.revenueLakhs) /
          Math.abs(previous.revenueLakhs)) *
        100;
      const yearGap =
        yearOrder(current.financial_year) -
        yearOrder(previous.financial_year);
      if (change < -80 || change > 300) {
        movements.push({
          year: current.financial_year,
          previousYear: previous.financial_year,
          previousId: previous.id,
          currentId: current.id,
          previousRev: previous.revenueLakhs,
          currentRev: current.revenueLakhs,
          unit: current.unit,
          rawRevenue: current.revenue,
          change,
          yearGap,
        });
      }
    }
  }

  // Loan registrations & repayments chronology check.
  const loanRegistrations = uniqueFilings.filter((f) =>
    /loan registered|charge registered|loan sanctioned/i.test(f.form || "")
  );
  const loanRepayments = uniqueFilings.filter((f) =>
    /loan repaid|charge satisfied|loan repayment/i.test(f.form || "")
  );

  const chronologyConflicts = [];
  loanRepayments.forEach((repayment) => {
    const matchReg = loanRegistrations.find(
      (reg) =>
        (reg.lender &&
          repayment.lender &&
          reg.lender.toLowerCase() === repayment.lender.toLowerCase()) ||
        reg.amount_inr === repayment.amount_inr
    );
    if (matchReg) {
      const repDate = parseDate(repayment.filed);
      const regDate = parseDate(matchReg.filed);
      if (repDate && regDate && repDate < regDate) {
        chronologyConflicts.push({
          repayment,
          registration: matchReg,
          daysEarlier: Math.round(
            (regDate.getTime() - repDate.getTime()) / (1000 * 60 * 60 * 24)
          ),
        });
      }
    }
  });

  const chronologyFlagIds = new Set();
  chronologyConflicts.forEach(({ repayment, registration }) => {
    chronologyFlagIds.add(repayment.id);
    chronologyFlagIds.add(registration.id);
  });

  // Incorporation & director history derived from filings.
  const incorporation = uniqueFilings.find(
    (f) => f.form?.toLowerCase() === "incorporation"
  );

  const directorEvents = uniqueFilings
    .filter((f) => /director (joined|left)/i.test(f.form || "") && f.name)
    .sort(
      (a, b) =>
        (parseDate(a.filed)?.getTime() || 0) -
        (parseDate(b.filed)?.getTime() || 0)
    );

  const originalDirectors = incorporation?.directors
    ? [...incorporation.directors]
    : [];
  const activeDirectorSet = new Set(originalDirectors);
  const formerDirectors = new Set();

  directorEvents.forEach((evt) => {
    if (/left/i.test(evt.form || "")) {
      if (activeDirectorSet.has(evt.name)) {
        activeDirectorSet.delete(evt.name);
      }
      formerDirectors.add(evt.name);
    } else if (/joined/i.test(evt.form || "")) {
      activeDirectorSet.add(evt.name);
      formerDirectors.delete(evt.name);
    }
  });

  // Shareholders from annual returns.
  const annualReturns = uniqueFilings
    .filter(
      (f) =>
        /annual return/i.test(f.form || "") && f.shareholders !== undefined
    )
    .sort((a, b) => yearOrder(b.financial_year) - yearOrder(a.financial_year));

  // Share allotments / equity raises.
  const shareAllotments = uniqueFilings
    .filter((f) => /share allotment/i.test(f.form || ""))
    .sort(
      (a, b) =>
        (parseDate(a.filed)?.getTime() || 0) -
        (parseDate(b.filed)?.getTime() || 0)
    );

  const latest = yearlyAccounts[yearlyAccounts.length - 1] || null;
  const previousToLatest =
    yearlyAccounts.length >= 2
      ? yearlyAccounts[yearlyAccounts.length - 2]
      : null;

  const latestRevenueChange =
    latest && previousToLatest && previousToLatest.revenueLakhs !== 0
      ? ((latest.revenueLakhs - previousToLatest.revenueLakhs) /
          Math.abs(previousToLatest.revenueLakhs)) *
        100
      : null;

  const latestProfitChange =
    latest && previousToLatest && previousToLatest.profitLakhs !== 0
      ? ((latest.profitLakhs - previousToLatest.profitLakhs) /
          Math.abs(previousToLatest.profitLakhs)) *
        100
      : null;

  // Build chronological timeline including missing years.
  const timelineEntries = [
    ...yearlyAccounts.map((item) => ({
      type: "account",
      year: item.financial_year,
      item,
    })),
    ...missingYears.map((fy) => ({
      type: "missing",
      year: fy,
    })),
  ].sort((a, b) => yearOrder(a.year) - yearOrder(b.year));

  // Build chart dataset including missing years chronologically (with null values).
  const chartData = timelineEntries.map((entry) => {
    if (entry.type === "missing") {
      return {
        year: entry.year,
        revenue: null,
        profit: null,
        margin: null,
        missing: true,
      };
    }
    const f = entry.item;
    return {
      year: f.financial_year,
      revenue: Number(f.revenueLakhs.toFixed(2)),
      profit: Number(f.profitLakhs.toFixed(2)),
      margin: f.margin !== null ? Number(f.margin.toFixed(1)) : null,
      unit: f.unit,
      rawRevenue: f.revenue,
      rawProfit: f.profit,
      sourceId: f.id,
      note: f.note || null,
      missing: false,
    };
  });

  // Build rich data quality issues distinguishing confirmed facts vs potential issues.
  const issues = [];

  duplicateEntries.forEach(([id, records]) => {
    const rawDates = [...new Set(records.map((r) => r.filed))];
    const hasMixedDates = rawDates.some(isNonIsoDate);
    issues.push({
      id: `dup-${id}`,
      category: "Record Integrity",
      classification: "confirmed",
      severity: "medium",
      title: `Duplicate filing ID: ${id}`,
      description: `Filing ID ${id} appears ${records.length} times in the source dataset${
        hasMixedDates
          ? ` with different date formats (${rawDates.join(" and ")})`
          : ""
      }. Both original rows are preserved in the Filing Explorer, while financial calculations count ${id} only once.`,
      whyItMatters:
        "Double-counting duplicate rows inflates filing totals and can distort revenue or trend calculations if not deduplicated during ingestion.",
      affectedIds: [id],
    });
  });

  multipleAccounts.forEach(([year, sorted, chosen]) => {
    const ids = sorted.map((r) => r.id);
    const revDelta = chosen.revenueLakhs - sorted[0].revenueLakhs;
    const profitDelta = chosen.profitLakhs - sorted[0].profitLakhs;
    issues.push({
      id: `multi-${year}`,
      category: "Revised Filing",
      classification: "confirmed",
      severity: "info",
      title: `Multiple accounts filings for FY${year}`,
      description: `${ids.join(" and ")} both report accounts for FY${year}. Based on the latest filing date (${formatDate(
        chosen.filed
      )}), ${chosen.id}${
        chosen.note ? ` (marked "${chosen.note}")` : ""
      } is selected over ${sorted
        .slice(0, -1)
        .map((r) => r.id)
        .join(", ")}. Difference: revenue ${revDelta >= 0 ? "+" : ""}${money(
        revDelta
      )}, profit ${profitDelta >= 0 ? "+" : ""}${money(profitDelta)}.`,
      whyItMatters:
        "Using an earlier superseded filing instead of the latest revised accounts can misstate reported performance. Retaining both ensures a full audit trail.",
      affectedIds: ids,
    });
  });

  missingYears.forEach((fy) => {
    issues.push({
      id: `missing-${fy}`,
      category: "Completeness",
      classification: "confirmed",
      severity: "medium",
      title: `Missing accounts filing for FY${fy}`,
      description: `No accounts filing for FY${fy} exists in the supplied dataset between FY${yearlyAccounts[0].financial_year} and FY${latest.financial_year}. This year is left blank in charts and timelines rather than filled with zero.`,
      whyItMatters:
        "Treating a missing filing as zero falsely signals a complete revenue collapse, and skipping the gap silently can make multi-year changes look like single-year growth.",
      affectedIds: [],
    });
  });

  if (units.length > 1) {
    const detail = units
      .map((u) => `${u} (${unitMap.get(u).length})`)
      .join(", ");
    issues.push({
      id: "mixed-units",
      category: "Unit Normalization",
      classification: "confirmed",
      severity: "info",
      title: `Mixed financial units across accounts (${units.length} units)`,
      description: `Accounts filings switch between ${detail}. All figures are converted to Indian lakhs (₹ L) for comparable charts and calculations while original values and units stay intact in the Filing Explorer.`,
      whyItMatters:
        "Comparing unnormalized rupees, lakhs, and crores directly causes 100× or 100,000× misinterpretations of company scale and growth.",
      affectedIds: accounts.map((a) => a.id),
    });
  }

  movements.forEach((m) => {
    const isDrop = m.change < 0;
    const isLikelyUnitMismatch =
      isDrop && m.unit?.toLowerCase() === "lakhs" && m.rawRevenue < 20;
    issues.push({
      id: `move-${m.year}`,
      category: "Statistical Anomaly",
      classification: "potential",
      severity: Math.abs(m.change) > 1000 || isDrop ? "high" : "medium",
      title: `Unusual revenue change in FY${m.year} (${percentage(m.change)})`,
      description: `Reported revenue moved from ${money(m.previousRev)} (${
        m.previousId
      }, FY${m.previousYear}) to ${money(m.currentRev)} (${
        m.currentId
      }, FY${m.year})${
        m.yearGap > 1 ? ` across a ${m.yearGap}-year reporting gap` : ""
      }.${
        isLikelyUnitMismatch
          ? ` Because the raw figure is ${formatOriginalAmount(
              m.rawRevenue,
              m.unit
            )} immediately after a crores-denominated filing, verify whether the unit label on ${
              m.currentId
            } reflects the original source document.`
          : ""
      }`,
      whyItMatters: isDrop
        ? "An extreme single-year drop can distort multi-year trendlines and artificially inflate the following year's percentage bounce. Verify against source statements before interpreting performance."
        : "Large percentage swings—especially from a low or potentially mis-scaled base year—should not be read as organic growth without checking the underlying filings.",
      affectedIds: [m.previousId, m.currentId],
    });
  });

  chronologyConflicts.forEach(({ repayment, registration, daysEarlier }) => {
    issues.push({
      id: `chrono-${repayment.id}-${registration.id}`,
      category: "Chronology",
      classification: "potential",
      severity: "high",
      title: `Loan repayment dated before registration (${repayment.id} / ${registration.id})`,
      description: `${repayment.id} records a loan repayment for ${
        repayment.lender || "the lender"
      } (${formatInrCompact(repayment.amount_inr)}) on ${formatDate(
        repayment.filed
      )} — ${daysEarlier.toLocaleString("en-IN")} days before ${
        registration.id
      } records the loan registration on ${formatDate(registration.filed)}.`,
      whyItMatters:
        "A debt facility cannot typically be repaid prior to registration. This may reflect a back-dated entry, transcription error, or mis-ordered filing date requiring source document review.",
      affectedIds: [repayment.id, registration.id],
    });
  });

  const confirmedCount = issues.filter(
    (i) => i.classification === "confirmed"
  ).length;
  const potentialCount = issues.filter(
    (i) => i.classification === "potential"
  ).length;

  // Map filing IDs to human-readable flags for the explorer.
  const flaggedFilingIds = new Set([
    ...duplicateIds,
    ...supersededAccountsIds,
    ...selectedRevisionIds,
    ...chronologyFlagIds,
    ...movements.map((m) => m.currentId),
  ]);

  return {
    indexedFilings,
    uniqueFilings,
    accounts,
    yearlyAccounts,
    missingYears,
    timelineEntries,
    chartData,
    latest,
    previousToLatest,
    latestRevenueChange,
    latestProfitChange,
    annualReturns,
    incorporation,
    shareAllotments,
    loanRegistrations,
    loanRepayments,
    chronologyConflicts,
    chronologyFlagIds,
    directorInfo: {
      original: originalDirectors,
      current: [...activeDirectorSet],
      former: [...formerDirectors],
      events: directorEvents,
    },
    duplicateIdSet,
    duplicateIds,
    supersededAccountsIds,
    selectedRevisionIds,
    multipleAccounts,
    units,
    movements,
    issues,
    confirmedCount,
    potentialCount,
    flaggedFilingIds,
    totalOriginalRecords: filings.length,
    totalUniqueIds: uniqueFilings.length,
  };
}
