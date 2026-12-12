// Blueprint for the four "balanced" original GATE CS papers (batches M03..M06):
// one slot per question, saying its chapter, difficulty, marks and type, so the
// questions can then be written to fit. Each paper follows the GATE pattern
// (10 GA + 55 technical, 30 one-mark + 35 two-mark, 100 marks) with 39 easy,
// 20 medium and 6 hard questions (60 / 30 / 10). Subjects get GATE-like shares;
// inside a subject, chapters share its questions in proportion to their pages in
// the book, and every chapter gets at least one question across the four papers.
//
//   node scripts/plan-balanced-originals.mjs [first] [count] > blueprint.json

import { SYLLABUS_CHAPTERS } from '../shared/syllabusChapters.js'

// Which papers to plan: node plan-balanced-originals.mjs [first] [count]
// (1 4 = Mocks 1-4; 5 6 = Mocks 5-10). Chapter coverage holds within each set.
const FIRST = Number(process.argv[2] || 1)
const PAPERS = Number(process.argv[3] || 4)
const GA = 'General Aptitude'
// per paper: [difficulty, marks, count]
const CELLS = {
  ga: [['Easy', 1, 4], ['Easy', 2, 2], ['Medium', 1, 1], ['Medium', 2, 2], ['Hard', 2, 1]],
  tech: [['Easy', 1, 21], ['Easy', 2, 12], ['Medium', 1, 4], ['Medium', 2, 13], ['Hard', 2, 5]]
}
// per paper and marks: how many of each type (GATE-like mix)
const TYPES = {
  ga: { 1: { MCQ: 4, NAT: 1 }, 2: { MCQ: 3, NAT: 2 } },
  tech: { 1: { MCQ: 13, NAT: 7, MSQ: 5 }, 2: { MCQ: 13, NAT: 10, MSQ: 7 } }
}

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

// Technical questions per paper by subject, close to GATE CS weightage (sums to 55)
const SUBJECT_SHARE = {
  'Programming & Data Structures': 7, Algorithms: 6, 'Operating Systems': 6,
  'Engineering Mathematics': 5, 'Theory of Computation': 5, Databases: 5, 'Computer Networks': 5,
  'Computer Organization & Architecture': 5, 'Discrete Mathematics': 4, 'Digital Logic': 4, 'Compiler Design': 3
}

// One subject's slots over all papers: its chapters share them by pages (at least one each)
function chapterSlots (subject, total) {
  const chapters = SYLLABUS_CHAPTERS[subject].map(ch => ({ subject, chapter: ch.name, pages: ch.pages }))
  const pages = chapters.reduce((s, c) => s + c.pages, 0)
  chapters.forEach(c => { c.exact = (c.pages / pages) * total; c.n = Math.max(1, Math.floor(c.exact)) })
  let left = total - chapters.reduce((s, c) => s + c.n, 0)
  const order = [...chapters].sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact)))
  for (let i = 0; left > 0; i = (i + 1) % order.length, left--) order[i].n++
  const big = [...chapters].sort((a, b) => b.n - a.n)
  for (let i = 0; left < 0; i = (i + 1) % big.length) if (big[i].n > 1) { big[i].n--; left++ }
  return chapters.flatMap(c => Array.from({ length: c.n }, () => ({ subject: c.subject, chapter: c.chapter })))
}

// Each paper gets its subject's share; a subject's chapter slots are dealt to the
// papers in turn, so one paper doesn't get all of a chapter
function deal (section) {
  const shares = section === 'ga' ? { [GA]: 10 } : SUBJECT_SHARE
  const papers = Array.from({ length: PAPERS }, () => [])
  for (const [subject, perPaper] of Object.entries(shares)) {
    chapterSlots(subject, perPaper * PAPERS).forEach((slot, i) => papers[i % PAPERS].push(slot))
  }
  return papers
}

const plan = []
for (const section of ['ga', 'tech']) {
  const papers = deal(section)
  papers.forEach((slots, p) => {
    const rand = rng(`balanced-${section}-${FIRST - 1 + p}`)
    const cells = shuffle(CELLS[section].flatMap(([difficulty, marks, n]) => Array.from({ length: n }, () => ({ difficulty, marks }))), rand)
    // types per marks
    const typePool = {}
    for (const m of [1, 2]) typePool[m] = shuffle(Object.entries(TYPES[section][m]).flatMap(([t, n]) => Array(n).fill(t)), rand)
    const s = shuffle(slots, rand)
    s.forEach((slot, i) => {
      const cell = cells[i]
      plan.push({ paper: FIRST + p, section, ...slot, difficulty: cell.difficulty, marks: cell.marks, type: typePool[cell.marks].pop() })
    })
  })
}

// GATE order inside each paper: GA then technical; one-mark before two-mark; then by subject
const subjectOrder = Object.keys(SYLLABUS_CHAPTERS)
plan.sort((a, b) => a.paper - b.paper || (a.section === 'ga' ? 0 : 1) - (b.section === 'ga' ? 0 : 1) ||
  a.marks - b.marks || subjectOrder.indexOf(a.subject) - subjectOrder.indexOf(b.subject) || a.chapter.localeCompare(b.chapter))
const counters = {}
plan.forEach(s => { counters[s.paper] = (counters[s.paper] || 0) + 1; s.slot = `P${s.paper}-Q${String(counters[s.paper]).padStart(2, '0')}` })

console.log(JSON.stringify(plan.map(({ slot, paper, section, ...rest }) => ({ slot, paper, ...rest })), null, 1))
