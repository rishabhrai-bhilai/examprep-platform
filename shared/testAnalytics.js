import { isAnswerCorrect, isNATCorrect } from './answers.js'

// Rules shared by the app and the server for timed tests (mock tests, PYQ tests).

// A test finished in under a minute is not a real attempt: it isn't saved, doesn't
// count toward any analytics, and the test can simply be taken again.
export const MIN_VALID_SECONDS = 60
export const isValidAttempt = (timeTakenSec) => Number(timeTakenSec) >= MIN_VALID_SECONDS

export const isAnswered = (a) =>
  a !== undefined && a !== null && a !== '' && !(Array.isArray(a) && a.length === 0)

const round2 = (n) => Math.round(n * 100) / 100

// GATE marking: a wrong MCQ loses a third of its marks; MSQ and NAT have no penalty.
// Returns totals, a per-subject breakdown and each question's outcome
// (outcomes: { [questionId]: 'c' correct | 'w' wrong | 'u' unanswered }).
export function scoreAnswers(questions, answers) {
  const result = { correct: 0, incorrect: 0, unanswered: 0, score: 0, maxScore: 0, subjects: {}, outcomes: {} }
  for (const q of questions) {
    const marks = q.marks || 1
    const subject = q.subject || 'General Aptitude'
    const s = result.subjects[subject] || (result.subjects[subject] = { total: 0, correct: 0, incorrect: 0, score: 0, maxScore: 0 })
    result.maxScore += marks
    s.maxScore += marks
    s.total++
    const answer = answers?.[q.id]
    if (!isAnswered(answer)) {
      result.unanswered++
      result.outcomes[q.id] = 'u'
    } else if (isAnswerCorrect(q, answer)) {
      result.correct++
      result.outcomes[q.id] = 'c'
      s.correct++
      result.score += marks
      s.score += marks
    } else {
      result.incorrect++
      result.outcomes[q.id] = 'w'
      s.incorrect++
      const penalty = (q.type || 'MCQ') === 'MCQ' ? marks / 3 : 0
      result.score -= penalty
      s.score -= penalty
    }
  }
  result.score = round2(result.score)
  for (const s of Object.values(result.subjects)) s.score = round2(s.score)
  return result
}

const pct = (score, max) => (max > 0 ? (score / max) * 100 : 0)

// How one attempt compares with everyone's first attempts at the same test.
// `mine` and each of `everyone` are { score, maxScore, subjects }; `everyone` includes mine.
// Rank: 1 + people who scored higher (ties share a rank).
// Percentile: share of the other participants you scored above (ties count half),
// so the top score is 100 and the only participant is 100.
export function compareAttempt(mine, everyone) {
  const scores = everyone.map((a) => a.score)
  const n = scores.length
  const higher = scores.filter((s) => s > mine.score).length
  const lower = scores.filter((s) => s < mine.score).length
  const tiedOthers = n - higher - lower - 1
  const percentile = n > 1 ? ((lower + tiedOthers / 2) / (n - 1)) * 100 : 100

  // Score spread in tenths of the maximum (0-10%, 10-20%, ... 90-100%)
  const buckets = Array.from({ length: 10 }, (_, i) => ({ from: i * 10, to: (i + 1) * 10, count: 0 }))
  for (const a of everyone) {
    const p = Math.max(0, Math.min(99.999, pct(a.score, a.maxScore)))
    buckets[Math.floor(p / 10)].count++
  }
  const questionStats = questionStatsOf(everyone)

  // Your percentage in each subject next to the participants' average percentage
  const subjects = Object.entries(mine.subjects || {}).map(([name, s]) => {
    const others = everyone.map((a) => a.subjects?.[name]).filter(Boolean)
    const avg = others.length ? others.reduce((sum, o) => sum + pct(o.score, o.maxScore), 0) / others.length : 0
    return { name, yourPercent: round2(pct(s.score, s.maxScore)), averagePercent: round2(avg) }
  })

  return {
    participants: n,
    rank: higher + 1,
    percentile: round2(percentile),
    yourScore: mine.score,
    maxScore: mine.maxScore,
    averageScore: round2(scores.reduce((a, b) => a + b, 0) / (n || 1)),
    highestScore: n ? Math.max(...scores) : mine.score,
    distribution: buckets,
    yourBucket: Math.floor(Math.max(0, Math.min(99.999, pct(mine.score, mine.maxScore))) / 10),
    subjects,
    // Added for the richer result page (older clients ignore them)
    you: summarize(mine),
    topper: summarize(topperOf(everyone) || mine),
    average: averageOf(everyone),
    marksVsRank: marksVsRank(scores, mine.score),
    ...(questionStats ? { questionStats } : {}),
    sections: sectionsOf(mine, everyone)
  }
}

// --- Detail for the result page ---

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null)

// Correct / incorrect of an attempt; older records may only have the subjects
const countsOf = (a) => {
  const subs = Object.values(a.subjects || {})
  const correct = num(a.correct) ?? subs.reduce((t, s) => t + (s.correct || 0), 0)
  const incorrect = num(a.incorrect) ?? subs.reduce((t, s) => t + (s.incorrect || 0), 0)
  return { correct, incorrect }
}

// { score, accuracy, attempted, correct, incorrect, timeTaken } of one attempt
export const summarize = (a) => {
  const { correct, incorrect } = countsOf(a)
  const attempted = correct + incorrect
  return {
    score: round2(Number(a.score) || 0),
    accuracy: attempted ? round2((correct / attempted) * 100) : 0,
    attempted,
    correct,
    incorrect,
    timeTaken: num(a.timeTaken)
  }
}

// Highest score; a tie goes to the faster attempt
const topperOf = (everyone) => [...everyone].sort((a, b) =>
  (b.score - a.score) || ((num(a.timeTaken) ?? Infinity) - (num(b.timeTaken) ?? Infinity)))[0]

const averageOf = (everyone) => {
  const rows = everyone.map(summarize)
  const n = rows.length || 1
  const mean = (k) => round2(rows.reduce((t, r) => t + (r[k] || 0), 0) / n)
  const timed = rows.filter(r => r.timeTaken !== null)
  return {
    score: mean('score'),
    accuracy: mean('accuracy'),
    attempted: mean('attempted'),
    correct: mean('correct'),
    incorrect: mean('incorrect'),
    timeTaken: timed.length ? Math.round(timed.reduce((t, r) => t + r.timeTaken, 0) / timed.length) : null
  }
}

// Rank at each distinct score, best first: [{ score, rank }]. Long lists are
// sampled down to about `cap` points, keeping the highest, the lowest and yours.
export const marksVsRank = (scores, yourScore, cap = 60) => {
  const sorted = [...scores].sort((a, b) => b - a)
  const points = []
  sorted.forEach((s, i) => { if (i === 0 || s !== sorted[i - 1]) points.push({ score: s, rank: i + 1 }) })
  if (points.length <= cap) return points
  const keep = new Set([0, points.length - 1])
  const mineIdx = points.findIndex(p => p.score === yourScore)
  if (mineIdx >= 0) keep.add(mineIdx)
  const step = (points.length - 1) / (cap - 1)
  for (let i = 0; i < cap; i++) keep.add(Math.round(i * step))
  return [...keep].sort((a, b) => a - b).map(i => points[i])
}

// Crowd accuracy per question, from attempts that stored their outcomes:
// { [questionId]: { attempts: answered, correctPct: right / answered %, seen } }
const questionStatsOf = (everyone) => {
  const withOutcomes = everyone.filter(a => a.outcomes && typeof a.outcomes === 'object')
  if (!withOutcomes.length) return null
  const stats = {}
  for (const a of withOutcomes) {
    for (const [id, o] of Object.entries(a.outcomes)) {
      const s = stats[id] || (stats[id] = { attempts: 0, correct: 0, seen: 0 })
      s.seen++
      if (o === 'c' || o === 'w') s.attempts++
      if (o === 'c') s.correct++
    }
  }
  return Object.fromEntries(Object.entries(stats).map(([id, s]) =>
    [id, { attempts: s.attempts, correctPct: s.attempts ? round2((s.correct / s.attempts) * 100) : 0, seen: s.seen }]))
}

export const sectionOf = (subject) => ((subject || 'General Aptitude') === 'General Aptitude' ? 'General Aptitude' : 'Technical')

// Subjects summed into General Aptitude and Technical
const sectionTotals = (a) => {
  const out = {}
  for (const [name, s] of Object.entries(a?.subjects || {})) {
    const sec = sectionOf(name)
    const t = out[sec] || (out[sec] = { score: 0, maxScore: 0, correct: 0, incorrect: 0, total: 0 })
    t.score += s.score || 0
    t.maxScore += s.maxScore || 0
    t.correct += s.correct || 0
    t.incorrect += s.incorrect || 0
    t.total += s.total || 0
  }
  return out
}

// You vs the average in each section: [{ name, yourScore, maxScore, yourPercent, averageScore, averagePercent }]
const sectionsOf = (mine, everyone) => {
  const own = sectionTotals(mine)
  const all = everyone.map(sectionTotals)
  return Object.entries(own).map(([name, t]) => {
    const others = all.map(x => x[name]).filter(Boolean)
    const avgScore = others.length ? others.reduce((s, o) => s + o.score, 0) / others.length : 0
    const avgPct = others.length ? others.reduce((s, o) => s + pct(o.score, o.maxScore), 0) / others.length : 0
    return {
      name,
      yourScore: round2(t.score),
      maxScore: t.maxScore,
      yourPercent: round2(pct(t.score, t.maxScore)),
      averageScore: round2(avgScore),
      averagePercent: round2(avgPct)
    }
  })
}

// --- Per-test insights (statistics catalogue 3.1, 3.2, 3.4, 4.7, 4.9, 4.11, 4.17, 5.8, 5.9) ---
// Worked out in the browser from one finished test: its questions (with their
// keys), the responses, the seconds spent on each question and, when saved,
// the questions marked for review.

const typeOf = (q) => q?.type || (Array.isArray(q?.options) && q.options.length ? 'MCQ' : 'NAT')
const DIFFICULTIES = ['Easy', 'Medium', 'Hard']
const median = (xs) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

// Each question's outcome and marks: [{ q, idx, type, marks, difficulty, outcome, gained, lost, time }]
// outcome 'c' | 'w' | 'u'; lost = marks missed vs full marks (a wrong MCQ also loses its penalty)
export const questionRows = (questions, answers = {}, timeSpent = {}) => (questions || []).map((q, idx) => {
  const marks = Number(q.marks) || 1
  const type = typeOf(q)
  const r = answers?.[q.id]
  const outcome = !isAnswered(r) ? 'u' : isAnswerCorrect({ ...q, type }, r) ? 'c' : 'w'
  const penalty = outcome === 'w' && type === 'MCQ' ? marks / 3 : 0
  const gained = outcome === 'c' ? marks : -penalty
  return {
    q, idx, type, marks,
    difficulty: DIFFICULTIES.includes(q.difficulty) ? q.difficulty : 'Medium',
    outcome, gained, lost: marks - gained,
    time: Number(timeSpent?.[q.id]) || 0,
    response: r
  }
})

// 5.8: how a wrong MSQ response R differs from the key K (the accepted key closest to R)
export const msqPattern = (q, response) => {
  const keys = [q.answer, ...(Array.isArray(q.answerAlternatives) ? q.answerAlternatives : [])].filter(Array.isArray)
  if (!keys.length || !Array.isArray(response)) return null
  const R = new Set(response)
  const score = (K) => K.filter(k => R.has(k)).length * 2 - K.length - R.size // closeness
  const K = keys.reduce((best, k) => (score(k) > score(best) ? k : best), keys[0])
  const KS = new Set(K)
  const missed = K.filter(k => !R.has(k)).length
  const extra = [...R].filter(r => !KS.has(r)).length
  const common = K.length - missed
  const kind = common === 0 ? 'disjoint' : missed && extra ? 'mixed' : extra ? 'over' : missed ? 'under' : 'same'
  return { kind, picked: R.size, keySize: K.length, missed, extra }
}

// 5.9: a wrong NAT value against the nearest key value or range edge
export const natMiss = (q, response) => {
  const x = parseFloat(response)
  if (!Number.isFinite(x)) return null
  const keys = [q.answer, ...(Array.isArray(q.answerAlternatives) ? q.answerAlternatives : [])].filter(k => k !== null && k !== undefined)
  const targets = keys.flatMap(k => String(k).split(/\s+OR\s+/i)).flatMap(part => part.split(/\s+to\s+/i).map(parseFloat)).filter(Number.isFinite)
  if (!targets.length) return null
  const k = targets.reduce((best, t) => (Math.abs(x - t) < Math.abs(x - best) ? t : best), targets[0])
  const relError = k !== 0 ? Math.abs(x - k) / Math.abs(k) : Math.abs(x)
  const nearMiss = relError <= 0.02
  const signFlip = !nearMiss && x !== 0 && (keys.some(key => isNATCorrect(String(-x), key)) || (k !== 0 && Math.abs(-x - k) / Math.abs(k) <= 0.02))
  let powerOf10 = null
  if (!nearMiss && !signFlip && k !== 0 && x !== 0 && Math.sign(x) === Math.sign(k)) {
    const e = Math.log10(Math.abs(x / k))
    const n = Math.round(e)
    if (n !== 0 && Math.abs(Math.abs(x / k) / 10 ** n - 1) <= 0.02) powerOf10 = n
  }
  return { value: x, key: k, relError, nearMiss, signFlip, powerOf10 }
}

// durationSec: the test's time limit; flags: { [questionId]: true } (optional)
export function reportInsights({ questions, answers = {}, timeSpent = {}, durationSec, timeTaken, flags }) {
  const rows = questionRows(questions, answers, timeSpent)
  const maxScore = rows.reduce((t, r) => t + r.marks, 0)
  const sumTime = rows.reduce((t, r) => t + r.time, 0)
  const totalTime = Number(timeTaken) > 0 ? Number(timeTaken) : sumTime

  // 3.1 per difficulty: accuracy, score %, attempt rate
  const difficulty = DIFFICULTIES.map(level => {
    const rs = rows.filter(r => r.difficulty === level)
    const c = rs.filter(r => r.outcome === 'c').length
    const w = rs.filter(r => r.outcome === 'w').length
    const max = rs.reduce((t, r) => t + r.marks, 0)
    const got = rs.reduce((t, r) => t + r.gained, 0)
    return {
      level, total: rs.length, correct: c, incorrect: w, unanswered: rs.length - c - w,
      accuracy: c + w ? (c / (c + w)) * 100 : null,
      scorePct: max ? (got / max) * 100 : null,
      attemptRate: rs.length ? ((c + w) / rs.length) * 100 : null,
      marksMax: max, marksObtained: round2(got)
    }
  }).filter(d => d.total > 0)

  // 3.2 careless errors: wrong answers on Easy questions
  const easy = rows.filter(r => r.difficulty === 'Easy')
  const easyWrong = easy.filter(r => r.outcome === 'w')
  const easyAnswered = easy.filter(r => r.outcome !== 'u').length
  const allWrong = rows.filter(r => r.outcome === 'w')
  const careless = {
    wrong: easyWrong.length,
    answered: easyAnswered,
    rate: easyAnswered ? (easyWrong.length / easyAnswered) * 100 : null,
    shareOfWrong: allWrong.length ? (easyWrong.length / allWrong.length) * 100 : null,
    marksLost: round2(easyWrong.reduce((t, r) => t + r.lost, 0)),
    questions: easyWrong.map(r => r.idx)
  }

  // 3.4 ceiling: marks available on Easy + Medium vs marks earned there
  const em = rows.filter(r => r.difficulty !== 'Hard')
  const ceiling = {
    ceiling: em.reduce((t, r) => t + r.marks, 0),
    achieved: round2(em.reduce((t, r) => t + r.gained, 0)),
    hardMax: maxScore - em.reduce((t, r) => t + r.marks, 0)
  }
  ceiling.headroom = round2(ceiling.ceiling - ceiling.achieved)

  // 4.7 time vs a marks-aware budget: duration / max marks per mark (108 s on a full paper)
  const perMark = durationSec > 0 && maxScore > 0 ? durationSec / maxScore : 108
  const timed = rows.filter(r => r.time > 0).map(r => ({ ...r, ideal: perMark * r.marks, ratio: r.time / (perMark * r.marks) }))
  const pace = {
    perMark: Math.round(perMark),
    medianRatio: median(timed.map(r => r.ratio)),
    withinShare: timed.length ? (timed.filter(r => r.ratio >= 0.5 && r.ratio <= 1.5).length / timed.length) * 100 : null,
    over: timed.filter(r => r.ratio > 1.5).length,
    under: timed.filter(r => r.ratio < 0.5).length,
    timedCount: timed.length
  }

  // 4.9 time sunk into wrong answers
  const wrongTime = allWrong.reduce((t, r) => t + r.time, 0)
  const sunk = { seconds: wrongTime, pct: totalTime > 0 ? (wrongTime / totalTime) * 100 : null, count: allWrong.length }

  // 4.11 rushed (wrong, under 0.4 of budget) vs overthought (over 2x budget, any outcome)
  const group = (rs) => {
    const c = rs.filter(r => r.outcome === 'c').length
    const w = rs.filter(r => r.outcome === 'w').length
    return {
      count: rs.length, correct: c, incorrect: w,
      accuracy: c + w ? (c / (c + w)) * 100 : null,
      marks: round2(rs.reduce((t, r) => t + r.gained, 0)),
      questions: rs.map(r => r.idx)
    }
  }
  const tempo = {
    rushed: group(timed.filter(r => r.outcome === 'w' && r.ratio < 0.4)),
    overthought: group(timed.filter(r => r.ratio > 2))
  }

  // 4.17 flags: answered share and accuracy of questions marked for review
  let flagStats = null
  if (flags && typeof flags === 'object') {
    const isFlagged = (r) => !!flags[r.q.id]
    const flagged = rows.filter(isFlagged)
    const rest = rows.filter(r => !isFlagged(r))
    const acc = (rs) => { const g = group(rs); return g.accuracy }
    flagStats = {
      count: flagged.length,
      answered: flagged.filter(r => r.outcome !== 'u').length,
      unanswered: flagged.filter(r => r.outcome === 'u').length,
      accuracy: acc(flagged),
      restAccuracy: acc(rest),
      correct: flagged.filter(r => r.outcome === 'c').length,
      questions: flagged.map(r => r.idx)
    }
  }

  // 5.8 MSQ error pattern
  const msqWrong = rows.filter(r => r.type === 'MSQ' && r.outcome === 'w')
    .map(r => ({ idx: r.idx, ...msqPattern(r.q, r.response) })).filter(m => m.kind)
  const msq = {
    wrong: msqWrong.length,
    over: msqWrong.filter(m => m.kind === 'over').length,
    under: msqWrong.filter(m => m.kind === 'under').length,
    mixed: msqWrong.filter(m => m.kind === 'mixed').length,
    disjoint: msqWrong.filter(m => m.kind === 'disjoint').length,
    avgPicked: msqWrong.length ? msqWrong.reduce((t, m) => t + m.picked, 0) / msqWrong.length : null,
    avgKey: msqWrong.length ? msqWrong.reduce((t, m) => t + m.keySize, 0) / msqWrong.length : null,
    items: msqWrong
  }

  // 5.9 NAT near-misses (within 2%), sign flips and power-of-10 slips
  const natWrong = rows.filter(r => r.type === 'NAT' && r.outcome === 'w')
    .map(r => ({ idx: r.idx, ...natMiss(r.q, r.response) })).filter(m => m.key !== undefined)
  const nat = {
    wrong: natWrong.length,
    nearMiss: natWrong.filter(m => m.nearMiss).length,
    signFlip: natWrong.filter(m => m.signFlip).length,
    powerOf10: natWrong.filter(m => m.powerOf10).length,
    items: natWrong
  }

  return { rows, maxScore, totalTime, difficulty, careless, ceiling, pace, sunk, tempo, flags: flagStats, msq, nat }
}
