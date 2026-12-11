import { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpenText,
  Database,
  FileDown,
  FileSpreadsheet,
  FileText,
  Layers,
  Menu,
  Table2,
  X,
} from 'lucide-react';
import {
  BUILT_IN_DATASET,
  DEFAULT_DATA_DICTIONARY,
  DEFAULT_DATASET_NOTES,
} from './data/builtInDataset';
import { DatasetInfo, EmployeeRecord, FilterState } from './types/hr';
import {
  computeAnalytics,
  getDatasetDateBounds,
  getDefaultFilters,
  getFilterOptions,
} from './utils/analytics';
import {
  exportDashboardPdf,
  exportFilteredCsv,
  exportFilteredExcel,
  exportStoryPdf,
  parseUploadedFile,
} from './utils/fileHandlers';
import { FilterBar } from './components/FilterBar';
import { KpiStrip } from './components/KpiStrip';
import { DashboardCharts } from './components/DashboardCharts';
import { DeepDiveAnalysis } from './components/DeepDiveAnalysis';
import { StoryDesk } from './components/StoryDesk';
import { EmployeeTable } from './components/EmployeeTable';
import { DatasetManager } from './components/DatasetManager';

type NavTab = 'overview' | 'analysis' | 'story' | 'table' | 'data';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
  { id: 'analysis', label: 'Business Q&A & Deep Dive', icon: Layers },
  { id: 'story', label: 'Context–Insight–Action', icon: BookOpenText },
  { id: 'table', label: 'Employee Explorer', icon: Table2 },
  { id: 'data', label: 'Upload & Dictionary', icon: Database },
];

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>(BUILT_IN_DATASET);
  const [datasetInfo, setDatasetInfo] = useState<DatasetInfo>(() => {
    const bounds = getDatasetDateBounds(BUILT_IN_DATASET);
    return {
      sourceName: 'Built-in HR_Attrition_Dataset (FY 2025–26)',
      isBuiltIn: true,
      totalRows: BUILT_IN_DATASET.length,
      dateMin: bounds.min,
      dateMax: bounds.max,
      dictionary: DEFAULT_DATA_DICTIONARY,
      notes: DEFAULT_DATASET_NOTES,
    };
  });

  const defaultFilters = useMemo(() => getDefaultFilters(records), [records]);
  const [filters, setFilters] = useState<FilterState>(() => getDefaultFilters(BUILT_IN_DATASET));
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const filterOptions = useMemo(() => getFilterOptions(records), [records]);
  const analytics = useMemo(() => computeAnalytics(records, filters), [records, filters]);

  const handleResetFilters = () => {
    setFilters(defaultFilters);
  };

  const handleUploadFile = async (file: File) => {
    const parsed = await parseUploadedFile(file);
    const bounds = getDatasetDateBounds(parsed.records);
    setRecords(parsed.records);
    setDatasetInfo({
      sourceName: file.name,
      isBuiltIn: false,
      totalRows: parsed.records.length,
      dateMin: bounds.min,
      dateMax: bounds.max,
      dictionary: parsed.dictionary,
      notes: parsed.notes,
    });
    setFilters(getDefaultFilters(parsed.records));
    return { warnings: parsed.warnings };
  };

  const handleRestoreBuiltIn = () => {
    const bounds = getDatasetDateBounds(BUILT_IN_DATASET);
    setRecords(BUILT_IN_DATASET);
    setDatasetInfo({
      sourceName: 'Built-in HR_Attrition_Dataset (FY 2025–26)',
      isBuiltIn: true,
      totalRows: BUILT_IN_DATASET.length,
      dateMin: bounds.min,
      dateMax: bounds.max,
      dictionary: DEFAULT_DATA_DICTIONARY,
      notes: DEFAULT_DATASET_NOTES,
    });
    setFilters(getDefaultFilters(BUILT_IN_DATASET));
  };

  const handleExportExcel = () => {
    exportFilteredExcel(
      analytics.tableRecords,
      analytics.kpis,
      filters,
      datasetInfo.dictionary
    );
  };

  const handleExportCsv = () => {
    exportFilteredCsv(analytics.tableRecords);
  };

  const handleExportStoryPdf = () => {
    exportStoryPdf(
      analytics.story,
      analytics.kpis,
      filters,
      analytics.strongPerformers,
      datasetInfo
    );
  };

  const handleExportDashboardPdf = () => {
    exportDashboardPdf(analytics, filters, datasetInfo);
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Executive Overview';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation (Deep Corporate Navy) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B192C] text-slate-100 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
            <div>
              <div className="text-base font-bold tracking-tight text-white whitespace-nowrap">
                AttritionLens
              </div>
              <div className="text-[11px] text-teal-300 mt-0.5">
                HR Attrition Story Desk
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav aria-label="Primary Sections" className="px-3 py-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium text-left transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Export Center in Sidebar */}
          <div className="px-4 py-4 mt-2 border-t border-white/10">
            <div className="text-[11px] font-semibold text-slate-400 mb-2.5">
              Export Center (Current Scope)
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={handleExportExcel}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-teal-300 shrink-0" aria-hidden="true" />
                <span>Filtered Data (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-blue-300 shrink-0" aria-hidden="true" />
                <span>Filtered Data (.csv)</span>
              </button>
              <button
                type="button"
                onClick={handleExportStoryPdf}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-teal-300 shrink-0" aria-hidden="true" />
                <span>HR Story Brief (.pdf)</span>
              </button>
              <button
                type="button"
                onClick={handleExportDashboardPdf}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:text-white bg-white/5 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-blue-300 shrink-0" aria-hidden="true" />
                <span>Dashboard Report (.pdf)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Academic Attribution Footer inside Sidebar */}
        <div className="px-5 py-4 border-t border-white/10 text-[11px] text-slate-400 space-y-1">
          <div className="font-semibold text-slate-200">Bennett University</div>
          <div>School of Management · BBA Sem 5</div>
          <div>MBBA 3070L · Business Storytelling</div>
          <div>Faculty: Dr. Saumendra Mohanty</div>
          <div className="text-slate-300 pt-1">Arnav Mittal · m24bbau0055</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Context / Breadcrumb left + Primary Actions right */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-slate-500 truncate">
                AttritionLens / <span className="text-slate-900 font-medium">{activeNavLabel}</span>
              </div>
              <div className="text-[11px] text-slate-500 truncate hidden sm:block">
                {datasetInfo.sourceName} · {datasetInfo.dateMin} to {datasetInfo.dateMax}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportStoryPdf}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
              Story PDF
            </button>
            <button
              type="button"
              onClick={handleExportDashboardPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              Export Report PDF
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {/* Executive Brief Title & Clean Unboxed Academic Context */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight text-balance">
                AttritionLens: HR Attrition Story Desk
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Bennett University · School of Management · BBA Semester 5 · MBBA 3070L Business Storytelling · Faculty: Dr. Saumendra Mohanty · Student: Arnav Mittal (m24bbau0055)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('story')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'story'
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Read Story Brief
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('data')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'data'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Upload Dataset
              </button>
            </div>
          </div>

          {/* Persistent Filter Bar & KPI Strip on analytical tabs */}
          {activeTab !== 'data' && (
            <>
              <FilterBar
                filters={filters}
                defaultFilters={defaultFilters}
                options={filterOptions}
                denominatorCount={analytics.kpis.totalHeadcount}
                exitsCount={analytics.kpis.totalExits}
                onChange={setFilters}
                onReset={handleResetFilters}
              />
              <KpiStrip kpis={analytics.kpis} />
            </>
          )}

          {/* Active Section View */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <DashboardCharts analytics={analytics} />
              {/* Concise Context-Insight-Action Preview Banner linking directly to full Story Desk */}
              <section className="bg-[#0F213B] text-white rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 max-w-3xl">
                  <div className="text-xs font-medium text-teal-300">
                    Live Context → Insight → Action Summary
                  </div>
                  <p className="text-sm sm:text-base font-medium leading-snug">
                    {analytics.story.insightHeadline}
                  </p>
                  <p className="text-xs text-slate-300">
                    Top priority: {analytics.story.actions[0]?.title}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('story')}
                    className="px-4 py-2 rounded-lg text-xs font-medium bg-teal-600 hover:bg-teal-500 text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    Open Full Story Desk
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('analysis')}
                    className="px-4 py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/15 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    View 5 Assignment Q&As
                  </button>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'analysis' && <DeepDiveAnalysis analytics={analytics} />}

          {activeTab === 'story' && (
            <StoryDesk
              story={analytics.story}
              onDownloadStoryPdf={handleExportStoryPdf}
              onDownloadDashboardPdf={handleExportDashboardPdf}
            />
          )}

          {activeTab === 'table' && (
            <EmployeeTable
              records={analytics.tableRecords}
              onExportExcel={handleExportExcel}
              onExportCsv={handleExportCsv}
            />
          )}

          {activeTab === 'data' && (
            <DatasetManager
              datasetInfo={datasetInfo}
              onUploadFile={handleUploadFile}
              onRestoreBuiltIn={handleRestoreBuiltIn}
            />
          )}
        </main>
      </div>
    </div>
  );
}
