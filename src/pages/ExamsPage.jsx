import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, GraduationCap, ChevronRight, Clock } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { EXAMS, questionExam, questionBranch } from '../utils/exams'

// Choose the exam, then the branch. Every practice page then shows only that
// branch's questions.
export default function ExamsPage() {
  const navigate = useNavigate()
  const { exam, branch, allQuestions, setExamBranch } = useAppStore()
  const [openExam, setOpenExam] = useState(exam)

  // { 'GATE/CS': { questions, papers } }: the server counts every bank; until it
  // answers (or if it can't), count the banks this browser has loaded
  const [serverStats, setServerStats] = useState(null)
  useEffect(() => {
    let active = true
    fetch('/api/question-banks')
      .then(res => (res.ok ? res.json() : null))
      .then(data => { if (active && data && typeof data === 'object') setServerStats(data) })
      .catch(() => {})
    return () => { active = false }
  }, [])
  const localStats = useMemo(() => {
    const out = {}
    ;(allQuestions || []).forEach(q => {
      const key = `${questionExam(q)}/${questionBranch(q)}`
      if (!out[key]) out[key] = { questions: 0, papers: new Set() }
      out[key].questions += 1
      out[key].papers.add(`${q.year}-${q.set || 1}`)
    })
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { questions: v.questions, papers: v.papers.size }]))
  }, [allQuestions])
  const stats = serverStats || localStats

  const choose = (examId, branchId) => {
    setExamBranch(examId, branchId)
    navigate('/pyq')
  }

  const selectedExam = EXAMS.find(e => e.id === openExam)

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-text-primary-light dark:text-text-primary-dark">Choose your exam</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Practice, mock tests, bookmarks, notes and discussions all follow the exam and branch you pick here.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">1. Exam</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {EXAMS.map(e => {
            const active = openExam === e.id
            return (
              <button
                key={e.id}
                type="button"
                disabled={e.comingSoon}
                onClick={() => setOpenExam(e.id)}
                className={`text-left rounded-card border p-4 transition-all flex items-start gap-3 ${
                  e.comingSoon
                    ? 'opacity-60 cursor-not-allowed border-border-light dark:border-border-dark'
                    : active
                      ? 'border-primary bg-indigo-50/60 dark:bg-indigo-950/30 ring-1 ring-primary'
                      : 'border-border-light dark:border-border-dark hover:border-primary/60 bg-card-light dark:bg-card-dark'
                }`}
              >
                <span className="h-10 w-10 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                  <GraduationCap size={20} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-bold text-text-primary-light dark:text-text-primary-dark">{e.name}</span>
                    {e.comingSoon && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-slate-500/10 text-slate-500">
                        <Clock size={10} /> Coming soon
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">{e.fullName}</span>
                </span>
                {active && !e.comingSoon && <Check size={18} className="text-primary shrink-0" />}
              </button>
            )
          })}
        </div>
      </section>

      {selectedExam && !selectedExam.comingSoon && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">2. Branch</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {selectedExam.branches.map(b => {
              const current = exam === selectedExam.id && branch === b.id
              const s = stats[`${selectedExam.id}/${b.id}`]
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={b.comingSoon}
                  onClick={() => choose(selectedExam.id, b.id)}
                  className={`text-left rounded-card border p-4 transition-all flex items-center gap-3 ${
                    b.comingSoon
                      ? 'opacity-60 cursor-not-allowed border-border-light dark:border-border-dark'
                      : current
                      ? 'border-primary bg-indigo-50/60 dark:bg-indigo-950/30 ring-1 ring-primary'
                      : 'border-border-light dark:border-border-dark hover:border-primary/60 bg-card-light dark:bg-card-dark'
                  }`}
                >
                  <span className="h-10 w-10 shrink-0 rounded-btn bg-primary text-white text-xs font-extrabold flex items-center justify-center">
                    {b.short}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-text-primary-light dark:text-text-primary-dark">{b.name}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {b.comingSoon || !s ? 'Questions coming soon' : `${s.papers} papers · ${s.questions.toLocaleString()} questions`}
                    </span>
                  </span>
                  {b.comingSoon
                    ? <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-slate-500/10 text-slate-500 shrink-0"><Clock size={10} /> Soon</span>
                    : current
                      ? <span className="text-[10px] font-bold uppercase text-primary shrink-0">Current</span>
                      : <ChevronRight size={18} className="text-slate-400 shrink-0" />}
                </button>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
