import {
  AssignmentQuestionAnswer,
  CategoryBreakdown,
  EmployeeRecord,
  FactorComparison,
  FactorGroupPoint,
  FactorSummaryRow,
  FilterState,
  KpiMetrics,
  MonthlyTrendPoint,
  RecommendedAction,
  StoryOutput,
  StrongPerformerAnalysis,
} from '../types/hr';

export interface FullAnalyticsResult {
  populationRecords: EmployeeRecord[];
  scopedExitRecords: EmployeeRecord[];
  tableRecords: EmployeeRecord[];
  kpis: KpiMetrics;
  byDepartment: CategoryBreakdown[];
  byJobLevel: CategoryBreakdown[];
  byLocation: CategoryBreakdown[];
  byWorkMode: CategoryBreakdown[];
  byPerformance: CategoryBreakdown[];
  exitReasons: { reason: string; count: number; sharePct: number; voluntaryCount: number; involuntaryCount: number }[];
  monthlyTrend: MonthlyTrendPoint[];
  factorComparisons: FactorComparison[];
  factorSummaryRows: FactorSummaryRow[];
  strongPerformers: StrongPerformerAnalysis;
  story: StoryOutput;
  assignmentAnswers: AssignmentQuestionAnswer[];
}

export function getDatasetDateBounds(records: EmployeeRecord[]): { min: string; max: string } {
  const dates = records
    .filter((r) => r.Attrition === 'Yes' && r.Exit_Date)
    .map((r) => r.Exit_Date)
    .sort();
  if (dates.length === 0) {
    return { min: '2025-04-01', max: '2026-03-31' };
  }
  return { min: dates[0], max: dates[dates.length - 1] };
}

export function getDefaultFilters(records: EmployeeRecord[]): FilterState {
  const bounds = getDatasetDateBounds(records);
  return {
    department: 'All',
    jobLevel: 'All',
    location: 'All',
    workMode: 'All',
    overtime: 'All',
    attritionType: 'All',
    performanceRating: 'All',
    dateFrom: bounds.min,
    dateTo: bounds.max,
  };
}

export function getFilterOptions(records: EmployeeRecord[]) {
  const uniq = (arr: string[]) => Array.from(new Set(arr.filter(Boolean))).sort();
  const levelOrder = ['L1', 'L2', 'L3', 'L4'];
  const levels = Array.from(new Set(records.map((r) => r.Job_Level).filter(Boolean))).sort((a, b) => {
    const ia = levelOrder.indexOf(a);
    const ib = levelOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  return {
    departments: uniq(records.map((r) => r.Department)),
    jobLevels: levels,
    locations: uniq(records.map((r) => r.Location)),
    workModes: uniq(records.map((r) => r.Work_Mode)),
    overtimeOptions: ['Yes', 'No'],
    performanceRatings: ['5', '4', '3', '2', '1'],
  };
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function pct(num: number, den: number): number {
  if (den <= 0) return 0;
  return (num / den) * 100;
}

function buildBreakdown(
  population: EmployeeRecord[],
  isScopedExit: (r: EmployeeRecord) => boolean,
  getKey: (r: EmployeeRecord) => string,
  customSort?: (a: CategoryBreakdown, b: CategoryBreakdown) => number
): CategoryBreakdown[] {
  const map = new Map<string, EmployeeRecord[]>();
  for (const r of population) {
    const k = getKey(r) || 'Unspecified';
    const arr = map.get(k);
    if (arr) arr.push(r);
    else map.set(k, [r]);
  }

  const rows: CategoryBreakdown[] = [];
  for (const [label, group] of map.entries()) {
    const exits = group.filter(isScopedExit);
    const voluntaryExits = exits.filter((r) => r.Exit_Type === 'Voluntary').length;
    const involuntaryExits = exits.filter((r) => r.Exit_Type === 'Involuntary').length;
    rows.push({
      label,
      headcount: group.length,
      exits: exits.length,
      voluntaryExits,
      involuntaryExits,
      attritionRate: pct(exits.length, group.length),
      voluntaryRate: pct(voluntaryExits, group.length),
      avgTenureLeavers: mean(exits.map((r) => r.Tenure_Years)),
    });
  }

  if (customSort) {
    rows.sort(customSort);
  } else {
    rows.sort((a, b) => b.attritionRate - a.attritionRate);
  }
  return rows;
}

function buildFactorGroup(
  population: EmployeeRecord[],
  isScopedExit: (r: EmployeeRecord) => boolean,
  buckets: { label: string; test: (r: EmployeeRecord) => boolean }[]
): FactorGroupPoint[] {
  return buckets.map((b) => {
    const matched = population.filter(b.test);
    const exits = matched.filter(isScopedExit);
    return {
      group: b.label,
      headcount: matched.length,
      exits: exits.length,
      attritionRate: pct(exits.length, matched.length),
    };
  });
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[m - 1] || m} ${y}`;
}

export function computeAnalytics(records: EmployeeRecord[], filters: FilterState): FullAnalyticsResult {
  // 1. Structural workforce denominator (never collapse denominator to leavers-only)
  const populationRecords = records.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.Location !== filters.location) return false;
    if (filters.workMode !== 'All' && r.Work_Mode !== filters.workMode) return false;
    if (filters.overtime !== 'All' && r.Overtime !== filters.overtime) return false;
    if (filters.performanceRating !== 'All' && String(r.Performance_Rating) !== filters.performanceRating)
      return false;
    return true;
  });

  // 2. Exit predicate honoring Attrition Type & Date Range
  const isScopedExit = (r: EmployeeRecord): boolean => {
    if (r.Attrition !== 'Yes') return false;
    if (filters.attritionType !== 'All' && r.Exit_Type !== filters.attritionType) return false;
    if (filters.dateFrom && r.Exit_Date && r.Exit_Date < filters.dateFrom) return false;
    if (filters.dateTo && r.Exit_Date && r.Exit_Date > filters.dateTo) return false;
    return true;
  };

  const scopedExitRecords = populationRecords.filter(isScopedExit);
  const retainedOrOutsideRecords = populationRecords.filter((r) => !isScopedExit(r));

  // Table rows: if user explicitly filters Attrition Type to Voluntary/Involuntary, show matching exits;
  // otherwise show all population employees in scope
  const tableRecords =
    filters.attritionType !== 'All' ? scopedExitRecords : populationRecords;

  // 3. KPI Metrics
  const totalHeadcount = populationRecords.length;
  const totalExits = scopedExitRecords.length;
  const activeEmployees = populationRecords.filter((r) => r.Attrition === 'No').length;
  const voluntaryExits = scopedExitRecords.filter((r) => r.Exit_Type === 'Voluntary').length;
  const involuntaryExits = scopedExitRecords.filter((r) => r.Exit_Type === 'Involuntary').length;

  const kpis: KpiMetrics = {
    totalHeadcount,
    activeEmployees,
    totalExits,
    overallAttritionRate: pct(totalExits, totalHeadcount),
    voluntaryExits,
    involuntaryExits,
    voluntaryShareOfExits: pct(voluntaryExits, totalExits),
    avgTenureLeavers: mean(scopedExitRecords.map((r) => r.Tenure_Years)),
    avgTenureActive: mean(retainedOrOutsideRecords.map((r) => r.Tenure_Years)),
    avgCtcLeavers: mean(scopedExitRecords.map((r) => r.Annual_CTC_Lakh)),
    avgCtcActive: mean(retainedOrOutsideRecords.map((r) => r.Annual_CTC_Lakh)),
  };

  // 4. Dimensional Breakdowns
  const byDepartment = buildBreakdown(populationRecords, isScopedExit, (r) => r.Department);
  const levelOrder = ['L1', 'L2', 'L3', 'L4'];
  const byJobLevel = buildBreakdown(
    populationRecords,
    isScopedExit,
    (r) => r.Job_Level,
    (a, b) => {
      const ia = levelOrder.indexOf(a.label);
      const ib = levelOrder.indexOf(b.label);
      if (ia !== -1 && ib !== -1) return ia - ib;
      return a.label.localeCompare(b.label);
    }
  );
  const byLocation = buildBreakdown(populationRecords, isScopedExit, (r) => r.Location);
  const byWorkMode = buildBreakdown(populationRecords, isScopedExit, (r) => r.Work_Mode);
  const byPerformance = buildBreakdown(
    populationRecords,
    isScopedExit,
    (r) => `Rating ${r.Performance_Rating}`,
    (a, b) => Number(a.label.replace('Rating ', '')) - Number(b.label.replace('Rating ', ''))
  );

  // 5. Exit Reasons
  const reasonMap = new Map<string, { total: number; vol: number; inv: number }>();
  for (const r of scopedExitRecords) {
    const key = r.Exit_Reason || 'Unspecified';
    const cur = reasonMap.get(key) || { total: 0, vol: 0, inv: 0 };
    cur.total += 1;
    if (r.Exit_Type === 'Voluntary') cur.vol += 1;
    else if (r.Exit_Type === 'Involuntary') cur.inv += 1;
    reasonMap.set(key, cur);
  }
  const exitReasons = Array.from(reasonMap.entries())
    .map(([reason, counts]) => ({
      reason,
      count: counts.total,
      sharePct: pct(counts.total, totalExits),
      voluntaryCount: counts.vol,
      involuntaryCount: counts.inv,
    }))
    .sort((a, b) => b.count - a.count);

  // 6. Monthly Attrition Trend (using Exit_Date across full window)
  const monthBuckets = new Map<string, { total: number; vol: number; inv: number }>();
  // Pre-seed months from dateFrom to dateTo if valid YYYY-MM-DD
  if (filters.dateFrom && filters.dateTo && filters.dateFrom <= filters.dateTo) {
    const [sy, sm] = filters.dateFrom.slice(0, 7).split('-').map(Number);
    const [ey, em] = filters.dateTo.slice(0, 7).split('-').map(Number);
    if (sy && sm && ey && em) {
      let y = sy;
      let m = sm;
      let guard = 0;
      while ((y < ey || (y === ey && m <= em)) && guard < 48) {
        const key = `${y}-${String(m).padStart(2, '0')}`;
        monthBuckets.set(key, { total: 0, vol: 0, inv: 0 });
        m += 1;
        if (m > 12) {
          m = 1;
          y += 1;
        }
        guard++;
      }
    }
  }

  for (const r of scopedExitRecords) {
    if (!r.Exit_Date || r.Exit_Date.length < 7) continue;
    const key = r.Exit_Date.slice(0, 7);
    const cur = monthBuckets.get(key) || { total: 0, vol: 0, inv: 0 };
    cur.total += 1;
    if (r.Exit_Type === 'Voluntary') cur.vol += 1;
    else if (r.Exit_Type === 'Involuntary') cur.inv += 1;
    monthBuckets.set(key, cur);
  }

  let runningTotal = 0;
  const monthlyTrend: MonthlyTrendPoint[] = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, counts]) => {
      runningTotal += counts.total;
      return {
        monthKey,
        monthLabel: formatMonthLabel(monthKey),
        totalExits: counts.total,
        voluntaryExits: counts.vol,
        involuntaryExits: counts.inv,
        cumulativeExits: runningTotal,
        monthlyAttritionRate: pct(counts.total, totalHeadcount),
      };
    });

  // 7. Workplace Factors Associated with Attrition (6 Comparative Dimensions)
  const otGroups = buildFactorGroup(populationRecords, isScopedExit, [
    { label: 'Overtime: Yes', test: (r) => r.Overtime === 'Yes' },
    { label: 'Overtime: No', test: (r) => r.Overtime === 'No' },
  ]);

  const satGroups = buildFactorGroup(populationRecords, isScopedExit, [
    { label: 'Low (1–2)', test: (r) => r.Job_Satisfaction <= 2 },
    { label: 'Moderate (3)', test: (r) => r.Job_Satisfaction === 3 },
    { label: 'High (4–5)', test: (r) => r.Job_Satisfaction >= 4 },
  ]);

  const mgrGroups = buildFactorGroup(populationRecords, isScopedExit, [
    { label: 'Low (1–2)', test: (r) => r.Manager_Rating <= 2 },
    { label: 'Moderate (3)', test: (r) => r.Manager_Rating === 3 },
    { label: 'High (4–5)', test: (r) => r.Manager_Rating >= 4 },
  ]);

  const wlbGroups = buildFactorGroup(populationRecords, isScopedExit, [
    { label: 'Strained (1–2)', test: (r) => r.Work_Life_Balance <= 2 },
    { label: 'Balanced (3)', test: (r) => r.Work_Life_Balance === 3 },
    { label: 'Strong (4–5)', test: (r) => r.Work_Life_Balance >= 4 },
  ]);

  const salaryGroups = buildFactorGroup(populationRecords, isScopedExit, [
    { label: '< ₹10L', test: (r) => r.Annual_CTC_Lakh < 10 },
    { label: '₹10L – ₹20L', test: (r) => r.Annual_CTC_Lakh >= 10 && r.Annual_CTC_Lakh < 20 },
    { label: '₹20L – ₹32L', test: (r) => r.Annual_CTC_Lakh >= 20 && r.Annual_CTC_Lakh < 32 },
    { label: '≥ ₹32L', test: (r) => r.Annual_CTC_Lakh >= 32 },
  ]);

  const promoGroups = buildFactorGroup(populationRecords, isScopedExit, [
    { label: '< 1.5 yrs', test: (r) => r.Years_Since_Promotion < 1.5 },
    { label: '1.5 – 3.0 yrs', test: (r) => r.Years_Since_Promotion >= 1.5 && r.Years_Since_Promotion < 3 },
    { label: '≥ 3.0 yrs', test: (r) => r.Years_Since_Promotion >= 3 },
  ]);

  const factorComparisons: FactorComparison[] = [
    {
      factorKey: 'overtime',
      factorTitle: 'Overtime Workload',
      summaryText: `Employees logging overtime show ${otGroups[0].attritionRate.toFixed(1)}% attrition vs ${otGroups[1].attritionRate.toFixed(1)}% for non-overtime peers.`,
      groups: otGroups,
    },
    {
      factorKey: 'jobSatisfaction',
      factorTitle: 'Job Satisfaction (1–5)',
      summaryText: `Low satisfaction (1–2) records ${satGroups[0].attritionRate.toFixed(1)}% attrition compared to ${satGroups[2].attritionRate.toFixed(1)}% for high satisfaction (4–5).`,
      groups: satGroups,
    },
    {
      factorKey: 'managerRating',
      factorTitle: 'Manager Rating (1–5)',
      summaryText: `Low manager ratings (1–2) correspond to ${mgrGroups[0].attritionRate.toFixed(1)}% attrition vs ${mgrGroups[2].attritionRate.toFixed(1)}% when ratings are 4–5.`,
      groups: mgrGroups,
    },
    {
      factorKey: 'workLifeBalance',
      factorTitle: 'Work-Life Balance (1–5)',
      summaryText: `Strained work-life balance (1–2) shows ${wlbGroups[0].attritionRate.toFixed(1)}% attrition vs ${wlbGroups[2].attritionRate.toFixed(1)}% for strong balance (4–5).`,
      groups: wlbGroups,
    },
    {
      factorKey: 'salaryBand',
      factorTitle: 'Annual CTC Band (₹ Lakh)',
      summaryText: `Lower pay band (< ₹10L) experiences ${salaryGroups[0].attritionRate.toFixed(1)}% attrition vs ${salaryGroups[3].attritionRate.toFixed(1)}% in ≥ ₹32L roles.`,
      groups: salaryGroups,
    },
    {
      factorKey: 'promotionGap',
      factorTitle: 'Years Since Promotion',
      summaryText: `Employees waiting ≥ 3.0 years without promotion exhibit ${promoGroups[2].attritionRate.toFixed(1)}% attrition vs ${promoGroups[0].attritionRate.toFixed(1)}% under 1.5 years.`,
      groups: promoGroups,
    },
  ];

  const factorSummaryRows: FactorSummaryRow[] = [
    {
      factor: 'Overtime Share / Rate',
      leaverMean: `${pct(scopedExitRecords.filter((r) => r.Overtime === 'Yes').length, totalExits).toFixed(1)}% Overtime`,
      retainedMean: `${pct(retainedOrOutsideRecords.filter((r) => r.Overtime === 'Yes').length, retainedOrOutsideRecords.length).toFixed(1)}% Overtime`,
      highRiskSegment: 'Overtime = Yes',
      highRiskRate: otGroups[0].attritionRate,
      comparisonSegment: 'Overtime = No',
      comparisonRate: otGroups[1].attritionRate,
      spreadPctPoints: otGroups[0].attritionRate - otGroups[1].attritionRate,
    },
    {
      factor: 'Job Satisfaction (1–5)',
      leaverMean: mean(scopedExitRecords.map((r) => r.Job_Satisfaction)).toFixed(2),
      retainedMean: mean(retainedOrOutsideRecords.map((r) => r.Job_Satisfaction)).toFixed(2),
      highRiskSegment: 'Low (1–2)',
      highRiskRate: satGroups[0].attritionRate,
      comparisonSegment: 'High (4–5)',
      comparisonRate: satGroups[2].attritionRate,
      spreadPctPoints: satGroups[0].attritionRate - satGroups[2].attritionRate,
    },
    {
      factor: 'Manager Rating (1–5)',
      leaverMean: mean(scopedExitRecords.map((r) => r.Manager_Rating)).toFixed(2),
      retainedMean: mean(retainedOrOutsideRecords.map((r) => r.Manager_Rating)).toFixed(2),
      highRiskSegment: 'Low (1–2)',
      highRiskRate: mgrGroups[0].attritionRate,
      comparisonSegment: 'High (4–5)',
      comparisonRate: mgrGroups[2].attritionRate,
      spreadPctPoints: mgrGroups[0].attritionRate - mgrGroups[2].attritionRate,
    },
    {
      factor: 'Work-Life Balance (1–5)',
      leaverMean: mean(scopedExitRecords.map((r) => r.Work_Life_Balance)).toFixed(2),
      retainedMean: mean(retainedOrOutsideRecords.map((r) => r.Work_Life_Balance)).toFixed(2),
      highRiskSegment: 'Strained (1–2)',
      highRiskRate: wlbGroups[0].attritionRate,
      comparisonSegment: 'Strong (4–5)',
      comparisonRate: wlbGroups[2].attritionRate,
      spreadPctPoints: wlbGroups[0].attritionRate - wlbGroups[2].attritionRate,
    },
    {
      factor: 'Annual CTC (₹ Lakh)',
      leaverMean: `₹${mean(scopedExitRecords.map((r) => r.Annual_CTC_Lakh)).toFixed(1)}L`,
      retainedMean: `₹${mean(retainedOrOutsideRecords.map((r) => r.Annual_CTC_Lakh)).toFixed(1)}L`,
      highRiskSegment: '< ₹10L Band',
      highRiskRate: salaryGroups[0].attritionRate,
      comparisonSegment: '≥ ₹32L Band',
      comparisonRate: salaryGroups[3].attritionRate,
      spreadPctPoints: salaryGroups[0].attritionRate - salaryGroups[3].attritionRate,
    },
    {
      factor: 'Years Since Promotion',
      leaverMean: `${mean(scopedExitRecords.map((r) => r.Years_Since_Promotion)).toFixed(2)} yrs`,
      retainedMean: `${mean(retainedOrOutsideRecords.map((r) => r.Years_Since_Promotion)).toFixed(2)} yrs`,
      highRiskSegment: '≥ 3.0 yrs Gap',
      highRiskRate: promoGroups[2].attritionRate,
      comparisonSegment: '< 1.5 yrs Gap',
      comparisonRate: promoGroups[0].attritionRate,
      spreadPctPoints: promoGroups[2].attritionRate - promoGroups[0].attritionRate,
    },
  ];

  // 8. Strong Performers Analysis (Performance_Rating >= 4)
  const strongPop = populationRecords.filter((r) => r.Performance_Rating >= 4);
  const strongExits = strongPop.filter(isScopedExit);
  const strongReasonMap = new Map<string, number>();
  for (const r of strongExits) {
    const key = r.Exit_Reason || 'Unspecified';
    strongReasonMap.set(key, (strongReasonMap.get(key) || 0) + 1);
  }
  const strongTopReasons = Array.from(strongReasonMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      sharePct: pct(count, strongExits.length),
    }))
    .sort((a, b) => b.count - a.count);

  const strongPerformers: StrongPerformerAnalysis = {
    totalStrongPerformers: strongPop.length,
    strongPerformerExits: strongExits.length,
    strongPerformerAttritionRate: pct(strongExits.length, strongPop.length),
    pctOfAllLeavers: pct(strongExits.length, totalExits),
    voluntaryCount: strongExits.filter((r) => r.Exit_Type === 'Voluntary').length,
    involuntaryCount: strongExits.filter((r) => r.Exit_Type === 'Involuntary').length,
    avgTenure: mean(strongExits.map((r) => r.Tenure_Years)),
    avgYearsSincePromotion: mean(strongExits.map((r) => r.Years_Since_Promotion)),
    overtimeSharePct: pct(strongExits.filter((r) => r.Overtime === 'Yes').length, strongExits.length),
    topReasons: strongTopReasons,
    byDepartment: buildBreakdown(strongPop, isScopedExit, (r) => r.Department),
    byJobLevel: buildBreakdown(
      strongPop,
      isScopedExit,
      (r) => r.Job_Level,
      (a, b) => {
        const ia = levelOrder.indexOf(a.label);
        const ib = levelOrder.indexOf(b.label);
        if (ia !== -1 && ib !== -1) return ia - ib;
        return a.label.localeCompare(b.label);
      }
    ),
  };

  // 9. Context -> Insight -> Action Story (100% driven by active filtered metrics)
  const story = buildStoryOutput(
    filters,
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    exitReasons,
    factorSummaryRows,
    strongPerformers
  );

  // 10. Dynamic Answers to the 5 Assignment Questions
  const assignmentAnswers = buildAssignmentAnswers(
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    factorSummaryRows,
    strongPerformers,
    story.actions
  );

  return {
    populationRecords,
    scopedExitRecords,
    tableRecords,
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    byWorkMode,
    byPerformance,
    exitReasons,
    monthlyTrend,
    factorComparisons,
    factorSummaryRows,
    strongPerformers,
    story,
    assignmentAnswers,
  };
}

function buildStoryOutput(
  filters: FilterState,
  kpis: KpiMetrics,
  byDept: CategoryBreakdown[],
  byLevel: CategoryBreakdown[],
  byLocation: CategoryBreakdown[],
  exitReasons: { reason: string; count: number; sharePct: number }[],
  factors: FactorSummaryRow[],
  strong: StrongPerformerAnalysis
): StoryOutput {
  const scopeParts: string[] = [];
  if (filters.department !== 'All') scopeParts.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') scopeParts.push(`Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') scopeParts.push(`Location: ${filters.location}`);
  if (filters.workMode !== 'All') scopeParts.push(`Work Mode: ${filters.workMode}`);
  if (filters.overtime !== 'All') scopeParts.push(`Overtime: ${filters.overtime}`);
  if (filters.performanceRating !== 'All') scopeParts.push(`Performance Rating: ${filters.performanceRating}`);
  if (filters.attritionType !== 'All') scopeParts.push(`Exit Type: ${filters.attritionType}`);
  const scopeLabel = scopeParts.length > 0 ? scopeParts.join(' · ') : 'Full Enterprise Workforce (Unfiltered)';

  const windowLabel =
    filters.dateFrom && filters.dateTo
      ? `${filters.dateFrom} to ${filters.dateTo}`
      : '1 April 2025 to 31 March 2026';

  const contextParagraph =
    kpis.totalHeadcount === 0
      ? `No employee records match the current filter criteria (${scopeLabel}). Reset or broaden filters to restore analytical visibility.`
      : `This briefing evaluates ${kpis.totalHeadcount.toLocaleString()} employees across the ${windowLabel} observation window under the active scope (${scopeLabel}). Over this period, ${kpis.totalExits.toLocaleString()} employees exited the organization, yielding an overall attrition rate of ${kpis.overallAttritionRate.toFixed(2)}%. Voluntary departures account for ${kpis.voluntaryExits.toLocaleString()} exits (${kpis.voluntaryShareOfExits.toFixed(1)}% of all separations), while involuntary separations represent ${kpis.involuntaryExits.toLocaleString()} exits (${(100 - kpis.voluntaryShareOfExits).toFixed(1)}%). Exited staff averaged ${kpis.avgTenureLeavers.toFixed(2)} years of tenure.`;

  const topDept = byDept[0];
  const secondDept = byDept[1];
  const topLevel = byLevel.slice().sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const topLoc = byLocation[0];
  const otRow = factors[0];
  const satRow = factors[1];
  const mgrRow = factors[2];
  const promoRow = factors[5];
  const topReason = exitReasons[0];
  const secondReason = exitReasons[1];

  const insightBullets: string[] = [];

  if (kpis.totalExits > 0) {
    if (topDept) {
      insightBullets.push(
        `Department Concentration: ${topDept.label} leads attrition at ${topDept.attritionRate.toFixed(1)}% (${topDept.exits} exits of ${topDept.headcount})${secondDept ? `, followed by ${secondDept.label} at ${secondDept.attritionRate.toFixed(1)}% (${secondDept.exits} of ${secondDept.headcount})` : ''}.`
      );
    }
    if (topLevel) {
      insightBullets.push(
        `Grade & Location Exposure: Job level ${topLevel.label} shows the highest separation rate at ${topLevel.attritionRate.toFixed(1)}% (${topLevel.exits}/${topLevel.headcount}), while ${topLoc ? `${topLoc.label} records the highest hub attrition at ${topLoc.attritionRate.toFixed(1)}%` : 'location rates remain distributed'}.`
      );
    }
    insightBullets.push(
      `Voluntary Dominance: ${kpis.voluntaryShareOfExits.toFixed(1)}% of exits (${kpis.voluntaryExits} of ${kpis.totalExits}) are employee-initiated voluntary departures, indicating preventable retention leakage rather than restructuring.`
    );
    if (otRow && filters.overtime === 'All') {
      insightBullets.push(
        `Overtime Association: Staff logging overtime exhibit ${otRow.highRiskRate.toFixed(1)}% attrition versus ${otRow.comparisonRate.toFixed(1)}% among non-overtime peers (+${otRow.spreadPctPoints.toFixed(1)} pp gap); ${otRow.leaverMean} of leavers worked overtime.`
      );
    }
    if (satRow && mgrRow) {
      insightBullets.push(
        `Workplace Climate Signals: Leavers averaged ${satRow.leaverMean}/5 in job satisfaction (vs ${satRow.retainedMean}/5 retained) and ${mgrRow.leaverMean}/5 in manager rating (vs ${mgrRow.retainedMean}/5 retained). Low satisfaction (1–2) carries ${satRow.highRiskRate.toFixed(1)}% attrition.`
      );
    }
    if (strong.strongPerformerExits > 0) {
      const strongTopReasonText = strong.topReasons[0]
        ? `${strong.topReasons[0].reason} (${strong.topReasons[0].sharePct.toFixed(1)}%)`
        : 'career and pay factors';
      insightBullets.push(
        `Strong Performer Leakage: ${strong.strongPerformerExits} high performers (Rating 4 or 5) exited—representing ${strong.pctOfAllLeavers.toFixed(1)}% of all leavers and ${strong.strongPerformerAttritionRate.toFixed(1)}% attrition within the top-rated cohort, led by ${strongTopReasonText}.`
      );
    }
    if (topReason) {
      insightBullets.push(
        `Primary Exit Drivers: "${topReason.reason}" is the most cited exit theme (${topReason.count} exits, ${topReason.sharePct.toFixed(1)}%)${secondReason ? `, ahead of "${secondReason.reason}" (${secondReason.count} exits, ${secondReason.sharePct.toFixed(1)}%)` : ''}.`
      );
    }
  } else {
    insightBullets.push('No exits were recorded within the current filter selection.');
  }

  // Dynamically rank & justify 3 HR Recommendations from the filtered dataset
  const candidates: { score: number; action: RecommendedAction }[] = [];

  if (topDept && kpis.totalExits > 0) {
    candidates.push({
      score: topDept.attritionRate + (topLevel ? topLevel.attritionRate * 0.25 : 0),
      action: {
        priority: 1,
        title: `Targeted Retention & Onboarding Stabilization in ${topDept.label}${topLevel ? ` (${topLevel.label})` : ''}`,
        whatToDo: `Launch structured 30-60-90 day stay interviews, peer buddy mentoring, and quarterly compensation benchmarking for ${topDept.label} teams—prioritizing early-tenure (${kpis.avgTenureLeavers.toFixed(1)} yr average exit window) and ${topLevel ? topLevel.label : 'frontline'} cohorts.`,
        whyItMatters: `Concentration of voluntary exits in ${topDept.label} drives significant replacement hiring costs, ramp-up delays, and client delivery strain.`,
        supportingFinding: `${topDept.label} attrition stands at ${topDept.attritionRate.toFixed(1)}% (${topDept.exits} of ${topDept.headcount}), with ${topLevel ? `${topLevel.label} at ${topLevel.attritionRate.toFixed(1)}% and ` : ''}${kpis.voluntaryShareOfExits.toFixed(1)}% voluntary share.`,
        measurableKpi: `Reduce ${topDept.label} voluntary attrition rate by 4–6 percentage points and improve 12-month retention rate above 82%.`,
        monitoringFrequency: 'Monthly HR leadership dashboard review & bi-weekly stay-interview pulse.',
      },
    });
  }

  if (otRow && kpis.totalExits > 0) {
    candidates.push({
      score: otRow.spreadPctPoints + 15,
      action: {
        priority: 2,
        title: 'Workload Rebalancing & Overtime Governance',
        whatToDo: `Institute overtime threshold alerts, dynamic shift/capacity redistribution, and mandatory recovery comp-off policies across high-overtime teams without penalizing individual employees.`,
        whyItMatters: `Sustained overtime strongly coincides with lower work-life balance and elevated voluntary turnover intent.`,
        supportingFinding: `Employees logging overtime show ${otRow.highRiskRate.toFixed(1)}% attrition vs ${otRow.comparisonRate.toFixed(1)}% for non-overtime staff (+${otRow.spreadPctPoints.toFixed(1)} pp spread; ${otRow.leaverMean} among leavers).`,
        measurableKpi: `Track overtime-related attrition rate, % of workforce logging sustained overtime, and pulse Work-Life Balance score.`,
        monitoringFrequency: 'Bi-weekly capacity audit & monthly overtime-attrition correlation check.',
      },
    });
  }

  if (strong.strongPerformerExits > 0 || (promoRow && promoRow.spreadPctPoints > 0)) {
    const compLead =
      strong.topReasons.find((r) => r.reason.toLowerCase().includes('comp')) || strong.topReasons[0];
    candidates.push({
      score: Math.max(strong.pctOfAllLeavers, promoRow ? promoRow.spreadPctPoints + 10 : 20),
      action: {
        priority: 3,
        title: 'Strong Performer Career Mobility, Pay Equity & Manager Coaching',
        whatToDo: `Establish transparent 18–24 month career progression pathways, mid-cycle market pay calibration for Rating 4–5 talent, and structured people-manager coaching for teams scoring low on upward feedback.`,
        whyItMatters: `Losing high-performing employees erodes institutional capability, mentorship capacity, and team productivity.`,
        supportingFinding: `${strong.strongPerformerExits} Rating 4–5 employees left (${strong.pctOfAllLeavers.toFixed(1)}% of all leavers, avg ${strong.avgYearsSincePromotion.toFixed(1)} yrs since promotion${compLead ? `, top exit reason: ${compLead.reason}` : ''}); ≥3-yr promotion gap shows ${promoRow.highRiskRate.toFixed(1)}% attrition.`,
        measurableKpi: `Internal promotion rate for Rating 4–5 staff, strong-performer retention rate, and average Manager Rating & Job Satisfaction scores.`,
        monitoringFrequency: 'Quarterly talent calibration & semi-annual manager effectiveness survey.',
      },
    });
  }

  // Fallback if filtered to zero exits
  if (candidates.length === 0) {
    candidates.push(
      {
        priority: 1,
        score: 3,
        action: {
          priority: 1,
          title: 'Maintain Preventive Stay Interviews',
          whatToDo: 'Continue quarterly pulse checks and role-clarity check-ins across retained cohorts.',
          whyItMatters: 'Zero exits in the active slice provides an opportunity to benchmark best practices.',
          supportingFinding: `${kpis.totalHeadcount} employees in scope with 0 recorded exits.`,
          measurableKpi: 'Pulse Job Satisfaction ≥ 4.0 and retention rate ≥ 95%.',
          monitoringFrequency: 'Quarterly.',
        },
      } as never
    );
  }

  const orderedActions = candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item, idx) => ({
      ...item.action,
      priority: idx + 1,
    }));

  const insightHeadline =
    kpis.totalExits === 0
      ? 'No departures recorded in the active selection.'
      : `Attrition (${kpis.overallAttritionRate.toFixed(2)}%) is predominantly voluntary (${kpis.voluntaryShareOfExits.toFixed(1)}%), concentrated in ${topDept?.label || 'frontline teams'}${topLevel ? ` (${topLevel.label})` : ''} and strongly associated with overtime and satisfaction gaps.`;

  return {
    contextParagraph,
    contextBullets: [
      `Observation Scope: ${windowLabel} · ${scopeLabel}`,
      `Workforce Base: ${kpis.totalHeadcount.toLocaleString()} employees (${kpis.activeEmployees.toLocaleString()} active, ${kpis.totalExits.toLocaleString()} exited)`,
      `Separation Split: ${kpis.voluntaryExits.toLocaleString()} Voluntary (${kpis.voluntaryShareOfExits.toFixed(1)}%) vs ${kpis.involuntaryExits.toLocaleString()} Involuntary (${(100 - kpis.voluntaryShareOfExits).toFixed(1)}%)`,
    ],
    insightHeadline,
    insightBullets,
    actions: orderedActions,
    methodologyNote:
      'Analytical Guardrail: All findings reflect statistical associations in the selected dataset and do not establish direct causation. Demographic attributes (Gender, Age) are excluded from individual performance judgment or targeted action.',
  };
}

function buildAssignmentAnswers(
  kpis: KpiMetrics,
  byDept: CategoryBreakdown[],
  byLevel: CategoryBreakdown[],
  byLocation: CategoryBreakdown[],
  factors: FactorSummaryRow[],
  strong: StrongPerformerAnalysis,
  actions: RecommendedAction[]
): AssignmentQuestionAnswer[] {
  const topDept = byDept[0];
  const topLevel = byLevel.slice().sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const topLoc = byLocation[0];
  const otRow = factors[0];
  const satRow = factors[1];
  const mgrRow = factors[2];
  const payRow = factors[4];
  const promoRow = factors[5];

  return [
    {
      id: 'q1',
      questionNumber: 1,
      question: 'What is the overall attrition rate, and how much of it is voluntary?',
      headlineAnswer: `${kpis.overallAttritionRate.toFixed(2)}% overall attrition (${kpis.totalExits} of ${kpis.totalHeadcount} employees), with ${kpis.voluntaryShareOfExits.toFixed(1)}% voluntary.`,
      supportingMetrics: [
        { label: 'Total Headcount', value: kpis.totalHeadcount.toLocaleString() },
        { label: 'Total Exits', value: kpis.totalExits.toLocaleString() },
        { label: 'Voluntary Exits', value: `${kpis.voluntaryExits} (${kpis.voluntaryShareOfExits.toFixed(1)}%)` },
        { label: 'Involuntary Exits', value: `${kpis.involuntaryExits} (${(100 - kpis.voluntaryShareOfExits).toFixed(1)}%)` },
      ],
      narrative: `Out of ${kpis.totalHeadcount.toLocaleString()} employees in the current selection, ${kpis.totalExits.toLocaleString()} left the company, producing an overall attrition rate of ${kpis.overallAttritionRate.toFixed(2)}%. Voluntary resignations account for ${kpis.voluntaryExits.toLocaleString()} exits (${kpis.voluntaryShareOfExits.toFixed(1)}% of all separations, or ${((kpis.voluntaryExits / Math.max(1, kpis.totalHeadcount)) * 100).toFixed(2)}% of total headcount), compared with ${kpis.involuntaryExits.toLocaleString()} involuntary separations. Because nearly nine in ten exits are voluntary, retention levers rather than workforce reductions are the primary management challenge.`,
    },
    {
      id: 'q2',
      questionNumber: 2,
      question: 'Which departments, job levels and locations have the highest attrition rates?',
      headlineAnswer: `${topDept?.label || 'N/A'} (${topDept?.attritionRate.toFixed(1) || '0'}%), Level ${topLevel?.label || 'N/A'} (${topLevel?.attritionRate.toFixed(1) || '0'}%), and ${topLoc?.label || 'N/A'} (${topLoc?.attritionRate.toFixed(1) || '0'}%) lead attrition.`,
      supportingMetrics: [
        { label: 'Top Department', value: topDept ? `${topDept.label} · ${topDept.attritionRate.toFixed(1)}%` : 'N/A' },
        { label: 'Runner-Up Dept', value: byDept[1] ? `${byDept[1].label} · ${byDept[1].attritionRate.toFixed(1)}%` : 'N/A' },
        { label: 'Top Job Level', value: topLevel ? `${topLevel.label} · ${topLevel.attritionRate.toFixed(1)}%` : 'N/A' },
        { label: 'Top Location', value: topLoc ? `${topLoc.label} · ${topLoc.attritionRate.toFixed(1)}%` : 'N/A' },
      ],
      narrative: `Across business units, ${byDept.slice(0, 3).map((d) => `${d.label} (${d.attritionRate.toFixed(1)}%, ${d.exits}/${d.headcount})`).join(', ')} record the highest turnover rates. By corporate grade, attrition tapers clearly with seniority—peaking at ${topLevel ? `${topLevel.label} (${topLevel.attritionRate.toFixed(1)}%)` : 'entry tiers'}. Geographically, ${byLocation.slice(0, 3).map((l) => `${l.label} (${l.attritionRate.toFixed(1)}%)`).join(', ')} experience the highest location-level exit rates.`,
    },
    {
      id: 'q3',
      questionNumber: 3,
      question: 'How are overtime, satisfaction, manager rating, pay, tenure and promotion gap associated with attrition?',
      headlineAnswer: `Overtime (+${otRow?.spreadPctPoints.toFixed(1) || '0'} pp), low satisfaction (+${satRow?.spreadPctPoints.toFixed(1) || '0'} pp), and weak manager ratings (+${mgrRow?.spreadPctPoints.toFixed(1) || '0'} pp) show the sharpest attrition gaps.`,
      supportingMetrics: [
        { label: 'Overtime Yes vs No', value: `${otRow.highRiskRate.toFixed(1)}% vs ${otRow.comparisonRate.toFixed(1)}%` },
        { label: 'Low vs High Sat.', value: `${satRow.highRiskRate.toFixed(1)}% vs ${satRow.comparisonRate.toFixed(1)}%` },
        { label: 'Avg Leaver Tenure', value: `${kpis.avgTenureLeavers.toFixed(2)} yrs (vs ${kpis.avgTenureActive.toFixed(2)} active)` },
        { label: '≥3 yr Promo Gap', value: `${promoRow.highRiskRate.toFixed(1)}% vs ${promoRow.comparisonRate.toFixed(1)}%` },
      ],
      narrative: `In the observed data, overtime staff exit at ${otRow.highRiskRate.toFixed(1)}% versus ${otRow.comparisonRate.toFixed(1)}% for non-overtime staff. Employees reporting low job satisfaction (1–2) leave at ${satRow.highRiskRate.toFixed(1)}% compared to ${satRow.comparisonRate.toFixed(1)}% for satisfied peers (4–5), and low manager ratings (1–2) show ${mgrRow.highRiskRate.toFixed(1)}% attrition vs ${mgrRow.comparisonRate.toFixed(1)}% for 4–5 ratings. Compensation (< ₹10L at ${payRow.highRiskRate.toFixed(1)}% vs ≥ ₹32L at ${payRow.comparisonRate.toFixed(1)}%), shorter tenure (leaver mean ${kpis.avgTenureLeavers.toFixed(2)} yrs vs ${kpis.avgTenureActive.toFixed(2)} yrs retained), and promotion delays ≥ 3 years (${promoRow.highRiskRate.toFixed(1)}%) also align with elevated turnover. These patterns represent statistical associations and do not prove direct causation.`,
    },
    {
      id: 'q4',
      questionNumber: 4,
      question: 'Are strong performers (performance rating 4 or 5) leaving, and why?',
      headlineAnswer: `Yes — ${strong.strongPerformerExits} strong performers (Rating 4–5) exited, representing ${strong.pctOfAllLeavers.toFixed(1)}% of all leavers (${strong.strongPerformerAttritionRate.toFixed(1)}% of the cohort).`,
      supportingMetrics: [
        { label: 'Rating 4–5 Leavers', value: `${strong.strongPerformerExits} of ${strong.totalStrongPerformers}` },
        { label: 'Share of All Exits', value: `${strong.pctOfAllLeavers.toFixed(1)}%` },
        { label: 'Voluntary Count', value: `${strong.voluntaryCount} Voluntary` },
        { label: 'Top Exit Reason', value: strong.topReasons[0]?.reason || 'N/A' },
      ],
      narrative: `A total of ${strong.strongPerformerExits} employees rated 4 or 5 left during the period (${strong.strongPerformerAttritionRate.toFixed(1)}% of ${strong.totalStrongPerformers} strong performers, accounting for ${strong.pctOfAllLeavers.toFixed(1)}% of total exits). ${strong.voluntaryCount} of these departures were voluntary. Their top recorded exit reasons are ${strong.topReasons.slice(0, 3).map((r) => `${r.reason} (${r.count}, ${r.sharePct.toFixed(1)}%)`).join(', ')}. Elevated exits among strong performers are concentrated in ${strong.byDepartment.slice(0, 2).map((d) => `${d.label} (${d.attritionRate.toFixed(1)}%)`).join(' and ')}, with an average promotion gap of ${strong.avgYearsSincePromotion.toFixed(2)} years.`,
    },
    {
      id: 'q5',
      questionNumber: 5,
      question: 'What three actions should HR take first, and how should success be measured?',
      headlineAnswer: actions.map((a) => `${a.priority}. ${a.title}`).join(' · '),
      supportingMetrics: actions.map((a) => ({
        label: `Priority ${a.priority} KPI`,
        value: a.measurableKpi.split(',')[0],
      })),
      narrative: actions
        .map(
          (a) =>
            `Priority ${a.priority} — ${a.title}: ${a.whatToDo} Measure success via ${a.measurableKpi} (${a.monitoringFrequency}).`
        )
        .join(' '),
    },
  ];
}
