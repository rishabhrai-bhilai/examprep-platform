import React from 'react'

// "12 correct · 5 wrong · 48 unattempted" for a finished test, compact enough for
// a table cell or a history card. Missing counts show as 0.
export default function ResultCounts({ correct, incorrect, unattempted, className = '' }) {
  const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0)
  return (
    <span className={`inline-flex items-center gap-2 font-bold whitespace-nowrap ${className}`}
      title={`${n(correct)} correct, ${n(incorrect)} wrong, ${n(unattempted)} unattempted`}>
      <span className="text-emerald-600 dark:text-emerald-400">{n(correct)}<span className="sr-only"> correct</span><span aria-hidden="true"> ✓</span></span>
      <span className="text-rose-600 dark:text-rose-400">{n(incorrect)}<span className="sr-only"> wrong</span><span aria-hidden="true"> ✗</span></span>
      <span className="text-slate-500">{n(unattempted)}<span className="sr-only"> unattempted</span><span aria-hidden="true"> –</span></span>
    </span>
  )
}
