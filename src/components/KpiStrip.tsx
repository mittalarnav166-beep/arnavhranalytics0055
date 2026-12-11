import { KpiMetrics } from '../types/hr';

interface KpiStripProps {
  kpis: KpiMetrics;
}

export function KpiStrip({ kpis }: KpiStripProps) {
  const rateLevel =
    kpis.overallAttritionRate >= 25
      ? { label: 'Elevated risk', color: 'text-red-700' }
      : kpis.overallAttritionRate >= 15
        ? { label: 'Moderate watch', color: 'text-amber-700' }
        : { label: 'Controlled band', color: 'text-teal-700' };

  const cards = [
    {
      title: 'Total Headcount',
      value: kpis.totalHeadcount.toLocaleString(),
      subtext: `${kpis.activeEmployees.toLocaleString()} active retained · Denominator base`,
      emphasis: 'text-slate-900',
      noteColor: 'text-slate-500',
    },
    {
      title: 'Total Employees Exited',
      value: kpis.totalExits.toLocaleString(),
      subtext: `${kpis.involuntaryExits.toLocaleString()} involuntary · ${kpis.voluntaryExits.toLocaleString()} voluntary`,
      emphasis: 'text-slate-900',
      noteColor: 'text-slate-500',
    },
    {
      title: 'Overall Attrition Rate',
      value: `${kpis.overallAttritionRate.toFixed(2)}%`,
      subtext: `${rateLevel.label} · Exits / Headcount`,
      emphasis: 'text-blue-700',
      noteColor: rateLevel.color,
    },
    {
      title: 'Voluntary Exits',
      value: kpis.voluntaryExits.toLocaleString(),
      subtext: `${((kpis.voluntaryExits / Math.max(1, kpis.totalHeadcount)) * 100).toFixed(2)}% of total headcount`,
      emphasis: 'text-teal-700',
      noteColor: 'text-slate-500',
    },
    {
      title: 'Voluntary Share of Exits',
      value: `${kpis.voluntaryShareOfExits.toFixed(1)}%`,
      subtext:
        kpis.totalExits > 0
          ? `${kpis.voluntaryExits} of ${kpis.totalExits} total separations`
          : 'No exits in current selection',
      emphasis: 'text-slate-900',
      noteColor: 'text-slate-500',
    },
    {
      title: 'Avg Tenure of Leavers',
      value: `${kpis.avgTenureLeavers.toFixed(2)} yrs`,
      subtext: `Retained staff avg ${kpis.avgTenureActive.toFixed(2)} yrs`,
      emphasis: 'text-slate-900',
      noteColor: 'text-slate-500',
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between transition-colors hover:border-slate-300"
        >
          <div className="text-xs font-medium text-slate-500 tracking-tight truncate">
            {card.title}
          </div>
          <div className={`mt-2 text-2xl font-bold font-mono tabular-nums tracking-tight ${card.emphasis}`}>
            {card.value}
          </div>
          <div className={`mt-2 text-xs leading-snug ${card.noteColor}`}>
            {card.subtext}
          </div>
        </div>
      ))}
    </section>
  );
}
