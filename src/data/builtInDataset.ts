import { DataDictionaryEntry, EmployeeRecord, ExitType, YesNo } from '../types/hr';

export const REQUIRED_COLUMNS: (keyof EmployeeRecord)[] = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
];

export const DEFAULT_DATA_DICTIONARY: DataDictionaryEntry[] = [
  {
    Column_Name: 'Employee_ID',
    Data_Type: 'String',
    Allowed_Values_Or_Range: 'EMP0001 – EMP1200',
    Description: 'Unique corporate identifier for each synthetic employee record.',
  },
  {
    Column_Name: 'Department',
    Data_Type: 'Category',
    Allowed_Values_Or_Range:
      'Sales, Customer Support, Operations, Engineering, Product, Finance, Human Resources',
    Description: 'Primary business unit or functional division.',
  },
  {
    Column_Name: 'Job_Level',
    Data_Type: 'Category',
    Allowed_Values_Or_Range: 'L1, L2, L3, L4',
    Description: 'Corporate grade hierarchy from entry-level (L1) to senior leadership (L4).',
  },
  {
    Column_Name: 'Location',
    Data_Type: 'Category',
    Allowed_Values_Or_Range: 'Bengaluru, Gurugram, Mumbai, Hyderabad, Pune, Chennai',
    Description: 'Primary India office hub assigned to the employee.',
  },
  {
    Column_Name: 'Gender',
    Data_Type: 'Category',
    Allowed_Values_Or_Range: 'Female, Male, Non-Binary',
    Description: 'Recorded demographic field (excluded from individual performance evaluation).',
  },
  {
    Column_Name: 'Age',
    Data_Type: 'Integer',
    Allowed_Values_Or_Range: '22 – 58 years',
    Description: 'Employee age during the FY 2025–26 observation window.',
  },
  {
    Column_Name: 'Tenure_Years',
    Data_Type: 'Decimal',
    Allowed_Values_Or_Range: '0.2 – 15.0 years',
    Description: 'Completed years of service at exit or end of observation window.',
  },
  {
    Column_Name: 'Annual_CTC_Lakh',
    Data_Type: 'Decimal',
    Allowed_Values_Or_Range: '4.5 – 58.0 INR Lakh',
    Description: 'Total annual Cost-to-Company compensation in INR Lakhs.',
  },
  {
    Column_Name: 'Work_Mode',
    Data_Type: 'Category',
    Allowed_Values_Or_Range: 'Onsite, Hybrid, Remote',
    Description: 'Assigned workplace attendance arrangement.',
  },
  {
    Column_Name: 'Commute_Minutes',
    Data_Type: 'Integer',
    Allowed_Values_Or_Range: '0 – 95 minutes',
    Description: 'Average one-way commute duration (0 for Remote staff).',
  },
  {
    Column_Name: 'Overtime',
    Data_Type: 'Binary',
    Allowed_Values_Or_Range: 'Yes, No',
    Description: 'Indicates sustained overtime workload logged during the review period.',
  },
  {
    Column_Name: 'Job_Satisfaction',
    Data_Type: 'Ordinal (1–5)',
    Allowed_Values_Or_Range: '1 (Very Low) to 5 (Very High)',
    Description: 'Latest pulse survey score reflecting overall role satisfaction.',
  },
  {
    Column_Name: 'Work_Life_Balance',
    Data_Type: 'Ordinal (1–5)',
    Allowed_Values_Or_Range: '1 (Poor) to 5 (Excellent)',
    Description: 'Self-reported balance between work demands and personal time.',
  },
  {
    Column_Name: 'Manager_Rating',
    Data_Type: 'Ordinal (1–5)',
    Allowed_Values_Or_Range: '1 (Needs Support) to 5 (Exemplary)',
    Description: 'Upward feedback rating given by the employee on manager effectiveness.',
  },
  {
    Column_Name: 'Performance_Rating',
    Data_Type: 'Ordinal (1–5)',
    Allowed_Values_Or_Range: '1 (Underperforming) to 5 (Exceptional)',
    Description: 'Annual appraisal score; 4 and 5 denote strong performers.',
  },
  {
    Column_Name: 'Years_Since_Promotion',
    Data_Type: 'Decimal',
    Allowed_Values_Or_Range: '0.0 – 7.0 years',
    Description: 'Elapsed time since last grade promotion or role progression.',
  },
  {
    Column_Name: 'Training_Hours',
    Data_Type: 'Integer',
    Allowed_Values_Or_Range: '4 – 80 hours',
    Description: 'Structured learning and upskilling hours completed over 12 months.',
  },
  {
    Column_Name: 'Attrition',
    Data_Type: 'Binary',
    Allowed_Values_Or_Range: 'Yes, No',
    Description: 'Whether the employee exited between 1 April 2025 and 31 March 2026.',
  },
  {
    Column_Name: 'Exit_Date',
    Data_Type: 'Date (ISO)',
    Allowed_Values_Or_Range: '2025-04-01 to 2026-03-31 (blank if Active)',
    Description: 'Official separation date for exited employees.',
  },
  {
    Column_Name: 'Exit_Type',
    Data_Type: 'Category',
    Allowed_Values_Or_Range: 'Voluntary, Involuntary (blank if Active)',
    Description: 'Classification of separation as employee-initiated or company-initiated.',
  },
  {
    Column_Name: 'Exit_Reason',
    Data_Type: 'Category',
    Allowed_Values_Or_Range: 'Recorded exit reason (blank if Active)',
    Description: 'Primary theme captured during exit interview or HR separation record.',
  },
];

export const DEFAULT_DATASET_NOTES: string[] = [
  'Observation Period: 1 April 2025 to 31 March 2026 (FY 2025–26, 12 full months).',
  'Sample Size: 1,200 synthetic employee records across 7 departments, 4 job levels (L1–L4), and 6 Indian office locations.',
  'Attrition Formula: (Exited Employees in Selection / Total Workforce Headcount in Selection) × 100. Retained employees remain in the denominator when filtering by Exit Type or Exit Date range.',
  'Analytical Guardrail: Observed statistical associations (such as overtime, satisfaction, or manager rating gaps) indicate correlation patterns for management inquiry and do not prove direct causation.',
  'Ethical HR Standard: Demographic attributes (Gender, Age) are retained for aggregate workforce equity oversight only and are never used to score, judge, or target individual employees.',
];

// Deterministic Mulberry32 PRNG for reproducible 1,200-record dataset
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T>(rng: () => number, items: { value: T; weight: number }[]): T {
  const total = items.reduce((acc, item) => acc + item.weight, 0);
  let roll = rng() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function generateBuiltInDataset(): EmployeeRecord[] {
  const rng = createRng(20250401);
  const totalCount = 1200;
  const targetExits = 317;
  const targetVoluntary = 278;
  const targetInvoluntary = 39; // 278 + 39 = 317
  const targetLeaverTenureAvg = 3.22;

  const departments = [
    { value: 'Sales', weight: 24 },
    { value: 'Engineering', weight: 23 },
    { value: 'Operations', weight: 18 },
    { value: 'Customer Support', weight: 14 },
    { value: 'Product', weight: 8 },
    { value: 'Finance', weight: 7 },
    { value: 'Human Resources', weight: 6 },
  ];

  const jobLevels = [
    { value: 'L1', weight: 34 },
    { value: 'L2', weight: 33 },
    { value: 'L3', weight: 22 },
    { value: 'L4', weight: 11 },
  ];

  const locations = [
    { value: 'Bengaluru', weight: 28 },
    { value: 'Gurugram', weight: 22 },
    { value: 'Mumbai', weight: 18 },
    { value: 'Hyderabad', weight: 14 },
    { value: 'Pune', weight: 10 },
    { value: 'Chennai', weight: 8 },
  ];

  const workModes = [
    { value: 'Hybrid', weight: 48 },
    { value: 'Onsite', weight: 36 },
    { value: 'Remote', weight: 16 },
  ];

  const genders = [
    { value: 'Male', weight: 56 },
    { value: 'Female', weight: 42 },
    { value: 'Non-Binary', weight: 2 },
  ];

  // Risk multipliers per attribute to create authentic, multi-factor HR patterns
  const deptRisk: Record<string, number> = {
    Sales: 1.48,
    'Customer Support': 1.38,
    Operations: 1.08,
    Engineering: 0.88,
    Product: 0.76,
    Finance: 0.62,
    'Human Resources': 0.54,
  };

  const levelRisk: Record<string, number> = {
    L1: 1.42,
    L2: 1.12,
    L3: 0.74,
    L4: 0.45,
  };

  const locRisk: Record<string, number> = {
    Gurugram: 1.24,
    Mumbai: 1.12,
    Bengaluru: 0.98,
    Hyderabad: 0.92,
    Pune: 0.84,
    Chennai: 0.78,
  };

  const modeRisk: Record<string, number> = {
    Onsite: 1.18,
    Hybrid: 0.96,
    Remote: 0.78,
  };

  interface DraftEmployee {
    id: string;
    dept: string;
    level: string;
    loc: string;
    gender: string;
    age: number;
    tenure: number;
    ctc: number;
    workMode: string;
    commute: number;
    overtime: YesNo;
    jobSat: number;
    wlb: number;
    mgrRating: number;
    perfRating: number;
    promoGap: number;
    trainingHours: number;
    riskScore: number;
  }

  const drafts: DraftEmployee[] = [];

  for (let i = 1; i <= totalCount; i++) {
    const id = `EMP${String(i).padStart(4, '0')}`;
    const dept = pickWeighted(rng, departments);
    const level = pickWeighted(rng, jobLevels);
    const loc = pickWeighted(rng, locations);
    const gender = pickWeighted(rng, genders);
    const workMode = pickWeighted(rng, workModes);

    const baseAge =
      level === 'L1'
        ? 22 + Math.floor(rng() * 6)
        : level === 'L2'
          ? 26 + Math.floor(rng() * 8)
          : level === 'L3'
            ? 31 + Math.floor(rng() * 10)
            : 37 + Math.floor(rng() * 16);
    const age = clamp(baseAge, 22, 58);

    const baseTenure =
      level === 'L1'
        ? 0.4 + rng() * 3.8
        : level === 'L2'
          ? 1.1 + rng() * 5.8
          : level === 'L3'
            ? 2.2 + rng() * 8.2
            : 3.5 + rng() * 10.5;
    const tenure = round2(clamp(baseTenure, 0.2, 15.0));

    const ctcRange =
      level === 'L1'
        ? [4.6, 9.4]
        : level === 'L2'
          ? [9.2, 17.8]
          : level === 'L3'
            ? [18.0, 31.5]
            : [32.0, 56.5];
    const deptPayFactor = dept === 'Engineering' || dept === 'Product' ? 1.12 : dept === 'Customer Support' ? 0.88 : 1.0;
    const ctc = round2(
      (ctcRange[0] + rng() * (ctcRange[1] - ctcRange[0])) * deptPayFactor
    );

    const commute =
      workMode === 'Remote' ? 0 : Math.round(15 + rng() * (loc === 'Bengaluru' || loc === 'Mumbai' ? 75 : 55));

    const overtimeProb =
      dept === 'Sales' || dept === 'Customer Support'
        ? 0.44
        : dept === 'Operations'
          ? 0.36
          : 0.24;
    const overtime: YesNo = rng() < overtimeProb ? 'Yes' : 'No';

    const jobSatBase = overtime === 'Yes' ? 2.65 : 3.55;
    const jobSat = clamp(Math.round(jobSatBase + (rng() - 0.5) * 2.6), 1, 5);

    const wlbBase = overtime === 'Yes' ? 2.35 : 3.6;
    const wlb = clamp(Math.round(wlbBase + (rng() - 0.5) * 2.4), 1, 5);

    const mgrRating = clamp(Math.round(3.35 + (rng() - 0.48) * 2.5), 1, 5);

    const perfRating = pickWeighted(rng, [
      { value: 1, weight: 4 },
      { value: 2, weight: 14 },
      { value: 3, weight: 46 },
      { value: 4, weight: 26 },
      { value: 5, weight: 10 },
    ]);

    const promoGap = round1(
      clamp(
        (tenure > 2 ? 0.8 : 0.2) + rng() * Math.min(tenure, 6.2),
        0,
        7.0
      )
    );

    const trainingHours = Math.round(8 + rng() * 68);

    // Composite propensity score (used strictly to rank realistic likelihood of attrition, then calibrated to exact counts)
    let score =
      deptRisk[dept] *
      levelRisk[level] *
      locRisk[loc] *
      modeRisk[workMode];

    if (overtime === 'Yes') score *= 1.72;
    if (jobSat <= 2) score *= 1.65;
    else if (jobSat === 3) score *= 1.12;
    else if (jobSat >= 4) score *= 0.65;

    if (mgrRating <= 2) score *= 1.48;
    else if (mgrRating >= 4) score *= 0.78;

    if (wlb <= 2) score *= 1.32;
    if (promoGap >= 3.0) score *= 1.38;
    if (perfRating >= 4 && promoGap >= 2.5) score *= 1.24; // Strong performers stagnating
    if (tenure <= 2.5) score *= 1.25;
    if (perfRating === 1) score *= 1.75; // Involuntary risk

    // Add controlled noise so attrition is realistic rather than deterministic
    const noisyScore = score * (0.45 + rng() * 1.15);

    drafts.push({
      id,
      dept,
      level,
      loc,
      gender,
      age,
      tenure,
      ctc,
      workMode,
      commute,
      overtime,
      jobSat,
      wlb,
      mgrRating,
      perfRating,
      promoGap,
      trainingHours,
      riskScore: noisyScore,
    });
  }

  // Sort copy of indices by riskScore descending and pick top 317 as exits
  const rankedIndices = drafts
    .map((d, idx) => ({ idx, riskScore: d.riskScore }))
    .sort((a, b) => b.riskScore - a.riskScore);

  const exitSet = new Set<number>(
    rankedIndices.slice(0, targetExits).map((item) => item.idx)
  );

  // Assign exact 39 Involuntary exits (prioritizing lower performance ratings) & 278 Voluntary exits
  const exitIndices = Array.from(exitSet).sort((a, b) => {
    const perfDiff = drafts[a].perfRating - drafts[b].perfRating;
    if (perfDiff !== 0) return perfDiff;
    return drafts[b].riskScore - drafts[a].riskScore;
  });

  const involuntarySet = new Set<number>(exitIndices.slice(0, targetInvoluntary));

  // Calibrate leaver Tenure_Years so exact mean across 317 leavers === 3.22 years
  // First shift leaver tenures slightly toward early-to-mid career distribution (~3.22 mean)
  const leaverIndices = Array.from(exitSet);
  for (const idx of leaverIndices) {
    // Keep realistic tenure bounded [0.3, 9.5], skewed around 2.8 - 3.6
    drafts[idx].tenure = round2(clamp(drafts[idx].tenure * 0.78 + 0.35, 0.3, 9.5));
  }

  const targetTotalTenure = round2(targetExits * targetLeaverTenureAvg); // 317 * 3.22 = 1020.74
  let currentTotalTenure = round2(
    leaverIndices.reduce((sum, idx) => sum + drafts[idx].tenure, 0)
  );
  let diff = round2(targetTotalTenure - currentTotalTenure);

  // Distribute difference smoothly across leavers without leaving [0.3, 10.5]
  let cursor = 0;
  let guard = 0;
  while (Math.abs(diff) >= 0.01 && guard < 10000) {
    const idx = leaverIndices[cursor % leaverIndices.length];
    const step = diff > 0 ? 0.05 : -0.05;
    const candidate = round2(drafts[idx].tenure + (Math.abs(diff) < 0.05 ? diff : step));
    if (candidate >= 0.3 && candidate <= 10.5) {
      const actualDelta = round2(candidate - drafts[idx].tenure);
      drafts[idx].tenure = candidate;
      diff = round2(diff - actualDelta);
    }
    cursor++;
    guard++;
  }

  // Monthly weights across FY 2025-26 (Apr 2025 – Mar 2026), with slight Q1/Q3 appraisal bumps
  const monthSpecs = [
    { year: 2025, month: 4, days: 30, weight: 9 },
    { year: 2025, month: 5, days: 31, weight: 10 },
    { year: 2025, month: 6, days: 30, weight: 10 },
    { year: 2025, month: 7, days: 31, weight: 8 },
    { year: 2025, month: 8, days: 31, weight: 7 },
    { year: 2025, month: 9, days: 30, weight: 8 },
    { year: 2025, month: 10, days: 31, weight: 9 },
    { year: 2025, month: 11, days: 30, weight: 8 },
    { year: 2025, month: 12, days: 31, weight: 6 },
    { year: 2026, month: 1, days: 31, weight: 8 },
    { year: 2026, month: 2, days: 28, weight: 8 },
    { year: 2026, month: 3, days: 31, weight: 9 },
  ];

  const records: EmployeeRecord[] = drafts.map((d, idx) => {
    const isExit = exitSet.has(idx);
    let exitDate = '';
    let exitType: ExitType = '';
    let exitReason = '';

    if (isExit) {
      const mSpec = pickWeighted(
        rng,
        monthSpecs.map((m) => ({ value: m, weight: m.weight }))
      );
      const day = 1 + Math.floor(rng() * mSpec.days);
      exitDate = `${mSpec.year}-${String(mSpec.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      const isInvoluntary = involuntarySet.has(idx);
      exitType = isInvoluntary ? 'Involuntary' : 'Voluntary';

      if (isInvoluntary) {
        if (d.perfRating <= 2) {
          exitReason = rng() < 0.78 ? 'Performance Separation' : 'Policy Non-Compliance';
        } else {
          exitReason = rng() < 0.72 ? 'Role Redundancy' : 'Policy Non-Compliance';
        }
      } else {
        // Voluntary exit reasons aligned realistically with employee attributes
        const reasonWeights: { value: string; weight: number }[] = [
          {
            value: 'Better Compensation',
            weight: d.perfRating >= 4 ? 32 : 24,
          },
          {
            value: 'Limited Career Growth',
            weight: d.promoGap >= 2.5 ? 30 : 18,
          },
          {
            value: 'Workload & Overtime',
            weight: d.overtime === 'Yes' ? 28 : 8,
          },
          {
            value: 'Manager Relationship',
            weight: d.mgrRating <= 2 ? 26 : 10,
          },
          {
            value: 'Relocation / Personal',
            weight: 10,
          },
          {
            value: 'Higher Studies',
            weight: d.level === 'L1' ? 8 : 3,
          },
        ];
        exitReason = pickWeighted(rng, reasonWeights);
      }
    }

    return {
      Employee_ID: d.id,
      Department: d.dept,
      Job_Level: d.level,
      Location: d.loc,
      Gender: d.gender,
      Age: d.age,
      Tenure_Years: d.tenure,
      Annual_CTC_Lakh: d.ctc,
      Work_Mode: d.workMode,
      Commute_Minutes: d.commute,
      Overtime: d.overtime,
      Job_Satisfaction: d.jobSat,
      Work_Life_Balance: d.wlb,
      Manager_Rating: d.mgrRating,
      Performance_Rating: d.perfRating,
      Years_Since_Promotion: d.promoGap,
      Training_Hours: d.trainingHours,
      Attrition: isExit ? 'Yes' : 'No',
      Exit_Date: exitDate,
      Exit_Type: exitType,
      Exit_Reason: exitReason,
    };
  });

  // Safety check in dev/runtime
  const volCount = records.filter((r) => r.Exit_Type === 'Voluntary').length;
  const invCount = records.filter((r) => r.Exit_Type === 'Involuntary').length;
  if (volCount !== targetVoluntary || invCount !== targetInvoluntary) {
    throw new Error(`Calibration mismatch: vol=${volCount}, inv=${invCount}`);
  }

  return records;
}

export const BUILT_IN_DATASET: EmployeeRecord[] = generateBuiltInDataset();
