import { FileDown, FileText } from 'lucide-react';
import { StoryOutput } from '../types/hr';

interface StoryDeskProps {
  story: StoryOutput;
  onDownloadStoryPdf: () => void;
  onDownloadDashboardPdf: () => void;
}

export function StoryDesk({
  story,
  onDownloadStoryPdf,
  onDownloadDashboardPdf,
}: StoryDeskProps) {
  return (
    <div className="space-y-6">
      {/* Executive Story Header */}
      <div className="bg-[#0B192C] text-white rounded-xl p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-teal-300 font-medium">
              Context → Insight → Recommended Action Framework
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mt-1 text-balance">
              HR Attrition Storytelling Desk
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-2xl">
              Management narrative dynamically synthesized from the current filtered dataset. Every figure updates immediately as filters or uploaded workbooks change.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onDownloadStoryPdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-teal-600 hover:bg-teal-500 text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Download Story (PDF)
            </button>
            <button
              type="button"
              onClick={onDownloadDashboardPdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/15 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              Full Dashboard Report (PDF)
            </button>
          </div>
        </div>
      </div>

      {/* 1. CONTEXT & 2. INSIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="text-xs font-semibold text-teal-700 tracking-tight">
            01. Context
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mt-1 mb-3">
            Workforce Scope & Baseline
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            {story.contextParagraph}
          </p>

          <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
            {story.contextBullets.map((item) => (
              <li key={item} className="leading-relaxed">
                · {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="text-xs font-semibold text-blue-700 tracking-tight">
            02. Insight
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mt-1 mb-3 text-balance">
            {story.insightHeadline}
          </h3>

          <ul className="space-y-2.5 text-sm text-slate-700">
            {story.insightBullets.map((bullet) => (
              <li key={bullet} className="leading-relaxed pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                {bullet}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 3. RECOMMENDED ACTION (3 Evidence-Based HR Priorities) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="pb-4 mb-5 border-b border-slate-100 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-500">
              03. Recommended Action & HR Priorities
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
              Three Evidence-Based Retention Interventions
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Ranked by impact within active selection
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {story.actions.map((action) => (
            <article
              key={action.priority}
              className="rounded-xl bg-slate-50 border border-slate-200 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="text-xs font-mono font-semibold text-blue-700">
                  Priority 0{action.priority}
                </div>
                <h4 className="text-base font-semibold text-slate-900 mt-1 leading-snug">
                  {action.title}
                </h4>

                <div className="mt-4 space-y-3 text-xs leading-relaxed">
                  <div>
                    <div className="font-semibold text-slate-800">What HR Should Do</div>
                    <p className="text-slate-600 mt-0.5">{action.whatToDo}</p>
                  </div>

                  <div>
                    <div className="font-semibold text-slate-800">Why It Matters</div>
                    <p className="text-slate-600 mt-0.5">{action.whyItMatters}</p>
                  </div>

                  <div>
                    <div className="font-semibold text-slate-800">Supporting Finding</div>
                    <p className="text-slate-700 mt-0.5 font-medium">{action.supportingFinding}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-200 space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-teal-800">Measurable KPI: </span>
                  <span className="text-slate-700">{action.measurableKpi}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-800">Monitoring Cadence: </span>
                  <span className="text-slate-600">{action.monitoringFrequency}</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
          {story.methodologyNote}
        </p>
      </section>
    </div>
  );
}
