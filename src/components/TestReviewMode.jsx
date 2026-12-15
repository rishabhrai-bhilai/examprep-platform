import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, ChevronLeft, ChevronRight, Check, Grid, Clock, Lightbulb } from 'lucide-react'
import QuestionText from './QuestionText'
import QuestionIdBadge from './QuestionIdBadge'
import AnswerProvenance from './AnswerProvenance'
import { formatAnswer, formatResponse, isAnswerCorrect, isAcceptedOption } from '../utils/answers'
import { answerType, hasAnswer } from '../utils/testAnswers'
import CrowdAccuracy from './result/CrowdAccuracy'

// A finished test reopened the way it was taken: one question at a time with a
// question palette on the side, coloured by result, and the student's answer,
// the correct answer and the explanation under each question.
//
// questions: the test's questions (with answers and explanations), in order
// answers:   { [questionId]: response } as given in the test
// timeSpent: { [questionId]: seconds } (optional)
// crowd:     { [questionId]: { attempts, correctPct } } other students' accuracy (optional)

// 'correct' | 'incorrect' | 'unattempted'
export const reviewStatus = (q, response) => {
  if (!hasAnswer(response)) return 'unattempted'
  return isAnswerCorrect(q, response) ? 'correct' : 'incorrect'
}

const STATUS = {
  correct: { label: 'Correct', cell: 'bg-emerald-500 border-emerald-500 text-white', pill: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-500' },
  incorrect: { label: 'Incorrect', cell: 'bg-rose-500 border-rose-500 text-white', pill: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30', dot: 'bg-rose-500' },
  unattempted: { label: 'Unattempted', cell: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300', pill: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/30', dot: 'bg-slate-400' }
}
const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'correct', label: 'Correct' },
  { id: 'incorrect', label: 'Incorrect' },
  { id: 'unattempted', label: 'Unattempted' }
]
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

const formatSecs = (s) => {
  const n = Math.round(Number(s) || 0)
  return n >= 60 ? `${Math.floor(n / 60)}m ${n % 60}s` : `${n}s`
}

export default function TestReviewMode({ title, questions = [], answers = {}, timeSpent = {}, crowd = null, startIndex = 0, onClose }) {
  const items = useMemo(
    () => questions.map((q, idx) => ({ q, idx, response: answers[q.id], status: reviewStatus(q, answers[q.id]) })),
    [questions, answers]
  )
  const counts = useMemo(() => items.reduce((c, it) => ({ ...c, [it.status]: c[it.status] + 1 }), { correct: 0, incorrect: 0, unattempted: 0 }), [items])
  const attempted = counts.correct + counts.incorrect

  const [index, setIndex] = useState(Math.min(Math.max(0, startIndex), Math.max(0, items.length - 1)))
  const [filter, setFilter] = useState('all')
  const [paletteOpen, setPaletteOpen] = useState(false) // phones: the palette is a drawer
  const visible = items.filter(it => filter === 'all' || it.status === filter)

  // Prev/next move within the current filter
  const step = (dir) => {
    const pos = visible.findIndex(it => it.idx === index)
    const next = pos === -1 ? (dir > 0 ? visible[0] : visible[visible.length - 1]) : visible[pos + dir]
    if (next) setIndex(next.idx)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
      if (e.key === 'Escape') onClose?.()
      else if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Opening a filter jumps to its first question if the current one isn't in it
  useEffect(() => {
    if (filter !== 'all' && !visible.some(it => it.idx === index) && visible[0]) setIndex(visible[0].idx)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter])

  const current = items[index]
  if (!current) return null
  const { q, response, status } = current
  const type = answerType(q)
  const style = STATUS[status]
  const pos = visible.findIndex(it => it.idx === index)

  const palette = (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        {['correct', 'incorrect', 'unattempted'].map(s => (
          <div key={s} className={`rounded-btn border px-2 py-2 ${STATUS[s].pill}`}>
            <span className="block text-lg font-black leading-none">{counts[s]}</span>
            <span className="block text-[10px] font-bold uppercase tracking-wide mt-1">{STATUS[s].label}</span>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Attempted {attempted} of {items.length} · {attempted ? Math.round((counts.correct / attempted) * 100) : 0}% accuracy
      </p>
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map(f => (
          <button key={f.id} type="button" onClick={() => setFilter(f.id)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
              filter === f.id ? 'bg-primary border-primary text-white' : 'border-border-light dark:border-border-dark text-slate-600 dark:text-slate-300 hover:border-primary/60'
            }`}>
            {f.label}{f.id !== 'all' ? ` (${counts[f.id]})` : ''}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-6 sm:grid-cols-7 md:grid-cols-5 lg:grid-cols-6 gap-2">
        {items.map(it => {
          const dim = filter !== 'all' && it.status !== filter
          return (
            <button key={it.q.id} type="button"
              onClick={() => { setIndex(it.idx); setPaletteOpen(false) }}
              aria-label={`Question ${it.idx + 1}: ${STATUS[it.status].label}`}
              aria-current={it.idx === index ? 'true' : undefined}
              className={`h-9 rounded-btn border text-xs font-bold transition-all ${STATUS[it.status].cell} ${
                it.idx === index ? 'ring-2 ring-offset-2 ring-primary ring-offset-card-light dark:ring-offset-card-dark' : ''
              } ${dim ? 'opacity-30' : ''}`}>
              {it.idx + 1}
            </button>
          )
        })}
      </div>
      <div className="space-y-1.5 pt-2 border-t border-border-light dark:border-border-dark">
        {['correct', 'incorrect', 'unattempted'].map(s => (
          <div key={s} className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <span className={`h-3 w-3 rounded-sm ${STATUS[s].dot}`} /> {STATUS[s].label}
          </div>
        ))}
      </div>
    </div>
  )

  // Rendered into <body> so no transformed parent (page animations) can shrink
  // the full-window layer
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Test review" className="fixed inset-0 z-[95] flex flex-col bg-slate-50 dark:bg-slate-950 font-sans">
      {/* Header */}
      <div className="h-14 shrink-0 flex items-center gap-3 px-3 sm:px-5 border-b border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Test review</p>
          <p className="text-sm font-bold truncate text-text-primary-light dark:text-text-primary-dark">{title || 'Your test'}</p>
        </div>
        <div className="hidden sm:flex items-center gap-3 text-xs font-bold">
          <span className="text-emerald-600 dark:text-emerald-400">{counts.correct} correct</span>
          <span className="text-rose-600 dark:text-rose-400">{counts.incorrect} incorrect</span>
          <span className="text-slate-500">{counts.unattempted} unattempted</span>
        </div>
        <button type="button" onClick={() => setPaletteOpen(true)} className="md:hidden h-9 px-3 rounded-btn border border-border-light dark:border-border-dark text-xs font-bold flex items-center gap-1.5">
          <Grid size={14} /> Questions
        </button>
        <button type="button" onClick={onClose} aria-label="Close review" title="Close (Esc)" className="h-9 w-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex">
        {/* Question */}
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-200">Question {index + 1} of {items.length}</span>
                <QuestionIdBadge question={q} />
                {q.subject && <span className="font-bold text-primary px-2 py-0.5 bg-primary/10 rounded">{q.subject}</span>}
                <span className="font-bold px-2 py-0.5 rounded bg-slate-500/10 text-slate-600 dark:text-slate-300">{type} · {q.marks || 1} mark{(q.marks || 1) > 1 ? 's' : ''}</span>
                <span className={`font-bold px-2 py-0.5 rounded-full border ${style.pill}`}>{style.label}</span>
                {timeSpent[q.id] > 0 && (
                  <span className="inline-flex items-center gap-1 text-slate-500"><Clock size={12} /> {formatSecs(timeSpent[q.id])}</span>
                )}
              </div>

              <CrowdAccuracy stat={crowd?.[q.id]} outcome={{ correct: 'c', incorrect: 'w', unattempted: 'u' }[status]} />

              <div className="text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
                <QuestionText text={q.question} />
              </div>

              {/* Options with the student's choice and the key */}
              {type !== 'NAT' && Array.isArray(q.options) && (
                <div className="space-y-2">
                  {q.options.map((opt, i) => {
                    const chosen = Array.isArray(response) ? response.includes(i) : response === i
                    const correct = !q.marksToAll && isAcceptedOption(q, i)
                    let box = 'border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark'
                    let mark = 'border-slate-300 dark:border-slate-700 text-slate-500'
                    if (correct) { box = 'border-emerald-500 bg-emerald-500/10'; mark = 'bg-emerald-500 border-emerald-500 text-white' }
                    else if (chosen) { box = 'border-rose-500 bg-rose-500/10'; mark = 'bg-rose-500 border-rose-500 text-white' }
                    return (
                      <div key={i} className={`p-3 rounded-btn border text-sm flex items-start gap-3 ${box}`}>
                        <span className={`h-6 w-6 rounded-full border flex items-center justify-center shrink-0 text-[11px] font-bold ${mark}`}>
                          {correct ? <Check size={13} strokeWidth={3} /> : chosen ? <X size={13} strokeWidth={3} /> : LETTERS[i]}
                        </span>
                        <span className="flex-1 min-w-0 break-words mt-0.5"><QuestionText text={opt} inline /></span>
                        {(chosen || correct) && (
                          <span className={`text-[10px] font-bold uppercase shrink-0 mt-1 ${correct ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            {chosen && correct ? 'Your answer · Correct' : chosen ? 'Your answer' : 'Correct answer'}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Your answer and the key, in words */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className={`p-3 rounded-btn border ${status === 'unattempted' ? STATUS.unattempted.pill : status === 'correct' ? STATUS.correct.pill : STATUS.incorrect.pill}`}>
                  <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">Your answer</span>
                  <span className="font-bold">{status === 'unattempted' ? 'Not attempted' : <QuestionText text={String(formatResponse(q, response))} inline />}</span>
                </div>
                <div className={`p-3 rounded-btn border ${STATUS.correct.pill}`}>
                  <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">Correct answer</span>
                  <span className="font-bold">{q.marksToAll ? 'Marks to all' : <QuestionText text={String(formatAnswer(q))} inline />}</span>
                </div>
              </div>
              <AnswerProvenance question={q} />

              {/* Explanation, as in practice */}
              <div className="p-4 sm:p-5 rounded-card border border-primary/20 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2">
                <span className="text-xs font-bold text-primary flex items-center gap-1.5"><Lightbulb size={14} /> Explanation</span>
                {q.explanation
                  ? <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-200"><QuestionText text={q.explanation} /></div>
                  : <p className="text-sm text-slate-500">No explanation is available for this question yet.</p>}
              </div>
            </div>
          </div>

          {/* Prev / next */}
          <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-t border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark">
            <button type="button" onClick={() => step(-1)} disabled={pos <= 0 && visible.some(it => it.idx === index)}
              className="h-10 px-4 rounded-btn border border-border-light dark:border-border-dark text-sm font-bold flex items-center gap-1.5 disabled:opacity-40">
              <ChevronLeft size={16} /> Previous
            </button>
            <span className="text-xs text-slate-500">{filter === 'all' ? `${index + 1} / ${items.length}` : `${pos + 1} / ${visible.length} ${STATUS[filter].label.toLowerCase()}`}</span>
            <button type="button" onClick={() => step(1)} disabled={pos === visible.length - 1}
              className="h-10 px-4 rounded-btn bg-primary hover:bg-primary-hover text-white text-sm font-bold flex items-center gap-1.5 disabled:opacity-40">
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Palette: a side panel on wider screens, a drawer on phones */}
        <aside className="hidden md:block w-[300px] lg:w-[330px] shrink-0 border-l border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark overflow-y-auto p-4">
          {palette}
        </aside>
        {paletteOpen && (
          <div className="md:hidden fixed inset-0 z-[96] flex justify-end">
            <div className="absolute inset-0 bg-slate-900/40" onClick={() => setPaletteOpen(false)} />
            <div className="relative w-[85%] max-w-sm h-full bg-card-light dark:bg-card-dark p-4 overflow-y-auto shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold">Questions</span>
                <button type="button" onClick={() => setPaletteOpen(false)} aria-label="Close" className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"><X size={16} /></button>
              </div>
              {palette}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
