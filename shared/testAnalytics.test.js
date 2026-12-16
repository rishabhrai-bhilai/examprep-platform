// Run with: node --test shared/
import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreAnswers, compareAttempt, marksVsRank, reportInsights, msqPattern, natMiss } from './testAnalytics.js'

const qs = [
  { id: 1, type: 'MCQ', marks: 1, answer: 0, subject: 'General Aptitude', difficulty: 'Easy' },
  { id: 2, type: 'MSQ', marks: 2, answer: [0, 2], subject: 'Algorithms', difficulty: 'Medium' },
  { id: 3, type: 'NAT', marks: 2, answer: '10.5', subject: 'Algorithms', difficulty: 'Hard' },
  { id: 4, type: 'MCQ', marks: 2, answer: 1, subject: 'Algorithms', difficulty: 'Easy' }
]

test('scoreAnswers stores per-question outcomes', () => {
  const r = scoreAnswers(qs, { 1: 0, 2: [0], 4: 3 })
  assert.deepEqual(r.outcomes, { 1: 'c', 2: 'w', 3: 'u', 4: 'w' })
  assert.equal(r.correct, 1)
  assert.equal(r.score, round(1 - 2 / 3))
})

const round = (n) => Math.round(n * 100) / 100

test('compareAttempt keeps old fields and adds you/topper/average', () => {
  const mk = (answers, timeTaken, extra = {}) => ({ ...scoreAnswers(qs, answers), timeTaken, ...extra })
  const a = mk({ 1: 0, 2: [0, 2], 3: '10.5', 4: 1 }, 900)
  const b = mk({ 1: 0 }, 300)
  const c = mk({ 1: 1, 4: 1 }, 600)
  delete c.outcomes // an old attempt
  const cmp = compareAttempt(b, [a, b, c])
  assert.equal(cmp.participants, 3)
  assert.equal(cmp.rank, 3)
  assert.equal(cmp.topper.score, a.score)
  assert.equal(cmp.you.attempted, 1)
  assert.equal(cmp.you.accuracy, 100)
  assert.equal(cmp.average.timeTaken, 600)
  assert.deepEqual(cmp.marksVsRank.map(p => p.rank), [1, 2, 3])
  assert.equal(cmp.questionStats[1].attempts, 2)
  assert.equal(cmp.questionStats[1].correctPct, 100)
  assert.equal(cmp.questionStats[3].attempts, 1)
  const ga = cmp.sections.find(s => s.name === 'General Aptitude')
  assert.equal(ga.maxScore, 1)
  assert.ok(cmp.sections.find(s => s.name === 'Technical'))
})

test('compareAttempt without outcomes or times', () => {
  const old = { score: 5, maxScore: 10, subjects: { Algorithms: { total: 2, correct: 1, incorrect: 1, score: 5, maxScore: 10 } } }
  const cmp = compareAttempt(old, [old])
  assert.equal(cmp.questionStats, undefined)
  assert.equal(cmp.you.correct, 1)
  assert.equal(cmp.average.timeTaken, null)
})

test('marksVsRank samples long curves but keeps ends and yours', () => {
  const scores = Array.from({ length: 300 }, (_, i) => i / 3)
  const pts = marksVsRank(scores, 50.333333333333336)
  assert.ok(pts.length <= 62)
  assert.equal(pts[0].rank, 1)
  assert.equal(pts[pts.length - 1].score, 0)
  assert.ok(pts.some(p => p.score === 50.333333333333336))
})

test('MSQ and NAT error patterns', () => {
  assert.equal(msqPattern(qs[1], [0]).kind, 'under')
  assert.equal(msqPattern(qs[1], [0, 1, 2]).kind, 'over')
  assert.equal(msqPattern(qs[1], [0, 3]).kind, 'mixed')
  assert.equal(msqPattern(qs[1], [1, 3]).kind, 'disjoint')
  assert.equal(natMiss(qs[2], '10.6').nearMiss, true)
  assert.equal(natMiss(qs[2], '-10.5').signFlip, true)
  assert.equal(natMiss(qs[2], '105').powerOf10, 1)
  assert.equal(natMiss({ answer: '2 to 3' }, '3.05').nearMiss, true)
})

test('reportInsights', () => {
  const r = reportInsights({
    questions: qs,
    answers: { 1: 0, 2: [0, 1, 2], 3: '10.4', 4: 0 },
    timeSpent: { 1: 10, 2: 500, 3: 100, 4: 20 },
    durationSec: 7 * 60,
    timeTaken: 630,
    flags: { 2: true, 3: true }
  })
  assert.equal(r.careless.wrong, 1)
  assert.equal(r.careless.rate, 50)
  assert.equal(r.ceiling.ceiling, 5)
  assert.equal(r.pace.perMark, 60)
  assert.equal(r.sunk.seconds, 620)
  assert.equal(r.tempo.rushed.count, 1) // q4: 20 s of a 120 s budget
  assert.equal(r.tempo.overthought.count, 1) // q2: 500 s of 120 s
  assert.equal(r.flags.count, 2)
  assert.equal(r.flags.accuracy, 0)
  assert.equal(r.msq.over, 1)
  assert.equal(r.nat.nearMiss, 1)
})
