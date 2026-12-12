import React, { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { describeQuestionCode, shortQuestionCode } from '../../shared/questionCodes.js'

// The question's code chip, shown next to its year/set: the short code
// ("CS-26-1-Q47"), with the full code ("01-CS-261-OS-2N-047") spelled out on hover.
// Clicking copies the short code for Report an Issue or the search box, which
// accept it, the full code or the old numeric id. Falls back to the id for
// questions without a code.
export default function QuestionIdBadge({ question, id, code, className = '' }) {
  const [copied, setCopied] = useState(false)
  const qCode = code ?? question?.code
  const qId = id ?? question?.id
  const short = qCode ? shortQuestionCode(qCode) || qCode : null
  const label = short || qId
  if (label === null || label === undefined) return null

  const handleCopy = async (e) => {
    e.stopPropagation()
    e.preventDefault()
    try {
      await navigator.clipboard.writeText(String(label))
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard can be blocked; the code is still visible to type in
    }
  }

  const title = qCode
    ? `${describeQuestionCode(qCode)}\nFull code: ${qCode}\nClick to copy (e.g. for Report an Issue)`
    : 'Question ID (click to copy, e.g. for Report an Issue)'

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={title}
      className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 hover:text-primary hover:border-primary/50 transition-colors ${className}`}
    >
      <span>{short || `ID ${qId}`}</span>
      {copied ? <Check size={10} className="text-success" /> : <Copy size={10} />}
    </button>
  )
}
