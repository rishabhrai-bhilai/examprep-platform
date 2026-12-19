// Per-question practice tracking, shared by the client store and the server.
//
// attempts: { [questionId]: {
//   questionId, correct, answeredAt, timeSpentSec,   // latest attempt
//   attempts,                                       // how many times answered
//   totalTimeSec,                                   // time over all attempts
//   solvedAt                                        // first correct answer, or null
// } }
// days: { 'YYYY-MM-DD': { attempts, correct, timeSec, byBranch } } in the user's own
// calendar (the browser's time zone when the answer was given), used for the
// streak and practice time. byBranch splits the day by GATE branch
// ({ EE: { attempts, correct, timeSec } }); days from before it existed have
// none, and practiceForBranch counts what isn't split as CS.
//
// Counts only grow, and merging takes the larger value field by field, so
// syncing the same data twice (or in either direction) never double counts.

export const MAX_QUESTION_SECONDS = 15 * 60
const MAX_ATTEMPTS = 10000
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0)
const clampSec = (v) => Math.max(0, Math.min(MAX_QUESTION_SECONDS, Math.round(num(v))))

// A question's GATE branch from its id (see the import scripts): EE ids are
// 3YYYYSSNN, EC 4.., ME 5.., CE 6.., DA 7..; everything below (GATE CS past papers and
// the original mock questions) is CS
const BRANCH_BY_ID_DIGIT = { 3: 'EE', 4: 'EC', 5: 'ME', 6: 'CE', 7: 'DA' }
export const BRANCHES = ['CS', 'EE', 'EC', 'ME', 'CE', 'DA']
export const branchOfQuestionId = (id) => {
  const n = Number(id)
  return n >= 300000000 && n < 800000000 ? BRANCH_BY_ID_DIGIT[Math.floor(n / 100000000)] : 'CS'
}
const emptyCount = () => ({ attempts: 0, correct: 0, timeSec: 0 })
const maxCount = (a = {}, b = {}) => ({
  attempts: Math.max(num(a.attempts), num(b.attempts)),
  correct: Math.max(num(a.correct), num(b.correct)),
  timeSec: Math.max(num(a.timeSec), num(b.timeSec))
})

// 'YYYY-MM-DD' for a moment in a time zone (the runtime's own zone if none given)
export const dayKey = (time = Date.now(), timeZone) => {
  try {
    // en-CA formats as YYYY-MM-DD
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || undefined, year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date(time))
  } catch {
    const d = new Date(time)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
}

// Calendar arithmetic on day keys (done in UTC so DST never shifts the date)
const shiftDay = (key, delta) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

// Adds one answer to the maps and returns new { attempts, days }
export const addAttempt = ({ attempts = {}, days = {} }, { questionId, correct, timeSpentSec = 0, answeredAt = Date.now() }) => {
  const id = String(questionId)
  const sec = clampSec(timeSpentSec)
  const prev = attempts[id]
  const rec = {
    questionId: Number(questionId),
    correct: !!correct,
    answeredAt,
    timeSpentSec: sec,
    attempts: (prev?.attempts || 0) + 1,
    totalTimeSec: (prev?.totalTimeSec || 0) + sec,
    solvedAt: prev?.solvedAt || (correct ? answeredAt : null)
  }
  const day = dayKey(answeredAt)
  const prevDay = days[day] || emptyCount()
  const branch = branchOfQuestionId(questionId)
  const prevBranch = prevDay.byBranch?.[branch] || emptyCount()
  return {
    attempts: { ...attempts, [id]: rec },
    days: {
      ...days,
      [day]: {
        attempts: prevDay.attempts + 1,
        correct: prevDay.correct + (correct ? 1 : 0),
        timeSec: prevDay.timeSec + sec,
        byBranch: {
          ...(prevDay.byBranch || {}),
          [branch]: {
            attempts: prevBranch.attempts + 1,
            correct: prevBranch.correct + (correct ? 1 : 0),
            timeSec: prevBranch.timeSec + sec
          }
        }
      }
    }
  }
}

const mergeRecord = (a, b) => {
  if (!a) return b
  if (!b) return a
  const latest = num(b.answeredAt) > num(a.answeredAt) ? b : a
  const solved = [a.solvedAt, b.solvedAt].filter(Boolean)
  return {
    ...latest,
    attempts: Math.max(num(a.attempts), num(b.attempts)),
    totalTimeSec: Math.max(num(a.totalTimeSec), num(b.totalTimeSec)),
    solvedAt: solved.length ? Math.min(...solved) : null
  }
}

export const mergePractice = (a = {}, b = {}) => {
  const attempts = { ...(a.attempts || {}) }
  Object.entries(b.attempts || {}).forEach(([id, rec]) => {
    attempts[id] = mergeRecord(attempts[id], rec)
  })
  const days = { ...(a.days || {}) }
  Object.entries(b.days || {}).forEach(([day, v]) => {
    const cur = days[day]
    if (!cur) { days[day] = v; return }
    const merged = maxCount(cur, v)
    if (cur.byBranch || v.byBranch) {
      merged.byBranch = {}
      new Set([...Object.keys(cur.byBranch || {}), ...Object.keys(v.byBranch || {})]).forEach(b => {
        merged.byBranch[b] = maxCount(cur.byBranch?.[b], v.byBranch?.[b])
      })
    }
    days[day] = merged
  })
  return { attempts, days }
}

// Drops malformed entries from untrusted input. `isKnownQuestion(id)` filters ids.
export const sanitizePractice = ({ attempts, days } = {}, isKnownQuestion = () => true) => {
  const cleanAttempts = {}
  if (attempts && typeof attempts === 'object') {
    Object.entries(attempts).forEach(([id, r]) => {
      const qid = Number(id)
      if (!Number.isInteger(qid) || !r || typeof r !== 'object' || !isKnownQuestion(qid)) return
      const answeredAt = num(r.answeredAt)
      if (answeredAt <= 0) return
      const count = Math.max(1, Math.min(MAX_ATTEMPTS, Math.floor(num(r.attempts))))
      cleanAttempts[qid] = {
        questionId: qid,
        correct: !!r.correct,
        answeredAt,
        timeSpentSec: clampSec(r.timeSpentSec),
        attempts: count,
        totalTimeSec: Math.max(0, Math.min(count * MAX_QUESTION_SECONDS, Math.round(num(r.totalTimeSec)))),
        solvedAt: num(r.solvedAt) > 0 ? num(r.solvedAt) : (r.correct ? answeredAt : null)
      }
    })
  }
  const cleanDays = {}
  if (days && typeof days === 'object') {
    Object.entries(days).forEach(([day, v]) => {
      if (!DAY_RE.test(day) || !v || typeof v !== 'object') return
      const n = Math.max(0, Math.floor(num(v.attempts)))
      if (n === 0) return
      const cleanCount = (c, cap) => {
        const k = Math.max(0, Math.min(cap, Math.floor(num(c.attempts))))
        return {
          attempts: k,
          correct: Math.max(0, Math.min(k, Math.floor(num(c.correct)))),
          timeSec: Math.max(0, Math.min(k * MAX_QUESTION_SECONDS, Math.round(num(c.timeSec))))
        }
      }
      cleanDays[day] = cleanCount(v, n)
      if (v.byBranch && typeof v.byBranch === 'object') {
        const byBranch = {}
        BRANCHES.forEach(b => {
          const c = v.byBranch[b]
          if (c && typeof c === 'object' && num(c.attempts) > 0) byBranch[b] = cleanCount(c, n)
        })
        if (Object.keys(byBranch).length) cleanDays[day].byBranch = byBranch
      }
    })
  }
  return { attempts: cleanAttempts, days: cleanDays }
}

// The branch of a finished test from the test history: from its question ids
// (or a PYQ paper id like pyq-ee-2025-s1). Original mock tests are GATE CS.
export const testBranch = (test) => {
  const first = Array.isArray(test?.questions) ? test.questions.find(q => q !== null && q !== undefined) : null
  if (first !== null && first !== undefined) return branchOfQuestionId(typeof first === 'object' ? first.id : first)
  const m = /^pyq-([a-z]{2})-\d{4}/.exec(String(test?.paperId || ''))
  return m ? m[1].toUpperCase() : 'CS'
}

// One branch's share of the practice records: its questions' attempts, and each
// day's answers in that branch. Answers a day doesn't split by branch (given
// before byBranch existed, when the app was GATE CS only) count as CS.
export const practiceForBranch = ({ attempts = {}, days = {} } = {}, branch = 'CS') => {
  const branchAttempts = {}
  Object.entries(attempts).forEach(([id, rec]) => { if (branchOfQuestionId(id) === branch) branchAttempts[id] = rec })
  const branchDays = {}
  Object.entries(days).forEach(([day, v]) => {
    let count
    if (branch === 'CS') {
      const others = BRANCHES.filter(b => b !== 'CS').map(b => v.byBranch?.[b] || emptyCount())
      const rest = (field) => Math.max(0, num(v[field]) - others.reduce((sum, c) => sum + num(c[field]), 0))
      count = { attempts: rest('attempts'), correct: rest('correct'), timeSec: rest('timeSec') }
    } else {
      count = v.byBranch?.[branch] || emptyCount()
    }
    if (count.attempts > 0) branchDays[day] = count
  })
  return { attempts: branchAttempts, days: branchDays }
}

// Consecutive active days ending today, or ending yesterday (today isn't over yet)
export const currentStreak = (days = {}, today = dayKey()) => {
  let day = days[today] ? today : shiftDay(today, -1)
  let streak = 0
  while (days[day]?.attempts > 0) {
    streak++
    day = shiftDay(day, -1)
  }
  return streak
}

export const longestStreak = (days = {}) => {
  const active = Object.keys(days).filter(d => days[d]?.attempts > 0).sort()
  let best = 0
  let run = 0
  active.forEach((d, i) => {
    run = i > 0 && shiftDay(active[i - 1], 1) === d ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

// Totals that don't need the question bank
export const practiceSummary = ({ attempts = {}, days = {} } = {}, today) => {
  const recs = Object.values(attempts)
  const totalAnswers = Object.values(days).reduce((s, d) => s + num(d.attempts), 0)
  const totalCorrect = Object.values(days).reduce((s, d) => s + num(d.correct), 0)
  return {
    solved: recs.filter(r => r.solvedAt).length,
    attempted: recs.length,
    totalAnswers,
    totalCorrect,
    accuracy: totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : null,
    practiceSec: Object.values(days).reduce((s, d) => s + num(d.timeSec), 0),
    streak: currentStreak(days, today),
    longestStreak: longestStreak(days),
    activeDays: Object.keys(days).length
  }
}
