// Readable question codes: SS-EE-PPP-SB-MT-NNN, e.g. 01-CS-261-OS-2N-047
//
//   SS   source        01 official GATE paper, 02 other exam, 03 AI-generated (not reviewed),
//                      04 Pareekshaa original (written and independently verified)
//   EE   exam/paper    CS, IT, DA, EE, EC, ME, CE (GATE branches); other exams IS (ISRO), NI (NIELIT), UN (UGC NET)
//   PPP  which paper   past papers: 2-digit year + set (261 = 2026 Set 1; 0 when the
//                      year had one paper, 120 = 2012); originals/AI: batch (M01, A01)
//   SB   subject       see SUBJECT_CODES
//   MT   marks + type  1M = 1-mark MCQ, 2S = 2-mark MSQ, 2N = 2-mark NAT
//   NNN  serial        past papers: question number in the paper; others: number in the batch
//
// SS-EE-PPP-NNN alone is unique; subject and marks/type are there to read at a
// glance. Difficulty and topic are left out on purpose: they get re-rated, and a
// code never changes once given. The numeric `id` stays the key that bookmarks,
// notes, attempts and discussions use; `code` is how people refer to a question.
// Codes are written by scripts/assign-question-codes.mjs.

export const SOURCES = {
  '01': 'Official GATE paper',
  '02': 'Other exam',
  '03': 'AI-generated',
  '04': 'Pareekshaa original'
}

export const EXAMS = { CS: 'GATE CS', IT: 'GATE IT', DA: 'GATE DA', EE: 'GATE EE', EC: 'GATE EC', ME: 'GATE ME', CE: 'GATE CE', IS: 'ISRO', NI: 'NIELIT', UN: 'UGC NET' }

export const SUBJECT_CODES = {
  'General Aptitude': 'GA',
  'Engineering Mathematics': 'EM',
  'Discrete Mathematics': 'DM',
  'Digital Logic': 'DL',
  'Computer Organization & Architecture': 'CO',
  'Programming & Data Structures': 'PD',
  Algorithms: 'AL',
  'Theory of Computation': 'TC',
  'Compiler Design': 'CD',
  'Operating Systems': 'OS',
  Databases: 'DB',
  'Computer Networks': 'CN',
  'Software Engineering & Web Technologies': 'SE',
  // GATE EE (General Aptitude and Engineering Mathematics are shared)
  'Electric Circuits': 'EC',
  'Electromagnetic Fields': 'EF',
  'Signals and Systems': 'SS',
  'Electrical Machines': 'MC',
  'Power Systems': 'PS',
  'Control Systems': 'CT',
  'Electrical and Electronic Measurements': 'MS',
  'Analog and Digital Electronics': 'AD',
  'Power Electronics': 'PE',
  // GATE EC ('Control Systems' is shared with EE)
  'Networks, Signals and Systems': 'NS',
  'Electronic Devices': 'ED',
  'Analog Circuits': 'AC',
  'Digital Circuits': 'DC',
  Communications: 'CM',
  Electromagnetics: 'EG',
  // GATE ME
  'Engineering Mechanics': 'MH',
  'Strength of Materials': 'SM',
  'Theory of Machines': 'TM',
  'Machine Design': 'MD',
  'Fluid Mechanics': 'FM',
  'Heat Transfer': 'HT',
  Thermodynamics: 'TD',
  'Manufacturing Engineering': 'MF',
  'Industrial Engineering': 'IE',
  // GATE CE
  'Solid Mechanics': 'SO',
  'Structural Analysis': 'SA',
  'Concrete Structures': 'RC',
  'Steel Structures': 'ST',
  'Construction Materials and Management': 'CX',
  'Geotechnical Engineering': 'GT',
  'Fluid Mechanics and Hydraulics': 'FH',
  'Hydrology and Irrigation': 'HI',
  'Environmental Engineering': 'EV',
  'Transportation Engineering': 'TR',
  'Geomatics Engineering': 'GM',
  // GATE DA
  'Probability and Statistics': 'PB',
  'Linear Algebra': 'LA',
  'Calculus and Optimization': 'CL',
  'Programming, Data Structures and Algorithms': 'PA',
  'Database Management and Warehousing': 'DW',
  'Machine Learning': 'ML',
  'Artificial Intelligence': 'AI'
}
const SUBJECT_BY_CODE = Object.fromEntries(Object.entries(SUBJECT_CODES).map(([name, code]) => [code, name]))

const TYPE_CODES = { MCQ: 'M', MSQ: 'S', NAT: 'N' }
const TYPE_BY_CODE = { M: 'MCQ', S: 'MSQ', N: 'NAT' }

const pad = (n, width) => String(n).padStart(width, '0')

// paper: '261' style for past papers, or a batch like 'M01'
export function buildQuestionCode({ source, exam = 'CS', paper, subject, marks, type, serial }) {
  const sb = SUBJECT_CODES[subject]
  const tc = TYPE_CODES[type]
  if (!SOURCES[source] || !EXAMS[exam] || !/^[0-9A-Z]{3}$/.test(paper) || !sb || ![1, 2].includes(marks) || !tc || !(serial > 0 && serial < 1000)) {
    throw new Error(`Cannot build a question code from ${JSON.stringify({ source, exam, paper, subject, marks, type, serial })}`)
  }
  return `${source}-${exam}-${paper}-${sb}-${marks}${tc}-${pad(serial, 3)}`
}

// Past-paper part: 2-digit year + set digit (0 when that year had a single paper)
export const pastPaperPart = (year, set, setsThatYear) =>
  `${pad(Number(year) % 100, 2)}${setsThatYear > 1 ? Number(set) : 0}`

const CODE_RE = /^(\d{2})-([A-Z]{2})-([0-9A-Z]{3})-([A-Z]{2})-([12])([MSN])-(\d{3})$/

// Decoded properties, or null for anything that isn't a code
export function parseQuestionCode(code) {
  const m = String(code || '').trim().toUpperCase().match(CODE_RE)
  if (!m) return null
  const [, source, exam, paper, sb, marks, tc, serial] = m
  const pastPaper = /^\d{3}$/.test(paper)
  return {
    source, sourceName: SOURCES[source] || 'Unknown source',
    exam, examName: EXAMS[exam] || exam,
    paper,
    year: pastPaper ? 2000 + Number(paper.slice(0, 2)) : null,
    set: pastPaper && paper[2] !== '0' ? Number(paper[2]) : null,
    batch: pastPaper ? null : paper,
    subject: SUBJECT_BY_CODE[sb] || sb,
    marks: Number(marks),
    type: TYPE_BY_CODE[tc],
    serial: Number(serial)
  }
}

// "GATE CS 2026 Set 1 · Operating Systems · 2-mark NAT · Q47"
export function describeQuestionCode(code) {
  const p = parseQuestionCode(code)
  if (!p) return ''
  const where = p.year
    ? `${p.examName} ${p.year}${p.set ? ` Set ${p.set}` : ''}`
    : `${p.sourceName} · batch ${p.batch}`
  return `${where} · ${p.subject} · ${p.marks}-mark ${p.type} · ${p.year ? 'Q' : '#'}${p.serial}`
}

// The short code people see: "CS-25-1-Q24" (branch, 2-digit year, set, question
// number), "CS-19-Q24" for a year with one paper, "CS-M01-24" for an original
// question (batch and number). It is built only from parts that never change, so
// it stays the same if a question is re-tagged with another subject or type.
// Sources other than past papers (01) and originals (04) keep their source in front.
export function shortQuestionCode(code) {
  const p = parseQuestionCode(code)
  if (!p) return ''
  const prefix = p.source === '01' || p.source === '04' ? '' : `${p.source}-`
  if (p.year) return `${prefix}${p.exam}-${String(p.year % 100).padStart(2, '0')}${p.set ? `-${p.set}` : ''}-Q${p.serial}`
  return `${prefix}${p.exam}-${p.batch}-${p.serial}`
}

// What to show for a question: its short code, or "#<id>" if it has no code
export const displayQuestionCode = (q) => (q?.code ? shortQuestionCode(q.code) || q.code : `#${q?.id ?? ''}`)

// Letters and digits only, so "01cs261os2n047" or "01-CS-261-OS-2N-047" both match
const squash = (s) => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '')

// Does what someone typed refer to this question? Accepts the numeric id, the full
// code, the unique part of the code without subject and marks/type (01-CS-261-047),
// or the short code (CS-25-1-Q24, with or without the Q)
export function matchesQuestionRef(q, input) {
  const raw = String(input || '').trim().replace(/^#/, '')
  if (!raw || !q) return false
  if (String(q.id) === raw) return true
  if (!q.code) return false
  const typed = squash(raw)
  if (typed === squash(q.code)) return true
  const p = q.code.split('-')
  if (typed === squash(`${p[0]}${p[1]}${p[2]}${p[5]}`)) return true
  const short = squash(shortQuestionCode(q.code))
  return !!short && (typed === short || typed === short.replace(/Q(?=\d+$)/, ''))
}

export const findQuestionByRef = (list, input) => (list || []).find(q => matchesQuestionRef(q, input)) || null
