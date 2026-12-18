// Blueprint for one round of original GATE CS practice tests: one slot per
// question, saying its test, subject, chapter, difficulty, marks and type, so
// the questions can then be written to fit. A round has three kinds of test:
//
//   Topic tests    one chapter, 10 questions (16 marks), 25 minutes; the next
//                  TOPICS_PER_ROUND chapters in TOPIC_ORDER (most-asked first)
//   Subject tests  one per subject, 15 questions (23 marks), 45 minutes; set
//                  round + 1 of the Original Sectional Mocks; chapters share the
//                  questions by their pages in the book
//   Quick mixed    10 questions (14 marks) from 10 subjects, 20 minutes: General
//                  Aptitude plus 9 of the 11 technical subjects, rotating
//
//   node scripts/plan-practice-originals.mjs <round> > blueprint.json
//
// `topics` instead of a round plans only the topic tests still missing for
// "2 tests per important chapter, 1 per other chapter": Test 2 for the first
// TOPICS_PER_ROUND chapters of TOPIC_ORDER (the most asked), Test 1 for the rest.
// Batch P02 was planned this way.
//
//   node scripts/plan-practice-originals.mjs topics > blueprint.json

import { SYLLABUS_CHAPTERS } from '../shared/syllabusChapters.js'

const TOPICS_ONLY = process.argv[2] === 'topics'
const ROUND = TOPICS_ONLY ? 0 : Number(process.argv[2] || 1)
const TOPICS_PER_ROUND = 22
const QUICK_PER_ROUND = 10
const GA = 'General Aptitude'

// Chapters in the order they get topic tests: the ones GATE asks most first
export const TOPIC_ORDER = [
  ['Programming & Data Structures', 'Trees'], ['Programming & Data Structures', 'Programming Languages'],
  ['Algorithms', 'Algorithm Analysis & Asymptotic Notations'], ['Algorithms', 'Greedy Method'], ['Algorithms', 'Dynamic Programming'],
  ['Theory of Computation', 'RL, FA, RE & RG'], ['Theory of Computation', 'CFL & PDA'],
  ['Operating Systems', 'Process Management I (processes, threads, scheduling)'], ['Operating Systems', 'Process Management II (synchronization)'], ['Operating Systems', 'Memory Management'],
  ['Databases', 'SQL'], ['Databases', 'Functional Dependencies & Normalization'], ['Databases', 'Transactions & Concurrency Control'],
  ['Computer Networks', 'IP Addresses'], ['Computer Networks', 'Flow Control'],
  ['Computer Organization & Architecture', 'Pipeline Organization'], ['Computer Organization & Architecture', 'Memory Organization'],
  ['Compiler Design', 'Parsing Techniques'], ['Digital Logic', 'Boolean Algebra'], ['Discrete Mathematics', 'Graph Theory'],
  ['Engineering Mathematics', 'Linear Algebra'], ['Engineering Mathematics', 'Probability & Statistics'],
  // round 2
  ['Programming & Data Structures', 'Stacks & Queues'], ['Programming & Data Structures', 'Hashing'], ['Programming & Data Structures', 'Linked Lists'],
  ['Algorithms', 'Divide & Conquer'], ['Algorithms', 'Miscellaneous Topics'],
  ['Theory of Computation', 'CSL, RS, RES, LBA & TM'], ['Theory of Computation', 'Undecidability'],
  ['Operating Systems', 'Deadlocks'], ['Operating Systems', 'File Systems & Device Management'],
  ['Databases', 'Relational Algebra & Relational Calculus'], ['Databases', 'File Structures & Indexing'],
  ['Computer Networks', 'TCP, UDP'], ['Computer Networks', 'Routers & Routing Algorithms'],
  ['Computer Organization & Architecture', 'CPU Organization'], ['Computer Organization & Architecture', 'Computer Arithmetic'],
  ['Compiler Design', 'Syntax Directed Translation'], ['Digital Logic', 'Sequential Circuits'], ['Digital Logic', 'K-Maps'],
  ['Discrete Mathematics', 'Mathematical Logic'], ['Engineering Mathematics', 'Calculus'],
  // round 3
  ['General Aptitude', 'Quantitative Aptitude'], ['General Aptitude', 'Verbal Ability'],
  ['General Aptitude', 'Reading & Logical Reasoning'], ['General Aptitude', 'Data Interpretation & Spatial Reasoning'],
  ['Discrete Mathematics', 'Set Theory & Algebra'], ['Discrete Mathematics', 'Combinatorics'],
  ['Digital Logic', 'Combinational Circuits'], ['Digital Logic', 'Number Systems'],
  ['Compiler Design', 'Lexical Analysis'], ['Compiler Design', 'Code Optimization & Runtime Environment'],
  ['Computer Networks', 'Error Control'], ['Computer Networks', 'Ethernet'], ['Computer Networks', 'IP Header'],
  ['Computer Networks', 'Concept of Layering'], ['Computer Networks', 'Application Layer'], ['Computer Networks', 'Network Security'],
  ['Computer Organization & Architecture', 'IO Organization'], ['Computer Organization & Architecture', 'Secondary Memories'],
  ['Computer Organization & Architecture', 'Control Unit Design'], ['Databases', 'ER Diagrams'],
  ['Algorithms', 'Optimal Binary Search Trees'], ['Programming & Data Structures', 'Arrays'], ['Programming & Data Structures', 'Graphs']
]

// [difficulty, marks, count] and, per marks, how many of each type
const KINDS = {
  topic: {
    cells: [['Easy', 1, 2], ['Easy', 2, 1], ['Medium', 1, 2], ['Medium', 2, 3], ['Hard', 2, 2]],
    types: { 1: { MCQ: 2, MSQ: 1, NAT: 1 }, 2: { MCQ: 3, MSQ: 1, NAT: 2 } }
  },
  subject: {
    cells: [['Easy', 1, 3], ['Easy', 2, 2], ['Medium', 1, 3], ['Medium', 2, 3], ['Hard', 1, 1], ['Hard', 2, 3]],
    types: { 1: { MCQ: 4, MSQ: 1, NAT: 2 }, 2: { MCQ: 3, MSQ: 2, NAT: 3 } }
  },
  quick: {
    cells: [['Easy', 1, 3], ['Easy', 2, 1], ['Medium', 1, 2], ['Medium', 2, 2], ['Hard', 1, 1], ['Hard', 2, 1]],
    types: { 1: { MCQ: 3, MSQ: 1, NAT: 2 }, 2: { MCQ: 2, MSQ: 1, NAT: 1 } }
  }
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
const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// A subject's questions shared over its chapters by pages (at least one each)
function byPages (subject, total) {
  const chapters = SYLLABUS_CHAPTERS[subject].map(ch => ({ chapter: ch.name, pages: ch.pages }))
  const pages = chapters.reduce((s, c) => s + c.pages, 0)
  chapters.forEach(c => { c.exact = (c.pages / pages) * total; c.n = Math.max(1, Math.floor(c.exact)) })
  let left = total - chapters.reduce((s, c) => s + c.n, 0)
  const order = [...chapters].sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact)))
  for (let i = 0; left > 0; i = (i + 1) % order.length, left--) order[i].n++
  const big = [...chapters].sort((a, b) => b.n - a.n)
  for (let i = 0; left < 0; i = (i + 1) % big.length) if (big[i].n > 1) { big[i].n--; left++ }
  return chapters.flatMap(c => Array.from({ length: c.n }, () => c.chapter))
}
const pickByPages = (subject, rand) => {
  const chs = SYLLABUS_CHAPTERS[subject]
  let r = rand() * chs.reduce((s, c) => s + c.pages, 0)
  for (const c of chs) { r -= c.pages; if (r < 0) return c.name }
  return chs.at(-1).name
}

// Fill a test's cells with difficulty, marks and type; `targets` gives each slot's
// subject and chapter. General Aptitude has no MSQs, so a GA slot that drew an
// MSQ swaps types with a technical slot of the same marks.
function fill (kind, targets, rand) {
  const { cells, types } = KINDS[kind]
  const grid = shuffle(cells.flatMap(([difficulty, marks, n]) => Array.from({ length: n }, () => ({ difficulty, marks }))), rand)
  if (grid.length !== targets.length) throw new Error(`${kind}: ${grid.length} cells for ${targets.length} targets`)
  const slots = grid.map((g, i) => ({ ...targets[i], ...g }))
  for (const marks of [1, 2]) {
    const pool = shuffle(Object.entries(types[marks]).flatMap(([t, n]) => Array(n).fill(t)), rand)
    const mine = slots.filter(s => s.marks === marks)
    if (pool.length !== mine.length) throw new Error(`${kind}: ${pool.length} ${marks}-mark types for ${mine.length} slots`)
    mine.forEach((s, i) => { s.type = pool[i] })
    for (const s of mine) {
      if (s.subject !== GA || s.type !== 'MSQ') continue
      const other = mine.find(o => o.subject !== GA && o.type !== 'MSQ')
      if (other) { s.type = other.type; other.type = 'MSQ' } else s.type = 'MCQ'
    }
  }
  return slots
}

const plan = []
const add = (test, slots) => slots.forEach((s, i) => plan.push({ slot: `${test.code}-Q${String(i + 1).padStart(2, '0')}`, test: test.id, kind: test.kind, ...s }))

const topicTest = (subject, chapter, n, code) => {
  const rand = rng(`topic-${subject}-${chapter}-${n}`)
  const test = { id: `orig-topic-${slug(chapter.split(' (')[0])}-${n}`, code, kind: 'topic' }
  add(test, fill('topic', Array.from({ length: 10 }, () => ({ subject, chapter })), rand))
}

if (TOPICS_ONLY) {
  // Test 2 for the important chapters, then Test 1 for every other chapter
  TOPIC_ORDER.forEach(([subject, chapter], i) =>
    topicTest(subject, chapter, i < TOPICS_PER_ROUND ? 2 : 1, `T${String(i + 1).padStart(2, '0')}`))
} else {
  // Topic tests
  TOPIC_ORDER.slice((ROUND - 1) * TOPICS_PER_ROUND, ROUND * TOPICS_PER_ROUND).forEach(([subject, chapter], i) =>
    topicTest(subject, chapter, 1, `T${String(i + 1).padStart(2, '0')}`))

  // Subject tests: set ROUND + 1 for each subject
  Object.keys(SYLLABUS_CHAPTERS).forEach((subject, i) => {
    const rand = rng(`subject-${subject}-${ROUND + 1}`)
    const test = { id: `orig-sectional-${slug(subject)}-${ROUND + 1}`, code: `S${String(i + 1).padStart(2, '0')}`, kind: 'subject' }
    add(test, fill('subject', shuffle(byPages(subject, 15), rand).map(chapter => ({ subject, chapter })), rand))
  })

  // Quick mixed tests: GA + 9 technical subjects; each test leaves out a rotating pair
  const TECH = Object.keys(SYLLABUS_CHAPTERS).filter(s => s !== GA)
  for (let i = 0; i < QUICK_PER_ROUND; i++) {
    const n = (ROUND - 1) * QUICK_PER_ROUND + i + 1
    const rand = rng(`quick-${n}`)
    const out = [TECH[(2 * (n - 1)) % TECH.length], TECH[(2 * (n - 1) + 1) % TECH.length]]
    const subjects = [GA, ...TECH.filter(s => !out.includes(s))]
    const test = { id: `orig-quick-${n}`, code: `Q${String(i + 1).padStart(2, '0')}`, kind: 'quick' }
    add(test, fill('quick', subjects.map(subject => ({ subject, chapter: pickByPages(subject, rand) })), rand))
  }
}

console.log(JSON.stringify(plan, null, 1))
