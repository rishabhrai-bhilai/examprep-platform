import React, { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { cardClass, fmt, formatSecs, PanelTitle } from './ui'

const METRICS = [
  { id: 'score', label: 'Score', show: (v, max) => `${fmt(v)}${max ? `/${max}` : ''}`, better: 'high' },
  { id: 'accuracy', label: 'Accuracy', show: (v) => `${Math.round(v)}%`, better: 'high' },
  { id: 'attempted', label: 'Attempted', show: (v) => fmt(v, 1), better: 'high' },
  { id: 'correct', label: 'Correct', show: (v) => fmt(v, 1), better: 'high' },
  { id: 'incorrect', label: 'Incorrect', show: (v) => fmt(v, 1), better: 'low' },
  { id: 'timeTaken', label: 'Time', show: (v) => formatSecs(v), better: 'low' }
]

const BARS = [
  { key: 'you', label: 'You', fill: 'fill-primary' },
  { key: 'topper', label: 'Topper', fill: 'fill-emerald-500' },
  { key: 'average', label: 'Average', fill: 'fill-slate-400 dark:fill-slate-500' }
]

const takeaway = (metric, you, topper, average) => {
  if (you === null || average === null) return ''
  const m = METRICS.find(x => x.id === metric)
  const diff = you - average
  if (Math.abs(diff) < 1e-9) return `You are exactly at the average for ${m.label.toLowerCase()}.`
  const good = m.better === 'high' ? diff > 0 : diff < 0
  const amount = metric === 'timeTaken' ? formatSecs(Math.abs(diff)) : metric === 'accuracy' ? `${Math.round(Math.abs(diff))} points` : fmt(Math.abs(diff), 1)
  const word = metric === 'timeTaken' ? (diff > 0 ? 'more time' : 'less time') : diff > 0 ? 'above' : 'below'
  const gap = topper !== null && metric !== 'timeTaken' && metric !== 'incorrect' && topper > you
    ? ` The topper is ${metric === 'accuracy' ? `${Math.round(topper - you)} points` : fmt(topper - you, 1)} ahead.` : ''
  return `${metric === 'timeTaken' ? `You used ${amount} ${word} than the average` : `You are ${amount} ${word} the average`}${good ? ', a good sign.' : '.'}${gap}`
}

// You, the topper and the average on one metric at a time.
// `comparison` needs you / topper / average (server compareAttempt).
export default function CompareBars({ comparison }) {
  const [metric, setMetric] = useState('score')
  if (!comparison?.you || !comparison?.topper || !comparison?.average) return null
  const m = METRICS.find(x => x.id === metric)
  const values = BARS.map(b => {
    const v = comparison[b.key]?.[metric]
    return { ...b, value: Number.isFinite(Number(v)) && v !== null ? Number(v) : null }
  })
  const available = values.some(v => v.value !== null)
  const max = Math.max(1e-9, ...values.map(v => Math.abs(v.value || 0)), metric === 'accuracy' ? 100 : 0)

  const W = 300, H = 150, top = 18, base = 128, barW = 56
  const gap = (W - barW * 3) / 4

  return (
    <div className={`${cardClass} space-y-4`}>
      <PanelTitle icon={BarChart3} title="You vs topper vs average"
        subtitle={`Compared with the first attempts of ${comparison.participants} ${comparison.participants === 1 ? 'student' : 'students'}.`} />
      <div className="flex gap-1.5 overflow-x-auto scrollbar-none -mx-1 px-1 no-print">
        {METRICS.map(x => (
          <button key={x.id} type="button" onClick={() => setMetric(x.id)} aria-pressed={metric === x.id}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold border whitespace-nowrap transition-colors ${
              metric === x.id ? 'bg-primary border-primary text-white' : 'border-border-light dark:border-border-dark text-slate-600 dark:text-slate-300 hover:border-primary/60'
            }`}>
            {x.label}
          </button>
        ))}
      </div>
      {available ? (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md mx-auto h-auto" role="img"
          aria-label={values.map(v => `${v.label}: ${v.value === null ? 'not available' : m.show(v.value, metric === 'score' ? comparison.maxScore : null)}`).join(', ')}>
          <line x1="8" x2={W - 8} y1={base} y2={base} className="stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
          {values.map((v, i) => {
            const x = gap + i * (barW + gap)
            const h = v.value === null ? 0 : Math.max(2, (Math.max(0, v.value) / max) * (base - top))
            return (
              <g key={v.key}>
                <rect x={x} y={base - h} width={barW} height={h} rx="6" className={v.fill} />
                <text x={x + barW / 2} y={base - h - 5} textAnchor="middle" className="fill-slate-700 dark:fill-slate-200" style={{ fontSize: 11, fontWeight: 800 }}>
                  {v.value === null ? '—' : m.show(v.value, null)}
                </text>
                <text x={x + barW / 2} y={base + 15} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400" style={{ fontSize: 10, fontWeight: 700 }}>
                  {v.label}
                </text>
              </g>
            )
          })}
        </svg>
      ) : (
        <p className="text-xs text-slate-500 text-center py-6">Not recorded for this paper.</p>
      )}
      <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
        {takeaway(metric, values[0].value, values[1].value, values[2].value)}
      </p>
    </div>
  )
}
