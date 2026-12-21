// Blueprint for the original GATE EE full mocks: one slot per question, giving its
// subject, chapter, difficulty, marks and type, so the questions can be written to
// fit. Each paper follows the GATE pattern (10 GA + 55 technical, 30 one-mark +
// 35 two-mark, 100 marks) with 39 easy, 20 medium and 6 hard questions, as the CS
// balanced mocks do. Subjects get shares close to GATE EE weightage; inside a
// subject, chapters share its slots in proportion to how often GATE EE has asked
// them (eligible past questions), and every chapter gets at least one slot across
// the papers planned together.
//
//   node scripts/plan-ee-originals.mjs full [first] [count] > blueprint.json
//
// Sectional mode plans two 15-question papers per subject (45 min, like the CS
// sectionals): 7 one-mark and 8 two-mark questions (23 marks), 6 easy, 6 medium
// and 3 hard, with the subject's chapters shared across the two papers.
//
//   node scripts/plan-ee-originals.mjs sectional > blueprint_sectional.json
//
// Topic mode plans 10-question chapter tests (25 min): two for each chapter with
// 25+ eligible past questions (as for the EE PYQ topic papers), one otherwise.
// Each test has 3 easy, 5 medium and 2 hard questions; 4 one-mark and 6 two-mark.
//
//   node scripts/plan-ee-originals.mjs topic > blueprint_topic.json
//
// BRANCH=EC, ME, CE or DA plans the same papers for that GATE branch (default EE).

import fs from 'fs'
import process from 'process'
import { SYLLABUS_CHAPTERS } from '../shared/syllabusChapters.js'
import { SYLLABUS_CHAPTERS_EE } from '../shared/syllabusChaptersEE.js'
import { SYLLABUS_CHAPTERS_EC, SYLLABUS_CHAPTERS_ME, EXTRA_TOPICS } from '../shared/syllabusChaptersECME.js'
import { SYLLABUS_CHAPTERS_CE, SYLLABUS_CHAPTERS_DA, CE_MATH_IMPORTANT, CE_MATH_SKIP } from '../shared/syllabusChaptersCEDA.js'

const MODE = process.argv[2] || 'full'
const FIRST = Number(process.argv[3] || 1)
const PAPERS = Number(process.argv[4] || 10)
if (!['full', 'sectional', 'topic'].includes(MODE)) throw new Error(`Unknown mode ${MODE}`)

const BRANCH = process.env.BRANCH || 'EE'
const GA = 'General Aptitude'
const MATH = 'Engineering Mathematics'
const withExtras = (subject, chapters) => chapters.map(c => ({ ...c, topics: [...c.topics, ...((EXTRA_TOPICS[subject] || {})[c.name] || [])] }))
// CE and DA originals were planned before their past papers were added, so their chapters carry fixed weights and an
// `important` flag (see shared/syllabusChaptersCEDA.js); every GA chapter, and
// CE's main maths chapters, also get two topic tests there.
const CHAPTERS = BRANCH === 'EE'
  ? { [GA]: SYLLABUS_CHAPTERS[GA], ...SYLLABUS_CHAPTERS_EE }
  : BRANCH === 'DA'
    ? { [GA]: withExtras(GA, SYLLABUS_CHAPTERS[GA]).map(c => ({ ...c, important: true })), ...SYLLABUS_CHAPTERS_DA }
    : BRANCH === 'CE'
      ? {
          [GA]: withExtras(GA, SYLLABUS_CHAPTERS[GA]).map(c => ({ ...c, important: true })),
          [MATH]: withExtras(MATH, SYLLABUS_CHAPTERS_EE[MATH]).filter(c => !CE_MATH_SKIP.includes(c.name)).map(c => ({ ...c, important: CE_MATH_IMPORTANT.includes(c.name) })),
          ...SYLLABUS_CHAPTERS_CE
        }
      : {
          [GA]: withExtras(GA, SYLLABUS_CHAPTERS[GA]),
          [MATH]: withExtras(MATH, SYLLABUS_CHAPTERS_EE[MATH]),
          ...(BRANCH === 'EC' ? SYLLABUS_CHAPTERS_EC : SYLLABUS_CHAPTERS_ME)
        }
const CELLS = {
  ga: [['Easy', 1, 4], ['Easy', 2, 2], ['Medium', 1, 1], ['Medium', 2, 2], ['Hard', 2, 1]],
  tech: [['Easy', 1, 21], ['Easy', 2, 12], ['Medium', 1, 4], ['Medium', 2, 13], ['Hard', 2, 5]]
}
const TYPES = {
  ga: { 1: { MCQ: 4, NAT: 1 }, 2: { MCQ: 3, NAT: 2 } },
  tech: { 1: { MCQ: 13, NAT: 7, MSQ: 5 }, 2: { MCQ: 13, NAT: 10, MSQ: 7 } }
}
// Technical questions per paper by subject, close to GATE weightage (each sums to 55)
const SUBJECT_SHARES = {
  EE: {
    'Engineering Mathematics': 8, 'Electrical Machines': 7, 'Electric Circuits': 6, 'Power Systems': 6,
    'Control Systems': 6, 'Analog and Digital Electronics': 6, 'Power Electronics': 5, 'Signals and Systems': 5,
    'Electromagnetic Fields': 3, 'Electrical and Electronic Measurements': 3
  },
  EC: {
    'Engineering Mathematics': 8, 'Networks, Signals and Systems': 9, 'Electronic Devices': 6, 'Analog Circuits': 7,
    'Digital Circuits': 6, 'Control Systems': 6, Communications: 7, Electromagnetics: 6
  },
  ME: {
    'Engineering Mathematics': 8, 'Engineering Mechanics': 4, 'Strength of Materials': 6, 'Theory of Machines': 6,
    'Machine Design': 5, 'Fluid Mechanics': 6, 'Heat Transfer': 4, Thermodynamics: 6,
    'Manufacturing Engineering': 8, 'Industrial Engineering': 2
  },
  CE: {
    'Engineering Mathematics': 7, 'Solid Mechanics': 5, 'Structural Analysis': 4, 'Concrete Structures': 4,
    'Steel Structures': 3, 'Construction Materials and Management': 3, 'Geotechnical Engineering': 8,
    'Fluid Mechanics and Hydraulics': 6, 'Hydrology and Irrigation': 3, 'Environmental Engineering': 6,
    'Transportation Engineering': 4, 'Geomatics Engineering': 2
  },
  DA: {
    'Probability and Statistics': 10, 'Linear Algebra': 7, 'Calculus and Optimization': 5,
    'Programming, Data Structures and Algorithms': 10, 'Database Management and Warehousing': 7,
    'Machine Learning': 10, 'Artificial Intelligence': 6
  }
}
const SUBJECT_SHARE = SUBJECT_SHARES[BRANCH]

const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
const rng = (key) => {
  let seed = hash(key)
  return () => {
    seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const shuffle = (a, rand) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

// Chapter weights: GA chapters by book pages, other chapters by past-question counts
const bank = JSON.parse(fs.readFileSync(`src/data/questions_${BRANCH.toLowerCase()}.json`, 'utf8'))
const chapterOf = (q) => {
  const chapters = CHAPTERS[q.subject] || []
  for (const t of [q.topic, ...(q.tags || []).filter(t => t.subject === q.subject).map(t => t.topic)]) {
    const ch = chapters.find(c => c.topics.includes(t))
    if (ch) return ch.name
  }
  return null
}
const asked = {}
bank.forEach(q => { const c = chapterOf(q); if (c) asked[`${q.subject}/${c}`] = (asked[`${q.subject}/${c}`] || 0) + 1 })
const weightOf = (subject, ch) => subject === GA ? ch.pages : (ch.w || asked[`${subject}/${ch.name}`] || 1)

function chapterSlots (subject, total) {
  const chapters = CHAPTERS[subject].map(ch => ({ subject, chapter: ch.name, w: weightOf(subject, ch) }))
  const sum = chapters.reduce((s, c) => s + c.w, 0)
  chapters.forEach(c => { c.exact = (c.w / sum) * total; c.n = Math.max(1, Math.floor(c.exact)) })
  let left = total - chapters.reduce((s, c) => s + c.n, 0)
  const order = [...chapters].sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact)))
  for (let i = 0; left > 0; i = (i + 1) % order.length, left--) order[i].n++
  const big = [...chapters].sort((a, b) => b.n - a.n)
  for (let i = 0; left < 0; i = (i + 1) % big.length) if (big[i].n > 1) { big[i].n--; left++ }
  return chapters.flatMap(c => Array.from({ length: c.n }, () => ({ subject: c.subject, chapter: c.chapter })))
}

function deal (section) {
  const shares = section === 'ga' ? { [GA]: 10 } : SUBJECT_SHARE
  const papers = Array.from({ length: PAPERS }, () => [])
  for (const [subject, perPaper] of Object.entries(shares)) {
    chapterSlots(subject, perPaper * PAPERS).forEach((slot, i) => papers[i % PAPERS].push(slot))
  }
  return papers
}

if (MODE === 'topic') {
  const eligible = (q) => !q.marksToAll && q.answer !== null && q.answer !== undefined && q.answer !== '' &&
    (q.answerSource === 'official' || q.answerConfidence === 'high')
  const pool = {}
  bank.filter(eligible).forEach(q => { const c = chapterOf(q); if (c) pool[`${q.subject}/${c}`] = (pool[`${q.subject}/${c}`] || 0) + 1 })
  const TOP_CELLS = [['Easy', 1, 2], ['Easy', 2, 1], ['Medium', 1, 2], ['Medium', 2, 3], ['Hard', 2, 2]]
  const TOP_TYPES = {
    ga: { 1: { MCQ: 3, NAT: 1 }, 2: { MCQ: 4, NAT: 2 } },
    tech: { 1: { MCQ: 2, NAT: 1, MSQ: 1 }, 2: { MCQ: 3, NAT: 2, MSQ: 1 } }
  }
  const out = []
  let t = 0
  for (const [subject, chapters] of Object.entries(CHAPTERS)) {
    for (const ch of chapters) {
      const tests = ch.important || (pool[`${subject}/${ch.name}`] || 0) >= 25 ? 2 : 1
      for (let n = 1; n <= tests; n++) {
        t++
        const rand = rng(`${BRANCH.toLowerCase()}-topic-${subject}-${ch.name}-${n}`)
        const cells = shuffle(TOP_CELLS.flatMap(([difficulty, marks, k]) => Array.from({ length: k }, () => ({ difficulty, marks }))), rand)
        const types = TOP_TYPES[subject === GA ? 'ga' : 'tech']
        const typePool = {}
        for (const m of [1, 2]) typePool[m] = shuffle(Object.entries(types[m]).flatMap(([ty, k]) => Array(k).fill(ty)), rand)
        cells.forEach((c, i) => out.push({ slot: `T${String(t).padStart(2, '0')}-Q${String(i + 1).padStart(2, '0')}`, test: n, subject, chapter: ch.name, ...c, type: typePool[c.marks].pop() }))
      }
    }
  }
  console.log(JSON.stringify(out, null, 1))
  process.exit(0)
}

if (MODE === 'sectional') {
  const SEC_CELLS = [['Easy', 1, 4], ['Easy', 2, 2], ['Medium', 1, 2], ['Medium', 2, 4], ['Hard', 1, 1], ['Hard', 2, 2]]
  const SEC_TYPES = {
    ga: { 1: { MCQ: 5, NAT: 2 }, 2: { MCQ: 5, NAT: 3 } },
    tech: { 1: { MCQ: 4, NAT: 2, MSQ: 1 }, 2: { MCQ: 3, NAT: 3, MSQ: 2 } }
  }
  const out = []
  Object.keys(CHAPTERS).forEach((subject, si) => {
    const slots = chapterSlots(subject, 30)
    for (let n = 1; n <= 2; n++) {
      const rand = rng(`${BRANCH.toLowerCase()}-sectional-${subject}-${n}`)
      const mine = shuffle(slots.filter((_, i) => i % 2 === n - 1), rand)
      const cells = shuffle(SEC_CELLS.flatMap(([difficulty, marks, k]) => Array.from({ length: k }, () => ({ difficulty, marks }))), rand)
      const types = SEC_TYPES[subject === GA ? 'ga' : 'tech']
      const typePool = {}
      for (const m of [1, 2]) typePool[m] = shuffle(Object.entries(types[m]).flatMap(([t, k]) => Array(k).fill(t)), rand)
      const paper = mine.map((slot, i) => ({ ...slot, ...cells[i], type: typePool[cells[i].marks].pop() }))
      paper.sort((a, b) => a.marks - b.marks || a.chapter.localeCompare(b.chapter))
      paper.forEach((q, i) => out.push({ slot: `S${String(si + 1).padStart(2, '0')}-${n}-Q${String(i + 1).padStart(2, '0')}`, set: n, ...q }))
    }
  })
  console.log(JSON.stringify(out, null, 1))
  process.exit(0)
}

const plan = []
for (const section of ['ga', 'tech']) {
  deal(section).forEach((slots, p) => {
    const rand = rng(`${BRANCH.toLowerCase()}-full-${section}-${FIRST - 1 + p}`)
    const cells = shuffle(CELLS[section].flatMap(([difficulty, marks, n]) => Array.from({ length: n }, () => ({ difficulty, marks }))), rand)
    const typePool = {}
    for (const m of [1, 2]) typePool[m] = shuffle(Object.entries(TYPES[section][m]).flatMap(([t, n]) => Array(n).fill(t)), rand)
    shuffle(slots, rand).forEach((slot, i) => {
      const cell = cells[i]
      plan.push({ paper: FIRST + p, section, ...slot, difficulty: cell.difficulty, marks: cell.marks, type: typePool[cell.marks].pop() })
    })
  })
}

// GATE order inside each paper: GA then technical; one-mark before two-mark; then by subject
const subjectOrder = Object.keys(CHAPTERS)
plan.sort((a, b) => a.paper - b.paper || (a.section === 'ga' ? 0 : 1) - (b.section === 'ga' ? 0 : 1) ||
  a.marks - b.marks || subjectOrder.indexOf(a.subject) - subjectOrder.indexOf(b.subject) || a.chapter.localeCompare(b.chapter))
const counters = {}
plan.forEach(s => { counters[s.paper] = (counters[s.paper] || 0) + 1; s.slot = `P${s.paper}-Q${String(counters[s.paper]).padStart(2, '0')}` })
console.log(JSON.stringify(plan.map(({ slot, paper, ...rest }) => { delete rest.section; return { slot, paper, ...rest } }), null, 1))
