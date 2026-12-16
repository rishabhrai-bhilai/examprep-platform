import React from 'react'
import { Gauge, AlertTriangle, TrendingUp, Hourglass, Timer, Flag, ListChecks, Ruler } from 'lucide-react'
import { cardClass, fmt, pct, formatSecs, PanelTitle, QuestionChip } from './ui'

// One analysis card: a headline number, a short takeaway and optional detail
function Insight({ icon, title, value, unit, takeaway, tone = 'text-text-primary-light dark:text-text-primary-dark', children }) {
  return (
    <div className={`${cardClass} space-y-3 break-inside-avoid`}>
      <PanelTitle icon={icon} title={title} />
      {value !== undefined && (
        <div className="flex items-baseline gap-1.5">
          <span className={`text-2xl font-black tabular-nums ${tone}`}>{value}</span>
          {unit && <span className="text-[11px] font-semibold text-slate-400">{unit}</span>}
        </div>
      )}
      {children}
      {takeaway && <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">{takeaway}</p>}
    </div>
  )
}

const Chips = ({ list, outcome, onOpen }) => list.length > 0 && (
  <div className="flex flex-wrap gap-1.5">
    {list.map(i => <QuestionChip key={i} idx={i} outcome={outcome} onOpen={onOpen} />)}
  </div>
)

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

// 3.1 accuracy by difficulty, 3.2 careless errors, 3.4 ceiling, 5.8 MSQ pattern, 5.9 NAT near-misses
export function AccuracyInsights({ insights, onOpenQuestion }) {
  if (!insights?.rows?.length) return null
  const { difficulty, careless, ceiling, msq, nat } = insights
  const answeredAny = insights.rows.some(r => r.outcome !== 'u')
  const levelTone = { Easy: 'bg-emerald-500', Medium: 'bg-amber-500', Hard: 'bg-rose-500' }

  // Lowest accuracy level, for the takeaway
  const rated = difficulty.filter(d => d.accuracy !== null)
  const worst = rated.length > 1 ? [...rated].sort((a, b) => a.accuracy - b.accuracy)[0] : null
  const easy = difficulty.find(d => d.level === 'Easy')
  let diffTakeaway = 'Answer a few questions to see how difficulty affects your accuracy.'
  if (worst) {
    diffTakeaway = worst.level === 'Hard'
      ? 'You lose the most on Hard questions, which is normal. Keep Easy and Medium accuracy high.'
      : `Your accuracy is lowest on ${worst.level} questions. These marks are more fixable than Hard ones.`
  } else if (rated.length === 1) {
    diffTakeaway = `All your answers were on ${rated[0].level} questions.`
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      {difficulty.length > 0 && (
        <Insight icon={Gauge} title="Accuracy by difficulty" takeaway={diffTakeaway}>
          <div className="space-y-2.5">
            {difficulty.map(d => (
              <div key={d.level} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-bold text-slate-600 dark:text-slate-300">{d.level} <span className="font-semibold text-slate-400">· {d.correct + d.incorrect}/{d.total} attempted</span></span>
                  <span className="font-bold tabular-nums text-slate-700 dark:text-slate-200">{pct(d.accuracy)} <span className="text-slate-400 font-semibold">· {fmt(d.marksObtained)}/{fmt(d.marksMax)} marks</span></span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className={`h-full rounded-full ${levelTone[d.level]}`} style={{ width: `${d.accuracy ?? 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Insight>
      )}

      {easy && answeredAny && (
        <Insight icon={AlertTriangle} title="Careless errors"
          value={careless.rate === null ? '—' : pct(careless.rate)}
          unit={careless.answered ? `of ${careless.answered} answered Easy questions wrong` : 'no Easy questions answered'}
          tone={careless.wrong ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}
          takeaway={careless.wrong
            ? `${plural(careless.wrong, 'Easy question')} went wrong${careless.shareOfWrong !== null ? ` (${Math.round(careless.shareOfWrong)}% of all your mistakes)` : ''}, costing ${fmt(careless.marksLost)} marks. Slow down and re-check these; they are the cheapest marks to win back.`
            : 'No mistakes on Easy questions. Your basics held up.'}>
          <Chips list={careless.questions} outcome="w" onOpen={onOpenQuestion} />
        </Insight>
      )}

      {ceiling.ceiling > 0 && (
        <Insight icon={TrendingUp} title="Your ceiling on Easy + Medium"
          value={fmt(ceiling.headroom)} unit={`marks left on Easy and Medium questions (you got ${fmt(ceiling.achieved)} of ${fmt(ceiling.ceiling)})`}
          tone={ceiling.headroom > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}
          takeaway={ceiling.headroom > 0
            ? `Getting every Easy and Medium question right would add ${fmt(ceiling.headroom)} marks${ceiling.hardMax ? `, without touching the ${fmt(ceiling.hardMax)} marks of Hard questions` : ''}. These are the most fixable marks.`
            : 'You took every mark on offer from Easy and Medium questions.'}>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, (ceiling.achieved / ceiling.ceiling) * 100))}%` }} />
          </div>
        </Insight>
      )}

      {msq.wrong > 0 && (
        <Insight icon={ListChecks} title="How your MSQs went wrong"
          value={msq.wrong} unit={`wrong MSQ${msq.wrong === 1 ? '' : 's'}`}
          takeaway={msq.over > msq.under
            ? 'You mostly ticked an extra option. GATE gives no partial credit, so select only options you can prove.'
            : msq.under > msq.over
              ? 'You mostly missed a correct option. Check every option on its own before moving on.'
              : 'There is no partial credit on MSQs: one extra or one missing option costs the whole question.'}>
          <div className="grid grid-cols-2 gap-2 text-center">
            {[
              ['Picked an extra option', msq.over],
              ['Missed a correct option', msq.under],
              ['Both', msq.mixed],
              ['None right', msq.disjoint]
            ].map(([label, n]) => (
              <div key={label} className="rounded-btn bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark py-2">
                <span className="block text-lg font-black tabular-nums">{n}</span>
                <span className="block text-[10px] font-semibold text-slate-500">{label}</span>
              </div>
            ))}
          </div>
          {msq.avgPicked !== null && (
            <p className="text-[11px] text-slate-500">On these you picked {fmt(msq.avgPicked, 1)} options on average; the keys had {fmt(msq.avgKey, 1)}.</p>
          )}
          <Chips list={msq.items.map(m => m.idx)} outcome="w" onOpen={onOpenQuestion} />
        </Insight>
      )}

      {nat.wrong > 0 && (
        <Insight icon={Ruler} title="NAT near-misses"
          value={nat.nearMiss} unit={`of ${plural(nat.wrong, 'wrong NAT answer')} within 2% of the key`}
          tone={nat.nearMiss ? 'text-amber-600 dark:text-amber-400' : 'text-text-primary-light dark:text-text-primary-dark'}
          takeaway={nat.nearMiss + nat.signFlip + nat.powerOf10 > 0
            ? `${[
                nat.nearMiss && `${plural(nat.nearMiss, 'answer')} only off by rounding or precision`,
                nat.signFlip && `${plural(nat.signFlip, 'sign error')}`,
                nat.powerOf10 && `${plural(nat.powerOf10, 'power-of-10 slip')} (units or decimal point)`
              ].filter(Boolean).join(', ')}. Your method was right; keep more decimal places and round only at the end.`
            : 'Your wrong NAT answers were far from the key, so the method needs work, not the rounding.'}>
          <div className="space-y-1">
            {nat.items.slice(0, 6).map(m => (
              <div key={m.idx} className="flex items-center gap-2 text-[11px]">
                <QuestionChip idx={m.idx} outcome="w" onOpen={onOpenQuestion} />
                <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                  You {fmt(m.value, 4)} · key {fmt(m.key, 4)}
                </span>
                <span className={`ml-auto font-bold ${m.nearMiss ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>
                  {m.nearMiss ? 'Near-miss' : m.signFlip ? 'Sign' : m.powerOf10 ? 'Decimal slip' : `${Math.round(m.relError * 100)}% off`}
                </span>
              </div>
            ))}
          </div>
        </Insight>
      )}
    </div>
  )
}

// 4.7 time vs a marks-aware budget, 4.9 time sunk into wrong answers,
// 4.11 rushed vs overthought, 4.17 flags (only when the test saved them)
export function TimeInsights({ insights, onOpenQuestion }) {
  if (!insights?.rows?.length) return null
  const { pace, sunk, tempo, flags } = insights
  if (!pace.timedCount) return null

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      <Insight icon={Timer} title="Time vs your budget"
        value={pace.withinShare === null ? '—' : pct(pace.withinShare)}
        unit="of questions within 0.5–1.5× their budget"
        takeaway={`Budget: ${formatSecs(pace.perMark)} per mark, so a 2-mark question deserves twice a 1-mark one. ${
          pace.medianRatio === null ? '' : pace.medianRatio > 1.2
            ? `Your typical question took ${fmt(pace.medianRatio, 1)}× its budget; aim to move on sooner.`
            : pace.medianRatio < 0.6
              ? `Your typical question took only ${fmt(pace.medianRatio, 1)}× its budget, so you had time to double-check.`
              : `Your typical question took ${fmt(pace.medianRatio, 1)}× its budget, a steady pace.`}`}>
        <div className="flex gap-2 text-center">
          <div className="flex-1 rounded-btn bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark py-2">
            <span className="block text-lg font-black">{pace.under}</span><span className="text-[10px] font-semibold text-slate-500">Under 0.5×</span>
          </div>
          <div className="flex-1 rounded-btn bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark py-2">
            <span className="block text-lg font-black">{pace.timedCount - pace.under - pace.over}</span><span className="text-[10px] font-semibold text-slate-500">On budget</span>
          </div>
          <div className="flex-1 rounded-btn bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark py-2">
            <span className="block text-lg font-black">{pace.over}</span><span className="text-[10px] font-semibold text-slate-500">Over 1.5×</span>
          </div>
        </div>
      </Insight>

      <Insight icon={Hourglass} title="Time sunk into wrong answers"
        value={formatSecs(sunk.seconds)} unit={sunk.pct === null ? '' : `${Math.round(sunk.pct)}% of your time`}
        tone={sunk.pct > 25 ? 'text-rose-600 dark:text-rose-400' : 'text-text-primary-light dark:text-text-primary-dark'}
        takeaway={sunk.count
          ? `${formatSecs(sunk.seconds)} went into ${plural(sunk.count, 'answer')} that earned nothing or lost marks. If you are unsure after a fair try, skip and come back.`
          : 'None of your time went into wrong answers.'}>
        {sunk.pct !== null && (
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-rose-500" style={{ width: `${Math.min(100, sunk.pct)}%` }} />
          </div>
        )}
      </Insight>

      <Insight icon={Gauge} title="Rushed vs overthought"
        takeaway={tempo.rushed.count || tempo.overthought.count
          ? `${tempo.rushed.count ? `${plural(tempo.rushed.count, 'wrong answer')} came in under 40% of the time budget: read those slowly. ` : ''}${
              tempo.overthought.count ? `${plural(tempo.overthought.count, 'question')} took over twice the budget${tempo.overthought.accuracy !== null ? ` with ${pct(tempo.overthought.accuracy)} accuracy` : ''}: set a cut-off and move on.` : ''}`
          : 'No rushed mistakes and no question took more than twice its budget.'}>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Rushed (wrong, &lt;0.4×)</span>
            <span className="text-xl font-black tabular-nums text-rose-600 dark:text-rose-400">{tempo.rushed.count}</span>
            {tempo.rushed.count > 0 && <span className="text-[10px] text-slate-500 block">{fmt(tempo.rushed.marks)} marks</span>}
            <Chips list={tempo.rushed.questions} outcome="w" onOpen={onOpenQuestion} />
          </div>
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Overthought (&gt;2×)</span>
            <span className="text-xl font-black tabular-nums text-amber-600 dark:text-amber-400">{tempo.overthought.count}</span>
            {tempo.overthought.count > 0 && <span className="text-[10px] text-slate-500 block">{pct(tempo.overthought.accuracy)} accuracy · {fmt(tempo.overthought.marks)} marks</span>}
            <div className="flex flex-wrap gap-1.5">
              {tempo.overthought.questions.map(i => <QuestionChip key={i} idx={i} outcome={insights.rows[i]?.outcome} onOpen={onOpenQuestion} />)}
            </div>
          </div>
        </div>
      </Insight>

      {flags && flags.count > 0 && (
        <Insight icon={Flag} title="Marked for review"
          value={flags.count} unit={`${flags.count === 1 ? 'question' : 'questions'} flagged · ${flags.answered} answered`}
          takeaway={flags.accuracy === null
            ? `You left all ${plural(flags.count, 'flagged question')} unanswered. Use flags only for questions you plan to return to.`
            : `Accuracy on flagged questions was ${pct(flags.accuracy)}${flags.restAccuracy !== null ? ` vs ${pct(flags.restAccuracy)} on the rest` : ''}. ${
                flags.restAccuracy !== null && flags.accuracy >= flags.restAccuracy ? 'Coming back to them paid off.' : 'Flagged answers were often guesses; skip rather than guess on MCQs.'
              }${flags.unanswered ? ` ${plural(flags.unanswered, 'flagged question')} stayed blank.` : ''}`}>
          <div className="flex flex-wrap gap-1.5">
            {flags.questions.map(i => <QuestionChip key={i} idx={i} outcome={insights.rows[i]?.outcome} onOpen={onOpenQuestion} />)}
          </div>
        </Insight>
      )}
    </div>
  )
}
