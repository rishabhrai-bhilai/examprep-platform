// Helpers for the timed test screen (mock tests and PYQ papers): sections,
// marks, palette status and clock formatting.
import { answerType, hasAnswer } from '../../utils/testAnswers'

export const GA_SUBJECT = 'General Aptitude'

export const questionMarks = (q) => Number(q?.marks) || 1

// GATE negative marking: a wrong MCQ loses a third of its marks; MSQ and NAT lose nothing
export const negativeMarks = (q) => (answerType(q) === 'MCQ' ? questionMarks(q) / 3 : 0)

// 0.333… -> "0.33", 0.666… -> "0.67", 1 -> "1"
export const formatMarks = (n) => String(Number((Number(n) || 0).toFixed(2)))

// mm:ss, or h:mm:ss from an hour up
export const formatClock = (seconds = 0) => {
  const s = Math.max(0, Math.floor(Number(seconds) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mmss = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return h ? `${h}:${mmss}` : mmss
}

// The test's sections, in the order they first appear. A paper with both General
// Aptitude and technical questions has two ("General Aptitude", "Technical");
// anything else is one section, named after its subject when there is only one.
// [{ id, label, indices: [question index…] }]
export const buildSections = (questions = []) => {
  const ga = []
  const tech = []
  questions.forEach((q, i) => (q?.subject === GA_SUBJECT ? ga : tech).push(i))
  if (ga.length && tech.length) {
    const sections = [
      { id: 'ga', label: GA_SUBJECT, indices: ga },
      { id: 'tech', label: 'Technical', indices: tech }
    ]
    return sections.sort((a, b) => a.indices[0] - b.indices[0])
  }
  const subjects = [...new Set(questions.map(q => q?.subject).filter(Boolean))]
  return [{ id: 'all', label: subjects.length === 1 ? subjects[0] : 'All questions', indices: questions.map((_, i) => i) }]
}

export const sectionOfIndex = (sections, index) => sections.find(s => s.indices.includes(index)) || sections[0]

// 'answered-marked' | 'answered' | 'marked' | 'not-answered' | 'not-visited'
export const paletteStatus = (q, { answers = {}, flags = {}, visited = {} }) => {
  const answered = hasAnswer(answers[q.id])
  const marked = !!flags[q.id]
  if (answered && marked) return 'answered-marked'
  if (answered) return 'answered'
  if (marked) return 'marked'
  if (visited[q.id]) return 'not-answered'
  return 'not-visited'
}

// The palette colours (same meaning as before the palette was split out)
export const STATUS_STYLES = {
  'answered-marked': 'bg-violet-500 text-white border-violet-600',
  answered: 'bg-emerald-500 text-white border-emerald-600',
  marked: 'bg-amber-500 text-white border-amber-600',
  'not-answered': 'bg-rose-500 text-white border-rose-600',
  'not-visited': 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
}

export const STATUS_LEGEND = [
  { id: 'answered', label: 'Answered', swatch: 'bg-emerald-500' },
  { id: 'not-answered', label: 'Not answered', swatch: 'bg-rose-500' },
  { id: 'not-visited', label: 'Not visited', swatch: 'bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800' },
  { id: 'marked', label: 'Marked for review', swatch: 'bg-amber-500' },
  { id: 'answered-marked', label: 'Answered & marked (evaluated)', swatch: 'bg-violet-500' }
]

// Counts for a set of question indices
export const countStatuses = (questions, indices, state) => {
  const c = { total: indices.length, answered: 0, notAnswered: 0, notVisited: 0, marked: 0 }
  indices.forEach((i) => {
    const q = questions[i]
    if (!q) return
    const answered = hasAnswer(state.answers?.[q.id])
    if (answered) c.answered++
    else if (state.visited?.[q.id]) c.notAnswered++
    else c.notVisited++
    if (state.flags?.[q.id]) c.marked++
  })
  return c
}
