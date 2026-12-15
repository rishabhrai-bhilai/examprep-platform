import { Flag, Timer, MessageSquareWarning } from 'lucide-react'
import { answerType } from '../../utils/testAnswers'
import { formatClock, formatMarks, negativeMarks, questionMarks } from './testUtils'

// The strip above a question in a running test: its number, the time spent on
// it so far, the marks it carries (+ for correct, − for wrong), and the Report
// and Mark-for-review controls.
export default function QuestionMetaRow({ question, number, total, seconds = 0, flagged = false, onToggleFlag, onReport, showDifficulty = true }) {
  if (!question) return null
  const type = answerType(question)
  const plus = questionMarks(question)
  const minus = negativeMarks(question)

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs border-b border-slate-100 dark:border-slate-800/40 pb-3">
      <span className="inline-flex items-center h-7 px-2.5 rounded-btn bg-primary text-white font-extrabold tabular-nums" aria-label={`Question ${number} of ${total}`}>
        Q{number}<span className="font-semibold opacity-70">/{total}</span>
      </span>
      <span className="h-7 inline-flex items-center px-2 rounded-btn font-bold text-[10px] uppercase tracking-wide text-indigo-600 dark:text-indigo-300 bg-indigo-500/10">
        {type}
      </span>
      <span
        className="h-7 inline-flex items-center gap-1 px-2 rounded-btn font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300 bg-slate-500/10"
        title="Time spent on this question"
        aria-label={`Time on this question ${formatClock(seconds)}`}
      >
        <Timer size={13} aria-hidden="true" />
        {formatClock(seconds)}
      </span>
      {showDifficulty && question.difficulty && (
        <span className="hidden sm:inline-flex h-7 items-center px-2 rounded-btn font-semibold uppercase tracking-wider text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-800">
          {question.difficulty}
        </span>
      )}

      <div className="ml-auto flex items-center gap-1.5">
        <span className="h-7 inline-flex items-center px-2 rounded-btn font-bold tabular-nums text-emerald-700 dark:text-emerald-300 bg-emerald-500/10" title={`${formatMarks(plus)} ${Number(plus) === 1 ? 'mark' : 'marks'} for a correct answer`}>
          +{formatMarks(plus)}
        </span>
        <span
          className={`h-7 inline-flex items-center px-2 rounded-btn font-bold tabular-nums ${minus ? 'text-rose-700 dark:text-rose-300 bg-rose-500/10' : 'text-slate-500 bg-slate-500/10'}`}
          title={minus ? `${formatMarks(minus)} marks lost for a wrong answer` : 'No negative marking'}
        >
          −{formatMarks(minus)}
        </span>
        {onReport && (
          <button
            type="button"
            onClick={onReport}
            className="h-7 w-7 inline-flex items-center justify-center rounded-btn text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
            aria-label="Report a problem with this question"
            title="Report a problem with this question"
          >
            <MessageSquareWarning size={15} />
          </button>
        )}
        {onToggleFlag && (
          <button
            type="button"
            onClick={onToggleFlag}
            aria-pressed={flagged}
            className={`h-7 px-2 inline-flex items-center gap-1 rounded-btn font-semibold border transition-colors ${
              flagged
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
            title={flagged ? 'Remove the mark for review' : 'Mark this question for review'}
          >
            <Flag size={13} className={flagged ? 'fill-amber-500' : ''} aria-hidden="true" />
            <span>{flagged ? 'Marked' : 'Mark'}</span>
          </button>
        )}
      </div>
    </div>
  )
}
