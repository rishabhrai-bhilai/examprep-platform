import React, { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { useOriginalQuestionsState } from '../utils/originalQuestions'

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex-1 h-full min-h-[50vh] flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400" role="status" aria-live="polite">
      <span className="h-8 w-8 rounded-full border-[3px] border-primary/25 border-t-primary animate-spin" />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  )
}

// Pages below this only render once the question bank (its own chunk) has
// arrived. A branch with no past papers yet (CE, DA) has an empty bank, so
// "loaded" is judged by the branch being in `loadedBranches`, not by a
// non-empty list.
// With `originals`, they also wait for the mock tests' own questions.
export default function QuestionsGate({ children, originals = false }) {
  const hasQuestions = useAppStore(s => s.questions.length > 0 || s.loadedBranches.includes(s.branch))
  const questionsError = useAppStore(s => s.questionsError)
  const fetchQuestions = useAppStore(s => s.fetchQuestions)
  const originalsState = useOriginalQuestionsState(originals)

  useEffect(() => { fetchQuestions() }, [fetchQuestions])

  const ready = hasQuestions && (!originals || originalsState.ready)
  const error = questionsError || (originals ? originalsState.error : null)
  const retry = () => {
    if (questionsError) fetchQuestions()
    if (originals && originalsState.error) originalsState.retry()
  }

  if (ready) return children
  if (error) {
    return (
      <div className="flex-1 h-full min-h-[50vh] flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{error}</p>
        <button onClick={retry} className="px-4 py-2 text-sm font-bold text-white bg-primary hover:bg-primary-hover rounded-btn transition-colors">
          Try again
        </button>
      </div>
    )
  }
  return <PageLoader label="Loading questions…" />
}
