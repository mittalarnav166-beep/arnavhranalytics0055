import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FullAnalyticsResult } from '../utils/analytics';

interface DeepDiveAnalysisProps {
  analytics: FullAnalyticsResult;
}

export function DeepDiveAnalysis({ analytics }: DeepDiveAnalysisProps) {
  const { exitReasons, byPerformance, strongPerformers, assignmentAnswers } = analytics;

  return (
    <div className="space-y-6">
      {/* Row 1: Exit Reason Analysis + Performance Rating Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Exit Reason Breakdown
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Primary separation themes captured across exited employees
              </p>
            </div>
            {exitReasons[0] && (
              <span className="text-xs font-mono tabular-nums text-slate-600">
                Top: {exitReasons[0].reason} ({exitReasons[0].sharePct.toFixed(1)}%)
              </span>
            )}
          </div>

          {exitReasons.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              No exit reasons recorded for current filter selection.
            </div>
          ) : (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={exitReasons}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                  <YAxis
                    dataKey="reason"
                    type="category"
                    width={145}
                    tick={{ fontSize: 11, fill: '#1E293B' }}
                  />
                  <Tooltip
                    formatter={(value, _name, item) => {
                      const num = Number(value ?? 0);
                      const p = (item as { payload?: { sharePct: number } })?.payload;
                      return [
                        `${num} exits (${(p?.sharePct ?? 0).toFixed(1)}%)`,
                        'Count',
                      ];
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={20}>
                    {exitReasons.map((entry, idx) => (
                      <Cell
                        key={entry.reason}
                        fill={idx === 0 ? '#0F213B' : idx === 1 ? '#1D4ED8' : '#0D9488'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Performance Rating vs Attrition
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Attrition rate across appraisal scores (1 = Low, 5 = Exceptional)
            </p>
          </div>

          {byPerformance.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              No performance records in current filter scope.
            </div>
          ) : (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byPerformance} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip
                    formatter={(value, _name, item) => {
                      const num = Number(value ?? 0);
                      const p = (item as { payload?: { exits: number; headcount: number } })?.payload;
                      return [
                        `${num.toFixed(2)}% (${p?.exits ?? 0}/${p?.headcount ?? 0})`,
                        'Attrition Rate',
                      ];
                    }}
                  />
                  <Bar dataKey="attritionRate" radius={[6, 6, 0, 0]} maxBarSize={44}>
                    {byPerformance.map((entry) => {
                      const isStrong = entry.label.includes('4') || entry.label.includes('5');
                      return (
                        <Cell key={entry.label} fill={isStrong ? '#0D9488' : '#0F213B'} />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Strong Performers (Rating 4 & 5) Spotlight */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Strong Performer Exit Analysis (Performance Rating 4 & 5)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Evaluating regrettable talent loss among high-performing employees
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-teal-700 font-medium">
            {strongPerformers.strongPerformerExits} exited of {strongPerformers.totalStrongPerformers} rated 4–5
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 my-5">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Strong Performer Exits</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {strongPerformers.strongPerformerExits}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
              {strongPerformers.strongPerformerAttritionRate.toFixed(2)}% cohort attrition
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Share of All Leavers</div>
            <div className="text-xl font-bold font-mono tabular-nums text-blue-700 mt-1">
              {strongPerformers.pctOfAllLeavers.toFixed(1)}%
            </div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
              {strongPerformers.voluntaryCount} voluntary · {strongPerformers.involuntaryCount} involuntary
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Avg Promotion Gap</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {strongPerformers.avgYearsSincePromotion.toFixed(2)} yrs
            </div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
              Avg tenure: {strongPerformers.avgTenure.toFixed(2)} yrs
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Overtime Exposure</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {strongPerformers.overtimeSharePct.toFixed(1)}%
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Of Rating 4–5 leavers logged overtime
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
              Recorded Exit Reasons (Rating 4–5)
            </h4>
            {strongPerformers.topReasons.length === 0 ? (
              <p className="text-xs text-slate-500">No strong performer exits in current scope.</p>
            ) : (
              <div className="space-y-2">
                {strongPerformers.topReasons.map((r) => (
                  <div key={r.reason} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                    <span className="text-slate-700">{r.reason}</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {r.count} ({r.sharePct.toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
              Department Pattern (Rating 4–5)
            </h4>
            <div className="space-y-2">
              {strongPerformers.byDepartment.slice(0, 5).map((d) => (
                <div key={d.label} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                  <span className="text-slate-700">{d.label}</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {d.attritionRate.toFixed(1)}% ({d.exits}/{d.headcount})
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
              Job-Level Pattern (Rating 4–5)
            </h4>
            <div className="space-y-2">
              {strongPerformers.byJobLevel.map((l) => (
                <div key={l.label} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                  <span className="text-slate-700">Level {l.label}</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {l.attritionRate.toFixed(1)}% ({l.exits}/{l.headcount})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: 5 Assignment Business Questions Answered Dynamically */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="pb-4 mb-5 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">
            Executive Assignment Brief: Five Core Business Questions
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Live data-backed answers computed directly from the active filtered workforce · Correlation does not imply causation
          </p>
        </div>

        <div className="space-y-5">
          {assignmentAnswers.map((qa) => (
            <div
              key={qa.id}
              className="p-4 sm:p-5 rounded-xl bg-slate-50/70 border border-slate-200"
            >
              <div className="text-xs font-semibold text-blue-700">
                Question 0{qa.questionNumber}
              </div>
              <h4 className="text-sm sm:text-base font-semibold text-slate-900 mt-1">
                {qa.question}
              </h4>
              <p className="text-xs sm:text-sm font-medium text-slate-800 mt-2">
                {qa.headlineAnswer}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-3.5">
                {qa.supportingMetrics.map((m) => (
                  <div key={m.label} className="bg-white border border-slate-200 rounded-lg px-3 py-2">
                    <div className="text-[11px] text-slate-500 truncate">{m.label}</div>
                    <div className="text-xs font-semibold font-mono tabular-nums text-slate-900 mt-0.5 truncate">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {qa.narrative}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
