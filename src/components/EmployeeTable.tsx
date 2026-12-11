import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Search } from 'lucide-react';
import { EmployeeRecord } from '../types/hr';

interface EmployeeTableProps {
  records: EmployeeRecord[];
  onExportExcel: () => void;
  onExportCsv: () => void;
}

type SortKey =
  | 'Employee_ID'
  | 'Department'
  | 'Job_Level'
  | 'Location'
  | 'Tenure_Years'
  | 'Annual_CTC_Lakh'
  | 'Overtime'
  | 'Job_Satisfaction'
  | 'Manager_Rating'
  | 'Performance_Rating'
  | 'Attrition'
  | 'Exit_Reason';

export function EmployeeTable({
  records,
  onExportExcel,
  onExportCsv,
}: EmployeeTableProps) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('Employee_ID');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const searched = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.Employee_ID.toLowerCase().includes(q) ||
        r.Department.toLowerCase().includes(q) ||
        r.Location.toLowerCase().includes(q) ||
        r.Job_Level.toLowerCase().includes(q) ||
        r.Exit_Reason.toLowerCase().includes(q)
    );
  }, [records, search]);

  const sorted = useMemo(() => {
    const copy = [...searched];
    copy.sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') {
        cmp = va - vb;
      } else {
        cmp = String(va).localeCompare(String(vb));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [searched, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-blue-700" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 text-blue-700" aria-hidden="true" />
    );
  };

  const columns: { key: SortKey; label: string; numeric?: boolean }[] = [
    { key: 'Employee_ID', label: 'Employee ID' },
    { key: 'Department', label: 'Department' },
    { key: 'Job_Level', label: 'Level' },
    { key: 'Location', label: 'Location' },
    { key: 'Tenure_Years', label: 'Tenure (yrs)', numeric: true },
    { key: 'Annual_CTC_Lakh', label: 'CTC (₹L)', numeric: true },
    { key: 'Overtime', label: 'Overtime' },
    { key: 'Job_Satisfaction', label: 'Job Sat.', numeric: true },
    { key: 'Manager_Rating', label: 'Mgr Rating', numeric: true },
    { key: 'Performance_Rating', label: 'Perf.', numeric: true },
    { key: 'Attrition', label: 'Attrition' },
    { key: 'Exit_Reason', label: 'Exit Reason' },
  ];

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Employee Analytics Explorer
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Showing <span className="font-mono tabular-nums font-medium text-slate-800">{sorted.length.toLocaleString()}</span> records matching active filters · Non-essential demographic identifiers omitted
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, dept, location, reason..."
              aria-label="Search employee records"
              className="h-9 w-56 sm:w-64 pl-8 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>

          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export Excel
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-2.5 px-2.5 font-medium whitespace-nowrap ${
                    col.numeric ? 'text-right' : 'text-left'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort(col.key)}
                    className={`inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ${
                      col.numeric ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <span>{col.label}</span>
                    {renderSortIcon(col.key)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-10 text-center text-slate-500">
                  No employee records match your current filters and search query.
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr key={row.Employee_ID} className="hover:bg-slate-50/90 transition-colors">
                  <td className="py-2.5 px-2.5 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {row.Employee_ID}
                  </td>
                  <td className="py-2.5 px-2.5 text-slate-700 whitespace-nowrap">{row.Department}</td>
                  <td className="py-2.5 px-2.5 font-mono text-slate-700 whitespace-nowrap">{row.Job_Level}</td>
                  <td className="py-2.5 px-2.5 text-slate-700 whitespace-nowrap">{row.Location}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                    {row.Tenure_Years.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                    {row.Annual_CTC_Lakh.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-2.5 whitespace-nowrap">
                    <span className={row.Overtime === 'Yes' ? 'font-medium text-amber-700' : 'text-slate-600'}>
                      {row.Overtime}
                    </span>
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                    {row.Job_Satisfaction}/5
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                    {row.Manager_Rating}/5
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-900 font-medium">
                    {row.Performance_Rating}/5
                  </td>
                  <td className="py-2.5 px-2.5 whitespace-nowrap">
                    <span
                      className={`font-medium ${
                        row.Attrition === 'Yes' ? 'text-red-700' : 'text-teal-700'
                      }`}
                    >
                      {row.Attrition === 'Yes' ? `Yes (${row.Exit_Type})` : 'No (Active)'}
                    </span>
                  </td>
                  <td className="py-2.5 px-2.5 text-slate-600 whitespace-nowrap">
                    {row.Exit_Reason || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-4 border-t border-slate-100 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-slate-900"
          >
            {[15, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <span className="font-mono tabular-nums">
            Page {safePage} of {totalPages}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
