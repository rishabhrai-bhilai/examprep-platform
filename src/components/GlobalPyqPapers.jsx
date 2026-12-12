import React, { useMemo, useState } from 'react'
import { ArrowLeft, Trophy, FileText, BookOpen, Layers, Shuffle, Brain, Clock, ChevronRight, ChevronDown, CheckCircle2, PlayCircle, Lock } from 'lucide-react'
import { globalPyqTests, globalCategoryOf } from '../../shared/mockTests.js'
import { findPaperAttempt } from '../utils/testSession'
import { clickableProps } from '../utils/a11y'

// The "Ranked papers" side of PYQ Mock Tests: fixed past-paper tests that are the
// same for every student (questions, order, count and time), so scores are
// compared with everyone who took the same paper. Each can be taken once.

export const CATEGORIES = [
  { id: 'full', title: 'Full-Length Papers', blurb: 'A complete GATE-style paper: 65 questions, 100 marks, 3 hours.', icon: FileText, tone: 'text-indigo-500 bg-indigo-500/10' },
  { id: 'subject', title: 'Subject-wise Papers', blurb: 'One subject at a time: 15 questions in 45 minutes.', icon: BookOpen, tone: 'text-emerald-500 bg-emerald-500/10' },
  { id: 'topic', title: 'Topic-wise Papers (Book chapters)', blurb: "One chapter of the book: 10 questions in 25 minutes.", icon: Layers, tone: 'text-sky-500 bg-sky-500/10' },
  { id: 'pair', title: 'Subject Pair Papers', blurb: 'Two related subjects together: 20 questions in 60 minutes.', icon: Shuffle, tone: 'text-amber-500 bg-amber-500/10' },
  { id: 'aptitude', title: 'Aptitude Papers', blurb: 'General Aptitude in the GATE pattern: 10 questions in 20 minutes.', icon: Brain, tone: 'text-rose-500 bg-rose-500/10' }
]

const titleFor = (test) => `PYQ Ranked: ${test.title}`
const marksOf = (test, byId) => test.totalMarks || test.questions.reduce((s, id) => s + (byId.get(id)?.marks || 1), 0)

function PaperRow({ test, byId, session, onStart }) {
  const attempt = findPaperAttempt(test.id, titleFor(test))
  const inProgress = session?.page === 'pyq' && session.testId === test.id
  const available = test.questions.every(id => byId.has(id))
  const status = attempt
    ? { label: `Done · ${attempt.score}/${attempt.maxScore}`, tone: 'text-emerald-600 dark:text-emerald-400', icon: CheckCircle2, action: 'View result' }
    : inProgress
      ? { label: 'In progress', tone: 'text-amber-600', icon: PlayCircle, action: 'Resume' }
      : { label: 'Not taken', tone: 'text-slate-500', icon: PlayCircle, action: 'Start' }
  const Icon = status.icon
  return (
    <div className="p-4 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark flex flex-col sm:flex-row sm:items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm text-slate-800 dark:text-slate-100">{test.title}</p>
        <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2">
          <span>{test.totalQuestions} questions</span>
          <span>·</span>
          <span>{marksOf(test, byId)} marks</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1"><Clock size={11} /> {test.durationMinutes} min</span>
        </p>
      </div>
      <span className={`text-xs font-bold inline-flex items-center gap-1 ${status.tone}`}><Icon size={14} /> {status.label}</span>
      <button
        type="button"
        disabled={!available}
        onClick={() => onStart(test, attempt)}
        className={`h-9 px-4 rounded-btn text-xs font-bold shrink-0 transition-colors ${attempt
          ? 'border border-border-light dark:border-border-dark hover:border-primary/60'
          : 'bg-primary hover:bg-primary-hover text-white'} disabled:opacity-50`}
      >
        {available ? status.action : <span className="inline-flex items-center gap-1"><Lock size={12} /> Unavailable</span>}
      </button>
    </div>
  )
}

export default function GlobalPyqPapers({ branch, questions, session, onStart }) {
  const [category, setCategory] = useState(null)
  const [openGroups, setOpenGroups] = useState({})
  const byId = useMemo(() => new Map((questions || []).map(q => [q.id, q])), [questions])
  const tests = useMemo(() => globalPyqTests(branch), [branch])
  const byCategory = useMemo(() => {
    const out = {}
    tests.forEach(t => { const c = globalCategoryOf(t); (out[c] = out[c] || []).push(t) })
    return out
  }, [tests])

  if (!category) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CATEGORIES.map(c => {
          const list = byCategory[c.id] || []
          const Icon = c.icon
          const done = list.filter(t => findPaperAttempt(t.id, titleFor(t))).length
          const soon = list.length === 0
          return (
            <div key={c.id} {...(soon ? {} : clickableProps)}
              onClick={() => !soon && setCategory(c.id)}
              className={`p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft flex gap-4 transition-all ${soon ? 'opacity-60' : 'hover:border-primary hover:shadow-md cursor-pointer'}`}>
              <div className={`h-12 w-12 rounded-btn flex items-center justify-center shrink-0 ${c.tone}`}><Icon size={24} /></div>
              <div className="space-y-1 min-w-0">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">{c.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{c.blurb}</p>
                <p className="text-[11px] font-bold text-primary pt-1">
                  {soon
                    ? (c.id === 'topic' ? 'Book chapters are available for GATE CSE' : 'Coming soon')
                    : `${list.length} paper${list.length === 1 ? '' : 's'} · ${done} taken`}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const meta = CATEGORIES.find(c => c.id === category)
  const list = byCategory[category] || []
  // Long lists (subject, topic, pair) are grouped by subject
  const grouped = category === 'full' || category === 'aptitude'
    ? [[null, list]]
    : Object.entries(list.reduce((g, t) => { (g[t.subject] = g[t.subject] || []).push(t); return g }, {}))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">{meta.title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{meta.blurb} Same questions for everyone, one attempt each.</p>
        </div>
        <button type="button" onClick={() => setCategory(null)} className="h-9 px-3 rounded-btn border border-border-light dark:border-border-dark text-xs font-bold inline-flex items-center gap-1.5 hover:border-primary/60">
          <ArrowLeft size={14} /> All ranked papers
        </button>
      </div>
      {grouped.map(([group, items]) => {
        const open = group === null || openGroups[group] || grouped.length <= 3
        const done = items.filter(t => findPaperAttempt(t.id, titleFor(t))).length
        return (
          <div key={group || 'all'} className="space-y-2">
            {group !== null && (
              <button type="button" onClick={() => setOpenGroups(o => ({ ...o, [group]: !open }))}
                className="w-full flex items-center justify-between gap-3 px-1 py-1.5 text-left">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{group}</span>
                <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                  {items.length} paper{items.length === 1 ? '' : 's'}{done ? ` · ${done} taken` : ''}
                  {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </span>
              </button>
            )}
            {open && items.map(t => <PaperRow key={t.id} test={t} byId={byId} session={session} onStart={onStart} />)}
          </div>
        )
      })}
    </div>
  )
}

// Hub switch between the two kinds of PYQ test
export function ModeSwitch({ mode, onChange }) {
  const options = [
    { id: 'ranked', label: 'Ranked Papers', hint: 'Same paper for everyone · compare your rank', icon: Trophy },
    { id: 'custom', label: 'Build Your Own', hint: 'Pick years, subjects or topics · practice', icon: Shuffle }
  ]
  return (
    <div role="radiogroup" aria-label="Kind of PYQ test" className="inline-flex p-1 rounded-btn border border-border-light dark:border-border-dark bg-slate-100/70 dark:bg-slate-900/60">
      {options.map(o => {
        const Icon = o.icon
        const active = mode === o.id
        return (
          <button key={o.id} type="button" role="radio" aria-checked={active} title={o.hint}
            onClick={() => onChange(o.id)}
            className={`px-3 sm:px-4 py-2 rounded-[calc(var(--radius-btn,8px)-2px)] text-left transition-all ${active ? 'bg-white dark:bg-slate-800 shadow-sm' : 'hover:bg-white/50 dark:hover:bg-slate-800/50'}`}>
            <span className={`flex items-center gap-1.5 text-xs sm:text-sm font-bold ${active ? 'text-primary' : 'text-slate-600 dark:text-slate-300'}`}><Icon size={15} /> {o.label}</span>
            <span className="hidden sm:block text-[10px] text-slate-500 mt-0.5">{o.hint}</span>
          </button>
        )
      })}
    </div>
  )
}
