import React, { useMemo, useState } from 'react'
import { LayoutGrid } from 'lucide-react'
import { sectionOf } from '../../../shared/testAnalytics.js'
import { cardClass, fmt, pct, formatSecs, PanelTitle, Segmented, OutcomeDonut, Legend, OUTCOME } from './ui'

const sum = (rows) => {
  const c = rows.filter(r => r.outcome === 'c').length
  const w = rows.filter(r => r.outcome === 'w').length
  return {
    total: rows.length,
    correct: c,
    incorrect: w,
    unanswered: rows.length - c - w,
    score: rows.reduce((t, r) => t + r.gained, 0),
    maxScore: rows.reduce((t, r) => t + r.marks, 0),
    time: rows.reduce((t, r) => t + r.time, 0),
    accuracy: c + w ? (c / (c + w)) * 100 : null
  }
}

// Overall, General Aptitude and Technical side by side: score, accuracy, time
// and a correct / incorrect / unattempted donut. `rows` come from
// reportInsights(); `sections` (optional) is comparison.sections for averages.
export default function SectionSummary({ rows, totalTime, sections, averageScore = null }) {
  const groups = useMemo(() => {
    const out = [{ id: 'overall', label: 'Overall', stats: sum(rows) }]
    for (const name of ['General Aptitude', 'Technical']) {
      const rs = rows.filter(r => sectionOf(r.q.subject) === name)
      if (rs.length && rs.length < rows.length) out.push({ id: name, label: name, stats: sum(rs) })
    }
    return out
  }, [rows])
  const [active, setActive] = useState('overall')
  const g = groups.find(x => x.id === active) || groups[0]
  if (!g || !g.stats.total) return null
  const s = g.stats

  // Average for this section from the comparison (overall: the sum of sections)
  let avg = null
  if (Array.isArray(sections) && sections.length) {
    if (g.id === 'overall') {
      // The paper's own average, not a sum of rounded section averages
      avg = averageScore ?? sections.reduce((t, x) => t + (x.averageScore || 0), 0)
    } else {
      const sec = sections.find(x => x.name === g.id)
      if (sec) avg = sec.averageScore
    }
  }
  const scorePct = s.maxScore ? Math.max(0, (s.score / s.maxScore) * 100) : 0
  const avgPct = avg !== null && s.maxScore ? Math.max(0, Math.min(100, (avg / s.maxScore) * 100)) : null
  const timeShare = totalTime > 0 ? (s.time / totalTime) * 100 : null

  return (
    <div className={`${cardClass} space-y-4`}>
      <PanelTitle icon={LayoutGrid} title="Sectional summary" subtitle="Your marks, accuracy and time in each section of the paper." />
      {groups.length > 1 && (
        <Segmented ariaLabel="Section" options={groups.map(x => ({ id: x.id, label: x.label }))} value={g.id} onChange={setActive} />
      )}

      <div className="flex items-center gap-4 sm:gap-6">
        <OutcomeDonut correct={s.correct} incorrect={s.incorrect} unanswered={s.unanswered} size={104} label={`${s.correct + s.incorrect}/${s.total}`} />
        <div className="flex-1 min-w-0 space-y-3">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Score</span>
              <span className="text-sm font-black text-text-primary-light dark:text-text-primary-dark tabular-nums">
                {fmt(s.score)} <span className="text-slate-400 font-bold">/ {fmt(s.maxScore)}</span>
              </span>
            </div>
            <div className="relative h-2 mt-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-visible">
              <div className="h-full rounded-full bg-primary" style={{ width: `${scorePct}%` }} />
              {avgPct !== null && (
                <span className="absolute -top-1 h-4 w-0.5 bg-amber-500 rounded" style={{ left: `calc(${avgPct}% - 1px)` }} title={`Average ${fmt(avg)}`} />
              )}
            </div>
            {avg !== null && <p className="text-[10px] text-slate-500 mt-1"><span className="inline-block h-2 w-0.5 bg-amber-500 align-middle mr-1" />Average of all participants: {fmt(avg)}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Accuracy</span>
              <span className="text-base font-black text-text-primary-light dark:text-text-primary-dark">{pct(s.accuracy)}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Time spent</span>
              <span className="text-base font-black text-text-primary-light dark:text-text-primary-dark">{formatSecs(s.time)}</span>
              {g.id !== 'overall' && timeShare !== null && <span className="text-[10px] text-slate-500 block">{Math.round(timeShare)}% of {formatSecs(totalTime)}</span>}
              {g.id === 'overall' && totalTime > 0 && <span className="text-[10px] text-slate-500 block">of {formatSecs(totalTime)} used</span>}
            </div>
          </div>
        </div>
      </div>
      <Legend items={[
        { label: 'Correct', dot: OUTCOME.c.dot, value: s.correct },
        { label: 'Incorrect', dot: OUTCOME.w.dot, value: s.incorrect },
        { label: 'Unattempted', dot: OUTCOME.u.dot, value: s.unanswered }
      ]} />
    </div>
  )
}
