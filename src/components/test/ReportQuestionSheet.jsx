import { useEffect, useRef, useState } from 'react'
import { MessageSquareWarning, CheckCircle2, Loader2, Send, AlertCircle } from 'lucide-react'
import TestDialog from './TestDialog'
import { useReportStore } from '../../store/useReportStore'
import { useAuthStore } from '../../store/useAuthStore'
import { displayQuestionCode } from '../../../shared/questionCodes.js'

const REASONS = [
  'Wrong question',
  'Wrong answer / options',
  'Out of syllabus',
  'Formatting issue',
  'Question or options not visible',
  'Diagram / image not loading',
  'Other'
]
const MIN_OTHER_WORDS = 5
const MAX_LENGTH = 1500

const wordCount = (s) => s.trim().split(/\s+/).filter(Boolean).length

// Report a problem with a question during a test, through the same reports
// pipeline as "Report an Issue" (POST /api/reports, category 'question'). The
// test clock keeps running underneath; nothing about the answer is shown.
export default function ReportQuestionSheet({ open, question, number, testTitle, onClose }) {
  const submitReport = useReportStore(s => s.submitReport)
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  // A fresh form for each question
  useEffect(() => {
    if (!open) return
    setReason(''); setDetails(''); setError(''); setDone(false); setSending(false)
  }, [open, question?.id])

  // Close a moment after the confirmation (the parent re-renders every second
  // with the clock, so onClose is read from a ref rather than the effect's deps)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => onCloseRef.current?.(), 1400)
    return () => clearTimeout(t)
  }, [done])

  if (!question) return null
  const isOther = reason === 'Other'
  const words = wordCount(details)
  const canSend = !sending && !!reason && details.length <= MAX_LENGTH && (!isOther || words >= MIN_OTHER_WORDS) && isAuthenticated

  const send = async () => {
    if (!canSend) return
    setSending(true)
    setError('')
    const code = displayQuestionCode(question)
    const where = [testTitle && `Test: ${testTitle}`, number && `Q${number}`, code && `Code: ${code}`].filter(Boolean).join(' · ')
    const message = `[Reported during a test] Reason: ${reason}.${details.trim() ? ` Details: ${details.trim()}` : ''}${where ? ` (${where})` : ''}`
    try {
      await submitReport({ category: 'question', questionId: question.id, message: message.slice(0, 2000), page: window.location.pathname })
      setDone(true)
    } catch (err) {
      setError(err.message || 'Could not send the report. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <TestDialog
      open={open}
      onClose={onClose}
      title={done ? 'Reported' : `Report Q${number ?? ''}`}
      titleId="report-question-title"
      icon={done ? <CheckCircle2 size={18} className="text-success" /> : <MessageSquareWarning size={18} className="text-rose-500" />}
      z="z-[210]"
      footer={done ? null : (
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="h-10 px-4 rounded-btn text-sm font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">
            Cancel
          </button>
          <button type="button" onClick={send} disabled={!canSend} className="h-10 px-4 rounded-btn text-sm font-bold bg-primary hover:bg-primary-hover text-white disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2">
            {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            {sending ? 'Sending…' : 'Send report'}
          </button>
        </div>
      )}
    >
      {done ? (
        <div className="py-6 flex flex-col items-center text-center gap-2" role="status">
          <CheckCircle2 size={32} className="text-success" />
          <p className="font-bold text-slate-800 dark:text-slate-100">Reported, thanks</p>
          <p className="text-xs text-slate-500">We will check this question. Your test clock is still running.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">What is wrong with this question? The test clock keeps running.</p>
          <fieldset>
            <legend className="sr-only">Reason</legend>
            <div className="space-y-1.5">
              {REASONS.map(r => (
                <label
                  key={r}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-btn border cursor-pointer text-sm transition-colors ${
                    reason === r
                      ? 'border-primary bg-primary/5 text-primary font-semibold'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => { setReason(r); setError('') }}
                    className="accent-[var(--color-primary)]"
                  />
                  {r}
                </label>
              ))}
            </div>
          </fieldset>
          {reason && (
            <div className="space-y-1">
              <label htmlFor="report-question-details" className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {isOther ? 'Describe the problem (required)' : 'Details (optional)'}
              </label>
              <textarea
                id="report-question-details"
                rows={3}
                value={details}
                maxLength={MAX_LENGTH}
                onChange={(e) => { setDetails(e.target.value); setError('') }}
                placeholder={isOther ? 'At least 5 words about what is wrong' : 'Anything that helps us fix it'}
                className="w-full px-3 py-2 rounded-input bg-white dark:bg-slate-900 border border-border-light dark:border-border-dark text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary resize-none"
              />
              {isOther && words < MIN_OTHER_WORDS && (
                <p className="text-[11px] text-slate-400">{MIN_OTHER_WORDS - words} more word{MIN_OTHER_WORDS - words === 1 ? '' : 's'} needed.</p>
              )}
            </div>
          )}
          {!isAuthenticated && (
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Sign in to report a question.</p>
          )}
          {error && (
            <div className="flex items-start gap-2 p-2.5 rounded-input bg-error/10 border border-error/20 text-error text-xs font-medium">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>
      )}
    </TestDialog>
  )
}
