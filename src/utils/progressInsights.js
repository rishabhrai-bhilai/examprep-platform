// "Where your next marks are": statistics that combine every counted test with the
// practice record. Formulas follow the analytics statistics catalogue (numbers in
// brackets are its statistic ids):
//
//   chapters      chapter mastery [2.6], syllabus coverage [2.7], never attempted [2.8]
//   weights       GATE weightage per subject from the PYQ bank, marks at stake [2.9]
//   next          recommended next chapters [8.4]
//   revision      open mistakes [7.9], revision rate [7.10], due today [7.11]
//   trend         improvement rate [8.1]
//   readiness     readiness index [8.3]
//   difficulty    accuracy by difficulty [3.1], careless errors [3.2], ceiling [3.4]
//   time          time vs a marks-aware budget [4.7], time sunk into wrong answers [4.9],
//                 rushed vs overthought [4.11]
//   formats       MSQ error pattern [5.8], NAT near-misses [5.9]
//
// Only counted tests enter (readHistory() already drops the rest). Nothing here is
// estimated from missing data: a part without enough data comes back null.

import { SYLLABUS_CHAPTERS } from '../../shared/syllabusChapters.js'
import { isAnswerCorrect } from '../../shared/answers.js'
import { isAnswered } from '../../shared/testAnalytics.js'
import { parseSet } from '../../shared/pyqPapers.js'
import { dayKey } from '../../shared/practice.js'
import { topicList } from './topics.js'

const DAY = 86400000
const SEC_PER_MARK = 108 // 180 min / 100 marks
const round1 = (n) => Math.round(n * 10) / 10
const pct = (a, b) => (b > 0 ? (a / b) * 100 : 0)
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const chapterKey = (subject, name) => `${subject}::${name}`

// ---------------------------------------------------------------------------
// Chapters and GATE weightage
// ---------------------------------------------------------------------------

// The chapter list for a branch: the book's 65 chapters for GATE CS
// (SYLLABUS_CHAPTERS), the branch's own topic list elsewhere
function chapterUniverse(branch) {
  if (branch === 'CS' || !branch) {
    return Object.entries(SYLLABUS_CHAPTERS).flatMap(([subject, list]) => list.map(c => ({ subject, name: c.name, topics: c.topics })))
  }
  return topicList('chapters', branch).flatMap(({ subject, topics }) => topics.map(name => ({ subject, name, topics: [] })))
}

// Words for fuzzy matching of finer topic names ("Two-Phase Locking") to chapters
const STOP = new Set(['and', 'of', 'the', 'with', 'without', 'for', 'in', 'on', 'to', 'an', 'a', 'using', 'based', 'its', 'from', 'by', 'vs', 'via', 'into', 'problem', 'problems', 'question', 'basic', 'general'])
const stem = (w) => (w.length > 4 && w.endsWith('ies') ? `${w.slice(0, -3)}y`
  : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1)
    : w.replace(/isation$/, 'ization').replace(/ise$/, 'ize'))
const words = (s) => [...new Set(String(s || '').toLowerCase().replace(/'s\b/g, '').replace(/[^a-z0-9]+/g, ' ').split(' ')
  .filter(w => w.length >= 2 && !STOP.has(w)).map(stem))]

/**
 * Chapter map for a branch's question bank.
 * chaptersOf(q) gives the chapter keys a question belongs to: its own chapter tags
 * (bank questions are tagged with chapters), else the chapter whose topic list
 * names its topic, else the best word match against the chapter's names and the
 * bank topics filed under it (original mock questions carry finer topics).
 */
export function buildChapterModel(bank = [], branch = 'CS') {
  const universe = chapterUniverse(branch)
  const byKey = new Map(universe.map(c => [chapterKey(c.subject, c.name), { ...c, key: chapterKey(c.subject, c.name), bankIds: [], share: 0 }]))
  const topicToChapter = new Map()
  for (const c of universe) {
    for (const t of c.topics) {
      const [sub, top] = t.includes(': ') ? t.split(': ') : [c.subject, t]
      const k = `${sub}::${top}`
      if (!topicToChapter.has(k)) topicToChapter.set(k, [])
      topicToChapter.get(k).push(chapterKey(c.subject, c.name))
    }
  }

  // word -> { chapterKey: weight } per subject
  const vocab = {}
  const addWords = (subject, key, text, w) => {
    const v = vocab[subject] || (vocab[subject] = {})
    for (const t of words(text)) {
      const m = v[t] || (v[t] = {})
      m[key] = (m[key] || 0) + w
    }
  }
  for (const c of byKey.values()) {
    addWords(c.subject, c.key, c.name, 3)
    c.topics.filter(t => !t.includes(':')).forEach(t => addWords(c.subject, c.key, t, 2))
  }

  const direct = (q) => {
    const keys = new Set()
    for (const t of Array.isArray(q?.tags) ? q.tags : []) {
      const k = chapterKey(t.subject, t.topic)
      if (byKey.has(k)) keys.add(k)
      else (topicToChapter.get(k) || []).forEach(x => keys.add(x))
    }
    if (!keys.size && q?.topic) (topicToChapter.get(`${q.subject}::${q.topic}`) || []).forEach(x => keys.add(x))
    return [...keys]
  }

  for (const q of bank) {
    const keys = direct(q)
    keys.forEach(k => {
      const c = byKey.get(k)
      c.bankIds.push(q.id)
      addWords(c.subject, k, q.topic, 1)
      ;(q.topicTags || []).forEach(t => addWords(c.subject, k, t.topic, 1))
    })
  }

  const cache = new Map()
  const chaptersOf = (q) => {
    if (!q) return []
    if (cache.has(q.id)) return cache.get(q.id)
    let keys = direct(q)
    if (!keys.length && q.topic) {
      const v = vocab[q.subject] || {}
      const score = {}
      for (const w of words(q.topic)) {
        const m = v[w]
        if (!m) continue
        const tot = Object.values(m).reduce((a, b) => a + b, 0)
        for (const [k, x] of Object.entries(m)) score[k] = (score[k] || 0) + x / tot
      }
      const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0]
      keys = best && best[1] >= 0.3 ? [best[0]] : []
    }
    cache.set(q.id, keys)
    return keys
  }

  // GATE weightage [2.9]: mean over full papers (year, set) of a subject's share of
  // the paper's marks. Recent papers only (the last nine years), as the pattern changed.
  const papers = new Map()
  for (const q of bank) {
    if (!q.year || !q.subject) continue
    const id = `${q.year}_${parseSet(q.set)}`
    const p = papers.get(id) || { year: Number(q.year), total: 0, bySubject: {} }
    const m = Number(q.marks) || 1
    p.total += m
    p.bySubject[q.subject] = (p.bySubject[q.subject] || 0) + m
    papers.set(id, p)
  }
  const full = [...papers.values()].filter(p => p.total >= 85)
  const maxYear = Math.max(0, ...full.map(p => p.year))
  const recent = full.filter(p => p.year >= maxYear - 8)
  const used = recent.length ? recent : full
  const subjectWeights = {}
  for (const p of used) {
    for (const [s, m] of Object.entries(p.bySubject)) subjectWeights[s] = (subjectWeights[s] || 0) + m / p.total / used.length
  }

  // A chapter's weight: its subject's weight, split by the chapter's share of the
  // subject's bank questions
  const chapters = [...byKey.values()]
  const subjectBank = {}
  chapters.forEach(c => { subjectBank[c.subject] = (subjectBank[c.subject] || 0) + c.bankIds.length })
  chapters.forEach(c => {
    c.share = subjectBank[c.subject] ? c.bankIds.length / subjectBank[c.subject] : 0
    c.weight = (subjectWeights[c.subject] || 0) * c.share
  })
  // Chapters off the syllabus list don't count; renormalise so weights sum to 1
  const totalW = chapters.reduce((s, c) => s + c.weight, 0)
  if (totalW > 0) chapters.forEach(c => { c.weight /= totalW })

  return { chapters, byKey, chaptersOf, subjectWeights, papersUsed: used.length, firstYear: used.length ? Math.min(...used.map(p => p.year)) : null }
}

// ---------------------------------------------------------------------------
// Per-question rows from a test
// ---------------------------------------------------------------------------

const hasKey = (q) => Boolean(q && (q.marksToAll || (q.answer !== undefined && q.answer !== null)))
const qType = (q) => (q?.type === 'MSQ' ? 'MSQ' : q?.type === 'NAT' ? 'NAT' : 'MCQ')

// Seconds the test allowed: saved for PYQ tests, otherwise from the share of time used
function testDuration(h) {
  if (h.totalDuration > 0) return h.totalDuration
  const used = Number(h.timeUtilizationRate)
  if (h.timeTaken > 0 && used > 0) return h.timeTaken / (used / 100)
  return SEC_PER_MARK * (h.maxScore || 100)
}

/**
 * Every question of a test with its outcome, or null when a question can't be
 * resolved or has no answer key yet (then only the stored summaries are used).
 */
export function testRows(h, questionsById) {
  const refs = h.questions || []
  if (!refs.length) return null
  const secPerMark = testDuration(h) / (h.maxScore || 100)
  const rows = []
  for (const ref of refs) {
    const q = typeof ref === 'object' && ref ? ref : questionsById.get(ref)
    if (!hasKey(q)) return null
    const marks = Number(q.marks) || 1
    const answer = h.answers?.[q.id]
    const type = qType(q)
    const status = !isAnswered(answer) ? 'skipped' : isAnswerCorrect(q, answer) ? 'correct' : 'wrong'
    const gained = status === 'correct' ? marks : status === 'wrong' && type === 'MCQ' ? -marks / 3 : 0
    const t = Number(h.timeSpentMap?.[q.id]) || 0
    rows.push({ q, marks, type, status, gained, answer, t, ideal: secPerMark * marks, difficulty: q.difficulty || 'Medium' })
  }
  return rows
}

// ---------------------------------------------------------------------------
// Latest outcome per question, from tests and practice
// ---------------------------------------------------------------------------

function buildOutcomes(tests, rowsOf, practice, questionsById) {
  const latest = new Map() // qid -> { correct, at, q }
  const put = (id, correct, at, q) => {
    const prev = latest.get(id)
    if (!prev || at >= prev.at) latest.set(id, { correct, at, q })
  }
  const testWrong = new Map() // qid -> first time it was answered wrong in a test
  const lastCorrect = new Map() // qid -> latest time it was answered right
  const markCorrect = (id, at) => { if (at > (lastCorrect.get(id) || 0)) lastCorrect.set(id, at) }
  for (const h of tests) {
    const rows = rowsOf(h)
    if (!rows) continue
    const at = h.timestamp || 0
    for (const r of rows) {
      if (r.status === 'skipped') continue
      put(r.q.id, r.status === 'correct', at, r.q)
      if (r.status === 'wrong' && !testWrong.has(r.q.id)) testWrong.set(r.q.id, at)
      if (r.status === 'correct') markCorrect(r.q.id, at)
    }
  }
  for (const [id, rec] of Object.entries(practice?.attempts || {})) {
    const q = questionsById.get(Number(id))
    if (!q) continue
    put(q.id, Boolean(rec.correct), Number(rec.answeredAt) || 0, q)
    if (rec.correct) markCorrect(q.id, Number(rec.answeredAt) || 0)
  }
  return { latest, testWrong, lastCorrect }
}

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

// Ordinary least squares of y on x: slope, intercept and R²
function ols(xs, ys) {
  const n = xs.length
  const mx = xs.reduce((a, b) => a + b, 0) / n
  const my = ys.reduce((a, b) => a + b, 0) / n
  let sxx = 0; let sxy = 0; let syy = 0
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); syy += (ys[i] - my) ** 2 }
  const slope = sxx > 0 ? sxy / sxx : 0
  return { slope, intercept: my - slope * mx, r2: sxx > 0 && syy > 0 ? (sxy * sxy) / (sxx * syy) : 0 }
}

// [8.1] Improvement rate over a list of tests (oldest first)
export function buildTrend(history) {
  const n = history.length
  const MIN = 3
  if (n < MIN) return { ready: false, need: MIN - n, n }
  const ys = history.map(h => clamp(pct(h.score, h.maxScore), -100, 100))
  const fit = ols(ys.map((_, i) => i), ys)
  const t0 = history[0].timestamp || 0
  const spanDays = ((history[n - 1].timestamp || 0) - t0) / DAY
  const perWeek = spanDays >= 14 ? ols(history.map(h => ((h.timestamp || 0) - t0) / DAY), ys).slope * 7 : null
  return {
    ready: true,
    n,
    perTest: round1(fit.slope),
    perWeek: perWeek === null ? null : round1(perWeek),
    r2: Math.round(fit.r2 * 100) / 100,
    points: ys.map(round1),
    fit: { slope: fit.slope, intercept: fit.intercept }
  }
}

// [3.1] [3.2] [3.4] Difficulty, careless errors and the Easy + Medium ceiling
function buildDifficulty(history, rowsOf) {
  const levels = { Easy: null, Medium: null, Hard: null }
  const blank = () => ({ total: 0, correct: 0, wrong: 0, skipped: 0, marksMax: 0, marksObtained: 0 })
  let easyWrongMarks = 0; let easyWrongMarksKnown = false; let easySkippedMarks = 0; let maxTotal = 0
  for (const h of history) {
    maxTotal += h.maxScore || 0
    const rows = rowsOf(h)
    if (rows) {
      easyWrongMarksKnown = true
      for (const r of rows) {
        const lv = levels[r.difficulty] !== undefined ? r.difficulty : 'Medium'
        const L = levels[lv] || (levels[lv] = blank())
        L.total++
        L.marksMax += r.marks
        L.marksObtained += r.gained
        L[r.status]++
        if (lv === 'Easy' && r.status === 'wrong') easyWrongMarks += r.marks - r.gained
        if (lv === 'Easy' && r.status === 'skipped') easySkippedMarks += r.marks
      }
    } else {
      for (const [lv0, s] of Object.entries(h.difficultyStats || {})) {
        const lv = levels[lv0] !== undefined ? lv0 : 'Medium'
        const L = levels[lv] || (levels[lv] = blank())
        L.total += s.totalQs || 0
        L.correct += s.correctQs || 0
        L.wrong += s.incorrectQs || 0
        L.skipped += s.unansweredQs || 0
        L.marksMax += s.marksMax || 0
        L.marksObtained += s.marksObtained || 0
      }
    }
  }
  const list = Object.entries(levels).filter(([, L]) => L && L.total > 0).map(([level, L]) => ({
    level,
    ...L,
    marksObtained: round1(L.marksObtained),
    accuracy: Math.round(pct(L.correct, L.correct + L.wrong)),
    attempted: L.correct + L.wrong,
    scorePct: Math.round(clamp(pct(L.marksObtained, L.marksMax), -100, 100)),
    attemptRate: Math.round(pct(L.correct + L.wrong, L.total))
  }))
  if (!list.length) return null
  const easy = levels.Easy
  const careless = easy && easy.correct + easy.wrong >= 3
    ? { rate: Math.round(pct(easy.wrong, easy.correct + easy.wrong)), wrong: easy.wrong, attempted: easy.correct + easy.wrong, marksLost: easyWrongMarksKnown ? round1(easyWrongMarks) : null, skipped: easy.skipped, skippedMarks: round1(easySkippedMarks) }
    : null
  const em = ['Easy', 'Medium'].map(l => levels[l]).filter(Boolean)
  const ceilingEM = em.reduce((s, L) => s + L.marksMax, 0)
  const achievedEM = em.reduce((s, L) => s + L.marksObtained, 0)
  const ceiling = ceilingEM > 0 ? {
    ceiling: round1(ceilingEM),
    achieved: round1(achievedEM),
    headroom: round1(ceilingEM - achievedEM),
    headroomPer100: round1(pct(ceilingEM - achievedEM, maxTotal)),
    ceilingPer100: round1(pct(ceilingEM, maxTotal)),
    achievedPct: Math.round(clamp(pct(achievedEM, ceilingEM), -100, 100))
  } : null
  return { levels: list, careless, ceiling, tests: history.length }
}

// [4.7] [4.9] [4.11] Time against a marks-aware budget
function buildTime(history, rowsOf) {
  let wrongSec = 0; let totalSec = 0; let timed = 0; let n = 0
  const ratios = []
  const rushed = { count: 0, marksLost: 0 }
  const over = { count: 0, correct: 0, wrong: 0, skipped: 0, net: 0, sec: 0 }
  for (const h of history) {
    const rows = rowsOf(h)
    if (!rows || !h.timeSpentMap || !Object.keys(h.timeSpentMap).length) continue
    timed++
    totalSec += h.timeTaken || rows.reduce((s, r) => s + r.t, 0)
    for (const r of rows) {
      n++
      const ratio = r.ideal > 0 ? r.t / r.ideal : 0
      if (r.t > 0) ratios.push(ratio)
      if (r.status === 'wrong') {
        wrongSec += r.t
        if (ratio < 0.4) { rushed.count++; rushed.marksLost += r.marks - r.gained }
      }
      if (ratio > 2) {
        over.count++
        over[r.status]++
        over.net += r.gained
        over.sec += r.t
      }
    }
  }
  if (!timed || !n) return null
  ratios.sort((a, b) => a - b)
  const median = ratios.length ? ratios[Math.floor(ratios.length / 2)] : null
  const within = ratios.filter(r => r >= 0.5 && r <= 1.5).length
  return {
    tests: timed,
    questions: n,
    wrongSec,
    wrongShare: Math.round(pct(wrongSec, totalSec)),
    wrongPerTestSec: wrongSec / timed,
    medianRatio: median === null ? null : Math.round(median * 100) / 100,
    withinShare: ratios.length ? Math.round(pct(within, ratios.length)) : null,
    rushed: { count: rushed.count, marksLost: round1(rushed.marksLost) },
    overthought: { ...over, net: round1(over.net), accuracy: over.correct + over.wrong ? Math.round(pct(over.correct, over.correct + over.wrong)) : null }
  }
}

// Accepted keys of a question in its stored shape
const keysOf = (q) => [q.answer, ...(Array.isArray(q.answerAlternatives) ? q.answerAlternatives : [])].filter(a => a !== null && a !== undefined)

// [5.9] How far a wrong NAT value is from the nearest accepted value or range edge
function natMiss(x, q) {
  let best = null
  for (const key of keysOf(q)) {
    for (const part of String(key).split(/\s+OR\s+/i)) {
      const [lo, hi = lo] = part.split(/\s+to\s+/i).map(parseFloat)
      if (Number.isNaN(lo) || Number.isNaN(hi)) continue
      for (const k of [lo, hi]) {
        const d = Math.abs(x - k)
        if (!best || d < best.d) best = { d, k }
      }
    }
  }
  if (!best) return 'other'
  const { k } = best
  const rel = k !== 0 ? best.d / Math.abs(k) : best.d
  if (rel <= 0.02) return 'near'
  if (k !== 0 && Math.abs(x + k) / Math.abs(k) <= 0.02) return 'sign'
  if (k !== 0 && x !== 0 && Math.sign(x) === Math.sign(k)) {
    const r = Math.abs(x / k)
    const p = Math.round(Math.log10(r))
    if (p !== 0 && Math.abs(r / 10 ** p - 1) <= 0.02) return 'power'
  }
  return 'other'
}

// [5.8] [5.9] MSQ selection pattern and NAT near-misses
function buildFormats(history, rowsOf) {
  const msq = { total: 0, wrong: 0, under: 0, over: 0, mixed: 0, disjoint: 0, chosen: 0, keySize: 0 }
  const nat = { total: 0, wrong: 0, near: 0, sign: 0, power: 0, other: 0, invalid: 0 }
  for (const h of history) {
    const rows = rowsOf(h)
    if (!rows) continue
    for (const r of rows) {
      if (r.status === 'skipped') continue
      if (r.type === 'MSQ') {
        msq.total++
        if (r.status !== 'wrong') continue
        msq.wrong++
        const R = Array.isArray(r.answer) ? r.answer : [r.answer]
        const keys = keysOf(r.q).filter(Array.isArray)
        if (!keys.length) { msq.mixed++; continue }
        // Compare with the accepted key closest to the response
        const K = keys.map(k => [k, k.filter(v => R.includes(v)).length]).sort((a, b) => b[1] - a[1])[0][0]
        const common = R.filter(v => K.includes(v)).length
        msq.chosen += R.length
        msq.keySize += K.length
        if (common === 0) msq.disjoint++
        else if (common === R.length && R.length < K.length) msq.under++
        else if (common === K.length && R.length > K.length) msq.over++
        else msq.mixed++
      } else if (r.type === 'NAT') {
        nat.total++
        if (r.status !== 'wrong') continue
        nat.wrong++
        const x = parseFloat(r.answer)
        if (Number.isNaN(x)) { nat.invalid++; continue }
        nat[natMiss(x, r.q)]++
      }
    }
  }
  return {
    msq: msq.total ? { ...msq, accuracy: Math.round(pct(msq.total - msq.wrong, msq.total)), avgChosen: msq.wrong ? round1(msq.chosen / msq.wrong) : null, avgKey: msq.wrong ? round1(msq.keySize / msq.wrong) : null } : null,
    nat: nat.total ? { ...nat, accuracy: Math.round(pct(nat.total - nat.wrong, nat.total)) } : null
  }
}

/**
 * Everything the "Where your next marks are" section shows.
 * @param {object} args
 * @param {object[]} args.mockHistory   counted mock tests (oldest first)
 * @param {object[]} args.pyqHistory    counted PYQ tests (oldest first)
 * @param {object[]} args.spaceHistory  the tests of the kind being viewed
 * @param {object}   args.practice      the branch's practice record
 * @param {object}   args.model         buildChapterModel(bank, branch)
 * @param {Map}      args.questionsById bank + original mock questions
 * @param {Set}      args.bankIds       ids that open in PYQ practice
 */
export function buildProgress({ mockHistory = [], pyqHistory = [], spaceHistory = [], practice = {}, model, questionsById, bankIds, now = Date.now() }) {
  const rowsCache = new Map()
  const rowsOf = (h) => {
    if (!rowsCache.has(h)) rowsCache.set(h, testRows(h, questionsById))
    return rowsCache.get(h)
  }
  const allTests = [...mockHistory, ...pyqHistory].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))
  const { latest, testWrong, lastCorrect } = buildOutcomes(allTests, rowsOf, practice, questionsById)

  // [2.6] Chapter mastery from each question's latest answer
  const ch = new Map(model.chapters.map(c => [c.key, { answered: 0, correct: 0, lastAt: 0, seenBank: 0, open: 0 }]))
  const subj = {}
  for (const [id, o] of latest) {
    const s = subj[o.q.subject] || (subj[o.q.subject] = { answered: 0, correct: 0 })
    s.answered++
    if (o.correct) s.correct++
    for (const k of model.chaptersOf(o.q)) {
      const c = ch.get(k)
      if (!c) continue
      c.answered++
      if (o.correct) c.correct++
      else c.open++
      if (bankIds.has(id)) c.seenBank++
      c.lastAt = Math.max(c.lastAt, o.at)
    }
  }
  const chapters = model.chapters.map(c => {
    const s = ch.get(c.key)
    return {
      key: c.key,
      subject: c.subject,
      name: c.name,
      weight: c.weight,
      marksPerPaper: round1(c.weight * 100),
      bankCount: c.bankIds.length,
      bankIds: c.bankIds,
      answered: s.answered,
      correct: s.correct,
      open: s.open,
      seenBank: s.seenBank,
      mastery: s.answered ? s.correct / s.answered : null,
      lastAt: s.lastAt || null,
      daysSince: s.lastAt ? Math.floor((now - s.lastAt) / DAY) : null
    }
  })
  const covered = chapters.filter(c => c.answered > 0)
  const wCovered = covered.reduce((s, c) => s + c.weight, 0)
  const coverage = {
    covered: covered.length,
    total: chapters.length,
    pct: Math.round(pct(covered.length, chapters.length)),
    weightedPct: Math.round(wCovered * 100),
    masteryWeighted: wCovered > 0 ? covered.reduce((s, c) => s + c.weight * c.mastery, 0) / wCovered : null
  }
  // [2.8] Never attempted, by GATE weight
  const neverAttempted = chapters.filter(c => c.answered === 0).sort((a, b) => b.weight - a.weight)

  // [2.9] Marks at stake per subject: 100 * weight * (1 - mastery)
  const marksAtStake = Object.entries(model.subjectWeights)
    .filter(([, w]) => w > 0)
    .map(([subject, w]) => {
      const s = subj[subject]
      const mastery = s && s.answered ? s.correct / s.answered : 0
      return {
        subject,
        weightPct: round1(w * 100),
        answered: s?.answered || 0,
        mastery: s && s.answered ? Math.round(mastery * 100) : null,
        secured: round1(100 * w * mastery),
        atStake: round1(100 * w * (1 - mastery))
      }
    })
    .sort((a, b) => b.atStake - a.atStake)

  // [8.4] Recommended next chapters
  const recommendations = chapters
    .filter(c => c.weight > 0 && c.bankCount > 0)
    .map(c => {
      const m = c.mastery ?? 0
      const days = c.daysSince ?? 30
      const priority = c.weight * (1 - m) * (1 + Math.min(days, 30) / 30) + (c.answered ? 0 : 0.25 * c.weight)
      return { ...c, priority }
    })
    .filter(c => c.priority > 0)
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 5)
    .map(c => {
      // Questions to practise: never answered first, then the ones still wrong
      const unseen = c.bankIds.filter(id => !latest.has(id))
      const wrong = c.bankIds.filter(id => latest.get(id)?.correct === false)
      return { ...c, practiceIds: [...wrong, ...unseen].slice(0, 30) }
    })

  // [7.9] Open mistakes: latest answer still wrong
  const openIds = [...latest].filter(([, o]) => !o.correct).map(([id]) => id)
  const openByChapter = chapters.filter(c => c.open > 0).sort((a, b) => b.open - a.open).slice(0, 4).map(c => ({ name: c.name, subject: c.subject, open: c.open }))

  // [7.10] Of questions answered wrong in a test, the share answered right later
  let revised = 0
  for (const [id, at] of testWrong) {
    if ((lastCorrect.get(id) || 0) > at) revised++
  }
  const revisionRate = testWrong.size >= 3 ? { wrong: testWrong.size, revised, pct: Math.round(pct(revised, testWrong.size)) } : { wrong: testWrong.size, need: 3 - testWrong.size }

  // [7.11] Due today: wrong answers a day or more old; right answers after 2^attempts days (max 32)
  const dueWrong = []; const dueReview = []
  for (const [id, rec] of Object.entries(practice?.attempts || {})) {
    const at = Number(rec.answeredAt) || 0
    const age = (now - at) / DAY
    const qid = Number(id)
    if (!rec.correct && age >= 1) dueWrong.push([qid, at])
    else if (rec.correct && age >= 2 ** Math.min(rec.attempts || 1, 5)) dueReview.push([qid, at])
  }
  dueWrong.sort((a, b) => a[1] - b[1])
  dueReview.sort((a, b) => a[1] - b[1])
  const dueSession = [...dueWrong, ...dueReview].map(([id]) => id).filter(id => bankIds.has(id)).slice(0, 20)

  const revision = {
    open: openIds.length,
    openPracticable: openIds.filter(id => bankIds.has(id)),
    openByChapter,
    revisionRate,
    due: { wrong: dueWrong.length, review: dueReview.length, session: dueSession }
  }

  // [8.3] Readiness index, from five parts (each 0-100)
  let readiness = null
  if (allTests.length) {
    const isFull = (h) => (h.questionsCount || 0) >= 60 || (h.maxScore || 0) >= 85
    const fulls = allTests.filter(isFull)
    const recent = (fulls.length ? fulls : allTests).slice(-3)
    const recentPct = recent.reduce((s, h) => s + clamp(pct(h.score, h.maxScore), 0, 100), 0) / recent.length
    // Active days in the last 28: practice days plus days with a test
    const active = new Set()
    for (let i = 0; i < 28; i++) {
      const d = dayKey(now - i * DAY)
      if ((practice?.days?.[d]?.attempts || 0) > 0) active.add(d)
    }
    allTests.forEach(h => { if (h.timestamp && now - h.timestamp < 28 * DAY) active.add(dayKey(h.timestamp)) })
    const timeAll = buildTime(allTests, rowsOf)
    const parts = [
      { id: 'tests', label: fulls.length ? `Last ${recent.length} full-length test${recent.length === 1 ? '' : 's'}` : `Last ${recent.length} test${recent.length === 1 ? '' : 's'} (no full paper yet)`, weight: 0.35, value: recentPct },
      { id: 'coverage', label: 'Syllabus covered (by GATE weight)', weight: 0.25, value: coverage.weightedPct },
      { id: 'mastery', label: 'Chapter mastery (by GATE weight)', weight: 0.20, value: coverage.masteryWeighted === null ? 0 : coverage.masteryWeighted * 100 },
      { id: 'consistency', label: 'Days studied in the last 4 weeks', weight: 0.10, value: pct(active.size, 28), note: `${active.size}/28 days` },
      { id: 'time', label: 'Questions answered on budget', weight: 0.10, value: timeAll?.withinShare ?? null }
    ]
    const avail = parts.filter(p => p.value !== null)
    const wSum = avail.reduce((s, p) => s + p.weight, 0)
    readiness = {
      score: Math.round(avail.reduce((s, p) => s + p.weight * p.value, 0) / wSum),
      parts: parts.map(p => ({ ...p, value: p.value === null ? null : Math.round(p.value) })),
      fullPapers: fulls.length
    }
  }

  return {
    chapters,
    coverage,
    neverAttempted,
    marksAtStake,
    recommendations,
    revision,
    readiness,
    trend: buildTrend(spaceHistory),
    difficulty: buildDifficulty(spaceHistory, rowsOf),
    time: buildTime(spaceHistory, rowsOf),
    formats: buildFormats(spaceHistory, rowsOf),
    weightsFrom: { papers: model.papersUsed, firstYear: model.firstYear },
    answeredQuestions: latest.size
  }
}
