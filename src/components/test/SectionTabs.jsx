import { hasAnswer } from '../../utils/testAnswers'
import { sectionOfIndex } from './testUtils'

// Section tabs under the test header (General Aptitude / Technical). Tapping
// one jumps to its first question; the active tab follows the current one.
// Hidden when the test has a single section.
export default function SectionTabs({ sections = [], questions = [], answers = {}, currentIndex = 0, onJump }) {
  if (sections.length < 2) return null
  const active = sectionOfIndex(sections, currentIndex)
  return (
    <div className="shrink-0 border-b border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark px-3 md:px-6" role="tablist" aria-label="Sections">
      <div className="flex gap-1 overflow-x-auto no-scrollbar">
        {sections.map(s => {
          const isActive = s.id === active?.id
          const answered = s.indices.filter(i => questions[i] && hasAnswer(answers[questions[i].id])).length
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onJump?.(s.indices[0])}
              className={`shrink-0 h-10 px-3 inline-flex items-center gap-2 text-xs font-bold border-b-2 transition-colors ${
                isActive ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <span>{s.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${isActive ? 'bg-primary/10' : 'bg-slate-100 dark:bg-slate-800'}`}>
                {answered}/{s.indices.length}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
