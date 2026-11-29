// Year-wise PYQ papers as tests the server can score and compare. Only full year
// papers get a global comparison: subject, topic, random and custom papers differ
// from student to student, so comparing them would mean nothing.

// "Set 2", 2 or missing (one-set years) -> 2 / 1
export const parseSet = (s) => {
  if (typeof s === 'string') {
    const m = s.match(/\d+/)
    return m ? parseInt(m[0], 10) : 1
  }
  return Number(s) || 1
}

// GATE CS papers: pyq-2025-s1 for one set, pyq-2007 for a whole year. Other
// branches put the branch first (pyq-ee-2025-s1), so the same year in two
// branches never shares an id; CS ids stay as they were for saved attempts.
export const pyqPaperId = (year, set = null, branch = 'CS') => {
  const prefix = branch && branch !== 'CS' ? `pyq-${String(branch).toLowerCase()}-` : 'pyq-'
  return set === null || set === undefined ? `${prefix}${year}` : `${prefix}${year}-s${parseSet(set)}`
}

const PAPER_RE = /^pyq-(?:([a-z]{2})-)?(\d{4})(?:-s(\d+))?$/

export const isPyqPaperId = (id) => PAPER_RE.test(String(id))

// { branch, year, set } for a paper id (set is undefined for a whole year)
const parsePaperId = (id) => {
  const m = String(id).match(PAPER_RE)
  if (!m) return null
  return { branch: m[1] ? m[1].toUpperCase() : 'CS', year: m[2], set: m[3] === undefined ? undefined : Number(m[3]) }
}

// The paper's questions, the same selection the PYQ mock page makes
export const pyqPaperQuestions = (questions, id) => {
  const p = parsePaperId(id)
  if (!p) return []
  return questions.filter(q => (q.branch || 'CS') === p.branch && String(q.year) === p.year && (p.set === undefined || parseSet(q.set) === p.set))
}

// "GATE" for CS (as titles have always said), "GATE EE" for other branches
export const pyqExamName = (branch = 'CS') => (branch && branch !== 'CS' ? `GATE ${branch}` : 'GATE')

// A full year paper gets GATE's real 3 hours; shorter PYQ sets allow 1.5 minutes a question
export const pyqPaperMinutes = (questionCount, fullPaper = questionCount >= 60) =>
  fullPaper && questionCount >= 60 ? 180 : Math.round(questionCount * 1.5)

export const pyqPaperTitle = (id) => {
  const p = parsePaperId(id)
  if (!p) return id
  const name = pyqExamName(p.branch)
  return p.set !== undefined ? `${name} ${p.year} Set ${p.set}` : `${name} ${p.year}`
}
