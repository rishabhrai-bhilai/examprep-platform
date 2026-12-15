import React from 'react'
import { LineChart } from 'lucide-react'
import { cardClass, fmt, PanelTitle } from './ui'

// Rank you would have at score T: the rank at the highest listed score not above
// T (points are [{ score, rank }], best first; sampled curves make it approximate)
export const rankAt = (points, T) => {
  const p = points.find(x => x.score <= T + 1e-9)
  return p ? p.rank : (points[points.length - 1]?.rank ?? 1) + 1
}

// Line of marks against rank among everyone's first attempts, with yours marked
export default function MarksVsRank({ comparison }) {
  const points = comparison?.marksVsRank
  if (!Array.isArray(points) || points.length < 2) return null
  const { yourScore, rank, maxScore, participants } = comparison
  const step = Math.max(1, Math.round((maxScore || 100) / 10))
  const target = yourScore + step
  const better = rank > 1 ? rankAt(points, target) : 1

  const W = 340, H = 200, L = 38, R = 12, T = 12, B = 30
  const minS = Math.min(0, ...points.map(p => p.score))
  const maxS = Math.max(...points.map(p => p.score), minS + 1)
  const maxRank = Math.max(...points.map(p => p.rank), 2)
  const x = (s) => L + ((s - minS) / (maxS - minS)) * (W - L - R)
  const y = (r) => T + ((r - 1) / (maxRank - 1)) * (H - T - B)
  const ordered = [...points].sort((a, b) => a.score - b.score)
  const d = ordered.map((p, i) => `${i ? 'L' : 'M'}${x(p.score).toFixed(1)},${y(p.rank).toFixed(1)}`).join(' ')
  const ticksX = [minS, (minS + maxS) / 2, maxS]
  const ticksY = [1, Math.round((1 + maxRank) / 2), maxRank]

  let sentence
  if (rank === 1) sentence = `You have the top score among ${participants} students.`
  else if (better < rank) sentence = `Scoring ${step} more ${step === 1 ? 'mark' : 'marks'} (${fmt(target)}) would have moved you from rank ${rank} to about rank ${better}.`
  else sentence = `Scoring ${step} more ${step === 1 ? 'mark' : 'marks'} would not change your rank much here; the scores above you are spread out.`

  return (
    <div className={`${cardClass} space-y-3`}>
      <PanelTitle icon={LineChart} title="Marks vs rank" subtitle="Where each score landed among everyone's first attempts. Your point is highlighted." />
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Marks against rank. You: ${fmt(yourScore)} marks, rank ${rank}.`}>
        {ticksY.map(r => (
          <g key={`y${r}`}>
            <line x1={L} x2={W - R} y1={y(r)} y2={y(r)} className="stroke-slate-200 dark:stroke-slate-800" strokeDasharray="3 3" strokeWidth="0.75" />
            <text x={L - 6} y={y(r) + 3} textAnchor="end" className="fill-slate-400" style={{ fontSize: 9, fontWeight: 700 }}>{r}</text>
          </g>
        ))}
        {ticksX.map((s, i) => (
          <text key={`x${i}`} x={x(s)} y={H - B + 14} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} className="fill-slate-400" style={{ fontSize: 9, fontWeight: 700 }}>{fmt(s, 1)}</text>
        ))}
        <text x={(L + W - R) / 2} y={H - 3} textAnchor="middle" className="fill-slate-500" style={{ fontSize: 9, fontWeight: 700 }}>Marks</text>
        <text x={10} y={(T + H - B) / 2} textAnchor="middle" transform={`rotate(-90 10 ${(T + H - B) / 2})`} className="fill-slate-500" style={{ fontSize: 9, fontWeight: 700 }}>Rank</text>
        <path d={d} fill="none" className="stroke-primary" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {rank > 1 && better < rank && (
          <g>
            <line x1={x(yourScore)} y1={y(rank)} x2={x(Math.min(target, maxS))} y2={y(better)} className="stroke-emerald-500" strokeWidth="1.25" strokeDasharray="4 3" />
            <circle cx={x(Math.min(target, maxS))} cy={y(better)} r="4" className="fill-emerald-500" />
          </g>
        )}
        <circle cx={x(yourScore)} cy={y(rank)} r="6" className="fill-primary stroke-white dark:stroke-slate-900" strokeWidth="2" />
        <text x={x(yourScore)} y={y(rank) < 30 ? y(rank) + 18 : y(rank) - 10} textAnchor={x(yourScore) > W - 60 ? 'end' : x(yourScore) < L + 30 ? 'start' : 'middle'}
          className="fill-primary" style={{ fontSize: 10, fontWeight: 800 }}>You · #{rank}</text>
      </svg>
      <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">{sentence}</p>
    </div>
  )
}
