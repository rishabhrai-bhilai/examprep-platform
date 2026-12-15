import React, { useMemo, useState } from 'react'
import { ChevronDown, Scale } from 'lucide-react'
import { getTags } from '../../utils/topics'
import { cardClass, PanelTitle, Segmented, QuestionChip, Legend, OUTCOME } from './ui'

const STRONG_AT = 60 // % of a subject's questions answered correctly

const group = (rows, keyOf) => {
  const map = new Map()
  for (const r of rows) {
    const k = keyOf(r)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(r)
  }
  return [...map].map(([name, rs]) => {
    const correct = rs.filter(r => r.outcome === 'c').length
    return { name, rows: rs, correct, total: rs.length, pct: (correct / rs.length) * 100 }
  })
}

// Subjects split into strong and weak by the share of their questions answered
// correctly, each expandable to its topics, with every question as a chip that
// opens the review at that question.
export default function StrengthsWeaknesses({ rows, onOpenQuestion }) {
  const subjects = useMemo(() => group(rows, r => r.q.subject || 'General Aptitude').map(s => ({
    ...s,
    topics: group(s.rows, r => getTags(r.q)[0]?.topic || r.q.topic || 'General').sort((a, b) => a.pct - b.pct)
  })), [rows])
  const strong = subjects.filter(s => s.pct >= STRONG_AT).sort((a, b) => b.pct - a.pct)
  const weak = subjects.filter(s => s.pct < STRONG_AT).sort((a, b) => a.pct - b.pct)
  const [mode, setMode] = useState(weak.length ? 'weak' : 'strong')
  const [open, setOpen] = useState(null)
  if (!subjects.length) return null
  const list = mode === 'strong' ? strong : weak

  return (
    <div className={`${cardClass} space-y-4`}>
      <PanelTitle icon={Scale} title="Strengths and weaknesses"
        subtitle={`Strong: you got ${STRONG_AT}% or more of a subject's questions right. Weak: below ${STRONG_AT}%. Tap a question number to see its solution.`} />
      <Segmented ariaLabel="Strong or weak subjects" value={mode} onChange={(m) => { setMode(m); setOpen(null) }}
        options={[{ id: 'strong', label: `Strong (${strong.length})` }, { id: 'weak', label: `Weak (${weak.length})` }]} />

      {list.length === 0 ? (
        <p className="text-xs text-slate-500 py-2">
          {mode === 'strong' ? `No subject reached ${STRONG_AT}% correct in this test yet.` : `Every subject reached ${STRONG_AT}% correct. Well done.`}
        </p>
      ) : (
        <ul className="divide-y divide-border-light dark:divide-border-dark">
          {list.map(s => {
            const isOpen = open === s.name
            return (
              <li key={s.name} className="py-3 first:pt-0 last:pb-0 space-y-2">
                <button type="button" onClick={() => setOpen(isOpen ? null : s.name)} aria-expanded={isOpen}
                  className="w-full text-left space-y-1.5 group">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-200 truncate">{s.name}</span>
                    <span className="shrink-0 flex items-center gap-1.5 font-bold tabular-nums text-slate-600 dark:text-slate-300">
                      {Math.round(s.pct)}% <span className="font-semibold text-slate-400">({s.correct}/{s.total})</span>
                      {s.topics.length > 1 && <ChevronDown size={14} className={`text-slate-400 transition-transform no-print ${isOpen ? 'rotate-180' : ''}`} />}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className={`h-full rounded-full ${s.pct >= STRONG_AT ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${s.pct}%` }} />
                  </div>
                </button>
                {!isOpen || s.topics.length <= 1 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {s.rows.map(r => <QuestionChip key={r.q.id} idx={r.idx} outcome={r.outcome} onOpen={onOpenQuestion} />)}
                  </div>
                ) : (
                  <div className="space-y-2.5 pl-2 border-l-2 border-primary/20">
                    {s.topics.map(t => (
                      <div key={t.name} className="space-y-1">
                        <div className="flex justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">{t.name}</span>
                          <span className="shrink-0 font-bold tabular-nums text-slate-500">{Math.round(t.pct)}% ({t.correct}/{t.total})</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {t.rows.map(r => <QuestionChip key={r.q.id} idx={r.idx} outcome={r.outcome} onOpen={onOpenQuestion} />)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <Legend items={[{ label: 'Correct', dot: OUTCOME.c.dot }, { label: 'Incorrect', dot: OUTCOME.w.dot }, { label: 'Unattempted', dot: OUTCOME.u.dot }]} />
    </div>
  )
}
