// Builds the Global PYQ papers: fixed past-paper tests that are the same for every
// student, so their scores can be compared (the "Global" side of PYQ Mock Tests).
// Writes shared/pyqGlobalTests.js. Run from the repo root:
//   node scripts/generate-pyq-global.mjs
//
// Papers must never change once students have taken them, so this script only
// ADDS papers whose id is missing from the existing file; it never reshuffles or
// rewrites one that is already there. New questions in the bank therefore don't
// move existing papers. To add more, raise a count below and rerun.
//
// Categories per branch (GATE CS reuses its existing full-length and subject-wise
// PYQ mocks from shared/mockTests.js, so only the others are built for CS):
//   full     65 questions, 180 min, GATE pattern (10 GA + 55 technical)
//   subject  15 questions, 45 min, 2 papers per technical subject
//   topic    10 questions, 25 min, one book chapter (GATE CS and EE)
//   pair     20 questions, 60 min, two related subjects
//   aptitude 10 questions, 20 min, General Aptitude (5 one-mark + 5 two-mark)
// Only questions with an official key, or an AI answer marked high confidence,
// and never "marks to all" questions.
import fs from 'fs'
import { SYLLABUS_CHAPTERS } from '../shared/syllabusChapters.js'
import { SYLLABUS_CHAPTERS_EE } from '../shared/syllabusChaptersEE.js'
import { SYLLABUS_CHAPTERS_EC, SYLLABUS_CHAPTERS_ME, EXTRA_TOPICS } from '../shared/syllabusChaptersECME.js'
import { SYLLABUS_CHAPTERS_CE, SYLLABUS_CHAPTERS_DA } from '../shared/syllabusChaptersCEDA.js'

const OUT = 'shared/pyqGlobalTests.js'
const BANKS = { CS: 'questions', EE: 'questions_ee', EC: 'questions_ec', ME: 'questions_me', CE: 'questions_ce', DA: 'questions_da' }

const PAIRS = {
  CS: [
    ['Operating Systems', 'Computer Organization & Architecture'],
    ['Databases', 'Computer Networks'],
    ['Theory of Computation', 'Compiler Design'],
    ['Programming & Data Structures', 'Algorithms'],
    ['Discrete Mathematics', 'Engineering Mathematics'],
    ['Digital Logic', 'Computer Organization & Architecture']
  ],
  EE: [
    ['Electric Circuits', 'Electromagnetic Fields'],
    ['Signals and Systems', 'Control Systems'],
    ['Electrical Machines', 'Power Systems'],
    ['Power Electronics', 'Analog and Digital Electronics'],
    ['Engineering Mathematics', 'Electrical and Electronic Measurements']
  ],
  EC: [
    ['Networks, Signals and Systems', 'Control Systems'],
    ['Electronic Devices', 'Analog Circuits'],
    ['Digital Circuits', 'Analog Circuits'],
    ['Communications', 'Electromagnetics'],
    ['Engineering Mathematics', 'Networks, Signals and Systems']
  ],
  ME: [
    ['Engineering Mechanics', 'Strength of Materials'],
    ['Theory of Machines', 'Machine Design'],
    ['Fluid Mechanics', 'Heat Transfer'],
    ['Thermodynamics', 'Heat Transfer'],
    ['Manufacturing Engineering', 'Industrial Engineering']
  ],
  CE: [
    ['Solid Mechanics', 'Structural Analysis'],
    ['Concrete Structures', 'Steel Structures'],
    ['Geotechnical Engineering', 'Fluid Mechanics and Hydraulics'],
    ['Hydrology and Irrigation', 'Environmental Engineering'],
    ['Transportation Engineering', 'Geomatics Engineering']
  ],
  DA: [
    ['Probability and Statistics', 'Linear Algebra'],
    ['Linear Algebra', 'Calculus and Optimization'],
    ['Programming, Data Structures and Algorithms', 'Database Management and Warehousing'],
    ['Machine Learning', 'Artificial Intelligence']
  ]
}
const COUNTS = { full: 4, subject: 2, pair: 2, aptitude: 4, topicBig: 25 } // topicBig: questions for a 2nd chapter paper
const FULL_COUNTS = { EE: 10, EC: 10, ME: 10, CE: 10 } // full-length papers per branch, where not COUNTS.full

// Chapters for EE, EC, ME, CE and DA (General Aptitude shared with CS, Engineering
// Mathematics with EE). Each question belongs to the chapter of its main topic,
// or else of its first tag that maps to one.
const EE_CHAPTERS = { 'General Aptitude': SYLLABUS_CHAPTERS['General Aptitude'], ...SYLLABUS_CHAPTERS_EE }
// GA and maths chapters with the extra topic tags the EC and ME banks use
const withExtras = (subject, chapters) => chapters.map(c => ({ ...c, topics: [...c.topics, ...((EXTRA_TOPICS[subject] || {})[c.name] || [])] }))
const SHARED = {
  'General Aptitude': withExtras('General Aptitude', SYLLABUS_CHAPTERS['General Aptitude']),
  'Engineering Mathematics': withExtras('Engineering Mathematics', SYLLABUS_CHAPTERS_EE['Engineering Mathematics'])
}
const CHAPTER_MAPS = {
  EE: EE_CHAPTERS,
  EC: { ...SHARED, ...SYLLABUS_CHAPTERS_EC },
  ME: { ...SHARED, ...SYLLABUS_CHAPTERS_ME },
  // CE shares GA and Engineering Mathematics; DA splits its maths into subjects of its own
  CE: { ...SHARED, ...SYLLABUS_CHAPTERS_CE },
  DA: { 'General Aptitude': SHARED['General Aptitude'], ...SYLLABUS_CHAPTERS_DA }
}
const chapterOf = (branch, q) => {
  const chapters = CHAPTER_MAPS[branch][q.subject] || []
  const topics = [q.topic, ...(q.tags || []).filter(t => t.subject === q.subject).map(t => t.topic)]
  for (const t of topics) {
    const ch = chapters.find(c => c.topics.includes(t))
    if (ch) return ch.name
  }
  return null
}

// --- helpers ---
const eligible = (q) => !q.marksToAll && q.answer !== null && q.answer !== undefined && q.answer !== '' &&
  (q.answerSource === 'official' || q.answerConfidence === 'high')
const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
// A random stream per paper id, so adding one paper never changes another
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

// n questions from pool, about half one-mark and half two-mark, none in `used`
const pick = (pool, n, used, rand, oneMark = Math.floor(n / 2)) => {
  const free = shuffle(pool.filter(q => !used.has(q.id)), rand)
  const ones = free.filter(q => q.marks === 1).slice(0, oneMark)
  const twos = free.filter(q => q.marks === 2).slice(0, n - ones.length)
  let chosen = [...ones, ...twos]
  if (chosen.length < n) chosen = [...chosen, ...free.filter(q => !chosen.includes(q)).slice(0, n - chosen.length)]
  if (chosen.length < n) return null
  chosen.forEach(q => used.add(q.id))
  return chosen
}

const marksOf = (qs) => qs.reduce((s, q) => s + (q.marks || 1), 0)
const paper = (id, branch, globalCategory, title, subject, minutes, qs, extra = {}) => ({
  id, branch, globalCategory, title, subject, durationMinutes: minutes, totalQuestions: qs.length,
  totalMarks: marksOf(qs), difficulty: 'Medium', ...extra, questions: qs.map(q => q.id)
})

// --- existing file: keep every paper already there ---
let existing = []
if (fs.existsSync(OUT)) {
  const mod = await import(`../${OUT}?t=${Date.now()}`)
  existing = mod.pyqGlobalTests || []
}
const have = new Set(existing.map(t => t.id))
const added = []
const add = (t) => { if (!have.has(t.id)) { added.push(t); have.add(t.id) } }

for (const [branch, file] of Object.entries(BANKS)) {
  const path = `src/data/${file}.json`
  if (!fs.existsSync(path)) continue
  const bank = JSON.parse(fs.readFileSync(path, 'utf8')).filter(eligible)
  const b = branch.toLowerCase()
  const bySubject = {}
  bank.forEach(q => { (bySubject[q.subject] = bySubject[q.subject] || []).push(q) })
  const ga = bySubject['General Aptitude'] || []
  const technical = Object.keys(bySubject).filter(s => s !== 'General Aptitude')
  // Questions already in this branch's papers of a category stay out of that
  // category's new papers (papers within a category never share a question)
  const usedIn = (cat) => new Set(existing.concat(added).filter(t => t.branch === branch && t.globalCategory === cat).flatMap(t => t.questions))

  // Full length (not for CS, which has its 8 full-length PYQ mocks)
  if (branch !== 'CS') {
    const used = usedIn('full')
    const techPool = bank.filter(q => q.subject !== 'General Aptitude')
    for (let n = 1; n <= (FULL_COUNTS[branch] || COUNTS.full); n++) {
      const id = `gpyq-${b}-full-${n}`
      if (have.has(id)) continue
      const rand = rng(id)
      const g = pick(ga, 10, used, rand, 5)
      const t = pick(techPool, 55, used, rand, 25)
      if (!g || !t) break
      // GA first, as in the real paper; technical questions grouped by subject
      const tech = [...t].sort((x, y) => x.subject.localeCompare(y.subject))
      add(paper(id, branch, 'full', `${branch} Full-Length PYQ Paper ${n}`, 'Full syllabus', 180, [...g, ...tech]))
    }
  }

  // Subject-wise (not for CS, which has its 24 chapter-weighted sectionals)
  if (branch !== 'CS') {
    for (const subject of technical) {
      const used = usedIn('subject')
      for (let n = 1; n <= COUNTS.subject; n++) {
        const id = `gpyq-${b}-subject-${slug(subject)}-${n}`
        if (have.has(id)) continue
        const qs = pick(bySubject[subject], 15, used, rng(id), 7)
        if (!qs) break
        add(paper(id, branch, 'subject', `${subject} · Subject Paper ${n}`, subject, 45, qs))
      }
    }
  }

  // Topic-wise: one book chapter per paper (GATE CS, where questions carry chapter
  // tags, and the other branches, where chapters group the topic tags)
  if (branch === 'CS' || CHAPTER_MAPS[branch]) {
    const chapterMap = branch === 'CS' ? SYLLABUS_CHAPTERS : CHAPTER_MAPS[branch]
    const inChapter = branch === 'CS'
      ? (q, subject, ch) => (q.tags || []).some(t => t.subject === subject && t.topic === ch.name)
      : (q, subject, ch) => q.subject === subject && chapterOf(branch, q) === ch.name
    for (const [subject, chapters] of Object.entries(chapterMap)) {
      for (const ch of chapters) {
        const pool = bank.filter(q => inChapter(q, subject, ch))
        const papersFor = pool.length >= COUNTS.topicBig ? 2 : pool.length >= 10 ? 1 : 0
        const used = usedIn('topic')
        for (let n = 1; n <= papersFor; n++) {
          const id = `gpyq-${b}-topic-${slug(subject)}-${slug(ch.name)}-${n}`
          if (have.has(id)) continue
          const qs = pick(pool, 10, used, rng(id), 5)
          if (!qs) break
          add(paper(id, branch, 'topic', `${ch.name}${papersFor > 1 ? ` · Paper ${n}` : ''}`, subject, 25, qs, { chapter: ch.name }))
        }
      }
    }
  }

  // Subject pairs
  for (const [s1, s2] of PAIRS[branch] || []) {
    if (!bySubject[s1] || !bySubject[s2]) continue
    const used = usedIn('pair')
    for (let n = 1; n <= COUNTS.pair; n++) {
      const id = `gpyq-${b}-pair-${slug(s1)}-${slug(s2)}-${n}`
      if (have.has(id)) continue
      const rand = rng(id)
      const a = pick(bySubject[s1], 10, used, rand, 5)
      const c = a && pick(bySubject[s2], 10, used, rand, 5)
      if (!a || !c) break
      add(paper(id, branch, 'pair', `${s1} + ${s2} · Paper ${n}`, `${s1} + ${s2}`, 60, [...a, ...c]))
    }
  }

  // Aptitude
  {
    const used = usedIn('aptitude')
    for (let n = 1; n <= COUNTS.aptitude; n++) {
      const id = `gpyq-${b}-aptitude-${n}`
      if (have.has(id)) continue
      const qs = pick(ga, 10, used, rng(id), 5)
      if (!qs) break
      add(paper(id, branch, 'aptitude', `General Aptitude · Paper ${n}`, 'General Aptitude', 20, qs))
    }
  }
}

const all = [...existing, ...added]
const body = all.map(t => '  ' + JSON.stringify(t)).join(',\n')
fs.writeFileSync(OUT, `// Global PYQ papers: fixed past-paper tests, the same for every student, so scores
// can be compared. GENERATED by scripts/generate-pyq-global.mjs, which only ever adds
// papers: never edit or reorder a paper here once it has been published.
export const pyqGlobalTests = [
${body}
]
`)
const count = (k) => all.filter(t => t.globalCategory === k).length
console.log(`${added.length} papers added, ${all.length} in total: full ${count('full')}, subject ${count('subject')}, topic ${count('topic')}, pair ${count('pair')}, aptitude ${count('aptitude')}`)
for (const br of Object.keys(BANKS)) console.log(`  ${br}: ${all.filter(t => t.branch === br).length}`)
