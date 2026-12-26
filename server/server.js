import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import morgan from 'morgan'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import rateLimit from 'express-rate-limit'

// Database and Auth Services
import { userDb, bookmarkDb, noteDb, testRecordDb, discussionDb, reportDb, attemptDb, mockAttemptDb, potdDb, instituteDb, seriesDb, coachingDb, questionVoteDb, searchDb, initStorage, flushStorage, storageHealth } from './db/index.js'
import { mergePractice, sanitizePractice, practiceSummary, dayKey, currentStreak, longestStreak, BRANCHES } from '../shared/practice.js'
import { normalizeSearchTerm } from '../shared/searchLog.js'
import { findMockTest, mockTests } from '../shared/mockTests.js'
import { isPyqPaperId, pyqPaperQuestions, pyqPaperMinutes, pyqPaperTitle } from '../shared/pyqPapers.js'
import { peerAnalytics } from './services/analytics.js'
import { scoreAnswers, compareAttempt, isValidAttempt, MIN_VALID_SECONDS } from '../shared/testAnalytics.js'
import { BADGES, findBadge, potdCandidates, problemOfTheDay } from '../shared/engagement.js'
import { requiredBadgeFor, dicebearUrl } from '../shared/avatars.js'
import { isAnswerCorrect } from '../shared/answers.js'
import { dobProblem } from '../shared/profile.js'
import {
  hashPassword,
  verifyPassword,
  tokenFor,
  MIN_JWT_SECRET_LENGTH,
  verifyToken,
  verifyGoogleCredential,
  requireAuth,
  requireAdmin,
  requireInstituteAdmin,
  isAdminEmail,
  adminEmails,
  loginLockedFor,
  recordFailedLogin,
  clearFailedLogins
} from './services/auth.js'
import { issueOtp, verifyOtp, OTP_MINUTES } from './services/otp.js'
import { publicDiscussions, publicPost, addPost, deletePost, votePost, cachedDiscussionStats, discussionSummary, reindexQuestion } from './services/discussions.js'
import { sendOtpMail, sendReportMail, canSendEmail } from './services/mailer.js'
import { requireHuman, turnstileSiteKey } from './services/turnstile.js'
import { studentReport, batchSummary } from './services/institutes.js'
import { canTakeTest, centreSeat } from './services/access.js'
import { registerSeriesRoutes } from './routes/series.js'
import { registerAdminRoutes } from './routes/admin.js'
import { registerCoachingRoutes } from './coaching/routes.js'
import { registerChatRoutes } from './routes/chat.js'

// Load environment variables from server/.env, whichever folder the server is started from
dotenv.config({ path: fileURLToPath(new URL('.env', import.meta.url)) })

const app = express()
const PORT = process.env.PORT || 5000
const NODE_ENV = process.env.NODE_ENV || 'development'

// Resolve paths for ESM
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Render (and most hosts) sit behind one proxy; without this every visitor
// shares the proxy's IP and the rate limits below would hit everyone at once
app.set('trust proxy', 1)

// Helper to sanitize user object sent over API (strip passwordHash and salt)
// (`rank` is left over from older accounts and was never a real ranking)
// Everyone starts with one of the app's own avatars. Google's picture is kept as
// googleAvatar for the "Use Google photo" button: for an account with no photo
// Google sends a plain letter image, which looked like a broken avatar.
const starterAvatar = (name) => dicebearUrl('adventurer', String(name || '').trim() || 'Aspirant')

const sanitizeUser = (user) => {
  if (!user) return null
  const { passwordHash, salt, rank, ...safeUser } = user
  return {
    ...safeUser,
    hasPassword: !!passwordHash,
    isAdmin: isAdminEmail(user.email),
    // Admin of at least one coaching centre (shows the Coaching Dashboard link)
    isInstituteAdmin: instituteDb.findByAdmin(user.email).length > 0
  }
}

const isValidTimeZone = (tz) => {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

// Everything on the user record that is derived from their activity: solved count,
// streaks and badges. Streaks lapse with time, so this runs whenever the user is read.
//
// The study streak counts days with meaningful activity (answering questions, which
// includes tests, the Problem of the Day, or posting in discussions); signing in
// alone never counts. Days are the user's own calendar days (their saved time zone).
// Badges are awarded once and kept even if a streak later breaks.
const userTimeZone = (userId) => attemptDb.getUserTimeZone(userId)

const activityStats = (user) => {
  const saved = attemptDb.getUserAttempts(user.id)
  const timeZone = saved.timeZone || null
  const today = dayKey(Date.now(), timeZone)
  const practice = practiceSummary(saved, today)
  const potdDays = potdDb.getUserDays(user.id)
  const discussion = cachedDiscussionStats(discussionDb.peekAll(), user.id)

  // Streak helpers count a day when it has attempts > 0
  const active = { attempts: 1 }
  const potdActive = Object.fromEntries(Object.keys(potdDays).map(day => [day, active]))
  const activeDays = { ...(saved.days || {}), ...potdActive }
  discussion.postTimes.forEach(t => { activeDays[dayKey(t, timeZone)] = active })

  return {
    today,
    solved: practice.solved,
    streak: currentStreak(activeDays, today),
    longestStreak: longestStreak(activeDays),
    potdStreak: currentStreak(potdActive, today),
    longestPotdStreak: longestStreak(potdActive),
    contributions: discussion.solutionsPosted + discussion.repliesPosted,
    bookmarks: bookmarkDb.countUserBookmarks(user.id),
    discussion
  }
}

const refreshPracticeStats = (user) => {
  if (!user) return user
  const stats = activityStats(user)
  const badges = { ...(user.badges || {}) }
  BADGES.forEach(b => {
    if (!badges[b.id] && b.check(stats)) badges[b.id] = Date.now()
  })
  const updates = {
    solvedQuestions: stats.solved,
    streak: stats.streak,
    longestStreak: stats.longestStreak,
    potdStreak: stats.potdStreak,
    longestPotdStreak: stats.longestPotdStreak,
    badges
  }
  const changed = Object.entries(updates).some(([k, v]) => JSON.stringify(user[k]) !== JSON.stringify(v))
  return changed ? (userDb.update(user.id, updates) || user) : user
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8
const normalizeEmail = (email) => String(email || '').trim().toLowerCase()
const passwordProblem = (password) => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) return `Password must be at least ${MIN_PASSWORD} characters long.`
  if (password.length > 128) return 'Password is too long.'
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return 'Password must contain at least one letter and one number.'
  return null
}

// 1. Security Headers (Helmet) with Google Identity & YouTube CSP directives
app.use(helmet({
  // Google's sign-in popup needs to talk back to this window, and Google
  // Identity Services needs the page origin in the Referer header
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", ...(NODE_ENV === 'development' ? ["'unsafe-eval'"] : []), "https://apis.google.com", "https://accounts.google.com", "https://challenges.cloudflare.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://accounts.google.com"],
      // The confetti animation draws in a worker created from a blob: URL
      workerSrc: ["'self'", "blob:"],
      // data: covers fonts bundled into the CSS (KaTeX's maths fonts)
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "https://lh3.googleusercontent.com"],
      frameSrc: ["'self'", "https://www.youtube.com", "https://youtube.com", "https://accounts.google.com", "https://challenges.cloudflare.com"],
      connectSrc: [
        "'self'",
        "https://accounts.google.com",
        "https://apis.google.com",
        "https://challenges.cloudflare.com",
        "https://examprep-platform.onrender.com",
        ...(NODE_ENV === 'development' ? ["http://localhost:*", "ws://localhost:*"] : [])
      ]
    }
  }
}))

// 2. Cross-Origin Resource Sharing (CORS)
// The site calls its own API (same origin), so cross-origin requests are only
// allowed from the exact addresses listed here
const allowedOrigins = new Set(
  [process.env.CORS_ORIGIN, process.env.APP_URL, process.env.ADMIN_APP_URL, process.env.RENDER_EXTERNAL_URL, 'https://examprep-platform.onrender.com']
    .flatMap(v => String(v || '').split(','))
    .map(v => v.trim().replace(/\/$/, '').toLowerCase())
    .filter(Boolean)
)
// Only the API needs CORS (pages, scripts and styles are served to anyone). The
// site's own address is always allowed: browsers send an Origin header on some
// same-site requests too.
app.use('/api', cors((req, callback) => {
  const origin = req.headers.origin
  const sameSite = origin && origin.toLowerCase() === `${req.protocol}://${req.get('host')}`.toLowerCase()
  const allowed = !origin || origin === 'null' || NODE_ENV === 'development' || sameSite || allowedOrigins.has(origin.toLowerCase())
  if (!allowed) {
    console.warn(`[CORS Blocked] Rejecting origin: ${origin}`)
    const err = new Error('Not allowed by CORS')
    err.status = 403
    return callback(err)
  }
  callback(null, {
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH', 'HEAD'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
  })
}))

// 3. Compression (Gzip)
app.use(compression())

// 4. Request Logging (Morgan)
if (NODE_ENV === 'development') {
  app.use(morgan('dev'))
} else {
  app.use(morgan('combined'))
}

// 5. Rate Limiting
const isDev = NODE_ENV === 'development'
// Signed-in users are limited per account (so a shared college Wi-Fi IP isn't
// one bucket), everyone else per IP
const userOrIpKey = (req) => {
  const header = req.headers.authorization
  const payload = header?.startsWith('Bearer ') ? verifyToken(header.slice(7)) : null
  return payload?.userId ? `user:${payload.userId}` : `ip:${req.ip}`
}
const limiter = (windowMs, max, error, keyGenerator) => rateLimit({
  windowMs,
  max: isDev ? max * 20 : max,
  message: { error },
  standardHeaders: true,
  legacyHeaders: false,
  ...(keyGenerator ? { keyGenerator } : {})
})

// General API limiter: 100 requests a minute
app.use('/api/', limiter(60 * 1000, 100, 'Too many requests. Please slow down and try again in a minute.', userOrIpKey))

// Password logins and code checks (brute-force protection on top of the per-email lockout)
const authLimiter = limiter(15 * 60 * 1000, 20, 'Too many sign-in attempts. Please try again after 15 minutes.')
// Anything that sends an email
const emailLimiter = limiter(60 * 60 * 1000, 8, 'Too many code requests. Please try again in an hour.')
const reportLimiter = limiter(60 * 60 * 1000, 10, 'You have sent a lot of reports. Please try again in an hour.', userOrIpKey)
const postLimiter = limiter(10 * 60 * 1000, 30, 'You are posting very fast. Please wait a few minutes.', userOrIpKey)
// Votes are cheap and students toggle them, so they get their own, larger bucket
// (sharing postLimiter's 30 made votes silently undo themselves after a few clicks)
const voteLimiter = limiter(10 * 60 * 1000, 300, 'You are voting very fast. Please wait a minute.', userOrIpKey)
// Search-bar logging: one call per finished search, so 60 a minute is plenty
const searchLogLimiter = limiter(60 * 1000, 60, 'Too many searches logged.', userOrIpKey)

// Parse JSON request bodies: 1 MB normally, 10 MB only for routes that carry
// images (scratchpad notes and discussion posts)
const smallJson = express.json({ limit: '1mb' })
const largeJson = express.json({ limit: '10mb' })
const LARGE_BODY_ROUTES = /^\/api\/(sync\/notes|discussions\/[^/]+\/posts)\/?$/
app.use((req, res, next) => (LARGE_BODY_ROUTES.test(req.path) ? largeJson : smallJson)(req, res, next))

// Load database questions into memory
const questionsPath = path.join(__dirname, 'data', 'questions.json')
let questions = []
try {
  const fileData = fs.readFileSync(questionsPath, 'utf8')
  questions = JSON.parse(fileData).map(q => ({
    ...q,
    likes: typeof q.likes === 'number' ? q.likes : 0,
    commentsCount: typeof q.commentsCount === 'number' ? q.commentsCount : 0
  }))
  console.log(`Successfully loaded ${questions.length} questions from database.`)
} catch (error) {
  console.error('Failed to load questions database:', error)
  process.exit(1)
}

// --- REST API: SYSTEM & QUESTIONS ---

// Health Check
app.get('/api/health', (req, res) => {
  // Always 200 (a failing health check makes Render restart the instance, which
  // would drop changes still waiting to be saved); `storage.ok` says if writes fail
  const storage = storageHealth()
  res.status(200).json({ status: storage.ok ? 'OK' : 'DEGRADED', environment: NODE_ENV, storage, timestamp: new Date() })
})

// Get Questions with query parameters (server-side filtering)
app.get('/api/questions', (req, res) => {
  let filtered = [...questions]
  const { exam, branch, year, subject, topic, type, marks } = req.query

  // Questions without exam/branch are the original GATE CS bank
  if (exam) filtered = filtered.filter(q => (q.exam || 'GATE').toLowerCase() === exam.toString().toLowerCase())
  if (branch) filtered = filtered.filter(q => (q.branch || 'CS').toLowerCase() === branch.toString().toLowerCase())
  if (year) filtered = filtered.filter(q => q.year.toString() === year.toString())
  if (subject) {
    const subjectsList = subject.toString().split(',').map(s => s.trim().toLowerCase())
    filtered = filtered.filter(q => subjectsList.includes(q.subject.toLowerCase()))
  }
  if (topic) {
    // Matches any of the question's topic tags (a question can have several)
    const wanted = topic.toString().toLowerCase()
    filtered = filtered.filter(q => (q.tags || []).some(t => t.topic.toLowerCase() === wanted))
  }
  if (type) filtered = filtered.filter(q => q.type.toLowerCase() === type.toString().toLowerCase())
  if (marks) filtered = filtered.filter(q => q.marks.toString() === marks.toString())

  res.status(200).json(filtered)
})

// Question and paper counts per exam/branch, for the exam picker (the app only
// downloads the bank of the branch being studied, so it can't count the others)
const questionBanks = {}
questions.forEach(q => {
  const key = `${q.exam || 'GATE'}/${q.branch || 'CS'}`
  if (!questionBanks[key]) questionBanks[key] = { questions: 0, papers: new Set() }
  questionBanks[key].questions += 1
  questionBanks[key].papers.add(`${q.year}-${q.set || 1}`)
})
const questionBankSummary = Object.fromEntries(Object.entries(questionBanks)
  .map(([key, b]) => [key, { questions: b.questions, papers: b.papers.size }]))
app.get('/api/question-banks', (req, res) => res.status(200).json(questionBankSummary))

// Get Single Question by ID
app.get('/api/questions/:id', (req, res) => {
  const id = parseInt(req.params.id, 10)
  const question = questions.find(q => q.id === id)
  if (!question) {
    return res.status(404).json({ error: `Question with ID ${id} not found.` })
  }
  res.status(200).json(question)
})

// --- REST API: AUTHENTICATION ---

// What the sign-in pages can offer (the Google client id is public)
app.get('/api/auth/config', (req, res) => {
  res.status(200).json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || null,
    devGoogleLogin: !process.env.GOOGLE_CLIENT_ID && NODE_ENV !== 'production',
    emailEnabled: canSendEmail(),
    turnstileSiteKey: turnstileSiteKey()
  })
})

// Where links in emails point. Never taken from the request's Host header, so a
// forged request can't make the reset email link to someone else's site.
const appUrl = () => {
  const url = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || (NODE_ENV === 'production' ? '' : corsOrigin)
  return url ? url.replace(/\/+$/, '') : null
}

// Reset emails also carry a link that opens the reset form with the code filled in.
// The code is in the #fragment, so it never reaches server logs.
const resetLink = (email, code) => {
  const base = appUrl()
  if (!base) return null
  return `${base}/forgot-password#${new URLSearchParams({ email, code })}`
}

// Sends a code, or explains why it couldn't
async function sendCode(res, purpose, email, data) {
  const issued = issueOtp(purpose, email, data)
  if (issued.retryAfter) {
    res.status(429).json({ error: `Please wait ${issued.retryAfter}s before requesting another code.`, retryAfter: issued.retryAfter })
    return false
  }
  try {
    const link = purpose === 'reset' ? resetLink(email, issued.code) : null
    await sendOtpMail(email, issued.code, purpose, OTP_MINUTES, link)
    return true
  } catch (err) {
    console.error(`Failed to send ${purpose} code:`, err.message)
    res.status(503).json({ error: 'Could not send the email right now. Please try again in a few minutes.' })
    return false
  }
}

// 1. Sign Up step 1: check the details and email a verification code.
// The account is only created once the code is confirmed.
app.post('/api/auth/signup/start', emailLimiter, requireHuman, async (req, res) => {
  try {
    const { name, password, website } = req.body
    const email = normalizeEmail(req.body.email)

    // Honeypot: the field is hidden from people, bots fill it in
    if (website) return res.status(400).json({ error: 'Could not create the account.' })
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Full name is required.' })
    }
    if (String(name).trim().length > 60) {
      return res.status(400).json({ error: 'Name must be at most 60 characters.' })
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' })
    }
    const problem = passwordProblem(password)
    if (problem) return res.status(400).json({ error: problem })

    if (userDb.findByEmail(email)) {
      return res.status(409).json({ error: 'An account with this email address already exists. Please log in.' })
    }

    const { hash, salt } = hashPassword(password)
    if (!(await sendCode(res, 'signup', email, { name: String(name).trim(), passwordHash: hash, salt }))) return
    res.status(200).json({ message: `We sent a 6-digit code to ${email}.`, email })
  } catch (err) {
    console.error('Signup error:', err)
    res.status(500).json({ error: 'Internal server error during registration.' })
  }
})

// 2. Sign Up step 2: confirm the code and create the account
app.post('/api/auth/signup/verify', authLimiter, (req, res) => {
  try {
    const email = normalizeEmail(req.body.email)
    const result = verifyOtp('signup', email, req.body.code)
    if (!result.ok) return res.status(400).json({ error: result.error })

    if (userDb.findByEmail(email)) {
      return res.status(409).json({ error: 'An account with this email address already exists. Please log in.' })
    }

    const newUser = userDb.create({
      name: result.data.name,
      email,
      passwordHash: result.data.passwordHash,
      salt: result.data.salt,
      provider: 'local',
      emailVerified: true,
      profileCompleted: false
    })

    const token = tokenFor(newUser)
    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: sanitizeUser(newUser)
    })
  } catch (err) {
    console.error('Signup verify error:', err)
    res.status(500).json({ error: 'Internal server error during registration.' })
  }
})

// 3. Log In (Email + Password)
app.post('/api/auth/login', authLimiter, (req, res) => {
  try {
    const { password } = req.body
    const email = normalizeEmail(req.body.email)

    if (!email || !password) {
      return res.status(400).json({ error: 'Please enter both email and password.' })
    }

    const lockedMinutes = loginLockedFor(email)
    if (lockedMinutes) {
      return res.status(429).json({
        error: `Too many wrong passwords. Try again in ${lockedMinutes} minute(s), or reset your password.`
      })
    }

    const user = userDb.findByEmail(email)
    if (!user) {
      recordFailedLogin(email)
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    if (!user.passwordHash) {
      return res.status(400).json({
        error: 'This account uses Google sign-in. Click "Continue with Google", or use "Forgot password" to add a password.'
      })
    }

    const isValid = verifyPassword(password, user.passwordHash, user.salt)
    if (!isValid) {
      recordFailedLogin(email)
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    clearFailedLogins(email)
    const token = tokenFor(user)
    res.status(200).json({
      message: 'Login successful.',
      token,
      user: sanitizeUser(refreshPracticeStats(user))
    })
  } catch (err) {
    console.error('Login error:', err)
    res.status(500).json({ error: 'Internal server error during login.' })
  }
})

// 4. Google Sign-In: the ID token is verified with Google before anything is trusted
app.post('/api/auth/google', authLimiter, async (req, res) => {
  try {
    const googleUser = await verifyGoogleCredential(req.body.credential)

    if (!googleUser || !googleUser.email) {
      return res.status(401).json({ error: 'Google sign-in could not be verified. Please try again.' })
    }

    let user = userDb.findByEmail(googleUser.email)
    if (!user) {
      user = userDb.create({
        name: googleUser.name || googleUser.email.split('@')[0],
        email: googleUser.email.toLowerCase(),
        avatar: starterAvatar(googleUser.name || googleUser.email.split('@')[0]),
        googleAvatar: googleUser.avatar || null,
        googleId: googleUser.sub || null,
        avatarSource: 'starter',
        provider: 'google',
        emailVerified: true,
        profileCompleted: false
      })
    } else {
      // Keep the Google photo on file for the picker; the avatar is the user's choice
      const updates = { googleAvatar: googleUser.avatar || null, emailVerified: true }
      if (googleUser.sub && !user.googleId) updates.googleId = googleUser.sub
      user = userDb.update(user.id, updates)
    }

    const token = tokenFor(user)
    res.status(200).json({
      message: 'Google login successful.',
      token,
      user: sanitizeUser(refreshPracticeStats(user))
    })
  } catch (err) {
    console.error('Google Auth error:', err)
    res.status(500).json({ error: 'Internal server error during Google authentication.' })
  }
})

// 5. Forgot password: email a reset code. The reply is the same whether or not
// the account exists, so this can't be used to find out who has signed up.
app.post('/api/auth/password/forgot', emailLimiter, requireHuman, async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email)
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' })
    }
    const generic = { message: `If an account exists for ${email}, we sent it a 6-digit code.`, email }
    if (!userDb.findByEmail(email)) return res.status(200).json(generic)
    if (!(await sendCode(res, 'reset', email))) return
    res.status(200).json(generic)
  } catch (err) {
    console.error('Forgot password error:', err)
    res.status(500).json({ error: 'Internal server error.' })
  }
})

// 6. Reset password with the emailed code (also lets Google accounts add a password)
app.post('/api/auth/password/reset', authLimiter, (req, res) => {
  try {
    const email = normalizeEmail(req.body.email)
    const problem = passwordProblem(req.body.password)
    if (problem) return res.status(400).json({ error: problem })

    const result = verifyOtp('reset', email, req.body.code)
    if (!result.ok) return res.status(400).json({ error: result.error })

    const user = userDb.findByEmail(email)
    if (!user) return res.status(400).json({ error: 'This code has expired. Please request a new one.' })

    const { hash, salt } = hashPassword(req.body.password)
    const updated = userDb.setPassword(user.id, hash, salt)
    clearFailedLogins(email)

    const token = tokenFor(updated)
    res.status(200).json({ message: 'Password updated.', token, user: sanitizeUser(updated) })
  } catch (err) {
    console.error('Reset password error:', err)
    res.status(500).json({ error: 'Internal server error.' })
  }
})

// 7. Current User Session Check
app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = userDb.findById(req.user.id)
  if (!user) {
    return res.status(404).json({ error: 'User not found.' })
  }
  res.status(200).json({ user: sanitizeUser(refreshPracticeStats(user)) })
})

// 8. Update Profile
const MAX_AVATAR_DATA_URL = 300 * 1024
app.put('/api/auth/profile', requireAuth, (req, res) => {
  try {
    const { name, dob, phone, targetYear, avatar, completeProfile } = req.body
    const updates = {}

    if (name !== undefined) {
      const trimmed = typeof name === 'string' ? name.trim() : ''
      if (!trimmed || trimmed.length > 60) return res.status(400).json({ error: 'Name must be 1 to 60 characters.' })
      updates.name = trimmed
    }
    // Date of birth replaces the old fixed age, which went stale every year
    if (dob !== undefined && dob !== null && dob !== '') {
      const problem = dobProblem(dob)
      if (problem) return res.status(400).json({ error: problem })
      updates.dob = dob
      updates.age = undefined
    }
    if (phone !== undefined) {
      const cleaned = typeof phone === 'string' ? phone.trim() : ''
      if (cleaned && !/^\+?[0-9][0-9\s-]{6,15}$/.test(cleaned)) return res.status(400).json({ error: 'Please enter a valid phone number.' })
      updates.phone = cleaned
    }
    if (targetYear !== undefined) {
      const y = targetYear === '' || targetYear === null ? null : Number(targetYear)
      if (y !== null && (!Number.isInteger(y) || y < 2020 || y > 2040)) return res.status(400).json({ error: 'Please pick a valid target year.' })
      updates.targetYear = y
    }
    if (avatar !== undefined) {
      const isUrl = typeof avatar === 'string' && /^https:\/\/\S+$/.test(avatar) && avatar.length <= 500
      const isImage = typeof avatar === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)
      if (!isUrl && !isImage) return res.status(400).json({ error: 'Unsupported profile picture.' })
      if (isImage && avatar.length > MAX_AVATAR_DATA_URL) return res.status(400).json({ error: 'Profile picture is too large.' })
      // Badge avatars can only be saved once the badge is earned
      const neededBadge = isUrl ? requiredBadgeFor(avatar) : null
      if (neededBadge) {
        const fresh = refreshPracticeStats(userDb.findById(req.user.id))
        if (!fresh?.badges?.[neededBadge]) {
          const badge = findBadge(neededBadge)
          return res.status(403).json({ error: `Earn the "${badge?.name || neededBadge}" badge to unlock this avatar.` })
        }
      }
      updates.avatar = avatar
      updates.avatarSource = 'custom'
    }

    if (completeProfile) {
      const current = userDb.findById(req.user.id)
      const finalName = updates.name ?? current?.name
      const finalDob = updates.dob ?? current?.dob
      if (!finalName || !finalDob) return res.status(400).json({ error: 'Name and date of birth are required.' })
      updates.profileCompleted = true
    }

    const updated = userDb.update(req.user.id, updates)
    res.status(200).json({ message: 'Profile updated successfully.', user: sanitizeUser(updated) })
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile.' })
  }
})

// --- REST API: ISSUE REPORTS ---
const REPORT_CATEGORIES = ['question', 'bug', 'suggestion', 'other']
const REPORT_STATUSES = ['open', 'in_progress', 'resolved']

app.post('/api/reports', requireAuth, reportLimiter, (req, res) => {
  try {
    const { category, message, page } = req.body
    if (!REPORT_CATEGORIES.includes(category)) return res.status(400).json({ error: 'Please choose a category.' })
    const text = typeof message === 'string' ? message.trim() : ''
    if (text.length < 10) return res.status(400).json({ error: 'Please describe the issue in at least 10 characters.' })
    if (text.length > 2000) return res.status(400).json({ error: 'Please keep the description under 2000 characters.' })

    let questionId = null
    if (req.body.questionId !== undefined && req.body.questionId !== null && req.body.questionId !== '') {
      questionId = Number(req.body.questionId)
      // Past-paper or original mock question
      if (!questions.some(q => q.id === questionId) && !originalById.has(questionId)) return res.status(400).json({ error: 'That question could not be found.' })
    }
    if (category === 'question' && questionId === null) {
      return res.status(400).json({ error: 'Please say which question is wrong.' })
    }

    const report = reportDb.create({
      userId: req.user.id,
      userName: req.user.name,
      userEmail: req.user.email,
      category,
      questionId,
      page: typeof page === 'string' ? page.slice(0, 200) : '',
      message: text
    })
    res.status(201).json({ message: 'Thanks! Your report has been sent.', report })

    // Email the developers after replying; a failed email doesn't lose the report
    const admins = adminEmails()
    if (admins.length) {
      const base = appUrl()
      sendReportMail(admins, report, {
        question: questionId !== null ? (questions.find(q => q.id === questionId) || originalById.get(questionId)) : null,
        link: base ? `${base}/report` : null
      }).catch(err => console.error('Could not email the report:', err.message))
    }
  } catch (err) {
    console.error('Report error:', err)
    res.status(500).json({ error: 'Failed to send the report.' })
  }
})

app.get('/api/reports/mine', requireAuth, (req, res) => {
  const reports = reportDb.getByUser(req.user.id).sort((a, b) => b.createdAt - a.createdAt)
  res.status(200).json(reports)
})

app.get('/api/reports', requireAuth, requireAdmin, (req, res) => {
  const reports = reportDb.getAll().sort((a, b) => b.createdAt - a.createdAt)
  res.status(200).json(reports)
})

app.patch('/api/reports/:id', requireAuth, requireAdmin, (req, res) => {
  const { status, adminNote } = req.body
  const updates = {}
  if (status !== undefined) {
    if (!REPORT_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status.' })
    updates.status = status
  }
  if (adminNote !== undefined) updates.adminNote = String(adminNote).slice(0, 1000)
  const updated = reportDb.update(req.params.id, updates)
  if (!updated) return res.status(404).json({ error: 'Report not found.' })
  res.status(200).json(updated)
})

// --- REST API: DUAL-STORAGE CLOUD SYNCHRONIZATION ---

// 1. Get All User Cloud Data (Bookmarks, Notes, Test Records)
app.get('/api/sync/user-data', requireAuth, (req, res) => {
  try {
    const userId = req.user.id
    const bookmarks = bookmarkDb.getUserBookmarks(userId)
    const notes = noteDb.getUserNotes(userId)
    const testRecords = testRecordDb.getUserRecords(userId)
    const practice = attemptDb.getUserAttempts(userId)

    res.status(200).json({
      attempts: practice.attempts || {},
      days: practice.days || {},
      bookmarks: bookmarks.bookmarks || [],
      bookmarkFolders: bookmarks.bookmarkFolders || { "General": [] },
      questionNotes: notes.questionNotes || {},
      mockHistory: testRecords.mockHistory || [],
      pyqHistory: testRecords.pyqHistory || []
    })
  } catch (err) {
    console.error('Sync error:', err)
    res.status(500).json({ error: 'Failed to retrieve synced user data.' })
  }
})

// 2. Sync Bookmarks & Folders
app.put('/api/sync/bookmarks', requireAuth, (req, res) => {
  try {
    const userId = req.user.id
    const { bookmarks, bookmarkFolders } = req.body
    const saved = bookmarkDb.saveUserBookmarks(userId, { bookmarks, bookmarkFolders })
    res.status(200).json({ success: true, bookmarks: saved })
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync bookmarks.' })
  }
})

// 3. Sync Scratchpad Notes
app.put('/api/sync/notes', requireAuth, (req, res) => {
  try {
    const userId = req.user.id
    const { questionNotes, notes } = req.body
    const payload = questionNotes !== undefined ? questionNotes : notes
    const saved = noteDb.saveUserNotes(userId, payload)
    res.status(200).json({ success: true, notes: saved })
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync scratchpad notes.' })
  }
})

// 4. Sync Test Records (Mock Tests & PYQ Mocks)
app.put('/api/sync/test-records', requireAuth, (req, res) => {
  try {
    const userId = req.user.id
    const { mockHistory, pyqHistory } = req.body
    const saved = testRecordDb.saveUserRecords(userId, { mockHistory, pyqHistory })
    res.status(200).json({ success: true, records: saved })
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync test records.' })
  }
})

// 5. Practice Attempts (every answered question, see shared/practice.js)
const questionIds = new Set(questions.map(q => q.id))

app.get('/api/sync/attempts', requireAuth, (req, res) => {
  try {
    const saved = attemptDb.getUserAttempts(req.user.id)
    const user = refreshPracticeStats(userDb.findById(req.user.id))
    res.status(200).json({
      attempts: saved.attempts || {},
      days: saved.days || {},
      summary: practiceSummary(saved, dayKey(Date.now(), saved.timeZone)),
      user: sanitizeUser(user)
    })
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve practice attempts.' })
  }
})

// Merges (never replaces) so two devices syncing at once can't wipe each other's answers
app.put('/api/sync/attempts', requireAuth, (req, res) => {
  try {
    const userId = req.user.id
    const incoming = sanitizePractice(req.body || {}, id => questionIds.has(id))
    const saved = attemptDb.getUserAttempts(userId)
    const merged = mergePractice(sanitizePractice(saved), incoming)
    const timeZone = isValidTimeZone(req.body?.timeZone) ? req.body.timeZone : (saved.timeZone || null)
    attemptDb.saveUserAttempts(userId, { ...merged, timeZone })
    const user = refreshPracticeStats(userDb.findById(userId))
    res.status(200).json({
      success: true,
      attempts: merged.attempts,
      days: merged.days,
      summary: practiceSummary(merged, dayKey(Date.now(), timeZone)),
      user: sanitizeUser(user)
    })
  } catch (err) {
    console.error('Attempts sync error:', err)
    res.status(500).json({ error: 'Failed to sync practice attempts.' })
  }
})

// 6. Discussion Forum Synchronization & Persistence
// Everything at once. The app no longer calls this (it loads one question at a time,
// below); it stays for pages still open from before that change.
app.get('/api/discussions', (req, res) => {
  try {
    res.status(200).json(publicDiscussions(discussionDb.peekAll()))
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve discussions.' })
  }
})

// How many posts each question has ({ [questionId]: { posts, replies } }), for lists
app.get('/api/discussions/summary', (req, res) => {
  try {
    res.status(200).json(discussionSummary(discussionDb.peekAll()))
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve discussions.' })
  }
})

// Each change touches one post, and the author is always the signed-in user.
// (There used to be a sync endpoint that replaced every discussion with whatever
// the browser sent, which let any account rewrite or wipe other people's posts.)
const knownQuestion = (req, res) => {
  const qid = Number(req.params.questionId)
  if (!Number.isInteger(qid) || !questions.some(q => q.id === qid)) {
    res.status(404).json({ error: 'Question not found.' })
    return null
  }
  return String(qid)
}

// One question's posts
app.get('/api/discussions/:questionId', (req, res) => {
  try {
    const qid = knownQuestion(req, res)
    if (!qid) return
    res.set('Cache-Control', 'private, no-store')
    res.status(200).json(publicDiscussions({ [qid]: discussionDb.getQuestion(qid) }, optionalUser(req)?.id)[qid] || [])
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve discussions.' })
  }
})

// Saves one question's posts and updates the cached counts and stats
const saveDiscussion = (qid, posts) => {
  discussionDb.saveQuestion(qid, posts)
  reindexQuestion(discussionDb.peekAll(), qid)
}

app.post('/api/discussions/:questionId/posts', requireAuth, postLimiter, (req, res) => {
  try {
    const qid = knownQuestion(req, res)
    if (!qid) return
    const all = { [qid]: discussionDb.getQuestion(qid) }
    const author = { ...req.user, avatar: /^https:\/\/\S+$/.test(req.user.avatar || '') ? req.user.avatar : null }
    const result = addPost(all, qid, author, req.body)
    if (result.error) return res.status(result.status).json({ error: result.error })
    saveDiscussion(qid, all[qid])
    const user = refreshPracticeStats(userDb.findById(req.user.id))
    res.status(201).json({ post: publicPost(result.post), user: sanitizeUser(user) })
  } catch (err) {
    console.error('Post error:', err)
    res.status(500).json({ error: 'Failed to save your comment.' })
  }
})

app.delete('/api/discussions/:questionId/posts/:postId', requireAuth, (req, res) => {
  try {
    const qid = knownQuestion(req, res)
    if (!qid) return
    const all = { [qid]: discussionDb.getQuestion(qid) }
    const result = deletePost(all, qid, req.params.postId, req.user, req.user.isAdmin)
    if (result.error) return res.status(result.status).json({ error: result.error })
    saveDiscussion(qid, all[qid])
    res.status(200).json({ success: true })
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete the comment.' })
  }
})

// Header search bar: one anonymous entry per finished search (the term, the
// branch, how many results it had and whether a result was opened), so the
// admin site can show what students search for most. No user id is stored.
app.post('/api/search-log', searchLogLimiter, (req, res) => {
  const { term: rawTerm, branch, results, opened } = req.body || {}
  const term = normalizeSearchTerm(rawTerm)
  if (!term || !BRANCHES.includes(branch) || !Number.isInteger(results) || results < 0 || typeof opened !== 'boolean') {
    return res.status(400).json({ error: 'Invalid search entry.' })
  }
  try {
    searchDb.record({ day: dayKey(Date.now(), 'Asia/Kolkata'), branch, term, results, opened })
    res.status(204).end()
  } catch (err) {
    console.error('Search log error:', err)
    res.status(500).json({ error: 'Failed to log the search.' })
  }
})

// Question up/down votes, shared by every student: everyone's counts, and the
// signed-in student's own votes so the buttons show them on any device
app.get('/api/question-votes', (req, res) => {
  const user = optionalUser(req)
  res.set('Cache-Control', 'private, no-store')
  res.status(200).json({ counts: questionVoteDb.counts(), mine: user ? questionVoteDb.userVotes(user.id) : {} })
})

// One vote per student per question: 'up', 'down', or null to take it back
app.put('/api/questions/:id/vote', requireAuth, voteLimiter, (req, res) => {
  const qid = parseInt(req.params.id, 10)
  if (!Number.isInteger(qid) || !questionIds.has(qid)) return res.status(404).json({ error: 'That question could not be found.' })
  const vote = req.body?.vote ?? null
  if (![null, 'up', 'down'].includes(vote)) return res.status(400).json({ error: 'A vote is "up", "down" or null.' })
  try {
    const counts = questionVoteDb.set(qid, req.user.id, vote)
    res.status(200).json({ ...counts, vote })
  } catch (err) {
    console.error('Question vote error:', err)
    res.status(500).json({ error: 'Failed to save your vote.' })
  }
})

app.put('/api/discussions/:questionId/posts/:postId/vote', requireAuth, voteLimiter, (req, res) => {
  try {
    const qid = knownQuestion(req, res)
    if (!qid) return
    const all = { [qid]: discussionDb.getQuestion(qid) }
    const vote = req.body?.vote === undefined ? null : req.body.vote
    const result = votePost(all, qid, req.params.postId, req.user.id, vote)
    if (result.error) return res.status(result.status).json({ error: result.error })
    saveDiscussion(qid, all[qid])
    const { upvotes, downvotes, myVote } = publicPost(result.post, req.user.id)
    res.status(200).json({ upvotes, downvotes, myVote })
  } catch (err) {
    res.status(500).json({ error: 'Failed to save your vote.' })
  }
})

// Optional sign-in: who is asking, if anyone
const optionalUser = (req) => {
  const header = req.headers.authorization
  const payload = header?.startsWith('Bearer ') ? verifyToken(header.slice(7)) : null
  return payload?.userId ? userDb.findById(payload.userId) : null
}

// 7. Discussion statistics for the dashboard
app.get('/api/discussions/stats/me', requireAuth, (req, res) => {
  const { postTimes, ...stats } = cachedDiscussionStats(discussionDb.peekAll(), req.user.id)
  res.status(200).json(stats)
})

// 8. Mock tests and full year PYQ papers. The server scores every attempt itself from the answers, so ranks
// can't be faked from the browser. Only a user's first counted attempt at a test is
// compared with others; later attempts are their own history (attempt 2, 3, ...).
// Attempts under a minute aren't counted or saved, so the test can be retaken.
const publicAttempt = ({ userId, ...attempt }) => attempt

// Questions written for the mock tests (not past papers), scored like any other
const originalQuestions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'shared', 'originalQuestions.json'), 'utf8'))
const originalById = new Map(originalQuestions.map(q => [q.id, q]))
const questionById = new Map(questions.map(q => [q.id, q]))

// The browser gets these without their answers and explanations. A user sees
// those for a test only after submitting it (with the submission's reply, or later
// from /api/mock-tests/:testId/answers), so the key can't be read before a ranked
// first attempt.
// (/api/mock-tests/originals, in routes/series.js, serves this stripped list)
const publicOriginals = originalQuestions.map(({ answer, explanation, ...q }) => q)

// { [questionId]: { answer, explanation } } for a test's original questions
const answersFor = (test) => Object.fromEntries(test.questions
  .map(id => originalById.get(id))
  .filter(Boolean)
  .map(q => [q.id, { answer: q.answer, explanation: q.explanation }]))

// A user has seen a test's answers once they submitted it: a counted attempt, or
// one under a minute (not counted, but the paper is used up and its answers shown)
const hasSubmittedTest = (user, testId) => !!user &&
  (!!user.mockAnswersSeen?.[testId] || mockAttemptDb.getByUser(user.id).some(a => a.testId === testId))

const markAnswersSeen = (userId, testId) => {
  const user = userDb.findById(userId)
  if (user && !user.mockAnswersSeen?.[testId]) userDb.update(userId, { mockAnswersSeen: { ...(user.mockAnswersSeen || {}), [testId]: Date.now() } })
}

// A comparable test: a mock test, or a full year PYQ paper (pyq-2025-s1)
const resolveTest = (id) => {
  const mock = findMockTest(id)
  if (mock) return { id: mock.id, durationMinutes: mock.durationMinutes, questions: mock.questions }
  if (isPyqPaperId(id)) {
    const paper = pyqPaperQuestions(questions, id)
    if (paper.length) return { id, durationMinutes: pyqPaperMinutes(paper.length, true), questions: paper.map(q => q.id) }
  }
  return null
}

const comparisonFor = (testId, userId) => {
  const first = mockAttemptDb.getFirstAttempts(testId)
  const mine = first.find(a => a.userId === userId)
  return mine ? compareAttempt(mine, first) : null
}

app.post('/api/mock-tests/:testId/attempts', requireAuth, postLimiter, (req, res) => {
  try {
    const test = resolveTest(req.params.testId)
    if (!test) return res.status(404).json({ error: 'Test not found.' })
    if (!canTakeTest(req.user, test.id)) {
      return res.status(403).json({ error: "This test is part of a test series you haven't unlocked." })
    }

    const timeTaken = Math.round(Number(req.body?.timeTaken))
    if (!Number.isFinite(timeTaken) || timeTaken < 0 || timeTaken > test.durationMinutes * 60 + 120) {
      return res.status(400).json({ error: 'Invalid test duration.' })
    }
    // Each test can be taken once; a second submission gets the first one's comparison
    if (mockAttemptDb.getByUser(req.user.id).some(a => a.testId === test.id)) {
      return res.status(200).json({
        counted: false,
        alreadyAttempted: true,
        reason: 'You have already taken this test. Only your first attempt counts.',
        comparison: comparisonFor(test.id, req.user.id),
        answers: answersFor(test)
      })
    }
    // Answers already shown (an earlier attempt under a minute): this one can't rank
    if (userDb.findById(req.user.id)?.mockAnswersSeen?.[test.id]) {
      return res.status(200).json({
        counted: false,
        answersSeen: true,
        reason: "You have already seen this test's answers, so this attempt isn't counted.",
        answers: answersFor(test)
      })
    }
    if (!isValidAttempt(timeTaken)) {
      markAnswersSeen(req.user.id, test.id)
      return res.status(200).json({
        counted: false,
        reason: `Finished in under ${MIN_VALID_SECONDS} seconds, so this attempt isn't counted.`,
        answers: answersFor(test)
      })
    }

    const testQuestions = test.questions.map(id => questions.find(q => q.id === id) || originalById.get(id)).filter(Boolean)
    const answers = {}
    const raw = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {}
    testQuestions.forEach(q => { if (raw[q.id] !== undefined) answers[q.id] = raw[q.id] })

    const result = scoreAnswers(testQuestions, answers)
    const attempt = mockAttemptDb.create({
      userId: req.user.id,
      testId: test.id,
      submittedAt: Date.now(),
      timeTaken,
      score: result.score,
      maxScore: result.maxScore,
      correct: result.correct,
      incorrect: result.incorrect,
      unanswered: result.unanswered,
      subjects: result.subjects,
      // Per-question 'c' / 'w' / 'u', for crowd accuracy in the solutions review
      outcomes: result.outcomes
    })
    res.status(201).json({
      counted: true,
      attempt: publicAttempt(attempt),
      comparison: comparisonFor(test.id, req.user.id),
      answers: answersFor(test)
    })
  } catch (err) {
    console.error('Mock attempt error:', err)
    res.status(500).json({ error: 'Failed to save the attempt.' })
  }
})

// The answers of a test the user has submitted, to reopen its analysis
app.get('/api/mock-tests/:testId/answers', requireAuth, (req, res) => {
  const test = resolveTest(req.params.testId)
  if (!test) return res.status(404).json({ error: 'Test not found.' })
  if (!hasSubmittedTest(userDb.findById(req.user.id), test.id)) return res.status(403).json({ error: 'Submit the test to see its answers.' })
  res.status(200).json({ answers: answersFor(test) })
})

app.get('/api/mock-tests/attempts/me', requireAuth, (req, res) => {
  const attempts = mockAttemptDb.getByUser(req.user.id).sort((a, b) => a.submittedAt - b.submittedAt).map(publicAttempt)
  res.status(200).json(attempts)
})

app.get('/api/mock-tests/:testId/comparison', requireAuth, (req, res) => {
  if (!resolveTest(req.params.testId)) return res.status(404).json({ error: 'Test not found.' })
  res.status(200).json({ comparison: comparisonFor(req.params.testId, req.user.id) })
})

// Peer comparison for the Analytics page (?space=mock|pyq): leaderboard, score
// spread, subjects vs everyone, weekly effort and crowd questions, from real data
app.get('/api/analytics/peers', requireAuth, (req, res) => {
  try {
    const space = req.query.space === 'pyq' ? 'pyq' : 'mock'
    // Year papers and the Global PYQ papers (gpyq-*) are the PYQ side
    const isPyqTest = (id) => isPyqPaperId(id) || String(id).startsWith('gpyq-')
    const attempts = mockAttemptDb.getAll().filter(a => a.attemptNo === 1 && (isPyqTest(a.testId) ? 'pyq' : 'mock') === space)
    const users = new Map(userDb.getAll().map(u => [u.id, { name: u.name, streak: u.streak || 0 }]))
    // Mock tests mix original questions and past-paper ones; PYQ means the past papers
    const questionsById = space === 'pyq'
      ? questionById
      : new Map(mockTests.flatMap(t => t.questions).map(id => [id, originalById.get(id) || questionById.get(id)]).filter(([, q]) => q))
    const data = peerAnalytics({
      userId: req.user.id,
      space,
      attempts,
      users,
      practice: attemptDb.getAll(),
      questionsById,
      testTitle: (id) => findMockTest(id)?.title || (isPyqPaperId(id) ? pyqPaperTitle(id) : id),
      compareAttempt,
      today: dayKey(Date.now(), userTimeZone(req.user.id))
    })
    res.status(200).json(data)
  } catch (err) {
    console.error('Peer analytics error:', err)
    res.status(500).json({ error: 'Could not load the comparison.' })
  }
})

// 9. Problem of the Day: the same question for everyone on a given date, picked
// from the date itself. The day's first attempt counts toward the streak, right or
// wrong, so a hard question never breaks it.
// Each branch has its own daily problem (questions without `branch` are GATE CS);
// the app sends the branch the user is studying
const potdIdsByBranch = {}
for (const branch of new Set(questions.map(q => q.branch || 'CS'))) {
  potdIdsByBranch[branch] = potdCandidates(questions.filter(q => (q.branch || 'CS') === branch))
}
const potdIdsFor = (branch) => potdIdsByBranch[String(branch || '').toUpperCase()] || potdIdsByBranch.CS

app.get('/api/potd', (req, res) => {
  const user = refreshPracticeStats(optionalUser(req))
  const queryZone = isValidTimeZone(req.query.timeZone) ? req.query.timeZone : null
  const timeZone = (user && userTimeZone(user.id)) || queryZone
  const date = dayKey(Date.now(), timeZone)
  const questionId = problemOfTheDay(date, potdIdsFor(req.query.branch))
  const today = user ? potdDb.getUserDays(user.id)[date] || null : null
  res.status(200).json({
    date,
    questionId,
    attempted: !!today,
    correct: today ? today.correct : null,
    potdStreak: user ? user.potdStreak || 0 : 0
  })
})

app.post('/api/potd/attempt', requireAuth, postLimiter, (req, res) => {
  try {
    const userId = req.user.id
    // The first time zone we hear about becomes the user's, so their days line up
    const saved = attemptDb.getUserAttempts(userId)
    if (!saved.timeZone && isValidTimeZone(req.body?.timeZone)) {
      attemptDb.saveUserAttempts(userId, { ...sanitizePractice(saved), timeZone: req.body.timeZone })
    }
    const date = dayKey(Date.now(), userTimeZone(userId))
    const questionId = problemOfTheDay(date, potdIdsFor(req.body?.branch))
    if (Number(req.body?.questionId) !== questionId) {
      return res.status(409).json({ error: "That isn't today's problem any more. Refresh to get the new one." })
    }
    const q = questions.find(x => x.id === questionId)
    const correct = isAnswerCorrect(q, req.body?.answer)
    const { entry } = potdDb.record(userId, date, { questionId, correct, at: Date.now() })
    const user = refreshPracticeStats(userDb.findById(userId))
    res.status(200).json({ date, questionId, attempted: true, correct: entry.correct, potdStreak: user.potdStreak, user: sanitizeUser(user) })
  } catch (err) {
    console.error('POTD error:', err)
    res.status(500).json({ error: "Failed to save today's problem." })
  }
})

// 10. Badges: the app shows a pop-up for each earned badge until it's marked seen
app.post('/api/badges/seen', requireAuth, (req, res) => {
  const user = userDb.findById(req.user.id)
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(id => user.badges?.[id]) : []
  const badgesSeen = Array.from(new Set([...(user.badgesSeen || []), ...ids]))
  const updated = userDb.update(user.id, { badgesSeen })
  res.status(200).json({ user: sanitizeUser(updated) })
})

// --- REST API: COACHING CENTRES (INSTITUTES) ---
// Site admins (ADMIN_EMAILS) create a centre and name its admins. Students join with
// the centre's invite code, agreeing to share their progress (services/institutes.js
// lists exactly what is shared), and can leave at any time.
const MAX_INSTITUTE_ADMINS = 10
const instituteName = (name) => {
  const trimmed = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : ''
  return trimmed.length >= 2 && trimmed.length <= 80 ? trimmed : null
}
// Comma/space separated string or array -> { emails } (unique, lower case) or { error }
const parseAdminEmails = (value) => {
  const list = (Array.isArray(value) ? value : String(value || '').split(/[\s,;]+/))
    .map(normalizeEmail).filter(Boolean)
  const emails = Array.from(new Set(list))
  if (!emails.length) return { error: 'Add at least one admin email.' }
  if (emails.length > MAX_INSTITUTE_ADMINS) return { error: `A centre can have at most ${MAX_INSTITUTE_ADMINS} admins.` }
  const bad = emails.find(e => !EMAIL_RE.test(e))
  if (bad) return { error: `"${bad}" is not a valid email.` }
  return { emails }
}
const publicInstitute = (i) => ({
  id: i.id, name: i.name, code: i.code, adminEmails: i.adminEmails,
  memberCount: (i.members || []).length, createdAt: i.createdAt,
  // Seats: how many students get the centre's test series (the centre pays for these)
  seats: i.seats || 0,
  seriesIds: i.seriesIds || [],
  series: (i.seriesIds || []).map(id => ({ id, title: seriesDb.findById(id)?.title || 'Deleted series' }))
})
const MAX_SEATS = 5000
// Seats and series are set by site admins only: { seats, seriesIds } or { error }
const parseSeatsAndSeries = (body) => {
  const out = {}
  if (body?.seats !== undefined) {
    const n = Math.round(Number(body.seats))
    if (!Number.isFinite(n) || n < 0 || n > MAX_SEATS) return { error: `Seats must be 0 to ${MAX_SEATS}.` }
    out.seats = n
  }
  if (body?.seriesIds !== undefined) {
    const known = new Set(seriesDb.getAll().map(s => s.id))
    out.seriesIds = Array.from(new Set(Array.isArray(body.seriesIds) ? body.seriesIds : [])).filter(id => known.has(id))
  }
  return { value: out }
}
const questionSubjects = new Map([...questions, ...originalQuestions].map(q => [q.id, q.subject || 'General Aptitude']))
const testTitle = (id) => findMockTest(id)?.title || (isPyqPaperId(id) ? `${pyqPaperTitle(id)} (full paper)` : id)

// Centres the signed-in user manages (every centre, for a site admin)
app.get('/api/institutes', requireAuth, (req, res) => {
  const list = req.user.isAdmin ? instituteDb.getAll() : instituteDb.findByAdmin(req.user.email)
  res.status(200).json({ institutes: list.map(publicInstitute), canCreate: req.user.isAdmin })
})

app.post('/api/institutes', requireAuth, requireAdmin, (req, res) => {
  const name = instituteName(req.body?.name)
  if (!name) return res.status(400).json({ error: 'Centre name must be 2 to 80 characters.' })
  const admins = parseAdminEmails(req.body?.adminEmails)
  if (admins.error) return res.status(400).json({ error: admins.error })
  const extra = parseSeatsAndSeries(req.body)
  if (extra.error) return res.status(400).json({ error: extra.error })
  const institute = instituteDb.create({ name, adminEmails: admins.emails, ...extra.value, createdBy: req.user.id })
  res.status(201).json({ institute: publicInstitute(institute) })
})

// Rename, change admins, or issue a new invite code (the old one stops working)
app.patch('/api/institutes/:id', requireAuth, requireInstituteAdmin, (req, res) => {
  const updates = {}
  if (req.body?.name !== undefined) {
    updates.name = instituteName(req.body.name)
    if (!updates.name) return res.status(400).json({ error: 'Centre name must be 2 to 80 characters.' })
  }
  if (req.body?.adminEmails !== undefined) {
    const admins = parseAdminEmails(req.body.adminEmails)
    if (admins.error) return res.status(400).json({ error: admins.error })
    // A centre admin can't lock themselves out (a site admin can fix any centre)
    if (!req.user.isAdmin && !admins.emails.includes(normalizeEmail(req.user.email))) {
      return res.status(400).json({ error: 'You cannot remove yourself as an admin.' })
    }
    updates.adminEmails = admins.emails
  }
  if (req.body?.regenerateCode) updates.regenerateCode = true
  if (req.body?.seats !== undefined || req.body?.seriesIds !== undefined) {
    if (!req.user.isAdmin) return res.status(403).json({ error: 'Only site admins can change seats and test series.' })
    const extra = parseSeatsAndSeries(req.body)
    if (extra.error) return res.status(400).json({ error: extra.error })
    Object.assign(updates, extra.value)
  }
  const updated = instituteDb.update(req.institute.id, updates)
  res.status(200).json({ institute: publicInstitute(updated) })
})

app.delete('/api/institutes/:id', requireAuth, requireAdmin, (req, res) => {
  if (!instituteDb.delete(req.params.id)) return res.status(404).json({ error: 'Coaching centre not found.' })
  coachingDb.delete(req.params.id) // its batches, tests, notices and so on
  res.status(200).json({ ok: true })
})

// Every linked student's progress, plus batch totals
app.get('/api/institutes/:id/dashboard', requireAuth, requireInstituteAdmin, (req, res) => {
  try {
    const now = Date.now()
    const allPractice = attemptDb.getAll()
    const mocksByUser = new Map()
    mockAttemptDb.getAll().forEach(a => {
      if (!mocksByUser.has(a.userId)) mocksByUser.set(a.userId, [])
      mocksByUser.get(a.userId).push(a)
    })
    const students = (req.institute.members || []).map(m => {
      const user = refreshPracticeStats(userDb.findById(m.userId))
      if (!user) return null
      const report = studentReport({
        user,
        joinedAt: m.joinedAt,
        practice: allPractice[user.id] || { attempts: {}, days: {}, timeZone: null },
        mocks: mocksByUser.get(user.id) || [],
        streak: user.streak,
        subjectOf: (id) => questionSubjects.get(Number(id)),
        testTitle,
        now
      })
      return { ...report, hasSeat: !!centreSeat(user.id, req.institute) }
    }).filter(Boolean)
    res.status(200).json({
      institute: publicInstitute(req.institute),
      summary: batchSummary(students, now),
      students,
      generatedAt: now
    })
  } catch (err) {
    console.error('Institute dashboard error:', err)
    res.status(500).json({ error: 'Failed to load the dashboard.' })
  }
})

app.delete('/api/institutes/:id/members/:userId', requireAuth, requireInstituteAdmin, (req, res) => {
  if (!instituteDb.removeMember(req.institute.id, req.params.userId)) return res.status(404).json({ error: 'That student is not in this centre.' })
  res.status(200).json({ ok: true })
})

// The signed-in student's own centre
const membershipFor = (userId) => {
  const institute = instituteDb.findByMember(userId)
  if (!institute) return null
  const member = institute.members.find(m => m.userId === userId)
  const seat = centreSeat(userId, institute)
  return {
    id: institute.id, name: institute.name, joinedAt: member.joinedAt,
    series: seat ? seat.seriesIds.map(id => seriesDb.findById(id)?.title).filter(Boolean) : []
  }
}

app.get('/api/me/institute', requireAuth, (req, res) => {
  res.status(200).json({ institute: membershipFor(req.user.id) })
})

// The centre behind a code, shown before the student agrees to join
app.get('/api/me/institute/lookup', requireAuth, postLimiter, (req, res) => {
  const institute = instituteDb.findByCode(req.query.code)
  if (!institute) return res.status(404).json({ error: 'No coaching centre has that code. Please check it with your centre.' })
  const series = (institute.seriesIds || []).map(id => seriesDb.findById(id)?.title).filter(Boolean)
  res.status(200).json({ institute: { name: institute.name, series } })
})

// Joining needs explicit consent; it leaves any other centre (one at a time)
app.post('/api/me/institute', requireAuth, postLimiter, (req, res) => {
  const institute = instituteDb.findByCode(req.body?.code)
  if (!institute) return res.status(404).json({ error: 'No coaching centre has that code. Please check it with your centre.' })
  if (req.body?.consent !== true) return res.status(400).json({ error: 'Please agree to share your progress with the centre.' })
  // A centre that gives students a test series has a fixed number of seats
  const already = (institute.members || []).some(m => m.userId === req.user.id)
  if (!already && (institute.seriesIds || []).length && (institute.members || []).length >= (institute.seats || 0)) {
    return res.status(409).json({ error: 'This centre has no free seats right now. Please ask your centre to add more.' })
  }
  instituteDb.addMember(institute.id, req.user.id)
  res.status(200).json({ institute: membershipFor(req.user.id) })
})

// Leaving stops sharing straight away
app.delete('/api/me/institute', requireAuth, (req, res) => {
  const current = instituteDb.findByMember(req.user.id)
  if (current) instituteDb.removeMember(current.id, req.user.id)
  res.status(200).json({ institute: null })
})

// --- TEST SERIES AND THE ADMIN APP'S API ---
registerSeriesRoutes(app, { mockTests, originalQuestions: publicOriginals, optionalUser, isAdminEmail })
// "Ask AI" doubt solver (Gemini API, free tier); needs GEMINI_API_KEY
registerChatRoutes(app, {
  questions,
  requireAuth,
  limiter: limiter(10 * 60 * 1000, 30, 'You have asked a lot of questions. Please wait a few minutes.', userOrIpKey)
})
registerAdminRoutes(app, { mockTests, refreshPracticeStats, questionSubjects, testTitle, questionById })
// Coaching centres build GATE CS tests, so they get the CS past papers
registerCoachingRoutes(app, { questions: questions.filter(q => (q.branch || 'CS') === 'CS'), testTitle })

// --- STATIC ASSETS & PRODUCTION SERVING ---
// The admin app (admin/, built with `npm run build:admin` into dist-admin) is a
// separate site. Point a second domain at this server and set ADMIN_HOST to it
// (e.g. admin.example.com); requests for that host get the admin app instead.
const adminDistPath = path.join(__dirname, '..', 'dist-admin')
const adminHost = String(process.env.ADMIN_HOST || '').trim().toLowerCase()
if (adminHost && fs.existsSync(adminDistPath)) {
  // Built files have content hashes in their names, so they can be cached for a year
  const adminAssets = express.static(adminDistPath, { maxAge: '1y', immutable: true, index: false })
  const adminStatic = express.static(adminDistPath)
  app.use((req, res, next) => {
    if (req.hostname.toLowerCase() !== adminHost || req.path.startsWith('/api')) return next()
    if (req.path.startsWith('/assets/')) return adminAssets(req, res, () => res.status(404).end())
    adminStatic(req, res, () => res.sendFile(path.join(adminDistPath, 'index.html')))
  })
}

const publicPath = path.join(__dirname, '..', 'public')
app.use(express.static(publicPath))
app.use('/diagrams', express.static(path.join(publicPath, 'diagrams')))

// Unknown API routes get a JSON 404, not the app's HTML
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))

if (NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '..', 'dist')
  if (fs.existsSync(distPath)) {
    // Built files have content hashes in their names, so they can be cached for a year
    app.use('/assets', express.static(path.join(distPath, 'assets'), { maxAge: '1y', immutable: true }))
    app.use(express.static(distPath))
  }

  // React routing fallback
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

// --- ERROR HANDLING MIDDLEWARE ---
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = Number(err.status || err.statusCode) || 500
  if (status >= 500) console.error(err.stack)
  const message = status === 413 ? 'That request is too large.'
    : status === 400 && err.type === 'entity.parse.failed' ? 'Malformed request.'
      : status < 500 ? (err.message || 'Bad request.')
        : 'Something went wrong on the server. Please try again.'
  res.status(status).json({ error: message })
})

// Production refuses to start with settings that would lose data or let anyone
// forge a login, and says loudly which optional features are switched off
function checkProductionConfig() {
  if (NODE_ENV !== 'production') return
  const problems = []
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < MIN_JWT_SECRET_LENGTH) problems.push(`JWT_SECRET must be set to a random string of at least ${MIN_JWT_SECRET_LENGTH} characters`)
  if (!process.env.MONGODB_URI && process.env.ALLOW_FILE_STORAGE !== '1') problems.push('MONGODB_URI must be set (Render wipes the disk on every deploy)')
  if (problems.length) {
    problems.forEach(p => console.error(`[config] ${p}`))
    console.error('[config] Refusing to start. Set these under Environment on Render.')
    process.exit(1)
  }
  const warnings = []
  if (!process.env.TURNSTILE_SITE_KEY || !process.env.TURNSTILE_SECRET_KEY) warnings.push('TURNSTILE_SITE_KEY/TURNSTILE_SECRET_KEY missing: the bot check on sign-up and password reset is OFF')
  if (!canSendEmail()) warnings.push('No email settings (BREVO_API_KEY + MAIL_FROM, or SMTP_USER + SMTP_PASS): sign-up codes and password resets cannot be sent')
  if (!process.env.GOOGLE_CLIENT_ID) warnings.push('GOOGLE_CLIENT_ID missing: Google sign-in is hidden')
  if (!adminEmails().length) warnings.push('ADMIN_EMAILS empty: nobody can manage issue reports or use the admin app')
  warnings.forEach(w => console.error(`[config] WARNING: ${w}`))
}
checkProductionConfig()

// Start serving once the data is loaded (from MongoDB when MONGODB_URI is set).
// If the database can't be reached, stop instead of running on an empty disk.
let server = null
try {
  await initStorage()
} catch (err) {
  console.error('Could not start storage:', err.message)
  process.exit(1)
}
// Accounts made with Google before starter avatars were given their Google
// picture (a letter image when they have no photo). Unless they picked an
// avatar themselves, give them the starter avatar; "Use Google photo" brings it back.
{
  let moved = 0
  for (const u of userDb.getAll()) {
    if (u.avatarSource === 'google') {
      userDb.update(u.id, { avatar: starterAvatar(u.name), avatarSource: 'starter' })
      moved++
    }
  }
  if (moved) console.log(`Gave ${moved} Google account(s) a starter avatar.`)
}
server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running in ${NODE_ENV} mode on port ${PORT}`)
})

// Graceful Shutdown
const gracefulShutdown = () => {
  console.log('Received kill signal, shutting down gracefully...')
  server.close(async () => {
    console.log('Closed remaining connections.')
    await flushStorage()
    process.exit(0)
  })
  setTimeout(async () => {
    console.error('Could not close connections in time, forcefully shutting down')
    // Give queued database writes a last chance before exiting
    await Promise.race([flushStorage(), new Promise(resolve => setTimeout(resolve, 5000))])
    process.exit(1)
  }, 10000)
}

process.on('SIGTERM', gracefulShutdown)
process.on('SIGINT', gracefulShutdown)
