import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { FilterState } from '../types/hr';

interface FilterOptions {
  departments: string[];
  jobLevels: string[];
  locations: string[];
  workModes: string[];
  overtimeOptions: string[];
  performanceRatings: string[];
}

interface FilterBarProps {
  filters: FilterState;
  defaultFilters: FilterState;
  options: FilterOptions;
  denominatorCount: number;
  exitsCount: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

export function FilterBar({
  filters,
  defaultFilters,
  options,
  denominatorCount,
  exitsCount,
  onChange,
  onReset,
}: FilterBarProps) {
  const activeCount = [
    filters.department !== 'All',
    filters.jobLevel !== 'All',
    filters.location !== 'All',
    filters.workMode !== 'All',
    filters.overtime !== 'All',
    filters.attritionType !== 'All',
    filters.performanceRating !== 'All',
    filters.dateFrom !== defaultFilters.dateFrom || filters.dateTo !== defaultFilters.dateTo,
  ].filter(Boolean).length;

  const update = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <section
      aria-label="Global Workforce Filters"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Interactive Workforce Filters
          </h2>
          <span className="text-xs text-slate-500 hidden sm:inline">
            · Denominator: <strong className="font-mono tabular-nums text-slate-800">{denominatorCount.toLocaleString()}</strong> employees · Counted exits:{' '}
            <strong className="font-mono tabular-nums text-slate-800">{exitsCount.toLocaleString()}</strong>
          </span>
        </div>

        <div className="flex items-center gap-3">
          {activeCount > 0 && (
            <span className="text-xs font-medium text-blue-700">
              {activeCount} active {activeCount === 1 ? 'filter' : 'filters'}
            </span>
          )}
          <button
            type="button"
            onClick={onReset}
            disabled={activeCount === 0}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
              activeCount > 0
                ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800 cursor-pointer'
                : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset All Filters
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
        <div>
          <label htmlFor="filter-department" className="block text-xs font-medium text-slate-600 mb-1">
            Department
          </label>
          <select
            id="filter-department"
            value={filters.department}
            onChange={(e) => update('department', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          >
            <option value="All">All Departments</option>
            {options.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-level" className="block text-xs font-medium text-slate-600 mb-1">
            Job Level
          </label>
          <select
            id="filter-level"
            value={filters.jobLevel}
            onChange={(e) => update('jobLevel', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          >
            <option value="All">All Levels</option>
            {options.jobLevels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-location" className="block text-xs font-medium text-slate-600 mb-1">
            Location
          </label>
          <select
            id="filter-location"
            value={filters.location}
            onChange={(e) => update('location', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          >
            <option value="All">All Locations</option>
            {options.locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-workmode" className="block text-xs font-medium text-slate-600 mb-1">
            Work Mode
          </label>
          <select
            id="filter-workmode"
            value={filters.workMode}
            onChange={(e) => update('workMode', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          >
            <option value="All">All Modes</option>
            {options.workModes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-overtime" className="block text-xs font-medium text-slate-600 mb-1">
            Overtime
          </label>
          <select
            id="filter-overtime"
            value={filters.overtime}
            onChange={(e) => update('overtime', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          >
            <option value="All">All Staff</option>
            {options.overtimeOptions.map((o) => (
              <option key={o} value={o}>
                Overtime: {o}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-attritiontype" className="block text-xs font-medium text-slate-600 mb-1">
            Attrition Type
          </label>
          <select
            id="filter-attritiontype"
            value={filters.attritionType}
            onChange={(e) => update('attritionType', e.target.value as FilterState['attritionType'])}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          >
            <option value="All">All Exits (Vol + Inv)</option>
            <option value="Voluntary">Voluntary Only</option>
            <option value="Involuntary">Involuntary Only</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-performance" className="block text-xs font-medium text-slate-600 mb-1">
            Performance Rating
          </label>
          <select
            id="filter-performance"
            value={filters.performanceRating}
            onChange={(e) => update('performanceRating', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          >
            <option value="All">All Ratings (1–5)</option>
            {options.performanceRatings.map((p) => (
              <option key={p} value={p}>
                Rating {p} {Number(p) >= 4 ? '(Strong)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-datefrom" className="block text-xs font-medium text-slate-600 mb-1">
            Exit Date Range
          </label>
          <div className="flex items-center gap-1">
            <input
              id="filter-datefrom"
              type="date"
              aria-label="Exit Date From"
              value={filters.dateFrom}
              min={defaultFilters.dateFrom}
              max={filters.dateTo || defaultFilters.dateTo}
              onChange={(e) => update('dateFrom', e.target.value)}
              className="w-1/2 h-9 px-1.5 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
            <input
              id="filter-dateto"
              type="date"
              aria-label="Exit Date To"
              value={filters.dateTo}
              min={filters.dateFrom || defaultFilters.dateFrom}
              max={defaultFilters.dateTo}
              onChange={(e) => update('dateTo', e.target.value)}
              className="w-1/2 h-9 px-1.5 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] text-slate-500">
        Attrition Rate = (Counted Exits ÷ Workforce Headcount in Selection) × 100. Active employees remain in the denominator when scoping Exit Type or Exit Date Range.
      </p>
    </section>
  );
}
