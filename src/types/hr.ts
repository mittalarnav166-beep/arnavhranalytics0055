export type YesNo = 'Yes' | 'No';
export type ExitType = 'Voluntary' | 'Involuntary' | '';

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: YesNo;
  Job_Satisfaction: number; // 1 - 5
  Work_Life_Balance: number; // 1 - 5
  Manager_Rating: number; // 1 - 5
  Performance_Rating: number; // 1 - 5
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: YesNo;
  Exit_Date: string; // YYYY-MM-DD or ''
  Exit_Type: ExitType;
  Exit_Reason: string;
}

export interface DataDictionaryEntry {
  Column_Name: string;
  Data_Type: string;
  Allowed_Values_Or_Range: string;
  Description: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  workMode: string;
  overtime: string;
  attritionType: 'All' | 'Voluntary' | 'Involuntary';
  performanceRating: string;
  dateFrom: string;
  dateTo: string;
}

export interface KpiMetrics {
  totalHeadcount: number;
  activeEmployees: number;
  totalExits: number;
  overallAttritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  voluntaryShareOfExits: number;
  avgTenureLeavers: number;
  avgTenureActive: number;
  avgCtcLeavers: number;
  avgCtcActive: number;
}

export interface CategoryBreakdown {
  label: string;
  headcount: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number;
  voluntaryRate: number;
  avgTenureLeavers: number;
}

export interface MonthlyTrendPoint {
  monthKey: string; // YYYY-MM
  monthLabel: string; // Apr 2025
  totalExits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  cumulativeExits: number;
  monthlyAttritionRate: number;
}

export interface FactorGroupPoint {
  group: string;
  headcount: number;
  exits: number;
  attritionRate: number;
}

export interface FactorComparison {
  factorKey:
    | 'overtime'
    | 'jobSatisfaction'
    | 'managerRating'
    | 'workLifeBalance'
    | 'salaryBand'
    | 'promotionGap';
  factorTitle: string;
  summaryText: string;
  groups: FactorGroupPoint[];
}

export interface FactorSummaryRow {
  factor: string;
  leaverMean: string;
  retainedMean: string;
  highRiskSegment: string;
  highRiskRate: number;
  comparisonSegment: string;
  comparisonRate: number;
  spreadPctPoints: number;
}

export interface StrongPerformerAnalysis {
  totalStrongPerformers: number;
  strongPerformerExits: number;
  strongPerformerAttritionRate: number;
  pctOfAllLeavers: number;
  voluntaryCount: number;
  involuntaryCount: number;
  avgTenure: number;
  avgYearsSincePromotion: number;
  overtimeSharePct: number;
  topReasons: { reason: string; count: number; sharePct: number }[];
  byDepartment: CategoryBreakdown[];
  byJobLevel: CategoryBreakdown[];
}

export interface RecommendedAction {
  priority: number;
  title: string;
  whatToDo: string;
  whyItMatters: string;
  supportingFinding: string;
  measurableKpi: string;
  monitoringFrequency: string;
}

export interface StoryOutput {
  contextParagraph: string;
  contextBullets: string[];
  insightHeadline: string;
  insightBullets: string[];
  actions: RecommendedAction[];
  methodologyNote: string;
}

export interface AssignmentQuestionAnswer {
  id: string;
  questionNumber: number;
  question: string;
  headlineAnswer: string;
  supportingMetrics: { label: string; value: string }[];
  narrative: string;
}

export interface DatasetInfo {
  sourceName: string;
  isBuiltIn: boolean;
  totalRows: number;
  dateMin: string;
  dateMax: string;
  dictionary: DataDictionaryEntry[];
  notes: string[];
}
