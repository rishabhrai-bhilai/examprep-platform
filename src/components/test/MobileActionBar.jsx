import { ChevronLeft, ChevronRight, Flag, RotateCcw, LayoutGrid } from 'lucide-react'

// Exam-style actions under the question on phones: back, Mark & Next, Clear
// and Save & Next. On the last question Save & Next opens the palette to review.
export default function MobileActionBar({ onPrev, onMarkNext, onClear, onSaveNext, onReview, canPrev = true, canClear = true, isLast = false }) {
  return (
    <div className="md:hidden shrink-0 flex items-stretch gap-1.5 pt-2 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={onPrev}
        disabled={!canPrev}
        aria-label="Previous question"
        className="h-11 w-10 shrink-0 rounded-btn border border-slate-200 dark:border-slate-800 bg-card-light dark:bg-card-dark text-slate-600 dark:text-slate-300 flex items-center justify-center disabled:opacity-40"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        onClick={onMarkNext}
        className="h-11 flex-1 min-w-0 px-2 rounded-btn border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-bold flex items-center justify-center gap-1"
      >
        <Flag size={13} aria-hidden="true" />
        <span className="truncate">{isLast ? 'Mark' : 'Mark & Next'}</span>
      </button>
      <button
        type="button"
        onClick={onClear}
        disabled={!canClear}
        className="h-11 shrink-0 px-3 rounded-btn border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40"
      >
        <RotateCcw size={13} aria-hidden="true" />
        Clear
      </button>
      <button
        type="button"
        onClick={isLast ? onReview : onSaveNext}
        className="h-11 flex-1 min-w-0 px-2 rounded-btn bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center justify-center gap-1 shadow-sm"
      >
        <span className="truncate">{isLast ? 'Save & Review' : 'Save & Next'}</span>
        {isLast ? <LayoutGrid size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
      </button>
    </div>
  )
}
