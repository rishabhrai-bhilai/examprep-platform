// Gives every question its readable code (see shared/questionCodes.js), stored as
// `code` right after `id`. Rerun after adding questions; existing codes never change
// unless the facts they're made from (paper, number, subject, marks, type) do.
//   node scripts/assign-question-codes.mjs
import fs from 'fs'
import { buildQuestionCode, pastPaperPart } from '../shared/questionCodes.js'

// Original questions, in the batches they were written in
const ORIGINAL_BATCHES = [
  { paper: 'M01', from: 9000001, to: 9000285 }, // full-length and first sectional mocks
  { paper: 'M02', from: 9000286, to: 9000396 }, // chapter-based sectionals
  // Original Balanced Mocks 1-4 (60/30/10 easy/medium/hard), one batch per paper
  { paper: 'M03', from: 9000397, to: 9000461 },
  { paper: 'M04', from: 9000462, to: 9000526 },
  { paper: 'M05', from: 9000527, to: 9000591 },
  { paper: 'M06', from: 9000592, to: 9000656 },
  // Original Balanced Mocks 5-10, one batch per paper
  { paper: 'M07', from: 9000657, to: 9000721 },
  { paper: 'M08', from: 9000722, to: 9000786 },
  { paper: 'M09', from: 9000787, to: 9000851 },
  { paper: 'M10', from: 9000852, to: 9000916 },
  { paper: 'M11', from: 9000917, to: 9000981 },
  { paper: 'M12', from: 9000982, to: 9001046 },
  // Practice tests (topic, subject and quick mixed), one batch per round
  { paper: 'P01', from: 9001047, to: 9001546 },
  // Topic tests completing "2 per most-asked chapter, 1 per other chapter"
  { paper: 'P02', from: 9001547, to: 9002196 },
  // GATE EE originals (exam code EE): full mocks 1-10, one batch per paper
  ...Array.from({ length: 10 }, (_, i) => ({ paper: `M${String(i + 1).padStart(2, '0')}`, from: 9500001 + i * 65, to: 9500065 + i * 65 })),
  // GATE EE original sectionals: 2 per subject, 15 questions each
  { paper: 'S01', from: 9500651, to: 9500980 },
  // GATE EE original topic tests (80 tests of 10 questions)
  { paper: 'T01', from: 9500981, to: 9501780 },
  // GATE EC original full mocks (10 papers of 65 questions)
  ...Array.from({ length: 10 }, (_, i) => ({ paper: `M${String(i + 1).padStart(2, '0')}`, from: 9600001 + i * 65, to: 9600065 + i * 65 })),
  { paper: 'S01', from: 9600651, to: 9600920 },
  // GATE EC original topic tests (78 tests of 10 questions)
  { paper: 'T01', from: 9600921, to: 9601700 },
  // GATE ME original full mocks (10 papers of 65 questions)
  ...Array.from({ length: 10 }, (_, i) => ({ paper: `M${String(i + 1).padStart(2, '0')}`, from: 9700001 + i * 65, to: 9700065 + i * 65 })),
  { paper: 'S01', from: 9700651, to: 9700980 },
  // GATE ME original topic tests (79 tests of 10 questions)
  { paper: 'T01', from: 9700981, to: 9701770 },
  // GATE CE originals: full mocks 1-10, sectionals (2 per subject) and topic tests
  ...Array.from({ length: 10 }, (_, i) => ({ paper: `M${String(i + 1).padStart(2, '0')}`, from: 9800001 + i * 65, to: 9800065 + i * 65 })),
  { paper: 'S01', from: 9800651, to: 9801040 },
  { paper: 'T01', from: 9801041, to: 9801660 },
  // GATE DA originals: full mocks 1-10, sectionals (2 per subject) and topic tests
  ...Array.from({ length: 10 }, (_, i) => ({ paper: `M${String(i + 1).padStart(2, '0')}`, from: 9900001 + i * 65, to: 9900065 + i * 65 })),
  { paper: 'S01', from: 9900651, to: 9900890 },
  { paper: 'T01', from: 9900891, to: 9901310 }
]

const read = (file) => {
  const raw = fs.readFileSync(file, 'utf8')
  return { list: JSON.parse(raw), eol: raw.includes('\r\n') ? '\r\n' : '\n' }
}
const write = (file, list, eol) => fs.writeFileSync(file, JSON.stringify(list, null, 2).split('\n').join(eol) + eol)
const withCode = (q, code) => { const { id, code: _old, ...rest } = q; return { id, code, ...rest } }

// Past papers: GATE CS in questions.json, other branches in their own file
// (questions_ee.json, questions_ec.json, ...), so the app only downloads the
// branch being studied
const PYQ_FILES = ['questions', 'questions_ee', 'questions_ec', 'questions_me', 'questions_ce', 'questions_da']
  .map(name => `src/data/${name}.json`)
  .filter(file => fs.existsSync(file))
const pyqFiles = PYQ_FILES.map(file => ({ file, ...read(file) }))
const pyq = { list: pyqFiles.flatMap(f => f.list) }
// Each branch is its own exam code (CS, EE); questions without `branch` are CS
const branchOf = (q) => q.branch || 'CS'
const setsByYear = {}
pyq.list.forEach(q => { const k = `${branchOf(q)}/${q.year}`; (setsByYear[k] = setsByYear[k] || new Set()).add(Number(q.set) || 1) })
const pyqOut = pyq.list.map(q => withCode(q, buildQuestionCode({
  source: '01',
  exam: branchOf(q),
  paper: pastPaperPart(q.year, q.set || 1, setsByYear[`${branchOf(q)}/${q.year}`].size),
  subject: q.subject,
  marks: q.marks,
  type: q.type,
  serial: q.questionNumber
})))
const codeById = new Map(pyqOut.map(q => [q.id, q]))
pyqFiles.forEach(f => write(f.file, f.list.map(q => codeById.get(q.id)), f.eol))

// Originals
const orig = read('shared/originalQuestions.json')
const origOut = orig.list.map(q => {
  const batch = ORIGINAL_BATCHES.find(b => q.id >= b.from && q.id <= b.to)
  if (!batch) throw new Error(`Original question ${q.id} is outside every batch; add a batch above`)
  return withCode(q, buildQuestionCode({ source: '04', exam: branchOf(q), paper: batch.paper, subject: q.subject, marks: q.marks, type: q.type, serial: q.id - batch.from + 1 }))
})
write('shared/originalQuestions.json', origOut, orig.eol)

// Every code (and its unique part) must be unique across both banks
const all = [...pyqOut, ...origOut]
const codes = new Set(all.map(q => q.code))
const cores = new Set(all.map(q => { const p = q.code.split('-'); return `${p[0]}-${p[1]}-${p[2]}-${p[5]}` }))
if (codes.size !== all.length || cores.size !== all.length) throw new Error('Duplicate question codes')
console.log(`${pyqOut.length} past-paper and ${origOut.length} original questions coded; e.g. ${pyqOut[0].code}, ${origOut[0].code}, ${origOut.at(-1).code}`)
