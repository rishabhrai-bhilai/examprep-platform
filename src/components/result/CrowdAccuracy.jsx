import React from 'react'
import { Users } from 'lucide-react'

// How everyone else did on one question, from comparison.questionStats
// (stat: { attempts: answered, correctPct, seen }); outcome is yours: 'c' | 'w' | 'u'
export default function CrowdAccuracy({ stat, outcome, className = '' }) {
  if (!stat || !(stat.attempts > 0)) return null
  const p = Math.round(stat.correctPct)
  let note = ''
  if (p >= 70 && outcome === 'w') note = 'Most students got this; you did not.'
  else if (p >= 70 && outcome === 'u') note = 'Most students got this; worth attempting.'
  else if (p <= 30 && outcome === 'c') note = 'Few students got this; well done.'
  else if (p <= 30 && outcome !== 'c') note = 'A tough one for most students.'
  const tone = p >= 70 ? 'bg-emerald-500' : p <= 30 ? 'bg-rose-500' : 'bg-amber-500'
  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300 ${className}`}>
      <Users size={12} className="text-slate-400 shrink-0" />
      <span>
        <strong className="font-bold">{p}%</strong> of the {stat.attempts} {stat.attempts === 1 ? 'student' : 'students'} who answered got this right
      </span>
      <span className="h-1.5 w-16 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
        <span className={`block h-full ${tone}`} style={{ width: `${p}%` }} />
      </span>
      {note && <span className={`font-bold ${outcome === 'c' ? 'text-emerald-600 dark:text-emerald-400' : outcome === 'w' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'}`}>{note}</span>}
    </div>
  )
}
