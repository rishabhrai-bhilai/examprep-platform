import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Info, Gauge, TrendingUp, Scale, ListChecks, Grid3x3, RotateCcw, Layers, Timer, Hash } from 'lucide-react'
import { shortSubject, formatMinutes } from '../../utils/analyticsData'

// "Where your next marks are": readiness, improvement rate, marks at stake by
// GATE weightage, recommended chapters, chapter mastery and coverage, the revision
// queue, and how tests leak marks (difficulty, time, MSQ/NAT). Numbers come from
// buildProgress() in src/utils/progressInsights.js.

const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`
const practiceState = (ids) => (ids.length ? { startReels: true, questionId: ids[0], bookmarkFolderQuestions: ids } : undefined)

function InfoTip({ title, children }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <span ref={ref} className="relative inline-flex">
      <button
        type="button"
        aria-label={`How "${title}" is worked out`}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary hover:bg-primary/10 cursor-pointer"
      >
        <Info size={15} />
      </button>
      {open && (
        <span role="tooltip" className="absolute right-0 top-8 z-30 w-64 sm:w-72 p-3 rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-slate-900 shadow-xl text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 font-normal text-left space-y-1.5">
          {children}
        </span>
      )}
    </span>
  )
}

function Card({ title, icon: Icon, info, badge, className = '', children }) {
  return (
    <div className={`p-5 sm:p-6 rounded-3xl border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft space-y-4 min-w-0 ${className}`}>
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-border-light/60 dark:border-border-dark/60">
        <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2 min-w-0">
          {Icon && <Icon size={17} className="text-primary shrink-0" />}
          <span>{title}</span>
        </h3>
        <div className="flex items-center gap-1.5 shrink-0">
          {badge}
          {info && <InfoTip title={title}>{info}</InfoTip>}
        </div>
      </div>
      {children}
    </div>
  )
}

const Takeaway = ({ children }) => (
  <p className="p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-900/40 border border-border-light/60 dark:border-border-dark/60 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
    {children}
  </p>
)

const Empty = ({ children }) => (
  <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-6">{children}</p>
)

const Bar = ({ value, className = 'bg-primary' }) => (
  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
    <div className={`h-full rounded-full ${className}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
  </div>
)

// Mastery colour, shared by the heat-grid and its legend
const masteryClass = (m) => (m === null ? 'border border-dashed border-slate-300 dark:border-slate-700 bg-transparent'
  : m < 0.5 ? 'bg-rose-500' : m < 0.7 ? 'bg-amber-400' : m < 0.85 ? 'bg-emerald-400' : 'bg-emerald-600')
const toneText = (v, good = 70, ok = 50) => (v >= good ? 'text-emerald-500' : v >= ok ? 'text-amber-500' : 'text-rose-500')

// ---------------------------------------------------------------------------

function ReadinessCard({ readiness }) {
  const info = (
    <>
      <span className="block font-bold text-slate-800 dark:text-slate-100">Readiness index (0–100)</span>
      <span className="block">35% your last 3 full-length tests (score as % of maximum), 25% syllabus covered weighted by GATE weightage, 20% chapter mastery weighted the same way, 10% days studied in the last 28, 10% share of test questions answered within 0.5–1.5× their time budget.</span>
      <span className="block">A part with no data yet is left out and the rest are rescaled. It is an estimate of preparation, not a predicted score.</span>
    </>
  )
  if (!readiness) {
    return <Card title="Readiness index" icon={Gauge} info={info}><Empty>Take a mock or PYQ test to see your readiness index.</Empty></Card>
  }
  const lever = readiness.parts.filter(p => p.value !== null).sort((a, b) => b.weight * (100 - b.value) - a.weight * (100 - a.value))[0]
  return (
    <Card title="Readiness index" icon={Gauge} info={info} badge={<span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-500/10 text-slate-500">Estimate</span>}>
      <div className="flex items-baseline gap-1.5">
        <span className={`text-4xl font-black ${toneText(readiness.score, 70, 45)}`}>{readiness.score}</span>
        <span className="text-xs text-slate-400 font-bold">/ 100</span>
      </div>
      <div className="space-y-2.5">
        {readiness.parts.map(p => (
          <div key={p.id} className="space-y-1">
            <div className="flex justify-between gap-2 text-[11px] font-semibold">
              <span className="text-slate-600 dark:text-slate-300 truncate">{p.label} <span className="text-slate-400 font-normal">· {Math.round(p.weight * 100)}%</span></span>
              <span className="text-slate-800 dark:text-slate-100 shrink-0">{p.value === null ? '—' : `${p.value}${p.note ? ` (${p.note})` : ''}`}</span>
            </div>
            <Bar value={p.value ?? 0} className={p.value === null ? 'bg-slate-300' : 'bg-primary'} />
          </div>
        ))}
      </div>
      {lever && <Takeaway>Your biggest lever right now: <strong>{lever.label.toLowerCase()}</strong> ({lever.value}/100).</Takeaway>}
    </Card>
  )
}

function TrendCard({ trend, spaceLabel }) {
  const info = (
    <>
      <span className="block font-bold text-slate-800 dark:text-slate-100">Improvement rate</span>
      <span className="block">The slope of a straight line fitted (least squares) to your score, as % of the maximum, against test number, over every counted {spaceLabel} test. Per week uses days since your first test, shown once your tests span two weeks.</span>
      <span className="block">R² says how well the line fits: near 1 is a steady trend, near 0 means scores jump around.</span>
    </>
  )
  if (!trend.ready) {
    return (
      <Card title="Improvement rate" icon={TrendingUp} info={info}>
        <Empty>Take {plural(trend.need, `more ${spaceLabel.replace(/s$/, '')}`, `more ${spaceLabel}`)} to see your improvement rate.</Empty>
      </Card>
    )
  }
  const up = trend.perTest >= 0
  const pts = trend.points
  const lo = Math.min(0, ...pts); const hi = Math.max(100, ...pts)
  const x = (i) => 10 + (pts.length > 1 ? (i * 280) / (pts.length - 1) : 140)
  const y = (v) => 80 - ((v - lo) / (hi - lo)) * 70
  const fitY = (i) => y(trend.fit.intercept + trend.fit.slope * i)
  return (
    <Card title="Improvement rate" icon={TrendingUp} info={info}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <div className="flex items-baseline gap-1.5">
          <span className={`text-4xl font-black ${up ? 'text-emerald-500' : 'text-rose-500'}`}>{up ? '+' : ''}{trend.perTest}</span>
          <span className="text-xs text-slate-400 font-bold">points per test</span>
        </div>
        {trend.perWeek !== null && <span className="text-xs font-bold text-slate-500">{trend.perWeek >= 0 ? '+' : ''}{trend.perWeek} per week</span>}
      </div>
      <svg viewBox="0 0 300 90" className="w-full h-24" role="img" aria-label={`Scores over ${trend.n} tests with a fitted trend line`}>
        {[0, 50, 100].map(v => <line key={v} x1="10" x2="290" y1={y(v)} y2={y(v)} className="stroke-slate-200 dark:stroke-slate-800" strokeDasharray="3 3" />)}
        <line x1={x(0)} x2={x(pts.length - 1)} y1={fitY(0)} y2={fitY(pts.length - 1)} className={up ? 'stroke-emerald-500' : 'stroke-rose-500'} strokeWidth="2" strokeDasharray="5 4" />
        <polyline points={pts.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" className="stroke-primary" strokeWidth="2" strokeLinejoin="round" />
        {pts.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="3" className="fill-primary" />)}
      </svg>
      <Takeaway>
        {up ? `At this rate you add about ${Math.abs(trend.perTest)} marks out of 100 with each test.` : `Your scores have slipped about ${Math.abs(trend.perTest)} marks per test; check the chapters below before the next one.`}
        {' '}{trend.r2 >= 0.5 ? `The trend is steady (R² ${trend.r2}, ${trend.n} tests).` : `Scores jump around (R² ${trend.r2}, ${trend.n} tests), so treat this as rough.`}
      </Takeaway>
    </Card>
  )
}

function MarksAtStakeCard({ rows, weightsFrom }) {
  const info = (
    <>
      <span className="block font-bold text-slate-800 dark:text-slate-100">Marks at stake</span>
      <span className="block">Weight: a subject's average share of the marks in the {weightsFrom.papers} full GATE papers in the bank{weightsFrom.firstYear ? ` since ${weightsFrom.firstYear}` : ''}.</span>
      <span className="block">Mastery: the share of distinct questions in the subject whose latest answer (test or practice) is right. Not attempted counts as 0.</span>
      <span className="block">At stake = 100 × weight × (1 − mastery): marks per 100-mark paper you are not yet likely to get.</span>
    </>
  )
  if (!rows.length) return <Card title="Marks at stake by subject" icon={Scale} info={info}><Empty>No GATE papers in the bank to weigh subjects by.</Empty></Card>
  const maxW = Math.max(...rows.map(r => r.weightPct))
  const total = rows.reduce((s, r) => s + r.atStake, 0)
  const top3 = rows.slice(0, 3)
  return (
    <Card title="Marks at stake by subject" icon={Scale} info={info} badge={<span className="text-xs font-bold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-lg">{Math.round(total)} / 100</span>}>
      <div className="space-y-2.5">
        {rows.map(r => (
          <div key={r.subject} className="space-y-1">
            <div className="flex justify-between gap-2 text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200 truncate" title={r.subject}>{r.subject}</span>
              <span className="text-rose-500 shrink-0">{r.atStake} marks</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800/60 overflow-hidden" style={{ width: `${(r.weightPct / maxW) * 100}%` }}>
              <div className="h-full flex">
                <div className="h-full bg-emerald-500" style={{ width: `${(r.secured / r.weightPct) * 100}%` }} />
                <div className="h-full bg-rose-400/80" style={{ width: `${(r.atStake / r.weightPct) * 100}%` }} />
              </div>
            </div>
            <p className="text-[10px] text-slate-400">{r.weightPct}% of the paper · {r.mastery === null ? 'not attempted' : `${r.mastery}% mastery over ${plural(r.answered, 'question')}`}</p>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 text-[10px] text-slate-400">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-500" /> likely secured</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-rose-400" /> at stake</span>
      </div>
      <Takeaway>
        {shortSubject(top3[0].subject)}{top3[1] ? `, ${shortSubject(top3[1].subject)}` : ''}{top3[2] ? ` and ${shortSubject(top3[2].subject)}` : ''} hold <strong>{Math.round(top3.reduce((s, r) => s + r.atStake, 0))}</strong> of the {Math.round(total)} marks you can still win. Weak-but-small subjects matter less than these.
      </Takeaway>
    </Card>
  )
}

function RecommendationsCard({ list }) {
  const info = (
    <>
      <span className="block font-bold text-slate-800 dark:text-slate-100">Recommended next chapters</span>
      <span className="block">Priority = chapter weight × (1 − mastery) × (1 + min(days since last answered, 30) / 30), plus a bonus of a quarter of the weight if never attempted.</span>
      <span className="block">Chapter weight = subject's GATE weight split by the chapter's share of the subject's bank questions. "Practise" opens questions you got wrong and haven't seen in that chapter.</span>
    </>
  )
  return (
    <Card title="Your next 5 chapters" icon={ListChecks} info={info}>
      {list.length === 0 ? <Empty>Every chapter is mastered. Keep revising with full papers.</Empty> : (
        <ol className="space-y-2.5">
          {list.map((c, i) => (
            <li key={c.key} className="p-3 rounded-2xl border border-border-light dark:border-border-dark bg-slate-50/50 dark:bg-slate-900/30 flex items-center gap-3">
              <span className="h-7 w-7 rounded-lg bg-primary/10 text-primary text-xs font-black flex items-center justify-center shrink-0">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 truncate" title={c.name}>{c.name}</p>
                <p className="text-[10px] font-semibold text-slate-400 truncate">
                  {shortSubject(c.subject)} · ≈{c.marksPerPaper} marks/paper · {c.answered === 0
                    ? <span className="text-rose-500">never attempted</span>
                    : <>{Math.round(c.mastery * 100)}% of {c.answered}{c.daysSince !== null && c.daysSince >= 1 ? ` · ${c.daysSince}d ago` : ''}</>}
                </p>
              </div>
              {c.practiceIds.length > 0 && (
                <Link to="/pyq" state={practiceState(c.practiceIds)} className="px-3 py-1.5 bg-primary/10 hover:bg-primary text-primary hover:text-white text-xs font-bold rounded-xl transition-all shrink-0">
                  Practise
                </Link>
              )}
            </li>
          ))}
        </ol>
      )}
      {list[0] && <Takeaway>Start with <strong>{list[0].name}</strong>: {list[0].answered === 0 ? "you haven't touched it and" : `you get ${Math.round(list[0].mastery * 100)}% right there and`} it carries about {list[0].marksPerPaper} marks a paper.</Takeaway>}
    </Card>
  )
}

function ChapterGridCard({ chapters, coverage, neverAttempted }) {
  const [sel, setSel] = useState(null)
  const bySubject = []
  for (const c of chapters) {
    let g = bySubject.find(x => x.subject === c.subject)
    if (!g) { g = { subject: c.subject, list: [] }; bySubject.push(g) }
    g.list.push(c)
  }
  const selected = chapters.find(c => c.key === sel)
  const info = (
    <>
      <span className="block font-bold text-slate-800 dark:text-slate-100">Chapter mastery and coverage</span>
      <span className="block">Each square is a chapter of the GATE syllabus. Mastery = share of the distinct questions you've answered there (tests and practice) whose latest answer is right. Faded squares have fewer than 3 answers.</span>
      <span className="block">Covered = at least one answer. Weighted coverage adds up the GATE weight of covered chapters. Mock questions are matched to chapters by their topic.</span>
    </>
  )
  const describe = (c) => (c.answered === 0
    ? `${c.name} (${shortSubject(c.subject)}): not attempted · ≈${c.marksPerPaper} marks/paper · ${c.bankCount} PYQs in the bank`
    : `${c.name} (${shortSubject(c.subject)}): ${c.correct}/${c.answered} right (${Math.round(c.mastery * 100)}%) · ${c.seenBank} of ${c.bankCount} PYQs seen · ≈${c.marksPerPaper} marks/paper${c.daysSince !== null ? ` · last ${c.daysSince === 0 ? 'today' : `${c.daysSince}d ago`}` : ''}`)
  return (
    <Card title="Chapter mastery" icon={Grid3x3} info={info} className="lg:col-span-2">
      <div className="grid grid-cols-3 gap-2">
        <div className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-border-light/60 dark:border-border-dark/60">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Covered</p>
          <p className="text-lg font-black text-slate-900 dark:text-slate-100">{coverage.covered}<span className="text-xs text-slate-400">/{coverage.total}</span></p>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-border-light/60 dark:border-border-dark/60">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">By weight</p>
          <p className="text-lg font-black text-primary">{coverage.weightedPct}%</p>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-border-light/60 dark:border-border-dark/60">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Mastery</p>
          <p className={`text-lg font-black ${coverage.masteryWeighted === null ? 'text-slate-400' : toneText(coverage.masteryWeighted * 100)}`}>{coverage.masteryWeighted === null ? '—' : `${Math.round(coverage.masteryWeighted * 100)}%`}</p>
        </div>
      </div>

      <div className="space-y-1.5" onMouseLeave={() => setSel(null)}>
        {bySubject.map(g => (
          <div key={g.subject} className="flex items-center gap-2">
            <span className="w-10 sm:w-12 shrink-0 text-[10px] font-bold text-slate-500 truncate" title={g.subject}>{shortSubject(g.subject)}</span>
            <div className="flex flex-wrap gap-1">
              {g.list.map(c => (
                <button
                  key={c.key}
                  type="button"
                  aria-label={describe(c)}
                  onClick={() => setSel(s => (s === c.key ? null : c.key))}
                  onMouseEnter={() => setSel(c.key)}
                  className={`h-6 w-6 sm:h-7 sm:w-7 rounded-md cursor-pointer transition-transform hover:scale-110 ${masteryClass(c.mastery)} ${c.answered > 0 && c.answered < 3 ? 'opacity-50' : ''} ${sel === c.key ? 'ring-2 ring-primary ring-offset-1 ring-offset-white dark:ring-offset-slate-900' : ''}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="min-h-[2.5rem] text-[11px] text-slate-600 dark:text-slate-300">
        {selected ? describe(selected) : 'Tap or hover a square to see the chapter.'}
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
        {[[null, 'Not attempted'], [0.3, '<50%'], [0.6, '50–69%'], [0.8, '70–84%'], [0.9, '85%+']].map(([m, label]) => (
          <span key={label} className="flex items-center gap-1"><span className={`h-2.5 w-2.5 rounded-sm ${masteryClass(m)}`} />{label}</span>
        ))}
      </div>

      {neverAttempted.length > 0 && (
        <div className="pt-3 border-t border-border-light/60 dark:border-border-dark/60 space-y-2">
          <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300">Never attempted ({neverAttempted.length}), heaviest first</p>
          <div className="flex flex-wrap gap-1.5">
            {neverAttempted.slice(0, 8).map(c => (
              c.bankIds.length ? (
                <Link key={c.key} to="/pyq" state={practiceState(c.bankIds.slice(0, 30))} className="px-2.5 py-1 rounded-lg border border-dashed border-rose-400/50 text-rose-600 dark:text-rose-400 text-[11px] font-bold hover:bg-rose-500/10">
                  {c.name} <span className="font-semibold text-slate-400">≈{c.marksPerPaper}M</span>
                </Link>
              ) : (
                <span key={c.key} className="px-2.5 py-1 rounded-lg border border-dashed border-border-light dark:border-border-dark text-slate-400 text-[11px] font-bold">{c.name}</span>
              )
            ))}
            {neverAttempted.length > 8 && <span className="px-2 py-1 text-[11px] text-slate-400">+{neverAttempted.length - 8} more</span>}
          </div>
        </div>
      )}
      <Takeaway>
        {coverage.covered === 0
          ? 'Answer a few questions in tests or practice to start filling this map.'
          : coverage.covered === coverage.total
            ? 'You have touched every chapter. Now push the red and amber squares up.'
            : <>You have touched {coverage.covered} of {coverage.total} chapters, worth <strong>{coverage.weightedPct}%</strong> of a typical paper.{neverAttempted[0] ? <> Start the gaps with <strong>{neverAttempted[0].name}</strong>.</> : null}</>}
      </Takeaway>
    </Card>
  )
}

function RevisionCard({ revision }) {
  const { due, open, openPracticable, openByChapter, revisionRate } = revision
  const dueTotal = due.wrong + due.review
  const info = (
    <>
      <span className="block font-bold text-slate-800 dark:text-slate-100">Revision queue</span>
      <span className="block">Due today (from practice): a question you last got wrong at least a day ago, or one you got right longer ago than 2^attempts days (2, 4, 8, 16, then 32). Today's session takes up to 20, mistakes first, oldest first.</span>
      <span className="block">Open mistakes: questions whose latest answer, in a test or practice, is still wrong.</span>
      <span className="block">Revision rate: of the questions you got wrong in a test, the share you later answered right.</span>
    </>
  )
  return (
    <Card title="Revision queue" icon={RotateCcw} info={info}>
      <div className="p-3.5 rounded-2xl border border-primary/20 bg-primary/5 space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Due today</p>
        <p className="text-3xl font-black text-slate-900 dark:text-slate-100">{dueTotal}</p>
        <p className="text-[11px] text-slate-500">{plural(due.wrong, 'mistake')} to retry · {plural(due.review, 'solved question')} due a review</p>
        {due.session.length > 0 && (
          <Link to="/pyq" state={practiceState(due.session)} className="inline-block px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover">
            Start today's {due.session.length}
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="p-3 rounded-2xl border border-border-light dark:border-border-dark bg-slate-50/50 dark:bg-slate-900/30">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Open mistakes</p>
          <p className="text-2xl font-black text-rose-500">{open}</p>
        </div>
        <div className="p-3 rounded-2xl border border-border-light dark:border-border-dark bg-slate-50/50 dark:bg-slate-900/30">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Revision rate</p>
          <p className={`text-2xl font-black ${revisionRate.pct === undefined ? 'text-slate-400' : toneText(revisionRate.pct, 60, 30)}`}>{revisionRate.pct === undefined ? '—' : `${revisionRate.pct}%`}</p>
          <p className="text-[10px] text-slate-400">{revisionRate.pct === undefined ? 'Needs 3+ test mistakes' : `${revisionRate.revised} of ${revisionRate.wrong} test mistakes fixed`}</p>
        </div>
      </div>

      {openByChapter.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] font-bold text-slate-500">Most open mistakes</p>
          {openByChapter.map(c => (
            <div key={`${c.subject}-${c.name}`} className="flex justify-between gap-2 text-[11px]">
              <span className="text-slate-700 dark:text-slate-300 truncate">{c.name} <span className="text-slate-400">· {shortSubject(c.subject)}</span></span>
              <span className="font-bold text-rose-500 shrink-0">{c.open}</span>
            </div>
          ))}
        </div>
      )}
      {openPracticable.length > 0 && (
        <Link to="/pyq" state={practiceState(openPracticable.slice(0, 30))} className="text-xs font-bold text-primary hover:underline">Retry open mistakes →</Link>
      )}
      <Takeaway>
        {open === 0 && dueTotal === 0 ? 'Nothing waiting. Your mistakes have all been fixed.'
          : revisionRate.pct !== undefined && revisionRate.pct < 50
            ? `You go back to only ${revisionRate.pct}% of your test mistakes. Fixing them is the cheapest way to stop losing the same marks twice.`
            : `Clearing ${Math.min(dueTotal, 20) || Math.min(open, 20)} questions today keeps the backlog from growing.`}
      </Takeaway>
    </Card>
  )
}

function DifficultyCard({ d, spaceLabel }) {
  const info = (
    <>
      <span className="block font-bold text-slate-800 dark:text-slate-100">By difficulty ({spaceLabel})</span>
      <span className="block">Accuracy = right / answered; score % = marks obtained (after negative marking) / marks available; attempt rate = answered / questions, per difficulty label.</span>
      <span className="block">Careless-error rate = wrong Easy answers / answered Easy questions; marks lost counts the missed marks plus MCQ penalties.</span>
      <span className="block">Ceiling: marks available in Easy + Medium questions per 100 marks of test, and how much of that you got. Headroom is the difference.</span>
    </>
  )
  if (!d) return <Card title="Accuracy by difficulty" icon={Layers} info={info}><Empty>Finish a test to see how you do on Easy, Medium and Hard questions.</Empty></Card>
  const { careless, ceiling } = d
  return (
    <Card title="Accuracy by difficulty" icon={Layers} info={info}>
      <div className="space-y-2.5">
        {d.levels.map(l => (
          <div key={l.level} className="space-y-1">
            <div className="flex justify-between text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200">{l.level} <span className="text-slate-400 font-normal">· {l.total} Qs</span></span>
              <span className={toneText(l.accuracy)}>{l.accuracy}% right</span>
            </div>
            <Bar value={l.accuracy} className={l.accuracy >= 70 ? 'bg-emerald-500' : l.accuracy >= 50 ? 'bg-amber-400' : 'bg-rose-500'} />
            <p className="text-[10px] text-slate-400">Score {l.scorePct}% · attempted {l.attemptRate}%</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="p-3 rounded-2xl border border-border-light dark:border-border-dark bg-slate-50/50 dark:bg-slate-900/30">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Careless errors</p>
          <p className={`text-2xl font-black ${careless ? toneText(100 - careless.rate, 85, 75) : 'text-slate-400'}`}>{careless ? `${careless.rate}%` : '—'}</p>
          <p className="text-[10px] text-slate-400">{careless ? `${careless.wrong} of ${careless.attempted} Easy${careless.marksLost !== null ? ` · −${careless.marksLost}M` : ''}` : 'Needs 3+ Easy answers'}</p>
        </div>
        <div className="p-3 rounded-2xl border border-border-light dark:border-border-dark bg-slate-50/50 dark:bg-slate-900/30">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Easy+Medium headroom</p>
          <p className="text-2xl font-black text-primary">{ceiling ? ceiling.headroomPer100 : '—'}</p>
          <p className="text-[10px] text-slate-400">{ceiling ? `marks per 100 · you get ${ceiling.achievedPct}% of ${ceiling.ceilingPer100}` : 'No Easy or Medium questions'}</p>
        </div>
      </div>
      <Takeaway>
        {careless && careless.rate >= 15
          ? <>You get <strong>{careless.rate}%</strong> of Easy questions wrong{careless.marksLost ? `, costing ${careless.marksLost} marks` : ''}. These are slips, not gaps: reread the question and recheck before you mark.</>
          : ceiling
            ? <>Just nailing Easy and Medium questions would add about <strong>{ceiling.headroomPer100}</strong> marks per 100. You don't need Hard questions to get there.</>
            : 'Keep taking tests to see where your marks go by difficulty.'}
        {careless?.skipped ? ` You also left ${careless.skipped} Easy question${careless.skipped === 1 ? '' : 's'} blank.` : ''}
      </Takeaway>
    </Card>
  )
}

function TimeCard({ t, spaceLabel }) {
  const info = (
    <>
      <span className="block font-bold text-slate-800 dark:text-slate-100">Time ({spaceLabel})</span>
      <span className="block">Each question gets a budget in proportion to its marks: test duration / maximum marks × the question's marks (108 s per mark in a 3-hour, 100-mark paper). Ratio = time spent / budget.</span>
      <span className="block">Time into wrong answers = seconds on questions you got wrong / total time taken. Rushed = wrong with ratio under 0.4. Overthought = ratio over 2, whatever the outcome.</span>
    </>
  )
  if (!t) return <Card title="Time sunk into wrong answers" icon={Timer} info={info}><Empty>Needs a test with per-question times.</Empty></Card>
  return (
    <Card title="Time sunk into wrong answers" icon={Timer} info={info}>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="text-4xl font-black text-rose-500">{formatMinutes(t.wrongPerTestSec)}</span>
        <span className="text-xs text-slate-400 font-bold">per test · {t.wrongShare}% of your time</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="p-3 rounded-2xl border border-border-light dark:border-border-dark bg-slate-50/50 dark:bg-slate-900/30">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rushed</p>
          <p className="text-2xl font-black text-amber-500">{t.rushed.count}</p>
          <p className="text-[10px] text-slate-400">wrong in under 0.4× budget{t.rushed.marksLost ? ` · −${t.rushed.marksLost}M` : ''}</p>
        </div>
        <div className="p-3 rounded-2xl border border-border-light dark:border-border-dark bg-slate-50/50 dark:bg-slate-900/30">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Overthought</p>
          <p className="text-2xl font-black text-primary">{t.overthought.count}</p>
          <p className="text-[10px] text-slate-400">over 2× budget{t.overthought.accuracy !== null ? ` · ${t.overthought.accuracy}% right` : ''}{t.overthought.skipped ? ` · ${t.overthought.skipped} skipped` : ''}</p>
        </div>
      </div>
      {t.withinShare !== null && (
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-semibold">
            <span className="text-slate-600 dark:text-slate-300">On budget (0.5–1.5×)</span>
            <span className="text-slate-800 dark:text-slate-100">{t.withinShare}%</span>
          </div>
          <Bar value={t.withinShare} />
          <p className="text-[10px] text-slate-400">Typical question takes {t.medianRatio}× its budget · {plural(t.questions, 'question')} in {plural(t.tests, 'test')}</p>
        </div>
      )}
      <Takeaway>
        {t.rushed.count > t.overthought.count
          ? `Rushing costs you more than overthinking: ${plural(t.rushed.count, 'question')} answered wrong in a hurry. Spend the full budget before committing.`
          : t.overthought.count > 0
            ? `${plural(t.overthought.count, 'question')} took over twice their budget${t.overthought.accuracy !== null ? ` and you got ${t.overthought.accuracy}% of those right` : ''}. Move on after 1.5× and come back in a second pass.`
            : 'Your pace fits the marks well. Keep it.'}
      </Takeaway>
    </Card>
  )
}

function FormatsCard({ f, spaceLabel }) {
  const { msq, nat } = f
  const info = (
    <>
      <span className="block font-bold text-slate-800 dark:text-slate-100">MSQ and NAT mistakes ({spaceLabel})</span>
      <span className="block">Wrong MSQs compared with the closest accepted key: under-selected (you chose only correct options but missed some), over-selected (all the correct ones plus extra), mixed, or no overlap. GATE gives no partial credit.</span>
      <span className="block">Wrong NATs against the nearest accepted value or range edge: near-miss within 2% (rounding), sign flip, power-of-10 slip (units, decimal point), or a different value.</span>
    </>
  )
  const msqParts = msq ? [['Under-selected', msq.under, 'bg-amber-400'], ['Over-selected', msq.over, 'bg-rose-500'], ['Mixed', msq.mixed, 'bg-primary'], ['No overlap', msq.disjoint, 'bg-slate-400']] : []
  const natParts = nat ? [['Near-miss (≤2%)', nat.near, 'bg-amber-400'], ['Power-of-10 slip', nat.power, 'bg-rose-500'], ['Sign flip', nat.sign, 'bg-primary'], ['Different value', nat.other + nat.invalid, 'bg-slate-400']] : []
  const Split = ({ parts, total }) => (
    <>
      <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
        {parts.filter(p => p[1] > 0).map(([label, n, cls]) => <div key={label} className={`h-full ${cls}`} style={{ width: `${(n / total) * 100}%` }} />)}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
        {parts.map(([label, n, cls]) => (
          <span key={label} className="flex items-center gap-1.5 text-[10px] text-slate-500"><span className={`h-2 w-2 rounded-sm ${cls}`} />{label}<strong className="text-slate-700 dark:text-slate-200 ml-auto">{n}</strong></span>
        ))}
      </div>
    </>
  )
  let takeaway = 'No wrong MSQ or NAT answers yet.'
  if (msq?.wrong && msq.over > msq.under && msq.over >= 1) takeaway = 'You over-select on MSQs. With no partial credit, tick only the options you can prove.'
  else if (msq?.wrong && msq.under > msq.over) takeaway = "You under-select on MSQs: you're missing correct options. Check every option on its own before moving on."
  if (nat?.wrong && nat.near + nat.power + nat.sign > 0 && (nat.near + nat.power + nat.sign) / nat.wrong >= 0.3) {
    takeaway = `${nat.near + nat.power + nat.sign} of ${nat.wrong} wrong NATs were close: rounding, units or a sign. ${takeaway === 'No wrong MSQ or NAT answers yet.' ? '' : takeaway} Recheck decimals and units before you submit.`
  } else if (nat?.wrong && takeaway === 'No wrong MSQ or NAT answers yet.') {
    takeaway = 'Your wrong NATs are a different value altogether, so the method was off rather than the rounding.'
  }
  return (
    <Card title="MSQ & NAT mistakes" icon={Hash} info={info}>
      {!msq && !nat ? <Empty>No MSQ or NAT questions answered in your {spaceLabel} yet.</Empty> : (
        <>
          <div className="space-y-2">
            <div className="flex justify-between text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200">MSQ</span>
              <span className="text-slate-400">{msq ? `${msq.accuracy}% right · ${msq.wrong} wrong` : 'none answered'}</span>
            </div>
            {msq?.wrong > 0 && <Split parts={msqParts} total={msq.wrong} />}
            {msq?.wrong > 0 && msq.avgChosen !== null && <p className="text-[10px] text-slate-400">On wrong MSQs you pick {msq.avgChosen} options on average; the key has {msq.avgKey}.</p>}
          </div>
          <div className="space-y-2 pt-3 border-t border-border-light/60 dark:border-border-dark/60">
            <div className="flex justify-between text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200">NAT</span>
              <span className="text-slate-400">{nat ? `${nat.accuracy}% right · ${nat.wrong} wrong` : 'none answered'}</span>
            </div>
            {nat?.wrong > 0 && <Split parts={natParts} total={nat.wrong} />}
          </div>
          <Takeaway>{takeaway.replace(/\s+/g, ' ').trim()}</Takeaway>
        </>
      )}
    </Card>
  )
}

export default function NextMarksSection({ progress, spaceLabel }) {
  if (!progress) return null
  return (
    <section className="space-y-6" aria-labelledby="next-marks-heading">
      <div>
        <h2 id="next-marks-heading" className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
          <Scale size={20} className="text-primary" />
          <span>Where your next marks are</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          From all your counted tests and practice ({plural(progress.answeredQuestions, 'question')} answered), weighed by how GATE actually sets its papers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ReadinessCard readiness={progress.readiness} />
        <TrendCard trend={progress.trend} spaceLabel={spaceLabel} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MarksAtStakeCard rows={progress.marksAtStake} weightsFrom={progress.weightsFrom} />
        <RecommendationsCard list={progress.recommendations} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ChapterGridCard chapters={progress.chapters} coverage={progress.coverage} neverAttempted={progress.neverAttempted} />
        <RevisionCard revision={progress.revision} />
      </div>

      <div className="pt-2">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">How your {spaceLabel} leak marks</h3>
        <p className="text-xs text-slate-500 mt-0.5">Across every counted {spaceLabel.replace(/s$/, '')}, question by question.</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <DifficultyCard d={progress.difficulty} spaceLabel={spaceLabel} />
        <TimeCard t={progress.time} spaceLabel={spaceLabel} />
        <FormatsCard f={progress.formats} spaceLabel={spaceLabel} />
      </div>
    </section>
  )
}
