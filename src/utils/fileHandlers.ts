import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DataDictionaryEntry,
  DatasetInfo,
  EmployeeRecord,
  ExitType,
  FilterState,
  KpiMetrics,
  StoryOutput,
  StrongPerformerAnalysis,
} from '../types/hr';
import {
  DEFAULT_DATA_DICTIONARY,
  DEFAULT_DATASET_NOTES,
  REQUIRED_COLUMNS,
} from '../data/builtInDataset';
import { FullAnalyticsResult } from './analytics';

export interface ParsedDatasetResult {
  records: EmployeeRecord[];
  dictionary: DataDictionaryEntry[];
  notes: string[];
  warnings: string[];
}

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseExcelDate(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'number') {
    // Excel serial date
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  const str = String(val).trim();
  if (!str) return '';
  // Already ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  const dt = new Date(str);
  if (!Number.isNaN(dt.getTime())) {
    return dt.toISOString().slice(0, 10);
  }
  return '';
}

function toNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.-]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function toYesNo(val: unknown): 'Yes' | 'No' {
  const s = String(val ?? '').trim().toLowerCase();
  if (s === 'yes' || s === 'y' || s === '1' || s === 'true') return 'Yes';
  return 'No';
}

function toExitType(val: unknown, attrition: 'Yes' | 'No'): ExitType {
  if (attrition === 'No') return '';
  const s = String(val ?? '').trim().toLowerCase();
  if (s.startsWith('vol')) return 'Voluntary';
  if (s.startsWith('inv')) return 'Involuntary';
  return 'Voluntary';
}

export async function parseUploadedFile(file: File): Promise<ParsedDatasetResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!['xlsx', 'xls', 'csv'].includes(ext)) {
    throw new Error('Unsupported file format. Please upload a .xlsx or .csv dataset.');
  }

  let workbook: XLSX.WorkBook;
  try {
    if (ext === 'csv') {
      const text = await file.text();
      workbook = XLSX.read(text, { type: 'string' });
    } else {
      const buffer = await file.arrayBuffer();
      workbook = XLSX.read(buffer, { type: 'array' });
    }
  } catch {
    throw new Error('Could not read the uploaded file. Please verify it is a valid Excel or CSV file.');
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('The uploaded workbook contains no sheets.');
  }

  const employeeSheetName =
    workbook.SheetNames.find((n) => normalizeHeader(n) === 'employeedata') ||
    workbook.SheetNames[0];

  const sheet = workbook.Sheets[employeeSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  if (!rawRows || rawRows.length === 0) {
    throw new Error(`Sheet "${employeeSheetName}" is empty. Expected employee records with 21 required columns.`);
  }

  // Map headers flexibly (exact match or normalized)
  const sampleKeys = Object.keys(rawRows[0]);
  const keyLookup = new Map<string, string>();
  for (const k of sampleKeys) {
    keyLookup.set(normalizeHeader(k), k);
  }

  const missingCols: string[] = [];
  const columnMap = new Map<keyof EmployeeRecord, string>();

  for (const reqCol of REQUIRED_COLUMNS) {
    const matched = keyLookup.get(normalizeHeader(reqCol));
    if (!matched) {
      missingCols.push(reqCol);
    } else {
      columnMap.set(reqCol, matched);
    }
  }

  if (missingCols.length > 0) {
    throw new Error(
      `Missing required column(s): ${missingCols.join(', ')}. Please ensure your file follows the HR_Attrition_Dataset schema.`
    );
  }

  const warnings: string[] = [];
  let coercedCount = 0;

  const records: EmployeeRecord[] = [];
  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    const get = (col: keyof EmployeeRecord) => row[columnMap.get(col)!];

    const empId = String(get('Employee_ID') ?? '').trim();
    if (!empId) {
      coercedCount++;
      continue;
    }

    const attrition = toYesNo(get('Attrition'));
    const exitDate = attrition === 'Yes' ? parseExcelDate(get('Exit_Date')) : '';
    const exitType = toExitType(get('Exit_Type'), attrition);
    const exitReason =
      attrition === 'Yes'
        ? String(get('Exit_Reason') ?? '').trim() || 'Not Recorded'
        : '';

    records.push({
      Employee_ID: empId,
      Department: String(get('Department') ?? '').trim() || 'Unspecified',
      Job_Level: String(get('Job_Level') ?? '').trim() || 'L1',
      Location: String(get('Location') ?? '').trim() || 'Unspecified',
      Gender: String(get('Gender') ?? '').trim() || 'Unspecified',
      Age: Math.max(18, Math.min(75, Math.round(toNum(get('Age'), 30)))),
      Tenure_Years: Math.max(0, Number(toNum(get('Tenure_Years'), 1).toFixed(2))),
      Annual_CTC_Lakh: Math.max(0, Number(toNum(get('Annual_CTC_Lakh'), 8).toFixed(2))),
      Work_Mode: String(get('Work_Mode') ?? '').trim() || 'Onsite',
      Commute_Minutes: Math.max(0, Math.round(toNum(get('Commute_Minutes'), 0))),
      Overtime: toYesNo(get('Overtime')),
      Job_Satisfaction: Math.max(1, Math.min(5, Math.round(toNum(get('Job_Satisfaction'), 3)))),
      Work_Life_Balance: Math.max(1, Math.min(5, Math.round(toNum(get('Work_Life_Balance'), 3)))),
      Manager_Rating: Math.max(1, Math.min(5, Math.round(toNum(get('Manager_Rating'), 3)))),
      Performance_Rating: Math.max(1, Math.min(5, Math.round(toNum(get('Performance_Rating'), 3)))),
      Years_Since_Promotion: Math.max(0, Number(toNum(get('Years_Since_Promotion'), 1).toFixed(1))),
      Training_Hours: Math.max(0, Math.round(toNum(get('Training_Hours'), 12))),
      Attrition: attrition,
      Exit_Date: exitDate,
      Exit_Type: exitType,
      Exit_Reason: exitReason,
    });
  }

  if (records.length === 0) {
    throw new Error('No valid employee rows were found (Employee_ID was empty on all rows).');
  }

  if (coercedCount > 0) {
    warnings.push(`Skipped ${coercedCount} blank row(s) missing an Employee_ID.`);
  }

  // Optional Data_Dictionary & Notes sheets
  let dictionary = DEFAULT_DATA_DICTIONARY;
  const dictSheetName = workbook.SheetNames.find((n) => normalizeHeader(n) === 'datadictionary');
  if (dictSheetName) {
    const dictRaw = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[dictSheetName], {
      defval: '',
    });
    if (dictRaw.length > 0) {
      dictionary = dictRaw.map((r) => {
        const vals = Object.values(r).map((v) => String(v ?? '').trim());
        return {
          Column_Name: String(r.Column_Name || r.Column || vals[0] || ''),
          Data_Type: String(r.Data_Type || r.Type || vals[1] || ''),
          Allowed_Values_Or_Range: String(r.Allowed_Values_Or_Range || r.Values || vals[2] || ''),
          Description: String(r.Description || vals[3] || vals[1] || ''),
        };
      });
    }
  }

  let notes = DEFAULT_DATASET_NOTES;
  const notesSheetName = workbook.SheetNames.find((n) => normalizeHeader(n) === 'notes');
  if (notesSheetName) {
    const notesRaw = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[notesSheetName], {
      header: 1,
      defval: '',
    }) as unknown as unknown[][];
    const parsedNotes = notesRaw
      .map((row) => (Array.isArray(row) ? row.filter(Boolean).join(' — ') : ''))
      .filter((line) => line.trim().length > 0);
    if (parsedNotes.length > 0) {
      notes = parsedNotes;
    }
  }

  return { records, dictionary, notes, warnings };
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportFilteredExcel(
  records: EmployeeRecord[],
  kpis: KpiMetrics,
  filters: FilterState,
  dictionary: DataDictionaryEntry[]
) {
  const wb = XLSX.utils.book_new();

  const employeeSheet = XLSX.utils.json_to_sheet(records);
  XLSX.utils.book_append_sheet(wb, employeeSheet, 'Filtered_Employee_Data');

  const kpiSummaryRows = [
    { Metric: 'Total Headcount (Denominator)', Value: kpis.totalHeadcount },
    { Metric: 'Active / Retained Employees', Value: kpis.activeEmployees },
    { Metric: 'Total Employees Exited', Value: kpis.totalExits },
    { Metric: 'Overall Attrition Rate (%)', Value: Number(kpis.overallAttritionRate.toFixed(2)) },
    { Metric: 'Voluntary Exits', Value: kpis.voluntaryExits },
    { Metric: 'Involuntary Exits', Value: kpis.involuntaryExits },
    { Metric: 'Voluntary Share of Exits (%)', Value: Number(kpis.voluntaryShareOfExits.toFixed(1)) },
    { Metric: 'Average Tenure of Leavers (Years)', Value: Number(kpis.avgTenureLeavers.toFixed(2)) },
    { Metric: 'Filter — Department', Value: filters.department },
    { Metric: 'Filter — Job Level', Value: filters.jobLevel },
    { Metric: 'Filter — Location', Value: filters.location },
    { Metric: 'Filter — Work Mode', Value: filters.workMode },
    { Metric: 'Filter — Overtime', Value: filters.overtime },
    { Metric: 'Filter — Attrition Type', Value: filters.attritionType },
    { Metric: 'Filter — Performance Rating', Value: filters.performanceRating },
    { Metric: 'Filter — Date Range', Value: `${filters.dateFrom} to ${filters.dateTo}` },
  ];
  const kpiSheet = XLSX.utils.json_to_sheet(kpiSummaryRows);
  XLSX.utils.book_append_sheet(wb, kpiSheet, 'KPI_Summary');

  const dictSheet = XLSX.utils.json_to_sheet(dictionary);
  XLSX.utils.book_append_sheet(wb, dictSheet, 'Data_Dictionary');

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `AttritionLens_Filtered_Dataset_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportFilteredCsv(records: EmployeeRecord[]) {
  const headers = REQUIRED_COLUMNS;
  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(','),
    ...records.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerDownload(blob, `AttritionLens_Filtered_Dataset_${new Date().toISOString().slice(0, 10)}.csv`);
}

function formatActiveFiltersLine(filters: FilterState): string {
  const active: string[] = [];
  if (filters.department !== 'All') active.push(`Dept: ${filters.department}`);
  if (filters.jobLevel !== 'All') active.push(`Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') active.push(`Location: ${filters.location}`);
  if (filters.workMode !== 'All') active.push(`Work Mode: ${filters.workMode}`);
  if (filters.overtime !== 'All') active.push(`Overtime: ${filters.overtime}`);
  if (filters.attritionType !== 'All') active.push(`Exit Type: ${filters.attritionType}`);
  if (filters.performanceRating !== 'All') active.push(`Perf Rating: ${filters.performanceRating}`);
  active.push(`Exit Dates: ${filters.dateFrom} to ${filters.dateTo}`);
  return active.join(' | ');
}

function addPdfHeader(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(11, 25, 44); // Deep Corporate Navy #0B192C
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(title, 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(subtitle, 14, 19);
  doc.text(
    'Bennett University · School of Management · MBBA 3070L Business Storytelling · Arnav Mittal (m24bbau0055)',
    14,
    24
  );
}

export function exportStoryPdf(
  story: StoryOutput,
  kpis: KpiMetrics,
  filters: FilterState,
  strong: StrongPerformerAnalysis,
  datasetInfo: DatasetInfo
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  addPdfHeader(
    doc,
    'AttritionLens — Executive HR Story Brief',
    `Source: ${datasetInfo.sourceName} · Generated ${new Date().toLocaleDateString('en-IN')}`
  );

  let y = 35;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ACTIVE FILTER SCOPE', 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const filterLines = doc.splitTextToSize(formatActiveFiltersLine(filters), 182);
  doc.text(filterLines, 14, y + 4.5);
  y += 4.5 + filterLines.length * 4 + 3;

  // KPI Summary Table
  autoTable(doc, {
    startY: y,
    head: [['Headcount', 'Total Exits', 'Attrition Rate', 'Voluntary Exits', 'Voluntary Share', 'Avg Leaver Tenure']],
    body: [
      [
        kpis.totalHeadcount.toLocaleString(),
        kpis.totalExits.toLocaleString(),
        `${kpis.overallAttritionRate.toFixed(2)}%`,
        kpis.voluntaryExits.toLocaleString(),
        `${kpis.voluntaryShareOfExits.toFixed(1)}%`,
        `${kpis.avgTenureLeavers.toFixed(2)} yrs`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 33, 59], fontSize: 8 },
    bodyStyles: { fontSize: 9, fontStyle: 'bold', halign: 'center' },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 1. CONTEXT
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(13, 148, 136); // Teal accent
  doc.text('1. CONTEXT', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  const ctxLines = doc.splitTextToSize(story.contextParagraph, 182);
  doc.text(ctxLines, 14, y);
  y += ctxLines.length * 4.5 + 5;

  // 2. INSIGHT
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(29, 78, 216); // Cobalt accent
  doc.text('2. INSIGHT', 14, y);
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  const headLines = doc.splitTextToSize(story.insightHeadline, 182);
  doc.text(headLines, 14, y);
  y += headLines.length * 4.5 + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  for (const bullet of story.insightBullets) {
    const bLines = doc.splitTextToSize(`• ${bullet}`, 180);
    if (y + bLines.length * 4.2 > 275) {
      doc.addPage();
      y = 18;
    }
    doc.text(bLines, 15, y);
    y += bLines.length * 4.2 + 1.5;
  }

  y += 4;
  if (y > 220) {
    doc.addPage();
    y = 18;
  }

  // 3. RECOMMENDED ACTION
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(11, 25, 44);
  doc.text('3. RECOMMENDED HR ACTIONS', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Priority & Action', 'Why It Matters & Evidence', 'Measurable KPI & Cadence']],
    body: story.actions.map((a) => [
      `P${a.priority}: ${a.title}\n\n${a.whatToDo}`,
      `Why: ${a.whyItMatters}\n\nEvidence: ${a.supportingFinding}`,
      `KPI: ${a.measurableKpi}\n\nReview: ${a.monitoringFrequency}`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [11, 25, 44], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, cellPadding: 3 },
    columnStyles: { 0: { cellWidth: 62 }, 1: { cellWidth: 65 }, 2: { cellWidth: 55 } },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  if (y > 268) {
    doc.addPage();
    y = 18;
  }

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const noteLines = doc.splitTextToSize(
    `Strong Performers Note: ${strong.strongPerformerExits} Rating 4–5 exits (${strong.pctOfAllLeavers.toFixed(1)}% of leavers). ${story.methodologyNote}`,
    182
  );
  doc.text(noteLines, 14, y);

  doc.save(`AttritionLens_HR_Story_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportDashboardPdf(
  analytics: FullAnalyticsResult,
  filters: FilterState,
  datasetInfo: DatasetInfo
) {
  const { kpis, byDepartment, byJobLevel, byLocation, factorSummaryRows, strongPerformers, assignmentAnswers, story } =
    analytics;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  addPdfHeader(
    doc,
    'AttritionLens — Full HR Analytics Dashboard Report',
    `Faculty: Dr. Saumendra Mohanty · Source: ${datasetInfo.sourceName} · ${new Date().toLocaleDateString('en-IN')}`
  );

  let y = 34;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('ACTIVE FILTERS:', 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const fLines = doc.splitTextToSize(formatActiveFiltersLine(filters), 182);
  doc.text(fLines, 14, y + 4);
  y += 4 + fLines.length * 4 + 3;

  // 1. KPI Table
  autoTable(doc, {
    startY: y,
    head: [['Total Headcount', 'Total Exits', 'Attrition Rate', 'Voluntary Exits', 'Voluntary Share', 'Avg Leaver Tenure']],
    body: [
      [
        kpis.totalHeadcount.toLocaleString(),
        kpis.totalExits.toLocaleString(),
        `${kpis.overallAttritionRate.toFixed(2)}%`,
        kpis.voluntaryExits.toLocaleString(),
        `${kpis.voluntaryShareOfExits.toFixed(1)}%`,
        `${kpis.avgTenureLeavers.toFixed(2)} yrs`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [11, 25, 44], fontSize: 8 },
    bodyStyles: { fontSize: 9, fontStyle: 'bold', halign: 'center' },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 2. Department Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(11, 25, 44);
  doc.text('Department-Wise Attrition', 14, y);
  autoTable(doc, {
    startY: y + 2,
    head: [['Department', 'Headcount', 'Exits', 'Voluntary', 'Involuntary', 'Attrition Rate']],
    body: byDepartment.map((d) => [
      d.label,
      d.headcount,
      d.exits,
      d.voluntaryExits,
      d.involuntaryExits,
      `${d.attritionRate.toFixed(2)}%`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [29, 78, 216], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 3. Job Level & Location Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Job Level & Location Attrition', 14, y);
  autoTable(doc, {
    startY: y + 2,
    head: [['Dimension', 'Segment', 'Headcount', 'Exits', 'Attrition Rate']],
    body: [
      ...byJobLevel.map((l) => ['Job Level', l.label, l.headcount, l.exits, `${l.attritionRate.toFixed(2)}%`]),
      ...byLocation.map((l) => ['Location', l.label, l.headcount, l.exits, `${l.attritionRate.toFixed(2)}%`]),
    ],
    theme: 'striped',
    headStyles: { fillColor: [13, 148, 136], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  doc.addPage();
  y = 18;

  // 4. Workplace Factors Comparison
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(11, 25, 44);
  doc.text('Workplace Factors Associated with Attrition (Correlation Analysis)', 14, y);
  autoTable(doc, {
    startY: y + 2,
    head: [['Factor', 'Leaver Mean', 'Retained Mean', 'Higher-Risk Group', 'Comparison Group', 'Spread']],
    body: factorSummaryRows.map((f) => [
      f.factor,
      f.leaverMean,
      f.retainedMean,
      `${f.highRiskSegment} (${f.highRiskRate.toFixed(1)}%)`,
      `${f.comparisonSegment} (${f.comparisonRate.toFixed(1)}%)`,
      `${f.spreadPctPoints >= 0 ? '+' : ''}${f.spreadPctPoints.toFixed(1)} pp`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [11, 25, 44], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 5. Strong Performers & Exit Reasons
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    `Strong Performers (Rating 4–5): ${strongPerformers.strongPerformerExits} Exits (${strongPerformers.pctOfAllLeavers.toFixed(1)}% of Leavers)`,
    14,
    y
  );
  autoTable(doc, {
    startY: y + 2,
    head: [['Strong Performer Exit Reason', 'Exits', 'Share of Rating 4–5 Exits']],
    body: strongPerformers.topReasons.map((r) => [r.reason, r.count, `${r.sharePct.toFixed(1)}%`]),
    theme: 'striped',
    headStyles: { fillColor: [29, 78, 216], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 6. Five Business Questions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Assignment Questions — Evidence-Based Answers', 14, y);
  autoTable(doc, {
    startY: y + 2,
    head: [['Question', 'Key Finding']],
    body: assignmentAnswers.map((q) => [`Q${q.questionNumber}. ${q.question}`, q.narrative]),
    theme: 'grid',
    headStyles: { fillColor: [11, 25, 44], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    columnStyles: { 0: { cellWidth: 60 }, 1: { cellWidth: 122 } },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  if (y > 230) {
    doc.addPage();
    y = 18;
  }

  // 7. Recommended Actions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Prioritized HR Action Plan', 14, y);
  autoTable(doc, {
    startY: y + 2,
    head: [['Priority Action', 'Supporting Evidence', 'Measurable KPI & Frequency']],
    body: story.actions.map((a) => [
      `P${a.priority}: ${a.title}\n${a.whatToDo}`,
      a.supportingFinding,
      `${a.measurableKpi} (${a.monitoringFrequency})`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [13, 148, 136], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  doc.save(`AttritionLens_Dashboard_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}
