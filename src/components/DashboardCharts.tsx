import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FullAnalyticsResult } from '../utils/analytics';
import { FactorComparison } from '../types/hr';

interface DashboardChartsProps {
  analytics: FullAnalyticsResult;
}

const NAVY = '#0F213B';
const COBALT = '#1D4ED8';
const TEAL = '#0D9488';
const SLATE = '#64748B';
const CRIMSON = '#DC2626';

interface BreakdownTooltipPayloadItem {
  payload: {
    label?: string;
    headcount: number;
    exits: number;
    voluntaryExits?: number;
    involuntaryExits?: number;
    attritionRate: number;
  };
}

function BreakdownTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: BreakdownTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-900 text-white px-3 py-2.5 rounded-lg text-xs shadow-lg border border-slate-700">
      <div className="font-semibold text-white mb-1">{d.label}</div>
      <div className="space-y-0.5 font-mono tabular-nums text-slate-200">
        <div>Attrition Rate: {d.attritionRate.toFixed(2)}%</div>
        <div>Headcount: {d.headcount.toLocaleString()}</div>
        <div>Total Exits: {d.exits.toLocaleString()}</div>
        {typeof d.voluntaryExits === 'number' && (
          <div>
            Voluntary: {d.voluntaryExits} · Involuntary: {d.involuntaryExits ?? 0}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyChartMessage({ message }: { message: string }) {
  return (
    <div className="h-[260px] flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
      {message}
    </div>
  );
}

export function DashboardCharts({ analytics }: DashboardChartsProps) {
  const {
    byDepartment,
    byJobLevel,
    byLocation,
    kpis,
    monthlyTrend,
    factorComparisons,
    factorSummaryRows,
  } = analytics;

  const [selectedFactorKey, setSelectedFactorKey] = useState<FactorComparison['factorKey']>('overtime');
  const activeFactor =
    factorComparisons.find((f) => f.factorKey === selectedFactorKey) || factorComparisons[0];

  const exitTypeData = [
    { name: 'Voluntary', value: kpis.voluntaryExits, color: TEAL },
    { name: 'Involuntary', value: kpis.involuntaryExits, color: NAVY },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Row 1: Chart 1 (Department) & Chart 2 (Job Level Horizontal) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                01. Department-Wise Attrition Rate
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Attrition % per division · Hover bars for headcount and exit split
              </p>
            </div>
            {byDepartment[0] && (
              <span className="text-xs font-mono tabular-nums text-slate-600">
                Peak: {byDepartment[0].label} ({byDepartment[0].attritionRate.toFixed(1)}%)
              </span>
            )}
          </div>

          {byDepartment.length === 0 ? (
            <EmptyChartMessage message="No department records in current filter scope." />
          ) : (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byDepartment} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    height={46}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip content={<BreakdownTooltip />} />
                  <Bar dataKey="attritionRate" name="Attrition Rate (%)" radius={[6, 6, 0, 0]} maxBarSize={44}>
                    {byDepartment.map((entry, idx) => (
                      <Cell
                        key={entry.label}
                        fill={idx === 0 && entry.attritionRate >= 28 ? CRIMSON : idx < 2 ? COBALT : NAVY}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                02. Job-Level Attrition (L1–L4)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Horizontal comparison across corporate grade levels
              </p>
            </div>
            <span className="text-xs text-slate-500">Entry vs Senior</span>
          </div>

          {byJobLevel.length === 0 ? (
            <EmptyChartMessage message="No job level records in current filter scope." />
          ) : (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={byJobLevel}
                  layout="vertical"
                  margin={{ top: 8, right: 24, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <YAxis
                    dataKey="label"
                    type="category"
                    tick={{ fontSize: 12, fontWeight: 600, fill: '#0F172A' }}
                    width={42}
                  />
                  <Tooltip content={<BreakdownTooltip />} />
                  <Bar dataKey="attritionRate" name="Attrition Rate (%)" radius={[0, 6, 6, 0]} barSize={28}>
                    {byJobLevel.map((entry) => (
                      <Cell
                        key={entry.label}
                        fill={
                          entry.label === 'L1'
                            ? COBALT
                            : entry.label === 'L2'
                              ? TEAL
                              : entry.label === 'L3'
                                ? '#334155'
                                : SLATE
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Chart 3 (Location Column) & Chart 4 (Exit Type Donut) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                03. Attrition by Office Location
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Attrition rate comparison across India delivery & corporate hubs
              </p>
            </div>
            {byLocation[0] && (
              <span className="text-xs font-mono tabular-nums text-slate-600">
                Highest: {byLocation[0].label} ({byLocation[0].attritionRate.toFixed(1)}%)
              </span>
            )}
          </div>

          {byLocation.length === 0 ? (
            <EmptyChartMessage message="No location records in current filter scope." />
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byLocation} margin={{ top: 8, right: 12, left: -12, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<BreakdownTooltip />} />
                  <Bar dataKey="attritionRate" name="Attrition Rate (%)" radius={[6, 6, 0, 0]} maxBarSize={46}>
                    {byLocation.map((entry, idx) => (
                      <Cell key={entry.label} fill={idx === 0 ? TEAL : idx === 1 ? COBALT : NAVY} />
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
              04. Exit Type Distribution
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Voluntary resignations vs involuntary separations
            </p>
          </div>

          {kpis.totalExits === 0 ? (
            <EmptyChartMessage message="No exits recorded in current selection." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-3">
              <div className="h-[220px] w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={exitTypeData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={3}
                    >
                      {exitTypeData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => {
                        const num = Number(value ?? 0);
                        return [
                          `${num} exits (${((num / Math.max(1, kpis.totalExits)) * 100).toFixed(1)}%)`,
                          String(name ?? ''),
                        ];
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
                    {kpis.totalExits}
                  </span>
                  <span className="text-[11px] text-slate-500">Total Exits</span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-teal-800">Voluntary Exits</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {kpis.voluntaryExits}
                    </span>
                  </div>
                  <div className="text-slate-500 font-mono tabular-nums mt-1">
                    {kpis.voluntaryShareOfExits.toFixed(1)}% of all exits
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-800">Involuntary Exits</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {kpis.involuntaryExits}
                    </span>
                  </div>
                  <div className="text-slate-500 font-mono tabular-nums mt-1">
                    {(100 - kpis.voluntaryShareOfExits).toFixed(1)}% of all exits
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Chart 5 (Monthly Trend Line) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              05. Monthly Attrition Trend (Exit Date Timeline)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Monthly employee exits across the observation period broken down by total, voluntary, and involuntary departures
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {monthlyTrend.length} monthly intervals
          </span>
        </div>

        {monthlyTrend.length === 0 ? (
          <EmptyChartMessage message="No monthly exit timeline data for current filter selection." />
        ) : (
          <div className="h-[265px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{ top: 10, right: 18, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="totalExits"
                  name="Total Exits"
                  stroke={NAVY}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: NAVY }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="voluntaryExits"
                  name="Voluntary Exits"
                  stroke={TEAL}
                  strokeWidth={2}
                  dot={{ r: 3, fill: TEAL }}
                />
                <Line
                  type="monotone"
                  dataKey="involuntaryExits"
                  name="Involuntary Exits"
                  stroke={COBALT}
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: COBALT }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Row 4: Chart 6 (Workplace Factors Associated with Attrition) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              06. Workplace Factors Associated with Attrition
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare attrition rates across overtime, satisfaction, manager rating, work-life balance, pay band, and promotion gap
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {factorComparisons.map((f) => (
              <button
                key={f.factorKey}
                type="button"
                onClick={() => setSelectedFactorKey(f.factorKey)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedFactorKey === f.factorKey
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.factorTitle.replace(' (1–5)', '').replace(' (₹ Lakh)', '')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5">
            <div className="mb-2 text-xs font-medium text-blue-800 bg-blue-50/70 border border-blue-100 rounded-lg px-3 py-2">
              {activeFactor.summaryText}
            </div>
            <div className="h-[235px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeFactor.groups} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="group" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip
                    formatter={(value, _name, item) => {
                      const num = Number(value ?? 0);
                      const p = (item as { payload?: { headcount: number; exits: number } })?.payload;
                      return [
                        `${num.toFixed(2)}% (${p?.exits ?? 0} of ${p?.headcount ?? 0})`,
                        'Attrition Rate',
                      ];
                    }}
                  />
                  <Bar dataKey="attritionRate" name="Attrition Rate (%)" radius={[6, 6, 0, 0]} maxBarSize={52}>
                    {activeFactor.groups.map((g, i) => (
                      <Cell key={g.group} fill={i === 0 ? COBALT : i === 1 ? TEAL : NAVY} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Workplace Factor</th>
                  <th className="py-2 px-3 font-medium">Leaver Avg</th>
                  <th className="py-2 px-3 font-medium">Retained Avg</th>
                  <th className="py-2 px-3 font-medium">Higher-Risk Cohort</th>
                  <th className="py-2 pl-3 font-medium text-right">Spread</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {factorSummaryRows.map((row) => (
                  <tr key={row.factor} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{row.factor}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">{row.leaverMean}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">{row.retainedMean}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {row.highRiskSegment} (
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {row.highRiskRate.toFixed(1)}%
                      </span>
                      )
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-semibold text-blue-700">
                      {row.spreadPctPoints >= 0 ? '+' : ''}
                      {row.spreadPctPoints.toFixed(1)} pp
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2.5 text-[11px] text-slate-500">
              Note: Spread (percentage points) compares the higher-risk cohort against its benchmark peer cohort. Statistical associations highlight areas for management review rather than direct causation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
