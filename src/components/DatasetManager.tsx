import { ChangeEvent, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import { DatasetInfo } from '../types/hr';

interface DatasetManagerProps {
  datasetInfo: DatasetInfo;
  onUploadFile: (file: File) => Promise<{ warnings: string[] }>;
  onRestoreBuiltIn: () => void;
}

export function DatasetManager({
  datasetInfo,
  onUploadFile,
  onRestoreBuiltIn,
}: DatasetManagerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setIsLoading(true);
    try {
      const { warnings } = await onUploadFile(file);
      const warnSuffix = warnings.length > 0 ? ` (${warnings.join(' ')})` : '';
      setStatusMsg(`Loaded "${file.name}" successfully. All KPIs, charts, and stories updated.${warnSuffix}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse the selected file.');
    } finally {
      setIsLoading(false);
    }
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Upload & Dataset Switcher */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Dataset Upload & Schema Validation
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Active source: <strong className="text-slate-800">{datasetInfo.sourceName}</strong> ·{' '}
              <span className="font-mono tabular-nums">{datasetInfo.totalRows.toLocaleString()}</span> records · Range{' '}
              <span className="font-mono tabular-nums">
                {datasetInfo.dateMin} to {datasetInfo.dateMax}
              </span>
            </p>
          </div>

          {!datasetInfo.isBuiltIn && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setStatusMsg('Restored the built-in 1,200-record dataset.');
                onRestoreBuiltIn();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Restore Original Built-in Dataset
            </button>
          )}
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/60'
              : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
          }`}
        >
          <FileSpreadsheet className="w-8 h-8 text-blue-700 mx-auto mb-2.5" aria-hidden="true" />
          <div className="text-sm font-semibold text-slate-900">
            Upload Compatible Excel (.xlsx) or CSV (.csv) Workforce File
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-xl mx-auto">
            Reads the <code className="font-mono text-slate-700">Employee_Data</code> sheet (or first sheet) plus optional{' '}
            <code className="font-mono text-slate-700">Data_Dictionary</code> and{' '}
            <code className="font-mono text-slate-700">Notes</code> tabs, validating all 21 required HR columns.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={onInputChange}
            className="hidden"
          />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              {isLoading ? 'Validating File...' : 'Select Excel or CSV File'}
            </button>

            {datasetInfo.isBuiltIn && (
              <span className="text-xs text-slate-500">
                Built-in 1,200-record dataset is currently active
              </span>
            )}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-semibold">Dataset Validation Error</div>
              <div className="mt-0.5">{errorMsg}</div>
            </div>
          </div>
        )}

        {statusMsg && !errorMsg && (
          <div
            role="status"
            className="mt-4 p-3.5 rounded-lg bg-teal-50 border border-teal-200 flex items-start gap-2.5 text-xs text-teal-900"
          >
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>{statusMsg}</div>
          </div>
        )}
      </section>

      {/* Methodology Notes */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-3">
          Workbook Notes & Analytical Methodology
        </h3>
        <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
          {datasetInfo.notes.map((note, idx) => (
            <li key={idx} className="pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
              {note}
            </li>
          ))}
        </ul>
      </section>

      {/* Data Dictionary */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">
            Data Dictionary (21 Required Schema Columns)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Reference specification for Employee_Data compatibility
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-medium">Column Name</th>
                <th className="py-2 px-3 font-medium">Type</th>
                <th className="py-2 px-3 font-medium">Allowed Values / Range</th>
                <th className="py-2 pl-3 font-medium">Business Definition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datasetInfo.dictionary.map((entry) => (
                <tr key={entry.Column_Name} className="hover:bg-slate-50/70">
                  <td className="py-2 pr-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {entry.Column_Name}
                  </td>
                  <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{entry.Data_Type}</td>
                  <td className="py-2 px-3 font-mono text-slate-700">{entry.Allowed_Values_Or_Range}</td>
                  <td className="py-2 pl-3 text-slate-600">{entry.Description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
