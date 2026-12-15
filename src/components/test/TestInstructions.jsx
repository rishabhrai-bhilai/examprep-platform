import { useMemo } from 'react'
import { BookOpen } from 'lucide-react'
import TestDialog from './TestDialog'
import { answerType } from '../../utils/testAnswers'
import { buildSections, formatMarks, questionMarks, STATUS_LEGEND } from './testUtils'

// The instructions for a test, worked out from the test itself: length, marks,
// sections, question types, negative marking, the palette colours and the
// rules for submitting. Opened from the test's header menu and palette.
export default function TestInstructions({ open, onClose, title, durationMinutes, questions = [], oneAttempt = false, footer }) {
  const info = useMemo(() => {
    const sections = buildSections(questions).map(s => ({
      ...s,
      marks: s.indices.reduce((sum, i) => sum + questionMarks(questions[i]), 0)
    }))
    const types = { MCQ: 0, MSQ: 0, NAT: 0 }
    questions.forEach(q => { types[answerType(q)] = (types[answerType(q)] || 0) + 1 })
    const marksSet = [...new Set(questions.map(questionMarks))].sort((a, b) => a - b)
    return {
      sections,
      types,
      marksSet,
      totalMarks: questions.reduce((sum, q) => sum + questionMarks(q), 0)
    }
  }, [questions])

  const facts = [
    { label: 'Duration', value: durationMinutes ? `${durationMinutes} min` : '—' },
    { label: 'Questions', value: questions.length },
    { label: 'Maximum marks', value: formatMarks(info.totalMarks) }
  ]

  return (
    <TestDialog
      open={open}
      onClose={onClose}
      title="Instructions"
      titleId="test-instructions-title"
      icon={<BookOpen size={18} className="text-primary" />}
      maxWidth="sm:max-w-lg"
      footer={footer || (
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className="h-10 px-5 rounded-btn text-sm font-bold bg-primary hover:bg-primary-hover text-white">
            Got it
          </button>
        </div>
      )}
    >
      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
        {title && <p className="font-bold text-slate-800 dark:text-slate-100">{title}</p>}

        <div className="grid grid-cols-3 gap-2 text-center">
          {facts.map(f => (
            <div key={f.label} className="p-2 rounded-btn bg-slate-500/10">
              <p className="text-base font-black tabular-nums">{f.value}</p>
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{f.label}</p>
            </div>
          ))}
        </div>

        {info.sections.length > 0 && (
          <div>
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Sections</h4>
            <ul className="rounded-btn border border-border-light dark:border-border-dark divide-y divide-border-light dark:divide-border-dark">
              {info.sections.map(s => (
                <li key={s.id} className="flex items-center justify-between px-3 py-2 text-xs">
                  <span className="font-semibold">{s.label}</span>
                  <span className="text-slate-500 tabular-nums">{s.indices.length} question{s.indices.length === 1 ? '' : 's'} · {formatMarks(s.marks)} marks</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Question types and marking</h4>
          <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">
            {info.types.MCQ > 0 && <li><b>MCQ</b> ({info.types.MCQ}): one correct option. A wrong answer loses 1/3 of the question&apos;s marks (−0.33 for a 1-mark question, −0.67 for a 2-mark one).</li>}
            {info.types.MSQ > 0 && <li><b>MSQ</b> ({info.types.MSQ}): one or more correct options. You get the marks only when you pick exactly the correct ones; no partial marks and no negative marking.</li>}
            {info.types.NAT > 0 && <li><b>NAT</b> ({info.types.NAT}): type a number. No options and no negative marking.</li>}
            {info.marksSet.length > 0 && <li>Questions carry {info.marksSet.map(formatMarks).join(' or ')} mark{info.marksSet.length === 1 && info.marksSet[0] === 1 ? '' : 's'}; each question shows its marks (+) and penalty (−) above it.</li>}
            <li>Unanswered questions get zero.</li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Question palette</h4>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
            {STATUS_LEGEND.map(l => (
              <li key={l.id} className="flex items-center gap-2">
                <span className={`h-3.5 w-3.5 rounded shrink-0 ${l.swatch}`} />
                <span>{l.label}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 mt-1.5">An answered question that is also marked for review is still evaluated.</p>
        </div>

        <div>
          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Rules</h4>
          <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">
            <li>Answers are saved as you go. Clear removes the answer to the question on screen.</li>
            <li>Use Pause to stop the clock; you can resume, or save and come back later.</li>
            <li>The test is submitted automatically when the time runs out.</li>
            {oneAttempt
              ? <li>This test can be taken once. After you submit, it opens your analysis.</li>
              : <li>You cannot change answers after submitting.</li>}
          </ul>
        </div>
      </div>
    </TestDialog>
  )
}
