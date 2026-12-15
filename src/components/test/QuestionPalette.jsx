import { useMemo, useState } from 'react'
import { LayoutGrid, List, Info } from 'lucide-react'
import { questionPreview } from '../../utils/questionPreview'
import { buildSections, countStatuses, paletteStatus, STATUS_LEGEND, STATUS_STYLES } from './testUtils'

const VIEW_KEY = 'gate_palette_view'

// Plain one/two-line text for the list view: no figures, SVG or code blocks
const previewOf = (q) => questionPreview(String(q?.question || '').replace(/```[\s\S]*?```/g, ' ')).replace(/\[code\]/g, '').trim() || 'Question'

// The question palette of a running test, used by the desktop side panel and
// the phone drawer: questions grouped by section with progress and counts, a
// grid or list (with a short preview) view, the colour legend and a link to
// the instructions.
export default function QuestionPalette({ questions = [], answers = {}, flags = {}, visited = {}, currentIndex = 0, onJump, onShowInstructions, sections: sectionsProp, columns = 5 }) {
  const sections = useMemo(() => sectionsProp || buildSections(questions), [sectionsProp, questions])
  const [mode, setMode] = useState(() => {
    try { return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid' } catch { return 'grid' }
  })
  const changeMode = (m) => {
    setMode(m)
    try { localStorage.setItem(VIEW_KEY, m) } catch { /* storage may be blocked */ }
  }
  const previews = useMemo(() => (mode === 'list' ? questions.map(previewOf) : []), [mode, questions])
  const state = { answers, flags, visited }
  const gridCols = columns === 6 ? 'grid-cols-6' : 'grid-cols-5'

  return (
    <div className="flex flex-col min-h-0 h-full">
      {/* View toggle + instructions */}
      <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
        <div className="inline-flex p-0.5 rounded-btn bg-slate-100 dark:bg-slate-800" role="group" aria-label="Palette view">
          {[{ id: 'grid', label: 'Grid', Icon: LayoutGrid }, { id: 'list', label: 'List', Icon: List }].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => changeMode(id)}
              aria-pressed={mode === id}
              className={`h-7 px-2.5 inline-flex items-center gap-1 rounded-[10px] text-[11px] font-bold transition-colors ${
                mode === id ? 'bg-card-light dark:bg-card-dark text-primary shadow-xs' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Icon size={13} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
        {onShowInstructions && (
          <button type="button" onClick={onShowInstructions} className="h-7 px-2 inline-flex items-center gap-1 rounded-btn text-[11px] font-bold text-primary hover:bg-primary/10">
            <Info size={13} aria-hidden="true" /> Instructions
          </button>
        )}
      </div>

      {/* Sections */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 custom-scrollbar space-y-4">
        {sections.map((section) => {
          const c = countStatuses(questions, section.indices, state)
          const pct = c.total ? Math.round((c.answered / c.total) * 100) : 0
          return (
            <section key={section.id} aria-label={section.label}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 truncate">{section.label}</h4>
                <span className="text-[11px] font-bold tabular-nums text-slate-500 shrink-0">{c.answered}/{c.total}</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={c.total} aria-valuenow={c.answered} aria-label={`${section.label}: ${c.answered} of ${c.total} answered`}>
                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5 mb-2 text-[10px] font-semibold text-slate-500">
                <span><b className="text-emerald-600 dark:text-emerald-400">{c.answered}</b> answered</span>
                <span><b className="text-rose-600 dark:text-rose-400">{c.notAnswered}</b> not answered</span>
                <span><b className="text-slate-600 dark:text-slate-300">{c.notVisited}</b> not visited</span>
                <span><b className="text-amber-600 dark:text-amber-400">{c.marked}</b> marked</span>
              </div>

              {mode === 'grid' ? (
                <div className={`grid ${gridCols} gap-2 p-1`}>
                  {section.indices.map((idx) => {
                    const q = questions[idx]
                    const status = paletteStatus(q, state)
                    const isCurrent = idx === currentIndex
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => onJump?.(idx)}
                        aria-current={isCurrent ? 'true' : undefined}
                        aria-label={`Question ${idx + 1}, ${STATUS_LEGEND.find(l => l.id === status)?.label.toLowerCase()}`}
                        className={`h-9 w-full rounded-btn flex items-center justify-center text-xs font-semibold border transition-all ${STATUS_STYLES[status]} ${isCurrent ? 'ring-2 ring-primary ring-offset-1 ring-offset-card-light dark:ring-offset-card-dark font-bold' : ''}`}
                      >
                        {idx + 1}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <ul className="space-y-1">
                  {section.indices.map((idx) => {
                    const q = questions[idx]
                    const status = paletteStatus(q, state)
                    const isCurrent = idx === currentIndex
                    return (
                      <li key={q.id}>
                        <button
                          type="button"
                          onClick={() => onJump?.(idx)}
                          aria-current={isCurrent ? 'true' : undefined}
                          className={`w-full flex items-start gap-2.5 p-2 rounded-btn text-left transition-colors ${isCurrent ? 'bg-primary/10' : 'hover:bg-slate-50 dark:hover:bg-slate-900'}`}
                        >
                          <span className={`h-7 w-7 shrink-0 rounded-btn flex items-center justify-center text-[11px] font-bold border ${STATUS_STYLES[status]}`}>
                            {idx + 1}
                          </span>
                          <span className="flex-1 min-w-0 text-xs leading-snug text-slate-600 dark:text-slate-300 line-clamp-2">
                            {previews[idx]}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          )
        })}
      </div>

      {/* Legend */}
      <div className="border-t border-slate-100 dark:border-slate-800/40 pt-3 mt-3 grid grid-cols-2 gap-y-1.5 gap-x-3 text-[10px] font-semibold text-slate-500 shrink-0">
        {STATUS_LEGEND.map(l => (
          <div key={l.id} className="flex items-center gap-1.5 min-w-0">
            <span className={`h-3 w-3 rounded shrink-0 ${l.swatch}`} />
            <span className="truncate" title={l.label}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
