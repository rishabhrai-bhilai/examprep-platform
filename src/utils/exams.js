// Exams and branches the app can show. Each question carries `exam` and
// `branch`; questions without them are GATE CS (the original bank).
// To add a branch, add it here, add its subject list in utils/subjects.js and
// its topic list in data/topics_<branch>.json (see utils/topics.js).
export const EXAMS = [
  {
    id: 'GATE',
    name: 'GATE',
    fullName: 'Graduate Aptitude Test in Engineering',
    branches: [
      { id: 'CS', name: 'Computer Science & IT', short: 'CSE' },
      { id: 'EE', name: 'Electrical Engineering', short: 'EE' }
    ]
  },
  {
    id: 'JEE',
    name: 'JEE',
    fullName: 'Joint Entrance Examination',
    comingSoon: true,
    branches: []
  }
]

export const DEFAULT_EXAM = 'GATE'
export const DEFAULT_BRANCH = 'CS'

export const questionExam = (q) => q?.exam || 'GATE'
export const questionBranch = (q) => q?.branch || 'CS'

export const findExam = (examId) => EXAMS.find(e => e.id === examId)
export const findBranch = (examId, branchId) =>
  findExam(examId)?.branches.find(b => b.id === branchId)

export const isValidSelection = (examId, branchId) => {
  const exam = findExam(examId)
  return !!exam && !exam.comingSoon && exam.branches.some(b => b.id === branchId)
}

// "GATE · CSE"
export const selectionLabel = (examId, branchId) => {
  const branch = findBranch(examId, branchId)
  return branch ? `${examId} · ${branch.short}` : examId
}
