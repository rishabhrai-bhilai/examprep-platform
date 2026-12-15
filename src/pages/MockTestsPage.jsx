import React, { useState, useEffect, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, Clock, Calculator, AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, ArrowLeft, Flag, HelpCircle, Send, Award, RefreshCw, TrendingUp, Target, BarChart2, Zap, AlertTriangle, FileText, Brain, RotateCcw, X, Users, Sparkles, Layers, Search, Filter, Lock } from 'lucide-react'
import { dummyMockTests } from '../utils/dummyData'
import { useOriginalQuestions, revealAnswers, withRevealedAnswer, hasRevealedAnswer, fetchTestAnswers } from '../utils/originalQuestions'
import { useNavigate } from 'react-router-dom'
import { useSeriesStore } from '../store/useSeriesStore'
import { useAuthStore } from '../store/useAuthStore'
import { useAppStore, syncTestRecordsToServer } from '../store/useAppStore'
import confetti from 'canvas-confetti'
import QuestionImage from '../components/QuestionImage'
import QuestionText from '../components/QuestionText'
import AnswerProvenance from '../components/AnswerProvenance'
import QuestionIdBadge from '../components/QuestionIdBadge'
import { getTags } from '../utils/topics'
import { formatAnswer, formatResponse, isAnswerCorrect } from '../utils/answers'
import useReelGestures, { isAtBottom, isAtTop } from '../hooks/useReelGestures'
import { isValidAttempt, MIN_VALID_SECONDS } from '../../shared/testAnalytics.js'
import { isSignedIn, submitMockAttempt, fetchMockComparison } from '../utils/engagementApi'
import GlobalComparison, { LoginToCompare } from '../components/GlobalComparison'
import ResumeTestBanner from '../components/ResumeTestBanner'
import { loadSession, saveSession, clearSession, findMockAttempt, canStartNewTest } from '../utils/testSession'
import { clickableProps } from '../utils/a11y'
import { answerType, hasAnswer, skillBreakdown } from '../utils/testAnswers'
import SubmitConfirmModal from '../components/SubmitConfirmModal'
import { Pause, Info, LayoutGrid } from 'lucide-react'
import QuestionPalette from '../components/test/QuestionPalette'
import QuestionMetaRow from '../components/test/QuestionMetaRow'
import SectionTabs from '../components/test/SectionTabs'
import PauseModal from '../components/test/PauseModal'
import TestInstructions from '../components/test/TestInstructions'
import ReportQuestionSheet from '../components/test/ReportQuestionSheet'
import TestHeaderMenu from '../components/test/TestHeaderMenu'
import MobileActionBar from '../components/test/MobileActionBar'
import { buildSections } from '../components/test/testUtils'
import TestReviewMode from '../components/TestReviewMode'
import ResultSummary from '../components/ResultSummary'
import { reportInsights } from '../../shared/testAnalytics.js'
import SectionSummary from '../components/result/SectionSummary'
import StrengthsWeaknesses from '../components/result/StrengthsWeaknesses'
import CompareBars from '../components/result/CompareBars'
import MarksVsRank from '../components/result/MarksVsRank'
import CrowdAccuracy from '../components/result/CrowdAccuracy'
import { AccuracyInsights, TimeInsights } from '../components/result/InsightCards'

// The list page groups tests by kind (see shared/mockTests.js). Sectional
// categories show the chapter-based papers, or the classic ones (built before
// the chapter-based rebuild) when the user picks "Classic topics"; match gets
// the user's choice as its second argument.
// Categories with many tests per subject list them under subject headings, in
// the order the subjects first appear in the catalogue
const groupTests = (tests, bySubject) => {
  if (!bySubject) return [{ subject: null, tests }]
  const groups = new Map()
  tests.forEach(t => { const k = t.subject || 'Other'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t) })
  return [...groups].map(([subject, list]) => ({ subject, tests: list }))
}

const MOCK_CATEGORIES = [
  {
    id: 'orig-full',
    title: 'Original Full-Length Mocks',
    badge: 'Original • 100 Marks',
    description: 'Fresh unseen questions modeled on official GATE CS pattern. 65 questions, 3 hours.',
    match: t => t.id.startsWith('orig-full-'),
    icon: Sparkles,
    colorClass: 'text-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/20 border-indigo-500/20',
    hoverBorder: 'hover:border-indigo-500/60 dark:hover:border-indigo-500/60',
    tagColor: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    meta: '3 Full Papers • 180 Mins • Comprehensive'
  },
  {
    id: 'orig-balanced',
    title: 'Original Balanced Mocks',
    badge: 'Original • 60/30/10',
    description: 'Fresh questions covering every chapter of the book, 60% easy, 30% medium and 10% hard. 65 questions, 3 hours.',
    match: t => t.id.startsWith('orig-balanced-'),
    icon: Target,
    colorClass: 'text-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500/20',
    hoverBorder: 'hover:border-emerald-500/60 dark:hover:border-emerald-500/60',
    tagColor: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    meta: '10 Full Papers • 180 Mins • Easy to Hard Mix'
  },
  {
    id: 'orig-sec',
    title: 'Original Sectional Mocks',
    badge: 'Original • 45 Mins',
    description: 'Original sectionals: 15 fresh questions per subject in 45 minutes, in sets that keep growing.',
    // Set 1 comes in a classic and a chapter version (one per scheme); the numbered
    // practice sets (…-2, …-3) are shown in both schemes, like topic and quick tests
    match: (t, scheme) => t.id.startsWith('orig-sectional-') && (/-\d+$/.test(t.id) || Boolean(t.classic) === (scheme === 'topics')),
    icon: Layers,
    colorClass: 'text-sky-500 bg-sky-500/10 dark:bg-sky-500/20 border-sky-500/20',
    hoverBorder: 'hover:border-sky-500/60 dark:hover:border-sky-500/60',
    tagColor: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20',
    meta: 'Subject Mocks • 45 Mins • Targeted Practice',
    groupBySubject: true
  },
  {
    id: 'orig-topic',
    title: 'Original Topic Tests',
    badge: 'Original • 25 Mins',
    description: 'One chapter at a time: 10 fresh questions in 25 minutes, with step-by-step solutions and diagrams.',
    match: t => t.id.startsWith('orig-topic-'),
    icon: BookOpen,
    colorClass: 'text-rose-500 bg-rose-500/10 dark:bg-rose-500/20 border-rose-500/20',
    hoverBorder: 'hover:border-rose-500/60 dark:hover:border-rose-500/60',
    tagColor: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20',
    meta: 'Chapter Tests • 25 Mins • Concept Check',
    groupBySubject: true
  },
  {
    id: 'pyq-full',
    title: 'PYQ Full-Length Mocks',
    badge: 'Past Papers • 100 Marks',
    description: 'Complete 3-hour GATE CS simulations compiled from past papers without repetition.',
    match: t => t.id.startsWith('full-'),
    icon: FileText,
    colorClass: 'text-purple-500 bg-purple-500/10 dark:bg-purple-500/20 border-purple-500/20',
    hoverBorder: 'hover:border-purple-500/60 dark:hover:border-purple-500/60',
    tagColor: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20',
    meta: '8 Full Papers • 180 Mins • Real Exam Timing'
  },
  {
    id: 'pyq-sec',
    title: 'PYQ Sectional Mocks',
    badge: 'Past Papers • 45 Mins',
    description: 'PYQ sectionals: past GATE questions picked by subject.',
    match: (t, scheme) => (scheme === 'topics' ? t.id.startsWith('sectional-') : t.id.startsWith('pyq-sectional-')),
    icon: Brain,
    colorClass: 'text-teal-500 bg-teal-500/10 dark:bg-teal-500/20 border-teal-500/20',
    hoverBorder: 'hover:border-teal-500/60 dark:hover:border-teal-500/60',
    tagColor: 'text-teal-600 dark:text-teal-400 bg-teal-500/10 border-teal-500/20',
    meta: '24 Subject Mocks • 45 Mins • Subject-wise'
  },
  {
    id: 'quick',
    title: 'Quick Practice Tests',
    badge: 'Warm-Up • 10-20 Mins',
    description: 'Short timed drills: 10 fresh questions mixing 10 subjects in 20 minutes, plus 3 to 6 question past-paper warm-ups.',
    match: t => t.id.startsWith('test-') || t.id.startsWith('orig-quick-'),
    icon: Zap,
    colorClass: 'text-amber-500 bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/20',
    hoverBorder: 'hover:border-amber-500/60 dark:hover:border-amber-500/60',
    tagColor: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
    meta: '3 Quick Tests • 10-20 Mins • Rapid Drills'
  },
  {
    id: 'history',
    title: 'Test Analytics & History',
    badge: 'Reports & Solutions',
    description: 'Review past mock scorecards, detailed solutions, pacing diagnostics, and ranks.',
    isHistory: true,
    icon: BarChart2,
    colorClass: 'text-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500/20',
    hoverBorder: 'hover:border-emerald-500/60 dark:hover:border-emerald-500/60',
    tagColor: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    meta: 'View Reports & Solutions →'
  }
]


export default function MockTestsPage() {
  const { questions, calculatorOpen, setCalculatorOpen, setIsPracticeActive, recordAttempts } = useAppStore()
  // Tests inside a test series are locked unless the student's coaching centre gives them that series.
  // Original questions come from the server (only those this student may see).
  const navigate = useNavigate()
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const userStreak = useAuthStore(s => s.user?.streak || 0)
  const originals = useSeriesStore(s => s.originals)
  const seriesAccess = useSeriesStore(s => s.access)
  const refreshAccess = useSeriesStore(s => s.refreshAccess)
  useEffect(() => { refreshAccess() }, [isAuthenticated, refreshAccess])
  const lockFor = (testId) => (seriesAccess.locked[testId] && !seriesAccess.unlocked.includes(testId) ? seriesAccess.locked[testId] : null)
  const openAuthPrompt = useAuthStore(s => s.openAuthPrompt)
  // The originals above, with answers and explanations merged in once a test is
  // submitted (the server sends them without; see utils/originalQuestions)
  const originalQuestions = useOriginalQuestions()
  const [view, setView] = useState('list') // 'list' | 'testing' | 'report' | 'history'
  const [selectedCategoryId, setSelectedCategoryId] = useState(null)
  const [categorySearchQuery, setCategorySearchQuery] = useState('')
  const [selectedDifficulty, setSelectedDifficulty] = useState('All')
  const [returnView, setReturnView] = useState('list')
  const [activeTest, setActiveTest] = useState(null)
  
  useEffect(() => {
    setIsPracticeActive(view === 'testing')
    return () => setIsPracticeActive(false)
  }, [view, setIsPracticeActive])
  
  // Testing State variables
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState({}) // { questionId: selectedOptionIndex }
  const [flags, setFlags] = useState({}) // { questionId: boolean }
  const [visited, setVisited] = useState({}) // { questionId: boolean }
  const [timeLeft, setTimeLeft] = useState(0) // seconds
  const [timeSpent, setTimeSpent] = useState({}) // { questionId: seconds }
  const [answerTimes, setAnswerTimes] = useState({}) // { questionId: timeLeftWhenAnswered }
  const [showMobilePalette, setShowMobilePalette] = useState(false)
  const timerRef = useRef(null)
  // Pause stops the clock and hides the questions; the instructions and the
  // in-test report sheet open over the test (the clock keeps running)
  const [paused, setPaused] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  useEffect(() => {
    if (view === 'testing') return
    setPaused(false)
    setShowInstructions(false)
    setReportOpen(false)
    setShowMobilePalette(false)
  }, [view])
  // Escape closes the phone palette drawer
  useEffect(() => {
    if (!showMobilePalette) return
    const onKey = (e) => { if (e.key === 'Escape') setShowMobilePalette(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [showMobilePalette])

  const handleClearResponse = (questionId) => {
    setAnswers(prev => {
      const updated = { ...prev }
      delete updated[questionId]
      return updated
    })
  }
  const activeQuestionIdRef = useRef(null)
  // Submitting waits for the server, which replies with the answers
  const submittingRef = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const [timerKick, setTimerKick] = useState(0) // restarts the clock after a failed submit

  // Report State variables
  const [reportData, setReportData] = useState(null)
  const [activeReportTab, setActiveReportTab] = useState('overview')
  const [reviewOpen, setReviewOpen] = useState(false) // the exam-style review of a finished test
  // The review belongs to the report on screen: leaving the report closes it
  useEffect(() => { if (view !== 'report') setReviewOpen(false) }, [view])
  // Global comparison for the attempt in the report:
  // { status: 'guest' | 'loading' | 'ready' | 'error' | 'uncounted', comparison?, message? }
  const [comparisonState, setComparisonState] = useState({ status: 'loading' })
  const [questionFilter, setQuestionFilter] = useState('all')

  // The account's finished attempts, newest first
  const mockHistoryAttempts = useMemo(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('gate_mock_history') || '[]')
      return Array.isArray(stored) ? stored.filter(Boolean) : []
    } catch {
      return []
    }
  }, [view])

  const handleOpenMockReport = async (attempt, returnTo = 'history') => {
    // Attempts store the paper's question ids; older ones fall back to the paper itself
    const paper = dummyMockTests.find(t => t.id === attempt.testId)
    const testQs = attempt.questions && attempt.questions.length > 0
      ? attempt.questions
      : (paper?.questions || (questions || []).slice(0, attempt.questionsCount || 65))
    // Original questions' answers come from the server, for tests this user submitted
    const needsAnswers = testQs.some((item) => {
      const q = typeof item === 'object' && item !== null ? item : questionById.get(item)
      return q?.original && !hasRevealedAnswer(q.id)
    })
    if (needsAnswers) {
      if (!isSignedIn()) {
        openAuthPrompt('see your mock test analysis', 'Please sign in to see the analysis of your mock tests.')
        return
      }
      try {
        await fetchTestAnswers(attempt.testId)
      } catch (err) {
        window.alert(err.message)
        return
      }
    }
    setReportData(attempt)
    setActiveTest({ id: attempt.testId, title: attempt.testTitle, durationMinutes: paper?.durationMinutes, questions: testQs })
    setAnswers(attempt.answers || {})
    setTimeSpent(attempt.timeSpentMap || {})
    // A counted attempt at a fixed test has a comparison with everyone's first attempts
    if (attempt.counted === false) {
      setComparisonState({ status: 'uncounted' })
    } else if (!isSignedIn()) {
      setComparisonState({ status: 'guest' })
    } else {
      setComparisonState({ status: 'loading' })
      fetchMockComparison(attempt.testId)
        .then(comparison => setComparisonState(comparison ? { status: 'ready', comparison } : { status: 'uncounted' }))
        .catch(err => setComparisonState({ status: 'error', message: err.message }))
    }
    setActiveReportTab('overview')
    setReturnView(returnTo)
    setView('report')
  }

  // Book chapters or classic topics: picks which sectional papers are listed
  // Sectional mocks always use the classic topic sets here, whatever grouping
  // the student picked for practice
  const topicScheme = 'topics'

  // Topics a classic paper covers, most common first ("Trees (3) · Hashing (2)"),
  // shown where chapter-based papers list their chapters
  const topicCoverage = (test) => {
    const counts = {}
    ;(test.questions || []).forEach(id => {
      const q = questionById.get(id)
      const name = q && (q.topicTags?.[0]?.topic || q.topic)
      if (name) counts[name] = (counts[name] || 0) + 1
    })
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }))
  }

  // The test in progress (saved as it goes, so a refresh or crash can resume it)
  const [session, setSession] = useState(loadSession)
  useEffect(() => {
    if (view !== 'testing') setSession(loadSession())
  }, [view])

  // Initialize questions inside a test
  // Papers mix past-paper questions and original ones (served by /api/mock-tests/originals),
  // in the paper's own order
  const questionById = useMemo(() => new Map([...(questions || []), ...originalQuestions].map(q => [q.id, q])), [questions, originalQuestions])
  const testQuestions = activeTest
    ? (Array.isArray(activeTest.questions)
        ? activeTest.questions.map(item => (typeof item === 'object' && item !== null ? item : questionById.get(item))).filter(Boolean)
        : (reportData?.questions || []))
    : []

  const activeQuestion = testQuestions[currentQuestionIndex]

  // Track active question ID for the timer closure
  useEffect(() => {
    if (activeQuestion) {
      activeQuestionIdRef.current = activeQuestion.id
    }
  }, [activeQuestion])

  // Setup countdown timer
  useEffect(() => {
    if (view === 'testing' && timeLeft > 0 && !paused) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current)
            handleSubmitTest() // Auto submit when timer runs out
            return 0
          }
          return prev - 1
        })

        // Track time spent on the active question
        const currentQId = activeQuestionIdRef.current
        if (currentQId) {
          setTimeSpent((prev) => ({
            ...prev,
            [currentQId]: (prev[currentQId] || 0) + 1
          }))
        }
      }, 1000)
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [view, timeLeft, timerKick, paused])

  const enterFullscreen = () => {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.warn("Could not enter fullscreen automatically:", err);
      });
    }
  }

  // Each paper can be taken once: a submitted one opens its analysis, and one
  // in progress resumes instead of starting over
  // Mock tests are for signed-in users: the server records each submission before
  // it reveals the answers, so the key can't be read ahead of a ranked attempt
  const requireSignIn = () => {
    if (isSignedIn()) return true
    openAuthPrompt('take mock tests', 'Please sign in or create a free account to take mock tests. Your score, answers and analysis are saved to your account.')
    return false
  }

  const startTest = (test) => {
    if (!requireSignIn()) return
    const done = findMockAttempt(test.id)
    if (done) return handleOpenMockReport(done, 'list')
    if (lockFor(test.id)) return navigate('/profile#coaching-centre')
    if (!originals) return // questions still loading
    const saved = loadSession()
    if (saved && saved.page === 'mock' && saved.testId === test.id) return resumeTest(saved)
    if (!canStartNewTest(test.id)) return

    setActiveTest(test)
    setAnswers({})
    setFlags({})
    setTimeSpent({})
    setAnswerTimes({})

    // Set all questions to not visited, except first
    const initialVisited = { [test.questions[0]]: true }
    setVisited(initialVisited)

    setCurrentQuestionIndex(0)
    setTimeLeft(test.durationMinutes * 60)
    setPaused(false)
    setView('testing')
    enterFullscreen()
  }

  const resumeTest = (saved = loadSession()) => {
    if (!saved || saved.page !== 'mock' || !originals) return
    if (!requireSignIn()) return
    const paper = dummyMockTests.find(t => t.id === saved.testId)
    setActiveTest({
      ...(paper || { id: saved.testId, title: saved.title }),
      durationMinutes: saved.durationMinutes || paper?.durationMinutes,
      questions: saved.questionIds
    })
    setAnswers(saved.answers || {})
    setFlags(saved.flags || {})
    setVisited(saved.visited || {})
    setTimeSpent(saved.timeSpent || {})
    setAnswerTimes(saved.answerTimes || {})
    setCurrentQuestionIndex(Math.min(saved.currentQuestionIndex || 0, saved.questionIds.length - 1))
    // A test saved with no time left is submitted as soon as it opens
    setTimeLeft(Math.max(1, saved.timeLeft || 0))
    setPaused(false)
    setView('testing')
    enterFullscreen()
  }

  // Save progress on every change while the test is running
  useEffect(() => {
    if (view !== 'testing' || !activeTest) return
    saveSession({
      page: 'mock',
      testId: activeTest.id,
      title: activeTest.title,
      fixed: true,
      questionIds: (activeTest.questions || []).map(item => (typeof item === 'object' && item !== null ? item.id : item)),
      durationMinutes: activeTest.durationMinutes,
      answers, flags, visited, timeLeft, timeSpent, answerTimes, currentQuestionIndex
    })
  }, [view, activeTest, answers, flags, visited, timeLeft, timeSpent, answerTimes, currentQuestionIndex])

  const handleSelectOption = (questionId, optionIndex) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }))
    setAnswerTimes((prev) => ({ ...prev, [questionId]: timeLeft }))
  }

  // Multiple-select questions keep a list of chosen options
  const handleToggleOption = (questionId, optionIndex) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[questionId]) ? prev[questionId] : []
      const next = current.includes(optionIndex) ? current.filter(i => i !== optionIndex) : [...current, optionIndex].sort((a, b) => a - b)
      return { ...prev, [questionId]: next }
    })
    setAnswerTimes((prev) => ({ ...prev, [questionId]: timeLeft }))
  }

  const handleNumericAnswer = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }))
    setAnswerTimes((prev) => ({ ...prev, [questionId]: timeLeft }))
  }

  const [confirmSubmit, setConfirmSubmit] = useState(false)

  const toggleFlag = (questionId) => {
    setFlags((prev) => ({ ...prev, [questionId]: !prev[questionId] }))
  }

  // Save & exit from the pause dialog: the session is saved on every change
  // (see the effect above), so leaving keeps it and the list offers to resume
  const handleSaveAndExit = () => {
    if (activeTest) {
      saveSession({
        page: 'mock',
        testId: activeTest.id,
        title: activeTest.title,
        fixed: true,
        questionIds: (activeTest.questions || []).map(item => (typeof item === 'object' && item !== null ? item.id : item)),
        durationMinutes: activeTest.durationMinutes,
        answers, flags, visited, timeLeft, timeSpent, answerTimes, currentQuestionIndex
      })
    }
    if (timerRef.current) clearInterval(timerRef.current)
    setPaused(false)
    setCalculatorOpen(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    setView('list')
  }

  // Reels navigation states & gestures
  const [direction, setDirection] = useState('next')
  const [cooldown, setCooldown] = useState(false)
  const scrollContainerRef = useRef(null)

  const variants = {
    initial: (dir) => ({
      y: dir === 'next' ? '100%' : '-100%',
      opacity: 0
    }),
    animate: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 220, damping: 24, mass: 0.8 }
    },
    exit: (dir) => ({
      y: dir === 'next' ? '-100%' : '100%',
      opacity: 0,
      transition: { duration: 0.25 }
    })
  }

  const navigateQuestion = (index, forcedDir = null) => {
    if (index >= 0 && index < testQuestions.length) {
      setDirection(forcedDir || (index > currentQuestionIndex ? 'next' : 'prev'))
      const targetQ = testQuestions[index]
      setVisited((prev) => ({ ...prev, [targetQ.id]: true }))
      setCurrentQuestionIndex(index)
    }
  }

  const goToNextQuestion = () => {
    if (currentQuestionIndex < testQuestions.length - 1 && !cooldown) {
      setDirection('next')
      setCooldown(true)
      navigateQuestion(currentQuestionIndex + 1, 'next')
      setTimeout(() => setCooldown(false), 600)
    }
  }

  const goToPrevQuestion = () => {
    if (currentQuestionIndex > 0 && !cooldown) {
      setDirection('prev')
      setCooldown(true)
      navigateQuestion(currentQuestionIndex - 1, 'prev')
      setTimeout(() => setCooldown(false), 600)
    }
  }

  const { onWheel: handleWheel, onTouchStart: handleTouchStart, onTouchEnd: handleTouchEnd } =
    useReelGestures(scrollContainerRef, { onNext: goToNextQuestion, onPrev: goToPrevQuestion, disabled: cooldown })

  // Keyboard navigation
  useEffect(() => {
    if (view !== 'testing' || paused || reportOpen || showInstructions) return

    const handleKeyDown = (e) => {
      if (e.key === 'ArrowDown') {
        const el = scrollContainerRef.current
        if (el && isAtBottom(el)) {
          goToNextQuestion()
        }
      } else if (e.key === 'ArrowUp') {
        const el = scrollContainerRef.current
        if (el && isAtTop(el)) {
          goToPrevQuestion()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentQuestionIndex, cooldown, view, testQuestions, paused, reportOpen, showInstructions])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleTagError = (questionId, tag) => {
    if (!reportData) return

    // Update local state
    const updatedData = {
      ...reportData,
      errorTags: {
        ...(reportData.errorTags || {}),
        [questionId]: tag
      }
    }
    setReportData(updatedData)

    // Update localStorage
    const history = JSON.parse(localStorage.getItem('gate_mock_history') || '[]')
    const updatedHistory = history.map(item => {
      // Find the current run in history
      if (item.testId === reportData.testId && item.score === reportData.score && item.date === reportData.date) {
        return {
          ...item,
          errorTags: {
            ...(item.errorTags || {}),
            [questionId]: tag
          }
        }
      }
      return item
    })
    localStorage.setItem('gate_mock_history', JSON.stringify(updatedHistory))
    syncTestRecordsToServer()
  }

  const handleSubmitTest = async () => {
    if (submittingRef.current || !activeTest) return
    submittingRef.current = true
    if (timerRef.current) clearInterval(timerRef.current)
    setSubmitting(true)

    // The server records the submission first and replies with the answers to the
    // original questions, which the analysis below needs. If that fails nothing is
    // lost: the test stays open and saved, and Submit can be pressed again.
    let serverResult
    try {
      serverResult = await submitMockAttempt(activeTest.id, answers, activeTest.durationMinutes * 60 - timeLeft)
      revealAnswers(serverResult.answers)
    } catch (err) {
      submittingRef.current = false
      setSubmitting(false)
      setTimerKick(k => k + 1)
      window.alert(`Could not submit the test: ${err.message}\n\nYour answers are saved. Check your connection and press Submit again.`)
      return
    }
    submittingRef.current = false
    setSubmitting(false)
    const scoredQuestions = testQuestions.map(withRevealedAnswer)
    clearSession()

    // Auto-exit fullscreen mode
    if (document.fullscreenElement) {
      document.exitFullscreen().catch((err) => {
        console.warn("Could not exit fullscreen mode:", err);
      });
    }

    // Calculate score
    let correct = 0
    let incorrect = 0
    let unanswered = 0
    let totalScore = 0
    let maxPossibleScore = 0

    // Detailed collections
    const subjectStats = {}
    const topicStats = {}
    const difficultyStats = {}
    const timePerQuestionStatus = { correct: 0, incorrect: 0, unanswered: 0 }
    const timeSpentPerQuestionCount = { correct: 0, incorrect: 0, unanswered: 0 }
    let panicZoneErrors = 0
    const totalDuration = activeTest.durationMinutes * 60
    const panicThreshold = totalDuration * 0.15 // final 15% of time

    scoredQuestions.forEach((q) => {
      const selected = answers[q.id]
      const qMarks = q.marks || 1
      const qType = answerType(q)
      const qSubject = q.subject || 'General Aptitude'
      // Primary (first) tag, so each question counts toward one topic
      const qTopic = getTags(q)[0]?.topic || 'General'
      const qDifficulty = q.difficulty || 'Medium'
      const qTimeSpent = timeSpent[q.id] || 0

      maxPossibleScore += qMarks

      // Subject stats initialization
      if (!subjectStats[qSubject]) {
        subjectStats[qSubject] = { totalQs: 0, correctQs: 0, incorrectQs: 0, unansweredQs: 0, marksMax: 0, marksObtained: 0, timeSpent: 0 }
      }
      subjectStats[qSubject].totalQs++
      subjectStats[qSubject].marksMax += qMarks
      subjectStats[qSubject].timeSpent += qTimeSpent

      // Topic stats initialization
      if (!topicStats[qTopic]) {
        topicStats[qTopic] = { subject: qSubject, totalQs: 0, correctQs: 0, incorrectQs: 0, unansweredQs: 0, marksMax: 0, marksObtained: 0, timeSpent: 0 }
      }
      topicStats[qTopic].totalQs++
      topicStats[qTopic].marksMax += qMarks
      topicStats[qTopic].timeSpent += qTimeSpent

      // Difficulty stats initialization
      if (!difficultyStats[qDifficulty]) {
        difficultyStats[qDifficulty] = { totalQs: 0, correctQs: 0, incorrectQs: 0, unansweredQs: 0, marksMax: 0, marksObtained: 0, timeSpent: 0 }
      }
      difficultyStats[qDifficulty].totalQs++
      difficultyStats[qDifficulty].marksMax += qMarks
      difficultyStats[qDifficulty].timeSpent += qTimeSpent

      let status = 'unanswered'
      let gained = 0

      if (!hasAnswer(selected)) {
        unanswered++
        status = 'unanswered'
        timePerQuestionStatus.unanswered += qTimeSpent
        timeSpentPerQuestionCount.unanswered++
      } else if (isAnswerCorrect(q, selected)) {
        correct++
        status = 'correct'
        gained = qMarks
        totalScore += qMarks
        timePerQuestionStatus.correct += qTimeSpent
        timeSpentPerQuestionCount.correct++
      } else {
        incorrect++
        status = 'incorrect'
        // Negative marking: MCQ has negative marking (1/3 of marks), NAT/MSQ do not
        const penalty = qType === 'MCQ' ? qMarks / 3 : 0
        gained = -penalty
        totalScore -= penalty
        timePerQuestionStatus.incorrect += qTimeSpent
        timeSpentPerQuestionCount.incorrect++

        // Panic zone detection: answered in final 15% of duration
        const timeRemaining = answerTimes[q.id] || 0
        if (timeRemaining <= panicThreshold) {
          panicZoneErrors++
        }
      }

      // Update subject
      subjectStats[qSubject].marksObtained += gained
      if (status === 'correct') subjectStats[qSubject].correctQs++
      else if (status === 'incorrect') subjectStats[qSubject].incorrectQs++
      else subjectStats[qSubject].unansweredQs++

      // Update topic
      topicStats[qTopic].marksObtained += gained
      if (status === 'correct') topicStats[qTopic].correctQs++
      else if (status === 'incorrect') topicStats[qTopic].incorrectQs++
      else topicStats[qTopic].unansweredQs++

      // Update difficulty
      difficultyStats[qDifficulty].marksObtained += gained
      if (status === 'correct') difficultyStats[qDifficulty].correctQs++
      else if (status === 'incorrect') difficultyStats[qDifficulty].incorrectQs++
      else difficultyStats[qDifficulty].unansweredQs++
    })

    // Accuracy percentage (based on attempts)
    const totalAttempted = correct + incorrect
    const accuracy = totalAttempted > 0 ? ((correct / totalAttempted) * 100).toFixed(1) : 0
    const attemptRate = ((totalAttempted / scoredQuestions.length) * 100).toFixed(1)
    const timeTaken = totalDuration - timeLeft
    const timeUtilizationRate = ((timeTaken / totalDuration) * 100).toFixed(1)

    // Averages
    const avgTimeCorrect = timeSpentPerQuestionCount.correct > 0 ? Math.round(timePerQuestionStatus.correct / timeSpentPerQuestionCount.correct) : 0
    const avgTimeIncorrect = timeSpentPerQuestionCount.incorrect > 0 ? Math.round(timePerQuestionStatus.incorrect / timeSpentPerQuestionCount.incorrect) : 0
    const avgTimeUnanswered = timeSpentPerQuestionCount.unanswered > 0 ? Math.round(timePerQuestionStatus.unanswered / timeSpentPerQuestionCount.unanswered) : 0

    // GATE Score and Rank Estimations
    // Max marks for full GATE is 100. This mock is smaller. Let's scale score to 100 to estimate GATE score.

    // Under a minute isn't a real attempt: it is kept (the paper is used up and
    // its analysis stays viewable) but doesn't count toward stats or comparison
    // (the server decides: it also refuses to rank a test whose answers were seen)
    const counted = serverResult.alreadyAttempted ? isValidAttempt(timeTaken) : !!serverResult.counted

    // Save to local storage history
    const existingHistory = JSON.parse(localStorage.getItem('gate_mock_history') || '[]')
    const testNum = existingHistory.length + 1
    const attemptNo = existingHistory.filter(h => h.testId === activeTest.id).length + 1

    const data = {
      testId: activeTest.id,
      testTitle: activeTest.title,
      displayName: activeTest.title || `Mock Test ${testNum}`,
      attemptNo,
      counted,
      ...(!counted && serverResult.answersSeen ? { notCountedReason: serverResult.reason } : {}),
      date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
      timestamp: Date.now(),
      questionsCount: scoredQuestions.length,
      correct,
      incorrect,
      unanswered,
      score: Number(totalScore.toFixed(2)),
      maxScore: maxPossibleScore,
      percentage: accuracy,
      attemptRate,
      timeTaken,
      timeTakenFormatted: formatTime(timeTaken),
      timeUtilizationRate,
      avgTimeCorrect,
      avgTimeIncorrect,
      avgTimeUnanswered,
      panicZoneErrors,
      subjectStats,
      topicStats,
      difficultyStats,
      errorTags: {}, // to be populated by student
      timeSpentMap: timeSpent, // save raw time per question
      // so the analysis can be reopened later with every response
      answers,
      questions: scoredQuestions.map(q => q.id),
      // in-test signals: marked-for-review map, the time left when each answer
      // was last changed, and how many questions were marked
      flags,
      answerTimes,
      markedCount: scoredQuestions.filter(q => flags[q.id]).length
    }

    setReportData(data)
    setActiveReportTab('overview')
    setReturnView('list')
    setView('report')

    const updatedHistory = [data, ...existingHistory]
    localStorage.setItem('gate_mock_history', JSON.stringify(updatedHistory))
    syncTestRecordsToServer()

    if (!counted) {
      setComparisonState({ status: 'uncounted' })
      return
    }

    // Every answered past-paper question also counts toward the user's practice
    // record (original mock questions aren't part of the PYQ bank)
    recordAttempts(scoredQuestions
      .filter(q => !q.original)
      .filter(q => {
        const a = answers[q.id]
        return a !== undefined && a !== null && a !== '' && !(Array.isArray(a) && a.length === 0)
      })
      .map(q => ({ questionId: q.id, correct: isAnswerCorrect(q, answers[q.id]), timeSpentSec: timeSpent[q.id] || 0 })))

    // The server scored it too and compared it with other students
    if (isSignedIn()) {
      setComparisonState({ status: 'loading' })
      Promise.resolve(serverResult)
        .then((result) => {
          // Already taken (e.g. on another device): show that attempt's comparison
          if (result.alreadyAttempted && result.comparison) return setComparisonState({ status: 'ready', comparison: result.comparison })
          if (!result.counted) return setComparisonState({ status: 'uncounted' })
          const serverNo = result.attempt.attemptNo
          if (serverNo !== attemptNo) {
            const fixed = { ...data, attemptNo: serverNo }
            setReportData(fixed)
            const history = JSON.parse(localStorage.getItem('gate_mock_history') || '[]')
            localStorage.setItem('gate_mock_history', JSON.stringify(history.map(h => h.timestamp === data.timestamp ? fixed : h)))
            syncTestRecordsToServer()
          }
          setComparisonState({ status: 'ready', comparison: result.comparison })
        })
        .catch(err => setComparisonState({ status: 'error', message: err.message }))
    } else {
      setComparisonState({ status: 'guest' })
    }
    
    // Trigger confetti celebration!
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    })
  }

  // --- RENDERS ---

  // 0. Test History & Reports View
  if (view === 'history') {
    const highestScore = Math.max(...mockHistoryAttempts.map(a => a.score || 0), 0)
    const avgAccuracy = (mockHistoryAttempts.reduce((acc, a) => acc + (a.percentage || 0), 0) / (mockHistoryAttempts.length || 1)).toFixed(1)
    const totalQuestionsSolved = mockHistoryAttempts.reduce((acc, a) => acc + (a.questionsCount || 0), 0)

    return (
      <div className="px-4 sm:px-6 md:px-8 pt-4 pb-12 sm:pb-16 max-w-6xl mx-auto space-y-6 bg-bg-light dark:bg-bg-dark">
        {/* Header with back button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-light dark:border-border-dark">
          <div>
            <button
              onClick={() => { setView('list'); setSelectedCategoryId(null); }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-hover mb-2 cursor-pointer transition-colors"
            >
              <ArrowLeft size={16} />
              <span>Back to Mock Categories</span>
            </button>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                Mock Test Analytics & History
              </h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                {mockHistoryAttempts.length} Attempts Recorded
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
              Review diagnostic scorecards, question-by-question explanations, time utilization, and estimated ranks from your previous mock tests.
            </p>
          </div>
          <button
            onClick={() => { setView('list'); setSelectedCategoryId(null); }}
            className="px-4 py-2 rounded-xl bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto cursor-pointer"
          >
            Take New Mock Test
          </button>
        </div>

        {/* Quick summary KPI metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark text-center shadow-soft">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Total Mocks Attempted</span>
            <span className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-slate-100 mt-1 block">{mockHistoryAttempts.length}</span>
            <span className="text-[11px] text-slate-400 mt-0.5 block">{totalQuestionsSolved} Total Questions</span>
          </div>
          <div className="p-5 rounded-2xl border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark text-center shadow-soft">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Highest Score Achieved</span>
            <span className="text-2xl sm:text-3xl font-black text-emerald-500 mt-1 block">
              {highestScore.toFixed(1)} <span className="text-xs text-slate-400 font-normal">/ 100</span>
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5 block">Top Performance</span>
          </div>
          <div className="p-5 rounded-2xl border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark text-center shadow-soft">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Average Accuracy</span>
            <span className="text-2xl sm:text-3xl font-black text-amber-500 mt-1 block">
              {avgAccuracy}%
            </span>
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold mt-0.5 block">Across all attempts</span>
          </div>
        </div>

        {/* Past Mock Test Attempts Cards */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Attempt History ({mockHistoryAttempts.length})
            </h2>
            <span className="text-xs text-slate-400">Click any attempt to inspect question solutions</span>
          </div>

          {mockHistoryAttempts.map((attempt) => (
            <div
              key={attempt.testId}
              className="p-5 sm:p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft hover:shadow-md hover:border-primary/50 transition-all flex flex-col md:flex-row md:items-center justify-between gap-5 group"
            >
              <div className="space-y-2.5 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                    Mock Exam
                  </span>
                  <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors">
                    {attempt.testTitle}
                  </h3>
                  <span className="text-xs text-slate-400">
                    • {attempt.date}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                  <span>Duration: <strong className="text-slate-700 dark:text-slate-300">{attempt.timeTakenFormatted}</strong></span>
                  <span>Questions: <strong className="text-slate-700 dark:text-slate-300">{attempt.questionsCount}</strong></span>
                  <span>Accuracy: <strong className="text-emerald-500 font-bold">{attempt.percentage}%</strong></span>
                  <span>Score: <strong className="text-amber-500 font-bold">{attempt.score} / {attempt.maxScore}</strong></span>
                </div>

                {/* Outcome mini-bar */}
                <div className="flex items-center gap-2 pt-1 text-xs">
                  <div className="flex h-2 w-48 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                    <div className="bg-emerald-500" style={{ width: `${(attempt.correct / attempt.questionsCount) * 100}%` }} />
                    <div className="bg-rose-500" style={{ width: `${(attempt.incorrect / attempt.questionsCount) * 100}%` }} />
                    <div className="bg-slate-400" style={{ width: `${(attempt.unanswered / attempt.questionsCount) * 100}%` }} />
                  </div>
                  <span className="text-[11px] text-slate-500">
                    <strong className="text-emerald-500">{attempt.correct}</strong> Correct · <strong className="text-rose-500">{attempt.incorrect}</strong> Incorrect · <strong className="text-slate-400">{attempt.unanswered}</strong> Skipped
                  </span>
                </div>
              </div>

              {/* Score & Action Button */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-border-light/60 dark:border-border-dark/60">
                <div className="text-left sm:text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Marks Obtained</span>
                  <span className="text-2xl font-black text-slate-900 dark:text-slate-100">
                    {attempt.score.toFixed(1)} <span className="text-xs font-normal text-slate-400">/ {attempt.maxScore}</span>
                  </span>
                </div>

                <button
                  onClick={() => handleOpenMockReport(attempt)}
                  className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <span>View Detailed Report</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // 1. Tests Selection List View
  if (view === 'list') {
    // If no category is selected, show Category Hub
    if (!selectedCategoryId) {
      return (
        <div className="px-4 sm:px-6 md:px-8 pt-3 sm:pt-4 pb-12 sm:pb-16 max-w-6xl mx-auto space-y-3.5 sm:space-y-4 bg-bg-light dark:bg-bg-dark">
          <ResumeTestBanner session={session} page="mock" onResume={() => resumeTest()} />
          {/* Hub Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 border-b border-border-light/60 dark:border-border-dark/60 pb-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-primary/10 text-primary border border-primary/20">
                  Exam Simulation Hub
                </span>
                <span className="text-[11px] sm:text-xs text-slate-400 font-medium">
                  • 50+ Full-Length & Sectional Papers
                </span>
              </div>
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
                Mock Tests
              </h1>
              <p className="text-xs sm:text-[13px] text-slate-500 max-w-2xl mt-0.5 leading-normal">
                Evaluate your exam readiness with timed mock tests under authentic GATE conditions.
              </p>
            </div>
          </div>

          {/* 6 Category Boxes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 lg:gap-4">
            {MOCK_CATEGORIES.map((cat) => {
              const Icon = cat.icon
              const testCount = cat.isHistory 
                ? mockHistoryAttempts.length 
                : dummyMockTests.filter(t => !t.retired && cat.match(t, topicScheme)).length

              return (
                <div {...clickableProps}
                  key={cat.id}
                  onClick={() => {
                    if (cat.isHistory) {
                      setView('history')
                    } else {
                      setSelectedCategoryId(cat.id)
                      setCategorySearchQuery('')
                      setSelectedDifficulty('All')
                    }
                  }}
                  className={`p-4 sm:p-4.5 rounded-2xl border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft ${cat.hoverBorder} hover:shadow-md cursor-pointer transition-all flex flex-col justify-between group active:scale-[0.99]`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${cat.colorClass}`}>
                        <Icon size={20} />
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cat.tagColor}`}>
                        {cat.badge}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors tracking-tight">
                          {cat.title}
                        </h3>
                        <ChevronRight size={15} className="text-slate-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                        {cat.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2.5 mt-2.5 border-t border-border-light/60 dark:border-border-dark/60 flex items-center justify-between text-[11px] text-slate-400 font-medium">
                    <span>{cat.isHistory ? `${testCount} attempts logged` : `${testCount} papers available`}</span>
                    <span className="text-primary font-bold group-hover:underline flex items-center gap-0.5">Explore <ChevronRight size={13} /></span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    // Otherwise, show Selected Category Papers List View
    const selectedCategory = MOCK_CATEGORIES.find(c => c.id === selectedCategoryId) || MOCK_CATEGORIES[0]
    const categoryTests = dummyMockTests.filter(t => !t.retired && selectedCategory.match(t, topicScheme))
    
    // Filter tests by search query & difficulty
    const filteredTests = categoryTests.filter(t => {
      const matchesSearch = !categorySearchQuery || 
        t.title.toLowerCase().includes(categorySearchQuery.toLowerCase()) ||
        (t.subject && t.subject.toLowerCase().includes(categorySearchQuery.toLowerCase()))
      const matchesDiff = selectedDifficulty === 'All' || t.difficulty.toLowerCase() === selectedDifficulty.toLowerCase()
      return matchesSearch && matchesDiff
    })

    return (
      <div className="px-4 sm:px-6 md:px-8 pt-4 pb-12 sm:pb-16 max-w-6xl mx-auto space-y-6 bg-bg-light dark:bg-bg-dark">
        <ResumeTestBanner session={session} page="mock" onResume={() => resumeTest()} />
        {/* Category Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border-light dark:border-border-dark">
          <div className="space-y-1">
            <button
              onClick={() => setSelectedCategoryId(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-hover mb-2 cursor-pointer transition-colors"
            >
              <ArrowLeft size={16} />
              <span>Back to Mock Categories</span>
            </button>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                {selectedCategory.title}
              </h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                {categoryTests.length} Papers Available
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 max-w-2xl leading-relaxed">
              {selectedCategory.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <button
            onClick={() => setSelectedCategoryId(null)}
            className="px-4 py-2 rounded-xl bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto cursor-pointer"
          >
            All Categories
          </button>
          </div>
        </div>

        {/* Search & Difficulty Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              value={categorySearchQuery}
              onChange={(e) => setCategorySearchQuery(e.target.value)}
              placeholder="Search paper by name, subject..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {categorySearchQuery && (
              <button
                onClick={() => setCategorySearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Difficulty Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-border-light dark:border-border-dark overflow-x-auto">
            {['All', 'Easy', 'Medium', 'Hard'].map((diff) => (
              <button
                key={diff}
                onClick={() => setSelectedDifficulty(diff)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  selectedDifficulty === diff
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {/* Test Cards Grid */}
        {filteredTests.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border-light dark:border-border-dark bg-card-light/50 dark:bg-card-dark/50 space-y-2">
            <AlertCircle className="mx-auto text-slate-400" size={32} />
            <h3 className="font-bold text-sm text-slate-700 dark:text-slate-300">No mock papers match your filter</h3>
            <p className="text-xs text-slate-400">Try adjusting your search query or difficulty filter.</p>
            <button
              onClick={() => { setCategorySearchQuery(''); setSelectedDifficulty('All'); }}
              className="px-3.5 py-1.5 text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-8">
          {groupTests(filteredTests, selectedCategory.groupBySubject).map(group => (
          <section key={group.subject || 'all'} className="space-y-3">
            {group.subject && (
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-200">
                {group.subject}
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">{group.tests.length}</span>
              </h2>
            )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {group.tests.map((test) => (
              <div
                key={test.id}
                className="p-5 flex flex-col justify-between rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft hover:shadow-md hover:border-primary/40 dark:hover:border-primary/40 transition-all space-y-4 group"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary px-2 py-0.5 bg-primary/10 rounded-md">
                      {test.subject}
                    </span>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                      selectedCategory.id.startsWith('orig')
                        ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                        : 'text-slate-500 bg-slate-500/10'
                    }`}>
                      {selectedCategory.badge.split(' • ')[0]}
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors leading-snug">
                    {test.title}
                  </h3>

                  <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                    <span className="flex items-center gap-1.5">
                      <HelpCircle size={14} className="text-slate-400" />
                      <span>{test.totalQuestions} Questions</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock size={14} className="text-slate-400" />
                      <span>{test.durationMinutes} Minutes</span>
                    </span>
                  </div>

                  {(() => {
                    const coverage = test.chapters || (test.classic ? topicCoverage(test) : null)
                    return coverage && coverage.length > 0 && (
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed" title={coverage.map(c => `${c.name}: ${c.count}`).join('\n')}>
                        {coverage.map(c => `${c.name.split(' (')[0]} (${c.count})`).join(' · ')}
                      </p>
                    )
                  })()}
                </div>

                <div className="flex justify-between items-center pt-3.5 border-t border-border-light/60 dark:border-border-dark/60">
                  <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                    Difficulty: <strong className="text-slate-700 dark:text-slate-300">{test.difficulty}</strong>
                  </span>

                  {(() => {
                    const inProgress = session?.page === 'mock' && session.testId === test.id
                    const done = !inProgress && findMockAttempt(test.id)
                    if (!done && lockFor(test.id)) {
                      return (
                        <button
                          onClick={() => startTest(test)}
                          title="Part of a coaching-centre test series. Join your centre in Profile to unlock it."
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-btn transition-all active:scale-95 cursor-pointer text-slate-700 dark:text-slate-200 border border-border-light dark:border-border-dark hover:border-primary hover:text-primary"
                        >
                          <Lock size={13} /> Coaching only
                        </button>
                      )
                    }
                    return (
                      <button
                        onClick={() => startTest(test)}
                        aria-label={`${inProgress ? "Resume" : done ? "View analysis of" : "Attempt"} ${test.title}`}
                        title={done ? 'Each test can be taken once. Opens your analysis.' : undefined}
                        className={`px-4 py-2 text-xs font-bold rounded-btn transition-all active:scale-95 shadow-sm cursor-pointer ${
                          inProgress
                            ? 'text-white bg-amber-600 hover:bg-amber-700'
                            : done
                              ? 'text-primary bg-primary/10 hover:bg-primary/20 border border-primary/30'
                              : 'text-white bg-primary hover:bg-primary-hover'
                        }`}
                      >
                        {inProgress ? 'Resume Test' : done ? 'View Analysis' : 'Attempt Test'}
                      </button>
                    )
                  })()}
                </div>
              </div>
            ))}
          </div>
          </section>
          ))}
          </div>
        )}
      </div>
    )
  }

  // 2. Fullscreen Timed Testing View
  if (view === 'testing') {
    const sections = buildSections(testQuestions)
    const answeredCount = testQuestions.filter(q => hasAnswer(answers[q.id])).length
    const markedCount = testQuestions.filter(q => flags[q.id]).length
    const isLastQuestion = currentQuestionIndex === testQuestions.length - 1
    const jumpTo = (idx) => { navigateQuestion(idx); setShowMobilePalette(false) }
    // Mark & Next: mark the question for review, then move on
    const markAndNext = () => {
      if (!activeQuestion) return
      setFlags(prev => ({ ...prev, [activeQuestion.id]: true }))
      goToNextQuestion()
    }
    const openInstructions = () => setShowInstructions(true)

    return (
      <div className="fixed inset-0 z-50 bg-bg-light dark:bg-bg-dark text-slate-800 dark:text-slate-100 flex flex-col">
        {/* Header */}
        <header className="h-14 md:h-16 px-3 md:px-6 border-b border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark flex items-center justify-between gap-2 shadow-sm shrink-0">
          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-sm md:text-base text-text-primary-light dark:text-text-primary-dark truncate md:max-w-md">
              {activeTest.title}
            </h2>
            <p className="text-[10px] text-slate-400 truncate">Section: {activeQuestion?.subject}</p>
          </div>

          <div className="flex items-center gap-1 md:gap-3 shrink-0">
            {/* Scientific Calculator Toggle Button (desktop; on phones it is in the ⋮ menu) */}
            <button
              onClick={() => setCalculatorOpen(!calculatorOpen)}
              className={`hidden md:inline-flex p-2 rounded-btn transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 ${
                calculatorOpen ? 'text-primary bg-indigo-50 dark:bg-indigo-950/40' : 'text-slate-600 dark:text-slate-400'
              }`}
              title="Scientific Calculator"
              aria-label="Scientific calculator"
              aria-pressed={calculatorOpen}
            >
              <Calculator size={18} />
            </button>
            <button
              onClick={openInstructions}
              className="hidden md:inline-flex p-2 rounded-btn text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Instructions"
              aria-label="View instructions"
            >
              <Info size={18} />
            </button>

            {/* Timer display */}
            <div role="timer" aria-label={`Time left ${formatTime(timeLeft)}`} className={`flex items-center gap-1.5 md:gap-2 px-2 md:px-3 py-1.5 rounded-btn border font-mono text-xs md:text-sm font-bold ${timeLeft <= 600 ? "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400" : "bg-slate-500/10 border-slate-500/20 text-slate-700 dark:text-slate-200"}`}>
              <Clock size={15} />
              <span>{formatTime(timeLeft)}</span>
            </div>

            <button
              onClick={() => setPaused(true)}
              disabled={submitting || paused}
              className="p-2 rounded-btn text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
              title="Pause test"
              aria-label="Pause test"
            >
              <Pause size={18} />
            </button>

            {/* Phones: palette and the ⋮ menu */}
            <button
              onClick={() => setShowMobilePalette(true)}
              disabled={paused}
              className="md:hidden p-2 rounded-btn text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              aria-label="Question palette"
              title="Question palette"
            >
              <LayoutGrid size={18} />
            </button>
            <TestHeaderMenu
              className="md:hidden"
              items={[
                { label: calculatorOpen ? 'Hide calculator' : 'Calculator', icon: Calculator, onClick: () => setCalculatorOpen(!calculatorOpen), active: calculatorOpen },
                { label: 'View instructions', icon: Info, onClick: openInstructions }
              ]}
            />

            <button
              onClick={() => setConfirmSubmit(true)}
              disabled={submitting}
              className="px-3 md:px-4 py-2 bg-success text-white text-xs font-bold rounded-btn hover:bg-success/90 flex items-center gap-1.5 shadow-sm transition-all active:scale-95 disabled:opacity-60 disabled:cursor-wait"
            >
              <Send size={12} />
              <span className="hidden sm:inline">{submitting ? 'Submitting…' : 'Submit Test'}</span>
              <span className="sm:hidden">{submitting ? '…' : 'Submit'}</span>
            </button>
            <SubmitConfirmModal
              open={confirmSubmit}
              total={testQuestions.length}
              answered={answeredCount}
              flagged={markedCount}
              timeLeft={timeLeft}
              oneAttempt
              onCancel={() => setConfirmSubmit(false)}
              onConfirm={() => { setConfirmSubmit(false); handleSubmitTest() }}
            />
          </div>
        </header>

        {/* Section tabs (only when the paper has General Aptitude and technical questions) */}
        <SectionTabs sections={sections} questions={testQuestions} answers={answers} currentIndex={currentQuestionIndex} onJump={(idx) => navigateQuestion(idx)} />

        {/* Content Pane */}
        <div className="flex-1 flex min-h-0 relative flex-col md:flex-row">
          
          {/* Main Question Area (Left/Center) */}
          <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-4 md:p-8 relative overflow-hidden">
            
            {/* Questions Sliding Container (Reel effect) */}
            <div className="flex-1 relative rounded-card overflow-hidden">
              {paused ? (
                <div className="absolute inset-0 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-card shadow-soft flex flex-col items-center justify-center gap-2 p-6 text-center">
                  <Pause size={28} className="text-primary" />
                  <p className="font-bold text-slate-800 dark:text-slate-100">Test paused</p>
                  <p className="text-xs text-slate-500">The questions are hidden while the clock is stopped.</p>
                </div>
              ) : (
              <AnimatePresence initial={false} custom={direction} mode="wait">
                <motion.div
                  key={activeQuestion?.id}
                  custom={direction}
                  variants={variants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="absolute inset-0 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-card shadow-soft flex flex-col"
                >
                  <div
                    ref={scrollContainerRef}
                    onWheel={handleWheel}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                    className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 md:p-8 space-y-4 custom-scrollbar"
                  >
                    {/* Question meta: number, time on it, marks, report, mark for review */}
                    <QuestionMetaRow
                      question={activeQuestion}
                      number={currentQuestionIndex + 1}
                      total={testQuestions.length}
                      seconds={timeSpent[activeQuestion?.id] || 0}
                      flagged={!!flags[activeQuestion?.id]}
                      onToggleFlag={() => toggleFlag(activeQuestion?.id)}
                      onReport={() => setReportOpen(true)}
                    />
                    
                    {/* Question Text */}
                    <div className="text-sm md:text-base font-medium text-text-primary-light dark:text-text-primary-dark leading-relaxed">
                      <QuestionText text={activeQuestion?.question} />
                    </div>

                    {/* Question Diagram / Image (if present) */}
                    <QuestionImage 
                      src={activeQuestion?.imageUrl || activeQuestion?.diagramUrl || activeQuestion?.image} 
                      alt={activeQuestion?.imageAlt || 'Question Diagram'} 
                    />

                    {/* Numerical answer (NAT) */}
                    {answerType(activeQuestion) === 'NAT' && (
                      <div className="space-y-3 pt-4">
                        <label htmlFor={`nat-${activeQuestion?.id}`} className="text-xs font-bold text-slate-500 block uppercase tracking-wide">Enter numerical answer</label>
                        <input
                          id={`nat-${activeQuestion?.id}`}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="Type a number (e.g. 5 or 2.33)"
                          value={answers[activeQuestion?.id] ?? ''}
                          onChange={(e) => handleNumericAnswer(activeQuestion.id, e.target.value)}
                          className="w-full h-12 px-4 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-input focus:outline-none focus:border-primary text-slate-800 dark:text-slate-100"
                        />
                      </div>
                    )}

                    {/* Options: one choice for MCQ, any number for MSQ */}
                    {answerType(activeQuestion) !== 'NAT' && (
                    <div className="space-y-2.5 pt-4" role={answerType(activeQuestion) === 'MSQ' ? 'group' : 'radiogroup'} aria-label={answerType(activeQuestion) === 'MSQ' ? 'Select all that apply' : 'Choose one option'}>
                      {answerType(activeQuestion) === 'MSQ' && (
                        <p className="text-[11px] font-semibold text-slate-500">Select all correct options</p>
                      )}
                      {(activeQuestion?.options || []).map((option, idx) => {
                        const isMulti = answerType(activeQuestion) === 'MSQ'
                        const isSelected = isMulti
                          ? (Array.isArray(answers[activeQuestion.id]) && answers[activeQuestion.id].includes(idx))
                          : answers[activeQuestion.id] === idx
                        return (
                          <button
                            key={idx}
                            role={isMulti ? 'checkbox' : 'radio'}
                            aria-checked={isSelected}
                            onClick={() => (isMulti ? handleToggleOption : handleSelectOption)(activeQuestion.id, idx)}
                            className={`w-full p-4 text-left text-sm rounded-btn border transition-all flex items-start gap-3 ${
                              isSelected
                                ? 'border-primary bg-indigo-50/50 dark:bg-indigo-950/20 text-primary font-medium'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-900'
                            }`}
                          >
                            <span className={`h-5 w-5 ${isMulti ? 'rounded' : 'rounded-full'} border flex items-center justify-center shrink-0 text-xs font-bold ${
                              isSelected ? 'border-primary bg-primary text-white' : 'border-slate-300 dark:border-slate-700 text-slate-500'
                            }`}>
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span className="flex-1 min-w-0 break-words">
                              <QuestionText text={option} inline />
                            </span>
                          </button>
                        )
                      })}
                    </div>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
              )}
            </div>

            {/* Bottom Actions Row (desktop): Previous / Next, Clear Response, Mark & Next */}
            <div className="hidden md:flex justify-between items-center mt-4 shrink-0 w-full">
              <div className="flex gap-2">
                <button
                  onClick={goToPrevQuestion}
                  disabled={currentQuestionIndex === 0 || paused}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 bg-card-light dark:bg-card-dark text-slate-700 dark:text-slate-300 rounded-btn text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-40 transition-colors"
                >
                  Previous
                </button>
                <button
                  onClick={goToNextQuestion}
                  disabled={isLastQuestion || paused}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 bg-card-light dark:bg-card-dark text-slate-700 dark:text-slate-300 rounded-btn text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-40 transition-colors"
                >
                  Next
                </button>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  onClick={() => handleClearResponse(activeQuestion.id)}
                  disabled={paused || !hasAnswer(answers[activeQuestion?.id])}
                  className="flex disabled:opacity-40 disabled:pointer-events-none px-3 py-2 rounded-btn text-xs font-semibold border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors items-center gap-1.5"
                >
                  <RotateCcw size={14} />
                  <span>Clear Response</span>
                </button>
                <button
                  onClick={markAndNext}
                  disabled={paused}
                  className="px-4 py-2 rounded-btn text-xs font-semibold border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 flex items-center gap-1.5 transition-colors disabled:opacity-40"
                >
                  <Flag size={14} />
                  <span>{isLastQuestion ? 'Mark for review' : 'Mark & Next'}</span>
                </button>
              </div>
            </div>

            {/* Bottom Actions Row (phones): Mark & Next, Clear, Save & Next */}
            {!paused && (
              <MobileActionBar
                onPrev={goToPrevQuestion}
                canPrev={currentQuestionIndex > 0}
                onMarkNext={markAndNext}
                onClear={() => handleClearResponse(activeQuestion.id)}
                canClear={hasAnswer(answers[activeQuestion?.id])}
                onSaveNext={goToNextQuestion}
                onReview={() => setShowMobilePalette(true)}
                isLast={isLastQuestion}
              />
            )}

          </div>

          {/* Right Panel: Question palette (Desktop Only) */}
          <div className="hidden md:flex w-72 border-l border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark p-4 flex-col min-h-0 h-full overflow-hidden">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-3 shrink-0">Question palette</h3>
            <div className="flex-1 min-h-0">
              {paused ? (
                <p className="text-xs text-slate-500">Paused.</p>
              ) : (
                <QuestionPalette
                  questions={testQuestions}
                  sections={sections}
                  answers={answers}
                  flags={flags}
                  visited={visited}
                  currentIndex={currentQuestionIndex}
                  onJump={(idx) => navigateQuestion(idx)}
                  onShowInstructions={openInstructions}
                />
              )}
            </div>
          </div>

          {/* Mobile Question Palette Drawer */}
          {showMobilePalette && !paused && (
            <div
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex justify-center items-end md:hidden"
              onMouseDown={(e) => { if (e.target === e.currentTarget) setShowMobilePalette(false) }}
            >
              <div role="dialog" aria-modal="true" aria-labelledby="mobile-palette-title" className="w-full max-w-lg h-[80vh] bg-card-light dark:bg-card-dark p-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col overflow-hidden border-t border-border-light dark:border-border-dark shadow-2xl rounded-t-2xl">
                <div className="flex justify-between items-center pb-3 border-b border-border-light dark:border-border-dark mb-3 shrink-0">
                  <h3 id="mobile-palette-title" className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-200">Question palette</h3>
                  <button
                    onClick={() => setShowMobilePalette(false)}
                    className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    aria-label="Close palette"
                    autoFocus
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="flex-1 min-h-0">
                  <QuestionPalette
                    questions={testQuestions}
                    sections={sections}
                    answers={answers}
                    flags={flags}
                    visited={visited}
                    currentIndex={currentQuestionIndex}
                    onJump={jumpTo}
                    onShowInstructions={openInstructions}
                    columns={6}
                  />
                </div>
              </div>
            </div>
          )}

        </div>

        <PauseModal
          open={paused}
          timeLeft={timeLeft}
          attempted={answeredCount}
          unattempted={testQuestions.length - answeredCount}
          marked={markedCount}
          onResume={() => setPaused(false)}
          onExit={handleSaveAndExit}
        />
        <TestInstructions
          open={showInstructions}
          onClose={() => setShowInstructions(false)}
          title={activeTest.title}
          durationMinutes={activeTest.durationMinutes}
          questions={testQuestions}
          oneAttempt
        />
        <ReportQuestionSheet
          open={reportOpen}
          question={activeQuestion}
          number={currentQuestionIndex + 1}
          testTitle={activeTest.title}
          onClose={() => setReportOpen(false)}
        />
      </div>
    )
  }

  // 3. Post-Test Report View
  if (view === 'report') {
    const history = JSON.parse(localStorage.getItem('gate_mock_history') || '[]')
    const lastMocks = [...history].slice(0, 8).reverse() // Chronological order, max 8

    // Parse Error tags to render mistake distribution
    const errorDistribution = {
      conceptual: 0,
      calculation: 0,
      time: 0,
      reading: 0,
      guess: 0
    }
    
    // Sum tags from reportData
    if (reportData.errorTags) {
      Object.values(reportData.errorTags).forEach(tag => {
        if (errorDistribution[tag] !== undefined) {
          errorDistribution[tag]++
        }
      })
    }
    const totalTaggedErrors = Object.values(errorDistribution).reduce((a, b) => a + b, 0)

    // Calculate pacing metrics
    const pacers = { quickCorrect: 0, slowCorrect: 0, quickIncorrect: 0, slowIncorrect: 0 }
    testQuestions.forEach(q => {
      const selected = answers[q.id]
      const qTimeSpent = (reportData.timeSpentMap?.[q.id]) || 0
      const isCorrect = isAnswerCorrect(q, selected)
      const isIncorrect = selected !== undefined && selected !== null && !isCorrect

      if (isCorrect) {
        if (qTimeSpent < 60) pacers.quickCorrect++
        else pacers.slowCorrect++
      } else if (isIncorrect) {
        if (qTimeSpent < 45) pacers.quickIncorrect++
        else pacers.slowIncorrect++
      }
    })

    // Calculate Weak Topics sorted by marks lost potential
    const sortedTopics = Object.entries(reportData.topicStats)
      .map(([topicName, stats]) => {
        const lost = stats.marksMax - stats.marksObtained
        return { topicName, lost, ...stats }
      })
      .sort((a, b) => b.lost - a.lost)

    // AI Revision recommendations based on low accuracy subjects
    const answeredCount = (reportData.correct || 0) + (reportData.incorrect || 0)
    const weakSubjects = Object.entries(reportData.subjectStats)
      .map(([subName, stats]) => {
        const accuracy = stats.totalQs - stats.unansweredQs > 0
          ? (stats.correctQs / (stats.totalQs - stats.unansweredQs)) * 100
          : 0
        return { subName, accuracy, ...stats }
      })
      .filter(s => s.totalQs - s.unansweredQs > 0 && s.accuracy < 70)
      .sort((a, b) => a.accuracy - b.accuracy)

    // Print Handler
    const handlePrint = () => {
      window.print()
    }

    // Per-test analysis (shared/testAnalytics.js reportInsights) and the
    // comparison with other students, when the server has one
    const reviewQuestions = testQuestions.map(withRevealedAnswer)
    const insights = reportInsights({
      questions: reviewQuestions,
      answers: reportData.answers || answers,
      timeSpent: reportData.timeSpentMap || timeSpent,
      durationSec: (Number(activeTest?.durationMinutes) || 0) * 60,
      timeTaken: reportData.timeTaken,
      flags: reportData.flags && typeof reportData.flags === 'object' ? reportData.flags : null
    })
    const comparison = comparisonState.status === 'ready' ? comparisonState.comparison : null
    const crowd = comparison?.questionStats || null
    const hasPeers = !!(comparison?.you && comparison.participants > 1)
    // Opens the exam-style review at a question (reviewOpen holds { start })
    const openReviewAt = (idx) => setReviewOpen({ start: idx })

    return (
      <div className="p-4 md:p-8 pb-16 md:pb-20 max-w-6xl mx-auto space-y-8 bg-bg-light dark:bg-bg-dark print:bg-white print:p-0 print:text-black">
        {reviewOpen && (
          <TestReviewMode
            title={activeTest.title}
            questions={reviewQuestions}
            answers={reportData.answers || answers}
            timeSpent={reportData.timeSpentMap || timeSpent}
            crowd={crowd}
            startIndex={reviewOpen?.start || 0}
            onClose={() => setReviewOpen(false)}
          />
        )}
        {/* Print Only Title */}
        <div className="hidden print:block text-center space-y-2 pb-6 border-b border-slate-200">
          <h1 className="text-2xl font-bold">GATE CSE Mock Test Report</h1>
          <p className="text-sm text-slate-500">Test: {activeTest.title} | Taken on: {reportData.date}</p>
          <p className="text-xs font-semibold">Raw Score: {reportData.score} / {reportData.maxScore} | Accuracy: {reportData.percentage}%</p>
        </div>

        {/* Top Header Row (no-print) */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border-light dark:border-border-dark pb-4 no-print">
          <div>
            <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
              <Award size={14} />
              <span>Performance Dashboard</span>
            </div>
            <h1 className="text-2xl font-extrabold text-text-primary-light dark:text-text-primary-dark mt-1">
              {activeTest.title} Analysis
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Attempted on: {reportData.date}
              {reportData.attemptNo && reportData.counted !== false && <span className="ml-2 font-bold text-primary">{" "}· Attempt #{reportData.attemptNo}</span>}
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setReviewOpen(true)}
              className="flex-1 sm:flex-initial px-4 py-2 border border-primary/40 bg-primary/10 text-primary rounded-btn text-xs font-bold hover:bg-primary/15 transition-colors flex items-center justify-center gap-1.5 active:scale-95"
            >
              <BookOpen size={14} />
              <span>Review Test</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex-1 sm:flex-initial px-4 py-2 border border-slate-200 dark:border-slate-800 bg-card-light dark:bg-card-dark text-slate-700 dark:text-slate-300 rounded-btn text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors flex items-center justify-center gap-1.5 active:scale-95"
            >
              <FileText size={14} />
              <span>Export PDF Report</span>
            </button>

            <button
              onClick={() => setView(returnView || 'list')}
              className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-btn hover:bg-primary-hover shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1.5"
            >
              <RefreshCw size={14} />
              <span>Done Reviewing</span>
            </button>
          </div>
        </div>

        {reportData.counted === false && (
          <div className="p-3 rounded-btn border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2 no-print">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>{reportData.notCountedReason
              ? `${reportData.notCountedReason} Each test can be taken once, so this analysis is what the test will show from now on.`
              : `You finished in under ${MIN_VALID_SECONDS} seconds, so this attempt doesn't count toward your analytics or rank. Each test can be taken once, so this analysis is what the test will show from now on.`}</span>
          </div>
        )}
        {reportData.counted !== false && reportData.attemptNo > 1 && (
          <p className="text-[11px] text-slate-500 no-print">
            This is attempt #{reportData.attemptNo} of this test. It's in your history, but only your first attempt counts for rank and percentile.
          </p>
        )}

        {/* Tab Controls (no-print) */}
        <div className="flex overflow-x-auto border-b border-border-light dark:border-border-dark no-print scrollbar-none gap-2">
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'subjects', label: 'Subjects & Topics', icon: Target },
            { id: 'time', label: 'Time Management', icon: Clock },
            { id: 'compare', label: 'Global Comparison', icon: Users },
            { id: 'questions', label: 'Solutions Review', icon: BookOpen }
          ].map(tab => {
            const Icon = tab.icon
            const isActive = activeReportTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveReportTab(tab.id)}
                className={`px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                  isActive
                    ? 'border-primary text-primary'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* --- TAB 1: OVERVIEW PANEL --- */}
        {(activeReportTab === 'overview' || window.matchMedia('print').matches) && (
          <div className="space-y-6">
            
            <ResultSummary report={reportData} comparisonState={comparisonState} durationMinutes={activeTest?.durationMinutes} />
            {/* Reopen the test question by question, as it was taken */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-primary/25 bg-primary/5 no-print">
              <div>
                <p className="text-sm font-bold text-text-primary-light dark:text-text-primary-dark">Review the test as you took it</p>
                <p className="text-xs text-slate-500 mt-0.5">Go through every question with a palette marking correct, incorrect and unattempted, and the explanation under each one.</p>
              </div>
              <button
                onClick={() => setReviewOpen(true)}
                className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-btn shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1.5 shrink-0"
              >
                <BookOpen size={14} />
                <span>Review Test</span>
              </button>
            </div>

            {/* Sections, strengths and weaknesses */}
            {insights.rows.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <SectionSummary rows={insights.rows} totalTime={insights.totalTime} sections={comparison?.participants > 1 ? comparison.sections : null} averageScore={comparison?.participants > 1 ? comparison.averageScore : null} />
                <StrengthsWeaknesses rows={insights.rows} onOpenQuestion={openReviewAt} />
              </div>
            )}

            {/* You vs topper vs average, and marks vs rank */}
            {hasPeers && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <CompareBars comparison={comparison} />
                <MarksVsRank comparison={comparison} />
              </div>
            )}

            {/* Difficulty, careless errors, ceiling, MSQ and NAT patterns */}
            <AccuracyInsights insights={insights} onOpenQuestion={openReviewAt} />

            {/* Progress Chart and AI recommendations Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* SVG Line Chart: Progress Trend */}
              <div className="md:col-span-2 p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Progress Trend</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Mock exam performance trajectory over your last {lastMocks.length} attempts</p>
                </div>

                {/* SVG Chart area */}
                <div className="w-full h-44 flex items-center justify-center">
                  {lastMocks.length > 0 ? (
                    <svg className="w-full h-full overflow-visible" viewBox="0 0 500 150">
                      <defs>
                        <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.15" />
                          <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Y-Axis helper lines */}
                      {[0, 25, 50, 75, 100].map(y => {
                        const valY = 130 - (y / 100) * 100
                        return (
                          <g key={y} className="opacity-40">
                            <line x1="30" y1={valY} x2="470" y2={valY} stroke="#94a3b8" strokeDasharray="3,3" strokeWidth="0.5" />
                            <text x="5" y={valY + 3} className="text-[8px] fill-slate-400 font-mono font-bold">{y}%</text>
                          </g>
                        )
                      })}

                      {/* Chart lines and paths */}
                      {(() => {
                        const width = 500
                        const height = 150
                        const padding = 30
                        const points = lastMocks.map((m, i) => {
                          const x = lastMocks.length > 1
                            ? padding + (i / (lastMocks.length - 1)) * (width - padding * 2)
                            : width / 2
                          const scoreRatio = m.score / Math.max(1, m.maxScore)
                          const y = height - padding - scoreRatio * (height - padding * 2)
                          return { x, y, score: m.score, maxScore: m.maxScore, date: m.date }
                        })

                        const pathD = points.length > 1
                          ? points.reduce((acc, p, i) => i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`, "")
                          : ""
                        const areaD = points.length > 1
                          ? `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`
                          : ""

                        return (
                          <>
                            {points.length > 1 && (
                              <>
                                <path d={areaD} fill="url(#chart-glow)" />
                                <path d={pathD} fill="transparent" stroke="#4f46e5" strokeWidth="2" strokeLinecap="round" />
                              </>
                            )}
                            
                            {/* Points and Tooltips */}
                            {points.map((p, idx) => (
                              <g key={idx} className="group cursor-pointer">
                                <circle 
                                  cx={p.x} cy={p.y} r="4" 
                                  fill="#4f46e5" 
                                  className="stroke-white dark:stroke-card-dark hover:r-6 hover:stroke-indigo-300 transition-all" 
                                  strokeWidth="1.5" 
                                />
                                <text x={p.x} y={145} className="text-[7px] fill-slate-400 text-center font-bold" textAnchor="middle">
                                  {p.date}
                                </text>
                                <text x={p.x} y={p.y - 8} className="text-[8px] fill-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity" textAnchor="middle">
                                  {p.score}/{p.maxScore}
                                </text>
                              </g>
                            ))}
                          </>
                        )
                      })()}
                    </svg>
                  ) : (
                    <span className="text-xs text-slate-500">Attempt more mock tests to chart progress trends!</span>
                  )}
                </div>
              </div>

              {/* AI Revision and Smart Advice */}
              <div className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark flex items-center gap-1.5">
                    <Brain className="text-primary" size={16} />
                    <span>AI Revision Roadmap</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Personalized study plan derived from topic gaps</p>
                </div>

                <div className="space-y-3 flex-1 pt-2">
                  {weakSubjects.length > 0 ? (
                    <>
                      <p className="text-xs text-slate-500 leading-tight">
                        Your accuracy in <strong>{weakSubjects[0].subName}</strong> was {Math.round(weakSubjects[0].accuracy)}% on the questions you answered. Next steps:
                      </p>
                      
                      <div className="space-y-2 text-xs">
                        <div className="flex gap-2 items-start bg-primary/5 p-2 rounded">
                          <span className="h-4 w-4 bg-primary text-white text-[9px] font-bold rounded-full flex items-center justify-center shrink-0 mt-0.5">1</span>
                          <span className="text-slate-600 dark:text-slate-400">Revise your notes for <strong>{weakSubjects[0].subName}</strong>.</span>
                        </div>
                        <div className="flex gap-2 items-start bg-primary/5 p-2 rounded">
                          <span className="h-4 w-4 bg-primary text-white text-[9px] font-bold rounded-full flex items-center justify-center shrink-0 mt-0.5">2</span>
                          <span className="text-slate-600 dark:text-slate-400">Solve 15-20 Subject-wise PYQs at 1-mark level to build confidence.</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-500 space-y-2">
                      {answeredCount === 0 ? (
                        <p className="leading-tight">You didn't answer any questions, so there's nothing to analyse yet. Try a few questions in your next attempt.</p>
                      ) : (
                        <>
                          <p className="font-bold text-success">Good accuracy on what you answered</p>
                          <p className="leading-tight">Every subject you answered was 70% or better.{reportData.unanswered > 0 ? ` You skipped ${reportData.unanswered} questions, so attempt more of the paper next time.` : ' Keep taking full mocks to build speed.'}</p>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-btn text-[10px] text-slate-500 font-semibold flex justify-between items-center">
                  <span>Practice streak:</span>
                  <span className="text-primary font-bold">🔥 {userStreak} {userStreak === 1 ? 'day' : 'days'}</span>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* --- TAB 2: SUBJECT & TOPIC ANALYSIS --- */}
        {activeReportTab === 'subjects' && (
          <div className="space-y-6">
            
            {/* Subject marks comparison and stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Subject Bar Chart */}
              <div className="md:col-span-2 p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Subject Marks Distribution</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Marks Obtained compared to Maximum available marks per subject</p>
                </div>

                {/* SVG bar chart */}
                <div className="space-y-4 pt-4">
                  {Object.entries(reportData.subjectStats).map(([subName, stats]) => {
                    const ratio = Math.max(0, stats.marksObtained) / Math.max(1, stats.marksMax)
                    const percent = Math.round(ratio * 100)
                    return (
                      <div key={subName} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-600 dark:text-slate-400 truncate max-w-[200px]">{subName}</span>
                          <span className="text-text-primary-light dark:text-text-primary-dark font-mono">
                            {stats.marksObtained.toFixed(2)} / {stats.marksMax} ({percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-4 rounded overflow-hidden relative flex">
                          <div className="bg-primary/20 h-full w-full absolute top-0 left-0"></div>
                          <div className="bg-primary h-full transition-all duration-500 z-10" style={{ width: `${percent}%` }}></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Cognitive / Question Type Skill Gaps */}
              <div className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft space-y-4">
                <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Skill Gap Analysis</h3>
                <p className="text-xs text-slate-400">Accuracy on the questions you answered, by kind of question</p>
                
                <div className="space-y-4 pt-2">
                  {skillBreakdown(testQuestions, reportData.answers || answers, isAnswerCorrect).map((skill, idx) => {
                    const pct = skill.total > 0 ? Math.round((skill.correct / skill.total) * 100) : 0
                    return (
                      <div key={idx} className="space-y-1 text-xs">
                        <div className="flex justify-between font-bold">
                          <span className="text-slate-600 dark:text-slate-400">{skill.type}</span>
                          <span className="text-text-primary-light dark:text-text-primary-dark">{skill.correct}/{skill.total} ({pct}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                          <div className={`${skill.color} h-full`} style={{ width: `${pct}%` }}></div>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-tight pt-0.5">{skill.label}</p>
                      </div>
                    )
                  })}
                </div>
              </div>

            </div>

            {/* Granular topic analysis list */}
            <div className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft space-y-4">
              <div>
                <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Topic Heatmap & Weak Topics</h3>
                <p className="text-xs text-slate-400">Weak Topics prioritized by <strong>Marks Lost Potential</strong> (Max possible score - Obtained score)</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800/40 text-slate-400 uppercase text-[10px] font-bold">
                      <th className="py-2.5 font-bold">Topic</th>
                      <th className="py-2.5 font-bold">Subject</th>
                      <th className="py-2.5 font-bold text-center">Correct / Total</th>
                      <th className="py-2.5 font-bold text-center">Accuracy</th>
                      <th className="py-2.5 font-bold text-center">Marks Lost Potential</th>
                      <th className="py-2.5 font-bold text-right">Time Spent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedTopics.map(({ topicName, lost, subject, totalQs, correctQs, incorrectQs, timeSpent }) => {
                      const acc = totalQs > 0 ? Math.round((correctQs / totalQs) * 100) : 0
                      return (
                        <tr key={topicName} className="border-b border-slate-50 dark:border-slate-800/20 hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                          <td className="py-3 font-bold text-text-primary-light dark:text-text-primary-dark">{topicName}</td>
                          <td className="py-3 text-slate-500">{subject}</td>
                          <td className="py-3 text-center font-semibold">{correctQs} / {totalQs}</td>
                          <td className="py-3 text-center">
                            <span className={`px-2 py-0.5 rounded font-bold ${
                              acc >= 80 ? 'bg-emerald-500/10 text-success' : acc >= 50 ? 'bg-amber-500/10 text-amber-500' : 'bg-red-500/10 text-error'
                            }`}>
                              {acc}%
                            </span>
                          </td>
                          <td className="py-3 text-center">
                            {lost > 0 ? (
                              <span className="text-error font-extrabold flex items-center justify-center gap-1">
                                <AlertTriangle size={12} />
                                <span>-{lost.toFixed(2)} Marks</span>
                              </span>
                            ) : (
                              <span className="text-success font-semibold">0 (Full marks)</span>
                            )}
                          </td>
                          <td className="py-3 text-right font-mono font-bold text-slate-500">{formatTime(timeSpent)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* --- TAB 3: TIME MANAGEMENT --- */}
        {activeReportTab === 'time' && (
          <div className="space-y-6">

            {/* Budget per mark, time on wrong answers, rushed vs overthought, flags */}
            <TimeInsights insights={insights} onOpenQuestion={openReviewAt} />

            {/* Speed stats row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Avg Time Spent per Question Status */}
              <div className="md:col-span-2 p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Average Time per Question Status</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Average seconds spent on problems grouped by your final response correctness</p>
                </div>

                <div className="space-y-6 pt-4">
                  {[
                    { label: 'Correct Answers', time: reportData.avgTimeCorrect, color: 'bg-emerald-500', timeFormatted: formatTime(reportData.avgTimeCorrect) },
                    { label: 'Incorrect Answers', time: reportData.avgTimeIncorrect, color: 'bg-red-500', timeFormatted: formatTime(reportData.avgTimeIncorrect) },
                    { label: 'Skipped / Unanswered', time: reportData.avgTimeUnanswered, color: 'bg-slate-400', timeFormatted: formatTime(reportData.avgTimeUnanswered) }
                  ].map((bar, idx) => {
                    const maxTime = Math.max(reportData.avgTimeCorrect, reportData.avgTimeIncorrect, reportData.avgTimeUnanswered, 120)
                    const percent = Math.round((bar.time / maxTime) * 100)
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-600 dark:text-slate-400">{bar.label}</span>
                          <span className="text-text-primary-light dark:text-text-primary-dark font-mono">{bar.timeFormatted} / q</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-6 rounded overflow-hidden relative flex items-center">
                          <div className={`${bar.color} h-full transition-all duration-500`} style={{ width: `${percent}%` }}></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Panic Zone warning block */}
              <div className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Panic Zone Warning</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Incorrect answers entered in the final 15% of the exam time limit</p>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                  {reportData.panicZoneErrors > 0 ? (
                    <div className="space-y-2">
                      <div className="h-12 w-12 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto border border-amber-500/20">
                        <AlertTriangle size={24} className="animate-pulse" />
                      </div>
                      <h4 className="font-bold text-xs text-text-primary-light dark:text-text-primary-dark uppercase">Pacing Warning Triggered</h4>
                      <p className="text-[11px] text-slate-500 leading-tight">
                        You made <strong>{reportData.panicZoneErrors} errors</strong> in the final 15% of the mock test time. This shows high rush pressure. Consider skipping hard questions earlier to leave time.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="h-12 w-12 bg-emerald-500/10 text-success rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
                        <CheckCircle2 size={24} />
                      </div>
                      <h4 className="font-bold text-xs text-text-primary-light dark:text-text-primary-dark uppercase">Pacing is Healthy</h4>
                      <p className="text-[11px] text-slate-500 leading-tight">
                        Perfect pacing distribution. You did not submit incorrect answers under rush in the final minutes of the timer!
                      </p>
                    </div>
                  )}
                </div>

                <div className="text-[10px] font-bold text-slate-400 border-t border-slate-100 dark:border-slate-800/40 pt-2">
                  Final 15% duration = {Math.round((activeTest.durationMinutes * 60) * 0.15)} Seconds
                </div>
              </div>

            </div>

            {/* Speed vs Accuracy Quadrant Chart */}
            <div className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft space-y-4">
              <div>
                <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Speed vs. Accuracy Quadrants</h3>
                <p className="text-xs text-slate-400">Visual mapping of questions solved under pacing buckets</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                
                {/* Q1: Quick & Correct */}
                <div className="p-4 rounded border border-emerald-500/15 bg-emerald-500/5 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xs text-success uppercase">1. Pacesetters (Quick & Correct)</span>
                    <span className="text-xs font-extrabold text-success bg-emerald-500/10 px-2 py-0.5 rounded">{pacers.quickCorrect} Questions</span>
                  </div>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Correct questions solved in <strong>less than 60 seconds</strong>. This is your peak strength zone — high accuracy and speed.
                  </p>
                </div>

                {/* Q2: Slow & Correct */}
                <div className="p-4 rounded border border-indigo-500/15 bg-indigo-500/5 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xs text-primary uppercase">2. Diligents (Slow & Correct)</span>
                    <span className="text-xs font-extrabold text-primary bg-indigo-500/10 px-2 py-0.5 rounded">{pacers.slowCorrect} Questions</span>
                  </div>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Correct questions solved in <strong>60 seconds or more</strong>. Good conceptual understanding but requires practice to increase derivation speed.
                  </p>
                </div>

                {/* Q3: Quick & Wrong */}
                <div className="p-4 rounded border border-amber-500/15 bg-amber-500/5 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xs text-amber-600 dark:text-amber-500 uppercase">3. Careless Errors (Quick & Incorrect)</span>
                    <span className="text-xs font-extrabold text-amber-600 dark:text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded">{pacers.quickIncorrect} Questions</span>
                  </div>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Incorrect questions solved in <strong>less than 45 seconds</strong>. Indicative of silly calculation mistakes, misreading keywords, or poor elimination.
                  </p>
                </div>

                {/* Q4: Slow & Wrong */}
                <div className="p-4 rounded border border-red-500/15 bg-red-500/5 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xs text-error uppercase">4. Time Drains (Slow & Incorrect)</span>
                    <span className="text-xs font-extrabold text-error bg-red-500/10 px-2 py-0.5 rounded">{pacers.slowIncorrect} Questions</span>
                  </div>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Incorrect questions solved in <strong>90 seconds or more</strong>. High cognitive overhead that cost you precious exam time and still resulted in negative marking.
                  </p>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* --- TAB 4: SOLUTIONS & ERROR TAGGING --- */}
        {activeReportTab === 'compare' && (
          <div className="no-print">
            {comparisonState.status === 'guest' && <LoginToCompare />}
            {comparisonState.status === 'loading' && <p className="text-sm text-slate-500 py-8 text-center">Comparing with other students...</p>}
            {comparisonState.status === 'error' && <p className="text-sm text-error py-8 text-center">Could not load the comparison: {comparisonState.message}</p>}
            {comparisonState.status === 'uncounted' && <p className="text-sm text-slate-500 py-8 text-center">This attempt isn't counted, so there's no comparison for it.</p>}
            {comparisonState.status === 'ready' && !comparisonState.comparison && <p className="text-sm text-slate-500 py-8 text-center">There's no comparison for this attempt yet.</p>}
            {comparisonState.status === 'ready' && comparisonState.comparison && (
              <div className="space-y-6">
                {hasPeers && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    <CompareBars comparison={comparison} />
                    <MarksVsRank comparison={comparison} />
                  </div>
                )}
                <GlobalComparison comparison={comparisonState.comparison} />
              </div>
            )}
          </div>
        )}

        {activeReportTab === 'questions' && (
          <div className="space-y-6">
            
            {/* Error tag distribution dashboard */}
            {totalTaggedErrors > 0 && (
              <div className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft space-y-4 no-print">
                <div>
                  <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Error Analysis Distribution</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Summary of mistake tags associated with your incorrect attempts</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  {[
                    { key: 'conceptual', label: 'Conceptual', color: 'bg-red-500', text: 'text-error' },
                    { key: 'calculation', label: 'Silly Mistake', color: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-500' },
                    { key: 'time', label: 'Time Pressure', color: 'bg-indigo-500', text: 'text-primary' },
                    { key: 'reading', label: 'Misread Question', color: 'bg-blue-500', text: 'text-blue-500' },
                    { key: 'guess', label: 'Guessed Wrong', color: 'bg-slate-500', text: 'text-slate-500' }
                  ].map(item => {
                    const count = errorDistribution[item.key]
                    const pct = Math.round((count / totalTaggedErrors) * 100)
                    return (
                      <div key={item.key} className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded text-center space-y-1">
                        <span className="block text-[10px] text-slate-400 font-bold uppercase">{item.label}</span>
                        <span className="text-xl font-black block">{count}</span>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1.5">
                          <div className={`${item.color} h-full`} style={{ width: `${pct}%` }}></div>
                        </div>
                        <span className="text-[8px] text-slate-400">{pct}% of errors</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Questions Filter Bar */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 no-print">
              <div className="flex items-center gap-3 flex-wrap">
                <h3 className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Detailed Question Explanations</h3>
                <button onClick={() => setReviewOpen(true)} className="px-3 py-1.5 rounded-btn text-xs font-bold bg-primary text-white hover:bg-primary-hover flex items-center gap-1.5">
                  <BookOpen size={13} /> Open exam view
                </button>
              </div>
              
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'correct', label: 'Correct' },
                  { id: 'incorrect', label: 'Incorrect' },
                  { id: 'unanswered', label: 'Unattempted' }
                ].map(f => (
                  <button
                    key={f.id}
                    onClick={() => setQuestionFilter(f.id)}
                    className={`px-3 py-1.5 rounded-btn text-xs font-bold transition-all border whitespace-nowrap ${
                      questionFilter === f.id
                        ? 'bg-primary border-primary text-white shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-card-light dark:bg-card-dark text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Questions List */}
            <div className="space-y-6">
              {testQuestions
                .map((q, idx) => {
                  const selected = answers[q.id]
                  const isCorrect = isAnswerCorrect(q, selected)
                  const isUnanswered = selected === undefined

                  return { q, idx, selected, isCorrect, isUnanswered }
                })
                .filter(item => {
                  if (questionFilter === 'correct') return item.isCorrect
                  if (questionFilter === 'incorrect') return !item.isCorrect && !item.isUnanswered
                  if (questionFilter === 'unanswered') return item.isUnanswered
                  return true
                })
                .map(({ q, idx, selected, isCorrect, isUnanswered }) => {
                  const timeSecs = (reportData.timeSpentMap?.[q.id]) || 0
                  const currentTag = reportData.errorTags?.[q.id] || ""

                  return (
                    <div
                      key={q.id}
                      className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft space-y-4"
                    >
                      {/* Card Header Row */}
                      <div className="flex flex-wrap justify-between items-center gap-2 text-xs pb-3 border-b border-slate-100 dark:border-slate-800/40">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="font-bold text-slate-500">Question {idx + 1}</span>
                          <QuestionIdBadge question={q} />
                          <span className="font-bold text-primary px-2 py-0.5 bg-primary/10 rounded">{q.subject}</span>
                          <span className="text-[10px] text-slate-400 font-mono">Time spent: {formatTime(timeSecs)}</span>
                        </div>
                        
                        <span className={`font-bold flex items-center gap-1 px-2 py-0.5 rounded ${
                          isCorrect
                            ? 'bg-emerald-500/10 text-success'
                            : isUnanswered
                            ? 'bg-slate-500/10 text-slate-500'
                            : 'bg-red-500/10 text-error'
                        }`}>
                          {isCorrect ? 'Correct' : isUnanswered ? 'Unattempted' : 'Incorrect'}
                        </span>
                        {crowd?.[q.id] && (
                          <CrowdAccuracy className="w-full" stat={crowd[q.id]} outcome={isCorrect ? 'c' : isUnanswered ? 'u' : 'w'} />
                        )}
                      </div>

                      {/* Question Text */}
                      <div className="text-sm font-semibold text-text-primary-light dark:text-text-primary-dark leading-relaxed">
                        <QuestionText text={q.question} />
                      </div>

                      {/* Question Diagram / Image (if present) */}
                      <QuestionImage 
                        src={q.imageUrl || q.diagramUrl || q.image} 
                        alt={q.imageAlt || 'Question Diagram'} 
                      />

                      {/* Option chosen vs Key */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold">
                        <div className={`p-3 rounded border ${
                          isCorrect 
                            ? 'bg-emerald-500/5 border-emerald-500/15 text-success' 
                            : isUnanswered 
                            ? 'bg-slate-50 dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-500' 
                            : 'bg-red-500/5 border-red-500/15 text-error'
                        }`}>
                          <span className="text-slate-400 block font-bold uppercase mb-0.5 text-[9px] tracking-wider">Your Response:</span>
                          <span>
                            {isUnanswered ? 'Skipped Question' : <QuestionText inline text={formatResponse(q, selected)} />}
                          </span>
                        </div>
                        
                        <div className="p-3 rounded bg-emerald-500/5 border border-emerald-500/15 text-success">
                          <span className="text-slate-400 block font-bold uppercase mb-0.5 text-[9px] tracking-wider">Correct Answer Key:</span>
                          <span>
                            <QuestionText inline text={formatAnswer(q)} />
                          </span>
                        </div>
                      </div>

                      {/* Explanatory notes */}
                      <div className="p-4 rounded bg-indigo-500/5 border border-indigo-500/10 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        <span className="block font-bold text-primary mb-1 uppercase tracking-wider text-[9px]">Detailed Explanation</span>
                        <QuestionText text={q.explanation} />
                        <AnswerProvenance question={q} />
                        <QuestionImage 
                          src={q.explanationImageUrl || q.solutionImageUrl} 
                          alt="Explanation Diagram" 
                        />
                      </div>

                      {/* Error Tagging Selector (no-print) - Only show for incorrect answers */}
                      {!isCorrect && !isUnanswered && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/40 space-y-2 no-print">
                          <span className="block font-bold text-[10px] text-slate-400 uppercase tracking-wider">Categorize Your Mistake Reason:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { key: 'conceptual', label: 'Conceptual Misunderstanding', color: 'hover:bg-red-500/10 hover:border-red-500/20 active:bg-red-500/25', activeColor: 'bg-red-500/20 border-red-500 text-error' },
                              { key: 'calculation', label: 'Silly / Calc Mistake', color: 'hover:bg-amber-500/10 hover:border-amber-500/20 active:bg-amber-500/25', activeColor: 'bg-amber-500/20 border-amber-500 text-amber-600 dark:text-amber-500' },
                              { key: 'time', label: 'Time Pressure Error', color: 'hover:bg-indigo-500/10 hover:border-indigo-500/20 active:bg-indigo-500/25', activeColor: 'bg-indigo-500/20 border-indigo-500 text-primary' },
                              { key: 'reading', label: 'Misread Statement', color: 'hover:bg-blue-500/10 hover:border-blue-500/20 active:bg-blue-500/25', activeColor: 'bg-blue-500/20 border-blue-500 text-blue-500' },
                              { key: 'guess', label: 'Guessed Wrong Option', color: 'hover:bg-slate-500/10 hover:border-slate-500/20 active:bg-slate-500/25', activeColor: 'bg-slate-500/20 border-slate-500 text-slate-500' }
                            ].map(tag => {
                              const isSelected = currentTag === tag.key
                              return (
                                <button
                                  key={tag.key}
                                  onClick={() => handleTagError(q.id, tag.key)}
                                  className={`px-3 py-1.5 rounded-full border text-[10px] font-semibold transition-all ${
                                    isSelected
                                      ? tag.activeColor
                                      : `border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50/20 dark:bg-slate-900/10 ${tag.color}`
                                  }`}
                                >
                                  {tag.label}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}

                    </div>
                  )
                })}
            </div>
          </div>
        )}

        {/* Action Button Footer (no-print) */}
        <div className="flex justify-center gap-4 pt-4 no-print">
          <button
            onClick={() => setView('list')}
            className="px-6 py-2.5 font-bold text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-btn hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors active:scale-95"
          >
            Back to Mock List
          </button>
        </div>

      </div>
    )
  }
}
