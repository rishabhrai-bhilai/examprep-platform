// Small building blocks shared by the result page panels

export const cardClass = 'p-4 sm:p-5 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft'

// 12.5 -> "12.5", 12 -> "12", -0 -> "0"
export const fmt = (n, digits = 2) => {
  const v = Number(n)
  if (!Number.isFinite(v)) return '—'
  const s = `${Number(v.toFixed(digits))}`
  return s === '-0' ? '0' : s
}
export const pct = (n) => (n === null || n === undefined || !Number.isFinite(Number(n)) ? '—' : `${Math.round(n)}%`)

// 75 -> "1m 15s", 3700 -> "1h 1m"
export const formatSecs = (s) => {
  const n = Math.max(0, Math.round(Number(s) || 0))
  if (n >= 3600) return `${Math.floor(n / 3600)}h ${Math.floor((n % 3600) / 60)}m`
  if (n >= 60) return `${Math.floor(n / 60)}m ${n % 60}s`
  return `${n}s`
}

export function PanelTitle({ icon: Icon, title, subtitle, right }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark flex items-center gap-1.5">
          {Icon && <Icon size={15} className="text-primary shrink-0" />}
          <span>{title}</span>
        </h3>
        {subtitle && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

// Segmented control: [{ id, label }]
export function Segmented({ options, value, onChange, ariaLabel }) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="inline-flex p-0.5 rounded-btn bg-slate-100 dark:bg-slate-800/70 max-w-full overflow-x-auto scrollbar-none no-print">
      {options.map(o => (
        <button key={o.id} type="button" role="tab" aria-selected={value === o.id} onClick={() => onChange(o.id)}
          className={`px-3 py-1.5 rounded-[10px] text-[11px] font-bold whitespace-nowrap transition-colors ${
            value === o.id
              ? 'bg-card-light dark:bg-card-dark text-primary shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const OUTCOME = {
  c: { label: 'Correct', chip: 'bg-emerald-500 text-white border-emerald-500', dot: 'bg-emerald-500', stroke: '#10B981' },
  w: { label: 'Incorrect', chip: 'bg-rose-500 text-white border-rose-500', dot: 'bg-rose-500', stroke: '#F43F5E' },
  u: { label: 'Unattempted', chip: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700', dot: 'bg-slate-400', stroke: '#94A3B8' }
}

// A question number coloured by its outcome; tapping opens the review there
export function QuestionChip({ idx, outcome, onOpen }) {
  const o = OUTCOME[outcome] || OUTCOME.u
  return (
    <button type="button" onClick={() => onOpen?.(idx)} title={`Question ${idx + 1}: ${o.label}`}
      aria-label={`Question ${idx + 1}, ${o.label}. Open in review`}
      className={`h-7 min-w-7 px-1.5 rounded-md border text-[11px] font-bold tabular-nums transition-transform active:scale-95 hover:ring-2 hover:ring-primary/40 ${o.chip}`}>
      {idx + 1}
    </button>
  )
}

// Donut of correct / incorrect / unattempted counts
export function OutcomeDonut({ correct = 0, incorrect = 0, unanswered = 0, size = 96, label }) {
  const total = correct + incorrect + unanswered
  const r = 15.9155 // circumference 100
  let offset = 25
  const parts = [['c', correct], ['w', incorrect], ['u', unanswered]].filter(([, v]) => v > 0)
  return (
    <svg viewBox="0 0 42 42" width={size} height={size} role="img"
      aria-label={`${correct} correct, ${incorrect} incorrect, ${unanswered} unattempted`} className="shrink-0">
      <circle cx="21" cy="21" r={r} fill="none" strokeWidth="5" className="stroke-slate-100 dark:stroke-slate-800" />
      {total > 0 && parts.map(([k, v]) => {
        const len = (v / total) * 100
        const el = (
          <circle key={k} cx="21" cy="21" r={r} fill="none" stroke={OUTCOME[k].stroke} strokeWidth="5"
            strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={offset} />
        )
        offset -= len
        return el
      })}
      <text x="21" y="21" textAnchor="middle" dominantBaseline="central" className="fill-slate-800 dark:fill-slate-100" style={{ fontSize: 7, fontWeight: 800 }}>
        {label ?? total}
      </text>
    </svg>
  )
}

export function Legend({ items }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
      {items.map(it => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-sm ${it.dot}`} />{it.label}{it.value !== undefined && <strong className="font-bold">{it.value}</strong>}
        </span>
      ))}
    </div>
  )
}
