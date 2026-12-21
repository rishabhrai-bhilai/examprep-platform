import React, { useState, useEffect, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ThumbsUp, ThumbsDown, MessageSquare, Bookmark, Play, ChevronUp, ChevronDown, 
  ChevronLeft, ChevronRight,
  Check, X, AlertCircle, Calendar, BookOpen, Layers, Shuffle, Settings2, ArrowLeft, ArrowRight,
  Edit3, Cpu, Database, Globe, Binary, Compass, Hash, Brain, Search, Filter, Grid, Flag, FileText, Sparkles
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { discussionCountFor, useAppStore } from '../store/useAppStore'
import { useReportStore } from '../store/useReportStore'
import DiscussionDrawer from '../components/DiscussionDrawer'
import ScratchpadDrawer from '../components/ScratchpadDrawer'
import QuestionImage from '../components/QuestionImage'
import QuestionText from '../components/QuestionText'
import AnswerProvenance from '../components/AnswerProvenance'
import QuestionIdBadge from '../components/QuestionIdBadge'
import { isSignedIn, submitProblemOfTheDay } from '../utils/engagementApi'
import { compareSubjects } from '../utils/subjects'
import { buildTopicsMap, getTags, hasTag, subtopicText, topicKey } from '../utils/topics'
import { useTopicScheme } from '../store/useTopicScheme'
import TopicSchemeSwitch from '../components/TopicSchemeSwitch'
import { branchSubjectConfig } from '../utils/branchSubjectConfig'
import { formatAnswer, isAcceptedOption, isAnswerCorrect } from '../utils/answers'
import useReelGestures, { isAtBottom, isAtTop } from '../hooks/useReelGestures'
import { clickableProps } from '../utils/a11y'
import { findBranch } from '../utils/exams'

// Example subjects and topics for the practice hub cards, per branch
const SUBJECT_EXAMPLES = {
  CS: ['Algorithms, Operating Systems', 'Sorting, Paging'],
  EE: ['Electrical Machines, Power Systems', 'Bode Plot, Transformers'],
  EC: ['Analog Circuits, Communications', 'Op-Amps, Modulation'],
  ME: ['Thermodynamics, Machine Design', 'Rankine Cycle, Gears'],
  CE: ['Geotechnical, Structural Analysis', 'Consolidation, Trusses'],
  DA: ['Machine Learning, Probability', 'SVM, Bayes Theorem']
}

export default function PYQPage() {
  const {
    activeQuestionIndex,
    setActiveQuestionIndex,
    bookmarks,
    toggleBookmark,
    votes, questionVoteCounts,
    upvoteQuestion,
    downvoteQuestion,
    activeDiscussionQuestionId,
    discussionCounts,
    setActiveDiscussionQuestionId,
    scratchpadOpenQuestionId,
    setScratchpadOpenQuestionId,
    questionNotes,
    questions,
    branch,
    setIsPracticeActive,
    practice,
    recordAttempt,
    openAiChat
  } = useAppStore()
  const openReportModal = useReportStore((state) => state.openReportModal)

  const getSubjectConfig = (subject) => {
    const branchConfig = branchSubjectConfig(subject)
    if (branchConfig) return branchConfig
    switch (subject) {
      case 'Algorithms':
      case 'Programming & Data Structures':
        return {
          icon: Layers,
          colorClass: 'text-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/20 border-indigo-500/20',
          gradientClass: 'from-indigo-500/5 to-violet-500/5 hover:border-indigo-500 dark:hover:border-indigo-500',
          badgeColor: 'bg-indigo-500/10 text-indigo-650 dark:text-indigo-400',
          label: 'Data structures, complexity, sorting, graphs'
        }
      case 'Operating Systems':
        return {
          icon: Cpu,
          colorClass: 'text-teal-500 bg-teal-500/10 dark:bg-teal-500/20 border-teal-500/20',
          gradientClass: 'from-teal-500/5 to-emerald-500/5 hover:border-teal-500 dark:hover:border-teal-500',
          badgeColor: 'bg-teal-500/10 text-teal-650 dark:text-teal-400',
          label: 'Paging, CPU scheduling, threads, sync'
        }
      case 'Databases':
        return {
          icon: Database,
          colorClass: 'text-blue-500 bg-blue-500/10 dark:bg-blue-500/20 border-blue-500/20',
          gradientClass: 'from-blue-500/5 to-cyan-500/5 hover:border-blue-500 dark:hover:border-blue-500',
          badgeColor: 'bg-blue-500/10 text-blue-650 dark:text-blue-400',
          label: 'Normalization, SQL, indexing, transactions'
        }
      case 'Computer Networks':
        return {
          icon: Globe,
          colorClass: 'text-cyan-500 bg-cyan-500/10 dark:bg-cyan-500/20 border-cyan-500/20',
          gradientClass: 'from-cyan-500/5 to-sky-500/5 hover:border-cyan-500 dark:hover:border-cyan-500',
          badgeColor: 'bg-cyan-500/10 text-cyan-650 dark:text-cyan-400',
          label: 'Routing, IP protocols, layers, MAC tables'
        }
      case 'Theory of Computation':
        return {
          icon: Binary,
          colorClass: 'text-purple-500 bg-purple-500/10 dark:bg-purple-500/20 border-purple-500/20',
          gradientClass: 'from-purple-500/5 to-pink-500/5 hover:border-purple-500 dark:hover:border-purple-500',
          badgeColor: 'bg-purple-500/10 text-purple-650 dark:text-purple-400',
          label: 'Finite automata, Turing machines, closure'
        }
      case 'Compiler Design':
        return {
          icon: Settings2,
          colorClass: 'text-violet-500 bg-violet-500/10 dark:bg-violet-500/20 border-violet-500/20',
          gradientClass: 'from-violet-500/5 to-fuchsia-500/5 hover:border-violet-500 dark:hover:border-violet-500',
          badgeColor: 'bg-violet-500/10 text-violet-650 dark:text-violet-400',
          label: 'Parsers, syntax trees, optimization'
        }
      case 'Computer Organization & Architecture':
        return {
          icon: Cpu,
          colorClass: 'text-amber-500 bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/20',
          gradientClass: 'from-amber-500/5 to-orange-500/5 hover:border-amber-500 dark:hover:border-amber-500',
          badgeColor: 'bg-amber-500/10 text-amber-650 dark:text-amber-400',
          label: 'Pipelining, caches, mapping, addressing'
        }
      case 'Digital Logic':
        return {
          icon: Binary,
          colorClass: 'text-rose-500 bg-rose-500/10 dark:bg-rose-500/20 border-rose-500/20',
          gradientClass: 'from-rose-500/5 to-red-500/5 hover:border-rose-500 dark:hover:border-rose-500',
          badgeColor: 'bg-rose-500/10 text-rose-650 dark:text-rose-400',
          label: 'Multiplexers, boolean algebra, registers'
        }
      case 'Discrete Mathematics':
        return {
          icon: Compass,
          colorClass: 'text-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500/20',
          gradientClass: 'from-emerald-500/5 to-green-500/5 hover:border-emerald-500 dark:hover:border-emerald-500',
          badgeColor: 'bg-emerald-500/10 text-emerald-650 dark:text-emerald-400',
          label: 'Graph coloring, logic, combinatorics'
        }
      case 'Engineering Mathematics':
        return {
          icon: Hash,
          colorClass: 'text-fuchsia-500 bg-fuchsia-500/10 dark:bg-fuchsia-500/20 border-fuchsia-500/20',
          gradientClass: 'from-fuchsia-500/5 to-pink-500/5 hover:border-fuchsia-500 dark:hover:border-fuchsia-500',
          badgeColor: 'bg-fuchsia-500/10 text-fuchsia-650 dark:text-fuchsia-400',
          label: 'Probability, statistics, calculus, linear algebra'
        }
      case 'General Aptitude':
      default:
        return {
          icon: Brain,
          colorClass: 'text-orange-500 bg-orange-500/10 dark:bg-orange-500/20 border-orange-500/20',
          gradientClass: 'from-orange-500/5 to-yellow-500/5 hover:border-orange-500 dark:hover:border-orange-500',
          badgeColor: 'bg-orange-500/10 text-orange-650 dark:text-orange-400',
          label: 'Quantitative aptitude, spatial reasoning'
        }
    }
  }

  const location = useLocation()

  const [fetching, setFetching] = useState(false)

  // State Management for selection flow
  // view: 'hub' | 'year' | 'subject' | 'topic' | 'wizard' | 'reels'
  const [view, setView] = useState('hub')

  useEffect(() => {
    setIsPracticeActive(view === 'reels')
    return () => setIsPracticeActive(false)
  }, [view, setIsPracticeActive])
  const [activeQuestions, setActiveQuestions] = useState([])
  
  // MCQ/MSQ/NAT answer states
  // selectedOptions: { [questionId]: index (for MCQ) or [indices] (for MSQ) or string (for NAT) }
  const [selectedAnswers, setSelectedAnswers] = useState({})
  const [direction, setDirection] = useState('next')
  const [cooldown, setCooldown] = useState(false)

  // Custom Mock Wizard State
  const [wizardStep, setWizardStep] = useState(1)
  const [wizardConfig, setWizardConfig] = useState({
    topics: [],
    types: ['MCQ', 'MSQ', 'NAT'], // default all
    marks: [1, 2], // default all
    limit: 15
  })
  const [expandedWizardSubject, setExpandedWizardSubject] = useState(null)

  // Accordion state for Topic hierarchy
  const [expandedSubject, setExpandedSubject] = useState(null)
  const [isNavigatorCollapsed, setIsNavigatorCollapsed] = useState(false)
  const [selectedSubjects, setSelectedSubjects] = useState([])
  const [selectedTopics, setSelectedTopics] = useState([])
  const [topicSearchQuery, setTopicSearchQuery] = useState('')
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('All')
  const [showMobilePalette, setShowMobilePalette] = useState(false)
  const [showQuestionLimitModal, setShowQuestionLimitModal] = useState(false)
  const [limitQuestionsCount, setLimitQuestionsCount] = useState(15)
  const [maxAvailableQuestions, setMaxAvailableQuestions] = useState(0)
  const [randomPracticePending, setRandomPracticePending] = useState(false)
  const [yearSearchQuery, setYearSearchQuery] = useState('')
  const [yearEraFilter, setYearEraFilter] = useState('all')

  const scrollContainerRef = useRef(null)

  const safeIndex = (activeQuestionIndex >= 0 && activeQuestionIndex < activeQuestions.length) ? activeQuestionIndex : 0
  const currentQuestion = activeQuestions[safeIndex] || null
  const totalQuestions = activeQuestions.length

  // When the current question came on screen, for the time spent on it
  const questionShownAtRef = useRef(Date.now())
  useEffect(() => {
    questionShownAtRef.current = Date.now()
  }, [currentQuestion?.id, view])

  // Dot on a grid button for a question answered in an earlier session
  const renderHistoryDot = (q) => {
    const past = practice.attempts[q.id]
    if (!past || selectedAnswers[q.id] !== undefined) return null
    return (
      <span
        className={`absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border-2 border-card-light dark:border-card-dark ${past.solvedAt ? 'bg-success' : 'bg-amber-500'}`}
        title={past.solvedAt ? 'Solved before' : 'Attempted before, not solved yet'}
      />
    )
  }

  // Set when this session was opened from the Problem of the Day card
  const potdQuestionIdRef = useRef(null)
  // A Problem of the Day session is one question opened from the dashboard: no
  // question grid, and leaving goes back to the dashboard
  const [isPotdSession, setIsPotdSession] = useState(false)
  const navigate = useNavigate()

  const recordCurrentAnswer = (answer) => {
    const timeSpentSec = Math.round((Date.now() - questionShownAtRef.current) / 1000)
    recordAttempt(currentQuestion.id, isAnswerCorrect(currentQuestion, answer), timeSpentSec)
    // The day's first answer counts toward the Problem of the Day streak, right or wrong
    if (potdQuestionIdRef.current === currentQuestion.id && isSignedIn()) {
      potdQuestionIdRef.current = null
      submitProblemOfTheDay(currentQuestion.id, answer, currentQuestion.branch || 'CS').catch(err => console.warn('Problem of the Day:', err.message))
    }
  }

  // --- STATS COMPILING ---
  const parseSet = (s) => {
    if (typeof s === 'string') {
      const m = s.match(/\d+/)
      return m ? parseInt(m[0], 10) : 1
    }
    return Number(s) || 1
  }

  // Get all unique years
  const years = Array.from(new Set(questions.map(q => q.year))).sort().reverse()
  
  // Group questions by Year and Set
  const yearPapers = useMemo(() => {
    const map = {}
    questions.forEach(q => {
      const yr = String(q.year)
      const s = parseSet(q.set)
      const key = `${yr}_${s}`
      if (!map[key]) {
        map[key] = {
          key,
          year: yr,
          set: s,
          count: 0
        }
      }
      map[key].count++
    })
    return Object.values(map).sort((a, b) => {
      if (b.year !== a.year) return Number(b.year) - Number(a.year)
      return a.set - b.set
    })
  }, [questions])

  const eraCounts = useMemo(() => {
    let count2020s = 0
    let count2010s = 0
    let countPre2010 = 0
    yearPapers.forEach(p => {
      const yr = parseInt(p.year, 10)
      if (yr >= 2020) count2020s++
      else if (yr >= 2010) count2010s++
      else countPre2010++
    })
    return {
      all: yearPapers.length,
      '2020s': count2020s,
      '2010s': count2010s,
      pre2010: countPre2010
    }
  }, [yearPapers])

  const filteredYearPapers = useMemo(() => {
    return yearPapers.filter(paper => {
      const yrNum = parseInt(paper.year, 10)
      if (yearEraFilter === '2020s' && (isNaN(yrNum) || yrNum < 2020)) return false
      if (yearEraFilter === '2010s' && (isNaN(yrNum) || yrNum < 2010 || yrNum > 2019)) return false
      if (yearEraFilter === 'pre2010' && (isNaN(yrNum) || yrNum >= 2010)) return false

      if (yearSearchQuery.trim()) {
        const query = yearSearchQuery.toLowerCase().trim()
        const matchesYear = String(paper.year).toLowerCase().includes(query)
        const matchesSet = `set ${paper.set}`.toLowerCase().includes(query) || `set${paper.set}`.toLowerCase().includes(query)
        const matchesCombined = `gate ${paper.year}`.toLowerCase().includes(query)
        if (!matchesYear && !matchesSet && !matchesCombined) return false
      }
      return true
    })
  }, [yearPapers, yearEraFilter, yearSearchQuery])
  
  // Get all unique subjects with counts
  const subjectsMap = questions.reduce((acc, q) => {
    acc[q.subject] = (acc[q.subject] || 0) + 1
    return acc
  }, {})
  
  // Every listed topic grouped by subject, with how many questions are tagged with it
  // Book chapters or classic topics, as the user picked; picks made under the
  // other grouping no longer apply, so they are cleared on a switch
  const topicScheme = useTopicScheme(s => s.scheme)
  useEffect(() => {
    setSelectedTopics([])
    setWizardConfig(prev => ({ ...prev, topics: [] }))
  }, [topicScheme])
  const topicsMap = useMemo(() => buildTopicsMap(questions, topicScheme, branch), [questions, topicScheme, branch])

  // Subject alias mapping for quick matching (e.g. "os" -> "Operating Systems", "dbms" -> Database)
  const subjectAliases = {
    'os': ['operating systems', 'os'],
    'cn': ['computer networks', 'networking', 'network'],
    'dbms': ['database', 'dbms'],
    'db': ['database', 'db'],
    'coa': ['computer organization', 'architecture', 'coa'],
    'cao': ['computer organization', 'architecture', 'cao'],
    'co': ['computer organization', 'co'],
    'toc': ['theory of computation', 'automata', 'toc'],
    'cd': ['compiler', 'cd'],
    'algo': ['algorithm', 'algo'],
    'ds': ['data structure', 'ds'],
    'dsa': ['data structure', 'algorithm', 'dsa'],
    'dl': ['digital logic', 'dl'],
    'dld': ['digital logic', 'dld'],
    'dm': ['discrete mathematics', 'discrete math', 'dm'],
    'em': ['engineering mathematics', 'linear algebra', 'calculus', 'probability'],
    'maths': ['mathematics', 'math', 'linear algebra', 'calculus', 'probability'],
    'math': ['mathematics', 'math', 'linear algebra', 'calculus', 'probability'],
    'ga': ['general aptitude', 'aptitude', 'verbal', 'quantitative'],
    'apti': ['general aptitude', 'aptitude'],
    'aptitude': ['general aptitude', 'aptitude'],
    'prog': ['programming', 'programming in c'],
    'c': ['programming in c']
  }

  const flatTopicsList = useMemo(() => {
    return Object.keys(topicsMap).reduce((acc, sub) => {
      Object.keys(topicsMap[sub]).forEach(topic => {
        const topicQuestions = questions.filter(q => hasTag(q, sub, topic))
        const years = Array.from(new Set(topicQuestions.map(q => q.year).filter(Boolean))).join(' ')
        acc.push({
          topicName: topic,
          subjectName: sub,
          questionCount: topicsMap[sub][topic],
          years,
          subtopics: subtopicText(topicQuestions)
        })
      })
      return acc
    }, [])
      // Chapters stay in book order; classic topics list the busiest first
      .sort((a, b) => (topicScheme === 'topics' ? b.questionCount - a.questionCount : 0))
  }, [topicsMap, questions, topicScheme])

  const filteredTopicsList = useMemo(() => {
    return flatTopicsList.filter(({ topicName, subjectName, years, subtopics }) => {
      // 1. Subject filter dropdown
      if (selectedSubjectFilter !== 'All' && subjectName !== selectedSubjectFilter) {
        return false
      }
      // 2. Search query filter
      const trimmed = topicSearchQuery.trim().toLowerCase()
      if (!trimmed) return true

      const tokens = trimmed.split(/\s+/).filter(Boolean)
      return tokens.every(token => {
        // Direct match on topic name
        if (topicName.toLowerCase().includes(token)) return true
        // Direct match on subject name
        if (subjectName.toLowerCase().includes(token)) return true
        // Direct match on year
        if (years && years.toLowerCase().includes(token)) return true
        // A finer topic inside the chapter ("cache" finds Memory Organization)
        if (subtopics.includes(token)) return true
        // Match subject alias
        const aliasList = subjectAliases[token]
        if (aliasList && aliasList.some(alias => subjectName.toLowerCase().includes(alias) || topicName.toLowerCase().includes(alias))) {
          return true
        }
        return false
      })
    })
  }, [flatTopicsList, selectedSubjectFilter, topicSearchQuery])

  // --- NAVIGATION ACTIONS ---
  const goToNextQuestion = () => {
    if (activeQuestionIndex < totalQuestions - 1 && !cooldown) {
      setDirection('next')
      setCooldown(true)
      setActiveQuestionIndex(activeQuestionIndex + 1)
      setTimeout(() => setCooldown(false), 600)
    }
  }

  const goToPrevQuestion = () => {
    if (activeQuestionIndex > 0 && !cooldown) {
      setDirection('prev')
      setCooldown(true)
      setActiveQuestionIndex(activeQuestionIndex - 1)
      setTimeout(() => setCooldown(false), 600)
    }
  }

  // Handle direct navigation to reels from Bookmarks Page
  useEffect(() => {
    if (location.state?.startReels && location.state?.questionId) {
      const questionId = location.state.questionId
      potdQuestionIdRef.current = location.state.potd ? questionId : null
      setIsPotdSession(!!location.state.potd)
      
      let practiceSubset = questions
      if (location.state?.bookmarkFolderQuestions) {
        // Load only questions present in the bookmark folder
        // In the folder's order, the order they were saved
        const byId = new Map(questions.map(q => [String(q.id), q]))
        practiceSubset = location.state.bookmarkFolderQuestions.map(id => byId.get(String(id))).filter(Boolean)
      }
      
      const targetIdx = practiceSubset.findIndex((q) => String(q.id) === String(questionId))
      if (targetIdx !== -1) {
        setActiveQuestions(practiceSubset)
        setActiveQuestionIndex(targetIdx)
        setView('reels')
        
        // Clear history state to avoid re-triggering on back navigations
        window.history.replaceState({}, document.title)
      }
    }
  }, [location.state, setActiveQuestionIndex, questions])

  // A weak-topic shortcut on the dashboard opens practice for that topic
  useEffect(() => {
    const t = location.state?.startTopic
    if (!t || !questions.length) return
    navigate(location.pathname, { replace: true, state: null })
    // Books sends a chapter's tags (several for EE/EC/ME) and the scheme they belong to
    const tags = t.tags?.length ? t.tags : [{ subject: t.subject, topic: t.topic }]
    startReelsSession(q => tags.some(x => hasTag(q, x.subject, x.topic, t.scheme)), t.label || `Topic: ${t.topic}`)
  }, [location.state, questions.length])

  // Keyboard navigation
  useEffect(() => {
    if (view !== 'reels') return

    const handleKeyDown = (e) => {
      // Not while typing an answer or a note, or while a popup is open
      const el = document.activeElement
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowRight') { e.preventDefault(); goToNextQuestion(); return }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goToPrevQuestion(); return }
      if (e.key === 'ArrowDown') {
        const el = scrollContainerRef.current
        if (el && isAtBottom(el)) goToNextQuestion()
      } else if (e.key === 'ArrowUp') {
        const el = scrollContainerRef.current
        if (el && isAtTop(el)) goToPrevQuestion()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeQuestionIndex, cooldown, view, activeQuestions])

  const { onWheel: handleWheel, onTouchStart: handleTouchStart, onTouchEnd: handleTouchEnd } =
    useReelGestures(scrollContainerRef, { onNext: goToNextQuestion, onPrev: goToPrevQuestion, disabled: cooldown })

  // Start a reels session with specific filter
  const startReelsSession = (filterFunc, filterName, queryParams = '', limit = null) => {
    setIsPotdSession(false)
    setFetching(true)
    try {
      let sourceQuestions = questions && questions.length > 0 ? questions : []
      let filtered = sourceQuestions.filter(filterFunc)
      
      if (filterName === "Random Mode") {
        filtered = [...filtered].sort(() => Math.random() - 0.5)
      }

      if (limit && limit > 0) {
        filtered = [...filtered].sort(() => Math.random() - 0.5).slice(0, limit)
      }

      if (filtered.length === 0) {
        alert(`No questions found matching ${filterName}!`)
        setFetching(false)
        return
      }

      setActiveQuestions(filtered)
      setActiveQuestionIndex(0)
      setSelectedAnswers({})
      setView('reels')
      setFetching(false)
    } catch (err) {
      console.error(err)
      alert("Error starting practice session!")
      setFetching(false)
    }
  }

  const handleConfirmStartPractice = () => {
    setShowQuestionLimitModal(false)
    if (randomPracticePending) {
      setRandomPracticePending(false)
      startReelsSession(
        () => true,
        "Random Mode",
        '',
        limitQuestionsCount
      )
    } else if (view === 'subject') {
      startReelsSession(
        q => selectedSubjects.includes(q.subject),
        selectedSubjects.join(', '),
        '',
        limitQuestionsCount
      )
    } else if (view === 'topic') {
      const topicNames = Array.from(new Set(selectedTopics.map(t => t.topic)))
      startReelsSession(
        q => selectedTopics.some(t => hasTag(q, t.subject, t.topic)),
        topicNames.join(', '),
        '',
        limitQuestionsCount
      )
    }
  }

  // --- MOCK BUILDER GENERATOR ---
  // wizardConfig.topics holds topicKey(subject, topic) strings
  const matchesWizardTopics = q =>
    getTags(q).some(t => wizardConfig.topics.includes(topicKey(t.subject, t.topic)))

  const handleGenerateCustomMock = () => {
    const filterFunc = q => {
      // 1. Topic filter
      if (wizardConfig.topics.length > 0 && !matchesWizardTopics(q)) return false
      // 2. Type filter
      if (wizardConfig.types.length > 0 && !wizardConfig.types.includes(q.type)) return false
      // 3. Marks filter
      if (wizardConfig.marks.length > 0 && !wizardConfig.marks.includes(q.marks)) return false
      
      return true
    }

    startReelsSession(
      filterFunc,
      "Custom Mock",
      '',
      wizardConfig.limit
    )
  }

  const handleToggleWizardItem = (field, value) => {
    setWizardConfig(prev => {
      const list = prev[field] || []
      const updatedList = list.includes(value) 
        ? list.filter(item => item !== value)
        : [...list, value]
      
      return {
        ...prev,
        [field]: updatedList
      }
    })
  }

  const handleToggleAllSubjectTopics = (sub) => {
    const subTopics = Object.keys(topicsMap[sub] || {})
      .filter(t => topicsMap[sub][t] > 0)
      .map(t => topicKey(sub, t))
    const allSelected = subTopics.length > 0 && subTopics.every(t => wizardConfig.topics.includes(t))
    
    if (allSelected) {
      // Deselect all
      setWizardConfig(prev => ({
        ...prev,
        topics: prev.topics.filter(t => !subTopics.includes(t))
      }))
    } else {
      // Select all
      setWizardConfig(prev => ({
        ...prev,
        topics: Array.from(new Set([...prev.topics, ...subTopics]))
      }))
    }
  }

  const getWizardAvailableQuestionsCount = () => {
    return questions.filter(q => {
      if (wizardConfig.topics.length > 0 && !matchesWizardTopics(q)) return false
      if (wizardConfig.types.length > 0 && !wizardConfig.types.includes(q.type)) return false
      if (wizardConfig.marks.length > 0 && !wizardConfig.marks.includes(q.marks)) return false
      return true
    }).length
  }

  // --- MC/MS/NAT VALUE HANDLING ---
  const handleSelectMCQ = (idx) => {
    if (selectedAnswers[currentQuestion.id] !== undefined) return
    setSelectedAnswers(prev => ({ ...prev, [currentQuestion.id]: idx }))
    recordCurrentAnswer(idx)
  }

  const handleToggleMSQ = (idx) => {
    if (selectedAnswers[currentQuestion.id]?.submitted) return
    
    setSelectedAnswers(prev => {
      const currentList = prev[currentQuestion.id]?.selected || []
      const newList = currentList.includes(idx)
        ? currentList.filter(item => item !== idx)
        : [...currentList, idx]
      
      return {
        ...prev,
        [currentQuestion.id]: { selected: newList, submitted: false }
      }
    })
  }

  const handleSubmitMSQ = () => {
    const current = selectedAnswers[currentQuestion.id]
    if (current?.submitted) return
    recordCurrentAnswer(current?.selected || [])
    setSelectedAnswers(prev => {
      const currentVal = prev[currentQuestion.id] || { selected: [], submitted: false }
      return {
        ...prev,
        [currentQuestion.id]: { ...currentVal, submitted: true }
      }
    })
  }

  const handleNATSubmit = (val) => {
    if (selectedAnswers[currentQuestion.id] !== undefined || !val.trim()) return
    setSelectedAnswers(prev => ({ ...prev, [currentQuestion.id]: val.trim() }))
    recordCurrentAnswer(val.trim())
  }

  // --- TRANSITION ANIMATIONS ---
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

  return (
    <div className="h-full bg-bg-light dark:bg-bg-dark relative flex flex-col md:flex-row transition-colors duration-200">
      {fetching && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-md text-white">
          <div className="flex flex-col items-center space-y-4">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-slate-700/50"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 animate-spin"></div>
            </div>
            <div className="space-y-1 text-center font-sans">
              <h3 className="text-lg font-bold tracking-tight text-white/90">Contacting Backend</h3>
              <p className="text-xs text-indigo-200/70 font-medium">Fetching previous year questions...</p>
            </div>
          </div>
        </div>
      )}
      
      {/* 1. Practice Hub Selection View */}
      {view === 'hub' && (
        <div className="flex-1 min-h-0 p-6 md:p-10 overflow-y-auto no-scrollbar max-w-5xl mx-auto space-y-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">PYQ Practice</h1>
            <p className="text-sm text-slate-500 mt-1">Pick how you want to practise.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Year-wise card */}
            <div {...clickableProps} 
              onClick={() => setView('year')}
              className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft hover:border-primary dark:hover:border-primary hover:shadow-md cursor-pointer transition-all flex gap-4"
            >
              <div className="h-12 w-12 rounded-btn bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
                <Calendar size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Year-wise</h3>
                <p className="text-xs text-slate-500 leading-relaxed">Questions by year and set.</p>
              </div>
            </div>

            {/* Subject-wise card */}
            <div {...clickableProps} 
              onClick={() => {
                setView('subject')
                setSelectedSubjects([])
              }}
              className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft hover:border-primary dark:hover:border-primary hover:shadow-md cursor-pointer transition-all flex gap-4"
            >
              <div className="h-12 w-12 rounded-btn bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                <BookOpen size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Subject-wise</h3>
                <p className="text-xs text-slate-500 leading-relaxed">One subject at a time, like {SUBJECT_EXAMPLES[branch]?.[0] || SUBJECT_EXAMPLES.CS[0]}.</p>
              </div>
            </div>

            {/* Topic-wise card */}
            <div {...clickableProps} 
              onClick={() => {
                setView('topic')
                setSelectedTopics([])
              }}
              className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft hover:border-primary dark:hover:border-primary hover:shadow-md cursor-pointer transition-all flex gap-4"
            >
              <div className="h-12 w-12 rounded-btn bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                <Layers size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Topic-wise</h3>
                <p className="text-xs text-slate-500 leading-relaxed">One topic at a time, like {SUBJECT_EXAMPLES[branch]?.[1] || SUBJECT_EXAMPLES.CS[1]}.</p>
              </div>
            </div>

            {/* Random Mode card */}
            <div {...clickableProps} 
              onClick={() => {
                const total = questions.length
                setMaxAvailableQuestions(total)
                setLimitQuestionsCount(Math.min(15, total))
                setRandomPracticePending(true)
                setShowQuestionLimitModal(true)
              }}
              className="p-6 rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft hover:border-primary dark:hover:border-primary hover:shadow-md cursor-pointer transition-all flex gap-4"
            >
              <div className="h-12 w-12 rounded-btn bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                <Shuffle size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Random</h3>
                <p className="text-xs text-slate-500 leading-relaxed">A random mix from every subject.</p>
              </div>
            </div>

            {/* Custom Builder card */}
            <div {...clickableProps} 
              onClick={() => {
                setWizardStep(1)
                setWizardConfig({ topics: [], types: ['MCQ', 'MSQ', 'NAT'], marks: [1, 2], limit: 15 })
                setExpandedWizardSubject(null)
                setView('wizard')
              }}
              className="md:col-span-2 p-6 rounded-card border border-primary/20 bg-indigo-500/5 dark:bg-indigo-950/20 shadow-soft hover:border-primary dark:hover:border-primary hover:shadow-md cursor-pointer transition-all flex gap-4"
            >
              <div className="h-12 w-12 rounded-btn bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Settings2 size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Custom Paper</h3>
                <p className="text-xs text-slate-500 leading-relaxed">Pick subjects, topics, question types and marks.</p>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 2. Year-wise List */}
      {view === 'year' && (
        <div className="flex-1 min-h-0 p-4 sm:p-6 md:p-8 lg:p-10 overflow-y-auto no-scrollbar w-full max-w-[1520px] mx-auto space-y-6">
          {/* Header section */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-border-light/60 dark:border-border-dark/60">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Calendar size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">Year-wise</h2>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                      {yearPapers.length} Papers Available
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Official GATE {branch === 'CS' ? 'Computer Science' : (findBranch('GATE', branch)?.name || branch)} question papers with complete solutions & verified answers.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 shrink-0 self-start sm:self-auto">
              <button 
                onClick={() => {
                  setView('hub')
                  setYearSearchQuery('')
                  setYearEraFilter('all')
                }} 
                className="h-10 px-4.5 border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-900 hover:border-primary/40 font-extrabold text-xs rounded-btn flex items-center gap-2 shadow-sm transition-all active:scale-95"
              >
                <ArrowLeft size={14} />
                <span>Back to Categories</span>
              </button>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl overflow-x-auto no-scrollbar shrink-0">
              {[
                { id: 'all', label: 'All Papers', count: eraCounts.all },
                { id: '2020s', label: '2020 – 2026', count: eraCounts['2020s'] },
                { id: '2010s', label: '2010 – 2019', count: eraCounts['2010s'] },
                { id: 'pre2010', label: 'Pre-2010', count: eraCounts.pre2010 },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setYearEraFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    yearEraFilter === tab.id
                      ? 'bg-card-light dark:bg-card-dark text-primary shadow-xs font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    yearEraFilter === tab.id
                      ? 'bg-primary/10 text-primary font-bold'
                      : 'bg-slate-200 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={yearSearchQuery}
                onChange={(e) => setYearSearchQuery(e.target.value)}
                placeholder="Search year or set (e.g. 2024, Set 2)..."
                className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              {yearSearchQuery && (
                <button
                  onClick={() => setYearSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded-md"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Cards Grid */}
          {filteredYearPapers.length === 0 ? (
            <div className="text-center py-16 px-4 bg-card-light dark:bg-card-dark rounded-2xl border border-dashed border-border-light dark:border-border-dark">
              <div className="h-12 w-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3 text-slate-400">
                <Search size={20} />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No question papers found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No exam papers match "{yearSearchQuery}". Try clearing your search query or selecting a different era tab.
              </p>
              <button
                onClick={() => {
                  setYearSearchQuery('')
                  setYearEraFilter('all')
                }}
                className="mt-4 px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-xl transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
              {filteredYearPapers.map(paper => {
                const hasMultipleSets = yearPapers.filter(p => p.year === paper.year).length > 1
                const title = hasMultipleSets ? `GATE ${paper.year} • Set ${paper.set}` : `GATE ${paper.year}`
                return (
                  <div {...clickableProps}
                    key={paper.key}
                    onClick={() => startReelsSession(
                      q => String(q.year) === String(paper.year) && parseSet(q.set) === parseSet(paper.set),
                      title,
                      `year=${paper.year}&set=${paper.set}`
                    )}
                    className="group relative p-4.5 sm:p-5 rounded-2xl border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:border-primary/50 dark:hover:border-primary/50 hover:shadow-lg hover:shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 overflow-hidden"
                  >
                    {/* Top gradient highlight on hover */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-indigo-400 to-violet-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                    
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-base sm:text-lg font-extrabold text-slate-850 dark:text-slate-100 group-hover:text-primary transition-colors tracking-tight">
                              GATE {paper.year}
                            </span>
                            {hasMultipleSets ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                                Set {paper.set}
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                Official Paper
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                            {hasMultipleSets ? `Set ${paper.set} Examination` : 'Complete Exam Paper'}
                          </p>
                        </div>
                        
                        <div className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 group-hover:bg-primary/10 group-hover:text-primary transition-colors flex items-center justify-center shrink-0">
                          <FileText size={15} />
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border-light/60 dark:border-border-dark/60 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1 rounded-lg">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        <span>{paper.count} Questions</span>
                      </span>

                      <div className="flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                        <span>Solve Now</span>
                        <ArrowRight size={13} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. Subject-wise List */}
      {view === 'subject' && (
        <div className="flex-1 min-h-0 p-4 md:p-8 max-w-6xl mx-auto space-y-6 overflow-y-auto no-scrollbar bg-bg-light dark:bg-bg-dark">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Subject-wise</h2>
              <p className="text-sm text-slate-500 mt-1 font-medium">Select one or more core subjects to start practicing.</p>
            </div>
            
            <div className="flex items-center gap-3 shrink-0">
              {selectedSubjects.length > 0 && (
                <button
                  onClick={() => {
                    const totalAvailable = selectedSubjects.reduce((sum, s) => sum + (subjectsMap[s] || 0), 0)
                    setMaxAvailableQuestions(totalAvailable)
                    setLimitQuestionsCount(Math.min(15, totalAvailable))
                    setShowQuestionLimitModal(true)
                  }}
                  className="h-10 px-5 bg-primary hover:bg-primary-hover text-white font-extrabold text-xs rounded-btn shadow-sm transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <Play size={12} className="fill-white text-white" />
                  <span>Start Practice ({selectedSubjects.length})</span>
                </button>
              )}
              <button 
                onClick={() => {
                  setView('hub')
                  setSelectedSubjects([])
                }} 
                className="h-10 px-4.5 border border-border-light dark:border-border-dark text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-900 font-extrabold text-xs rounded-btn flex items-center gap-2 shadow-sm transition-all"
              >
                <ArrowLeft size={14} />
                <span>Back to Categories</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Object.keys(subjectsMap).sort(compareSubjects).map(sub => {
              const config = getSubjectConfig(sub)
              const SubjectIcon = config.icon
              const isSelected = selectedSubjects.includes(sub)
              return (
                <div {...clickableProps}
                  key={sub}
                  onClick={() => {
                    setSelectedSubjects(prev => 
                      prev.includes(sub) ? prev.filter(s => s !== sub) : [...prev, sub]
                    )
                  }}
                  className={`relative p-4.5 rounded-card border bg-card-light dark:bg-card-dark bg-gradient-to-br ${config.gradientClass} hover:shadow-md cursor-pointer transition-all duration-300 flex flex-col justify-between h-[135px] group hover:-translate-y-1 ${
                    isSelected ? 'border-primary ring-1 ring-primary/40' : 'border-border-light dark:border-border-dark'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-3 right-3 h-5 w-5 rounded-full bg-primary text-white flex items-center justify-center border border-primary z-10 shadow-sm animate-fade-in">
                      <Check size={12} strokeWidth={3.5} />
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <div className={`h-9 w-9 rounded-btn flex items-center justify-center shrink-0 border ${config.colorClass} group-hover:scale-105 transition-transform duration-300`}>
                      <SubjectIcon size={16} />
                    </div>
                    <h3 className="font-bold text-xs sm:text-sm text-slate-850 dark:text-slate-100 group-hover:text-primary transition-colors line-clamp-2 leading-tight flex-1">{sub}</h3>
                  </div>
                  
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-850 flex justify-between items-center shrink-0">
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Weight: Core</span>
                    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded shrink-0 ${config.badgeColor} border border-black/5 dark:border-white/5`}>
                      {subjectsMap[sub]} Qs
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* 4. Topic-wise List */}
      {view === 'topic' && (
        <div className="flex-1 min-h-0 p-4 md:p-8 max-w-6xl mx-auto space-y-6 overflow-y-auto no-scrollbar bg-bg-light dark:bg-bg-dark">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Topic-wise</h2>
              <p className="text-sm text-slate-500 mt-1 font-medium">Select one or more topics to customize your practice.</p>
            </div>
            
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <TopicSchemeSwitch />
              {selectedTopics.length > 0 && (
                <button
                  onClick={() => {
                    // Count each question once even if it carries several selected topics
                    const totalAvailable = questions.filter(q =>
                      selectedTopics.some(t => hasTag(q, t.subject, t.topic))
                    ).length
                    setMaxAvailableQuestions(totalAvailable)
                    setLimitQuestionsCount(Math.min(15, totalAvailable))
                    setShowQuestionLimitModal(true)
                  }}
                  className="h-10 px-5 bg-primary hover:bg-primary-hover text-white font-extrabold text-xs rounded-btn shadow-sm transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <Play size={12} className="fill-white text-white" />
                  <span>Start Practice ({selectedTopics.length})</span>
                </button>
              )}
              <button 
                onClick={() => {
                  setView('hub')
                  setSelectedTopics([])
                }} 
                className="h-10 px-4.5 border border-border-light dark:border-border-dark text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-900 font-extrabold text-xs rounded-btn flex items-center gap-2 shadow-sm transition-all"
              >
                <ArrowLeft size={14} />
                <span>Back to Categories</span>
              </button>
            </div>
          </div>

          {/* Search Bar & Subject Filter Controls */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search topics by name..."
                value={topicSearchQuery}
                onChange={(e) => setTopicSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-8 text-xs font-semibold bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-btn focus:outline-none focus:border-primary text-slate-800 dark:text-slate-100 shadow-sm"
              />
              {topicSearchQuery && (
                <button
                  onClick={() => setTopicSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Subject Selector Dropdown */}
            <div className="relative sm:w-64">
              <Filter size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={selectedSubjectFilter}
                onChange={(e) => {
                  setSelectedSubjectFilter(e.target.value)
                  setTopicSearchQuery('')
                }}
                className="w-full h-10 pl-9 pr-8 text-xs font-semibold bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-btn focus:outline-none focus:border-primary text-slate-800 dark:text-slate-100 appearance-none cursor-pointer shadow-sm"
              >
                <option value="All">All Subjects ({Object.keys(subjectsMap).length})</option>
                {Object.keys(subjectsMap).sort(compareSubjects).map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Result Count and Helper Bar */}
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
            <span>
              Showing {filteredTopicsList.length} of {flatTopicsList.length} topics
            </span>
            {selectedSubjectFilter !== 'All' && (
              <button
                onClick={() => setSelectedSubjectFilter('All')}
                className="text-primary hover:underline text-xs font-semibold"
              >
                Filtered by {selectedSubjectFilter} (Reset to All)
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTopicsList.length === 0 ? (
              <div className="col-span-full py-12 flex flex-col items-center justify-center text-center p-6 bg-card-light dark:bg-card-dark rounded-card border border-dashed border-border-light dark:border-border-dark">
                <Search size={32} className="text-slate-400 mb-3 opacity-60" />
                <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">No topics match your search</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  {topicSearchQuery 
                    ? `No topics found matching "${topicSearchQuery}". Try searching by subject acronym (e.g. OS, CN, DBMS, TOC), topic keyword, or year.`
                    : `No topics found in "${selectedSubjectFilter}".`}
                </p>
                <button
                  onClick={() => {
                    setTopicSearchQuery('')
                    setSelectedSubjectFilter('All')
                  }}
                  className="mt-4 px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary font-bold text-xs rounded-btn transition-colors"
                >
                  Clear Search & Filters
                </button>
              </div>
            ) : (
              filteredTopicsList.map(({ topicName, subjectName, questionCount }) => {
                const config = getSubjectConfig(subjectName)
                const SubjectIcon = config.icon
                const isSelected = selectedTopics.some(t => t.subject === subjectName && t.topic === topicName)
                const isEmpty = questionCount === 0
                // Topics with no questions yet are not offered
                if (isEmpty) return null
                return (
                  <div {...clickableProps}
                    key={`${subjectName}-${topicName}`}
                    aria-disabled={isEmpty}
                    title={isEmpty ? 'No questions tagged with this topic yet' : undefined}
                    onClick={() => {
                      if (isEmpty) return
                      setSelectedTopics(prev => {
                        const exists = prev.some(t => t.subject === subjectName && t.topic === topicName)
                        return exists
                          ? prev.filter(t => !(t.subject === subjectName && t.topic === topicName))
                          : [...prev, { subject: subjectName, topic: topicName }]
                      })
                    }}
                    className={`relative p-5 rounded-card border bg-card-light dark:bg-card-dark bg-gradient-to-br ${config.gradientClass} transition-all duration-300 flex flex-col justify-between h-[140px] group ${
                      isEmpty ? 'opacity-45 cursor-not-allowed' : 'hover:shadow-md cursor-pointer hover:-translate-y-1'
                    } ${
                      isSelected ? 'border-primary ring-1 ring-primary/40' : 'border-border-light dark:border-border-dark'
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute top-3.5 right-3.5 h-5 w-5 rounded-full bg-primary text-white flex items-center justify-center border border-primary z-10 shadow-sm animate-fade-in">
                        <Check size={12} strokeWidth={3.5} />
                      </div>
                    )}

                    <div className="space-y-2">
                      {/* Subject Tag */}
                      <div className="flex items-center gap-1.5">
                        <div className={`h-6 w-6 rounded-btn flex items-center justify-center shrink-0 border ${config.colorClass}`}>
                          <SubjectIcon size={12} />
                        </div>
                        <span className="text-[10px] font-extrabold text-slate-450 dark:text-slate-500 uppercase tracking-wide truncate max-w-[180px]">
                          {subjectName}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-850 dark:text-slate-100 group-hover:text-primary transition-colors leading-snug line-clamp-2 pr-4">
                        {topicName}
                      </h3>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-850/80 flex justify-between items-center shrink-0">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Weight: Core</span>
                      <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded shrink-0 ${config.badgeColor} border border-black/5 dark:border-white/5`}>
                        {questionCount} Questions
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* 5. Custom Mock Builder Wizard */}
      {view === 'wizard' && (
        <div className="flex-1 min-h-0 p-6 md:p-10 overflow-y-auto no-scrollbar max-w-4xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border-light dark:border-border-dark">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Custom Paper</h2>
              <p className="text-sm text-slate-500 mt-1 font-medium">Configure your custom practice set step-by-step.</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-xs font-bold text-primary bg-indigo-50 dark:bg-indigo-950/40 px-3.5 py-2 rounded shadow-sm">
                Step {wizardStep} of 3
              </div>
              <button 
                onClick={() => setView('hub')} 
                className="h-10 px-4.5 border border-border-light dark:border-border-dark text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-900 font-extrabold text-xs rounded-btn flex items-center gap-2 shadow-sm transition-all"
              >
                <ArrowLeft size={14} />
                <span>Back to Categories</span>
              </button>
            </div>
          </div>

          {/* STEP 1: SELECT TOPICS (COLLAPSED SUBJECTS VIEW WITH SELECT ALL TABS) */}
          {wizardStep === 1 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
                <div className="space-y-1">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">1. Select Topics</h3>
                  <p className="text-xs text-slate-550">Click on any subject to expand and select its {topicScheme === 'topics' ? 'topics' : 'chapters'}.</p>
                </div>
                <TopicSchemeSwitch />
              </div>
              
              <div className="space-y-3 pt-2">
                {Object.keys(topicsMap).sort(compareSubjects).map(sub => {
                  const isExpanded = expandedWizardSubject === sub
                  const config = getSubjectConfig(sub)
                  const SubjectIcon = config.icon
                  // Topics with questions first; empty ones stay listed but can't be picked
                  const subTopics = Object.keys(topicsMap[sub] || {})
                    .sort((a, b) => (topicsMap[sub][b] > 0) - (topicsMap[sub][a] > 0))
                  const pickable = subTopics.filter(t => topicsMap[sub][t] > 0)
                  const selectedInSub = pickable.filter(t => wizardConfig.topics.includes(topicKey(sub, t))).length
                  const allSelected = pickable.length > 0 && selectedInSub === pickable.length
                  
                  return (
                    <div key={sub} className="border border-border-light dark:border-border-dark rounded-card bg-card-light dark:bg-card-dark overflow-hidden shadow-soft">
                      {/* Subject Header */}
                      <div {...clickableProps} aria-expanded={isExpanded}
                        onClick={() => setExpandedWizardSubject(isExpanded ? null : sub)}
                        className={`p-4 flex justify-between items-center bg-card-light dark:bg-card-dark cursor-pointer border-l-4 ${
                          isExpanded 
                            ? 'border-primary bg-slate-50/50 dark:bg-slate-900/30' 
                            : 'border-transparent hover:bg-slate-50/30 dark:hover:bg-slate-900/10'
                        } transition-all select-none`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`h-8 w-8 rounded-btn flex items-center justify-center shrink-0 border ${config.colorClass}`}>
                            <SubjectIcon size={15} />
                          </div>
                          <span className="font-bold text-sm text-slate-855 dark:text-slate-100">{sub}</span>
                          {selectedInSub > 0 && (
                            <span className="text-[10px] font-extrabold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                              {selectedInSub} selected
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5">
                          {isExpanded && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleToggleAllSubjectTopics(sub)
                              }}
                              className="text-[10px] font-extrabold text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-1 rounded transition-all active:scale-95 z-10"
                            >
                              {allSelected ? 'Deselect All' : 'Select All'}
                            </button>
                          )}
                          <span className="text-slate-400 transition-transform duration-200">
                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </span>
                        </div>
                      </div>

                      {/* Topics List */}
                      {isExpanded && (
                        <div className="p-4 bg-slate-50/30 dark:bg-slate-900/10 border-t border-border-light dark:border-border-dark grid grid-cols-1 sm:grid-cols-2 gap-2.5 animate-fade-in">
                          {subTopics.map(topic => {
                            const key = topicKey(sub, topic)
                            const isChecked = wizardConfig.topics.includes(key)
                            const count = topicsMap[sub][topic]
                            const isEmpty = count === 0
                            // Topics with no questions yet are not offered
                            if (isEmpty) return null
                            return (
                              <div {...clickableProps}
                                key={topic}
                                aria-disabled={isEmpty}
                                onClick={() => { if (!isEmpty) handleToggleWizardItem('topics', key) }}
                                className={`flex items-center justify-between gap-3 p-3 rounded-btn border text-xs font-semibold transition-all duration-200 select-none ${
                                  isEmpty
                                    ? 'opacity-45 cursor-not-allowed border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark text-slate-500'
                                    : isChecked
                                    ? 'border-primary bg-primary/10 text-primary shadow-sm'
                                    : 'border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:border-primary/55 hover:bg-slate-50 dark:hover:bg-slate-900/50 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {isChecked ? (
                                    <Check size={12} className="shrink-0 text-primary" strokeWidth={3} />
                                  ) : (
                                    <div className="h-3 w-3 rounded-full border border-slate-300 dark:border-slate-700 shrink-0" />
                                  )}
                                  <span className="truncate">{topic}</span>
                                </div>
                                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                                  isChecked 
                                    ? 'bg-primary/20 text-primary' 
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-555'
                                }`}>
                                  {count} Qs
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="flex justify-end pt-6 border-t border-border-light dark:border-border-dark">
                <button
                  onClick={() => setWizardStep(2)}
                  disabled={wizardConfig.topics.length === 0}
                  className="h-10 px-5 bg-primary text-white font-bold text-xs rounded-btn hover:bg-primary-hover disabled:opacity-40 shadow-sm transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <span>Next Step</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: SELECT QUESTION TYPES & MARKS */}
          {wizardStep === 2 && (
            <div className="space-y-6">
              {/* Question Types */}
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">2. Select Question Types</h3>
                <p className="text-xs text-slate-505">Filter by format types (MCQ, MSQ, or NAT numerical inputs).</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {['MCQ', 'MSQ', 'NAT'].map(type => {
                    const isChecked = wizardConfig.types.includes(type)
                    const label = type === 'MCQ' ? 'Multiple Choice (MCQ)' : type === 'MSQ' ? 'Multiple Select (MSQ)' : 'Numerical Answer (NAT)'
                    return (
                      <label
                        key={type}
                        className={`p-4 rounded-btn border text-xs font-semibold flex flex-col justify-between items-center text-center cursor-pointer transition-all space-y-4 select-none ${
                          isChecked 
                            ? 'border-primary bg-indigo-50/50 dark:bg-indigo-950/20 text-primary' 
                            : 'border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:bg-slate-50 dark:hover:bg-slate-900/60 text-slate-700 dark:text-slate-350'
                        }`}
                      >
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleWizardItem('types', type)}
                          className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary accent-primary"
                        />
                      </label>
                    )
                  })}
                </div>
              </div>

              {/* Marks weightage */}
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">3. Select Marks Weightage</h3>
                <p className="text-xs text-slate-505">Filter questions by weight score marks (1 Mark, 2 Marks, or both).</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {[1, 2].map(mark => {
                    const isChecked = wizardConfig.marks.includes(mark)
                    return (
                      <label
                        key={mark}
                        className={`p-4 rounded-btn border text-xs font-semibold flex items-center justify-between cursor-pointer transition-all select-none ${
                          isChecked 
                            ? 'border-primary bg-indigo-50/50 dark:bg-indigo-950/20 text-primary' 
                            : 'border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:bg-slate-50 dark:hover:bg-slate-900/60 text-slate-700 dark:text-slate-350'
                        }`}
                      >
                        <span>{mark} Mark Question</span>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleWizardItem('marks', mark)}
                          className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary accent-primary"
                        />
                      </label>
                    )
                  })}
                </div>
              </div>

              <div className="flex justify-between pt-6 border-t border-border-light dark:border-border-dark">
                <button
                  onClick={() => setWizardStep(1)}
                  className="h-10 px-5 border border-border-light dark:border-border-dark text-slate-600 dark:text-slate-400 font-bold text-xs rounded-btn hover:bg-slate-50 dark:hover:bg-slate-900"
                >
                  Back
                </button>
                <button
                  onClick={() => setWizardStep(3)}
                  disabled={wizardConfig.types.length === 0 || wizardConfig.marks.length === 0}
                  className="h-10 px-5 bg-primary text-white font-bold text-xs rounded-btn hover:bg-primary-hover disabled:opacity-40 shadow-sm transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <span>Next Step</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SELECT QUESTION LIMIT */}
          {wizardStep === 3 && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">4. Select Practice Limit</h3>
                <p className="text-xs text-slate-500">Configure how many questions you want to practice out of the total available matching your selections.</p>
              </div>

              {/* Stats Card */}
              {(() => {
                const availableCount = getWizardAvailableQuestionsCount()
                return (
                  <>
                    <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-btn border border-border-light/60 dark:border-border-dark/60 flex justify-between items-center">
                      <div className="min-w-0 flex-1 mr-2">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">Selected Chapters</span>
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-350 truncate">
                          {wizardConfig.topics.map(k => k.split('::')[1]).join(', ')}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">Matching Questions</span>
                        <div className="text-sm font-black text-primary">
                          {availableCount} Qs
                        </div>
                      </div>
                    </div>

                    {availableCount > 0 ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-500 uppercase">Question Limit</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              aria-label="Number of questions"
                              min={1}
                              max={availableCount}
                              value={wizardConfig.limit}
                              onChange={(e) => {
                                let val = parseInt(e.target.value, 10)
                                if (isNaN(val)) val = 1
                                if (val > availableCount) val = availableCount
                                if (val < 1) val = 1
                                setWizardConfig(prev => ({ ...prev, limit: val }))
                              }}
                              className="w-14 h-8 text-center text-xs font-extrabold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-855 rounded focus:outline-none focus:border-primary text-slate-800 dark:text-slate-100"
                            />
                            <span className="text-xs font-bold text-slate-400">Questions</span>
                          </div>
                        </div>

                        <input
                          type="range"
                          aria-label="Number of questions"
                          min={1}
                          max={availableCount}
                          value={wizardConfig.limit}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10)
                            setWizardConfig(prev => ({ ...prev, limit: val }))
                          }}
                          className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                        />

                        {/* Quick Select Buttons */}
                        <div className="space-y-2 pt-2">
                          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-505 uppercase tracking-wide block">Quick Select</span>
                          <div className="flex flex-wrap gap-2">
                            {[5, 10, 15, 20, 25].filter(num => num <= availableCount).map(num => (
                              <button
                                key={num}
                                onClick={() => setWizardConfig(prev => ({ ...prev, limit: num }))}
                                className={`px-3 py-1.5 text-xs font-bold rounded-btn transition-all border ${
                                  wizardConfig.limit === num
                                    ? 'bg-primary border-primary text-white shadow-sm'
                                    : 'bg-slate-50 dark:bg-slate-900 border-border-light dark:border-border-dark text-slate-650 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                                }`}
                              >
                                {num} Qs
                              </button>
                            ))}
                            <button
                              onClick={() => setWizardConfig(prev => ({ ...prev, limit: availableCount }))}
                              className={`px-3.5 py-1.5 text-xs font-bold rounded-btn transition-all border ${
                                wizardConfig.limit === availableCount
                                  ? 'bg-primary border-primary text-white shadow-sm'
                                  : 'bg-slate-50 dark:bg-slate-900 border-border-light dark:border-border-dark text-slate-650 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                                }`}
                            >
                              All ({availableCount})
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 border border-warning/20 bg-warning/5 rounded-btn text-warning text-xs font-semibold flex items-center gap-2">
                        <AlertCircle size={16} />
                        <span>No questions match your current combination of filters. Please go back and select more options.</span>
                      </div>
                    )}

                    <div className="flex justify-between pt-6 border-t border-border-light dark:border-border-dark">
                      <button
                        onClick={() => setWizardStep(2)}
                        className="h-10 px-5 border border-border-light dark:border-border-dark text-slate-600 dark:text-slate-400 font-bold text-xs rounded-btn hover:bg-slate-50 dark:hover:bg-slate-900"
                      >
                        Back
                      </button>
                      <button
                        onClick={handleGenerateCustomMock}
                        disabled={availableCount === 0}
                        className="h-10 px-6 bg-success text-white font-extrabold text-xs rounded-btn hover:bg-success/90 disabled:opacity-40 shadow-sm transition-all active:scale-95 flex items-center gap-1"
                      >
                        <Play size={12} className="fill-white text-white" />
                        <span>Generate & Start</span>
                      </button>
                    </div>
                  </>
                )
              })()}
            </div>
          )}
        </div>
      )}

      {/* 6. Active practice reels viewport */}
      {view === 'reels' && (
        !currentQuestion ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4 text-center">
            <AlertCircle size={48} className="text-amber-500" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">No questions found for this selection</h3>
            <button onClick={() => setView('hub')} className="px-5 py-2.5 bg-primary text-white font-bold text-xs rounded-btn shadow-sm">
              Back to Categories
            </button>
          </div>
        ) : (
          <div className="flex-grow w-full h-full flex flex-col md:flex-row overflow-hidden min-h-0 bg-slate-50 dark:bg-slate-950">
          
          {/* Main Question Viewport */}
          <div className="flex-1 h-full relative overflow-hidden flex items-center justify-center p-2 sm:p-4 md:pl-24 lg:pl-28">
          
          <div className="w-full max-w-2xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl h-full flex flex-col justify-center relative select-none">
            
            {/* Reels indicators */}
            <div className="absolute -left-16 top-1/2 -translate-y-1/2 hidden lg:flex flex-col gap-6">
              <button
                onClick={goToPrevQuestion}
                disabled={activeQuestionIndex === 0}
                aria-label="Previous question"
                title="Previous question (Left arrow)"
                className="p-2.5 rounded-full border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 shadow-sm text-slate-500 transition-colors"
              >
                <ChevronUp size={20} />
              </button>
              <button
                onClick={goToNextQuestion}
                disabled={activeQuestionIndex === totalQuestions - 1}
                aria-label="Next question"
                title="Next question (Right arrow)"
                className="p-2.5 rounded-full border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 shadow-sm text-slate-500 transition-colors"
              >
                <ChevronDown size={20} />
              </button>
            </div>

            {/* Questions Sliding Container */}
            <div className="w-full md:w-[calc(100%-4.5rem)] h-[92%] sm:h-[95%] relative rounded-card overflow-hidden">
              <AnimatePresence initial={false} custom={direction} mode="wait">
                <motion.div
                  key={currentQuestion.id}
                  custom={direction}
                  variants={variants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="absolute inset-0 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark shadow-soft rounded-card flex flex-col"
                >
                  <div
                    ref={scrollContainerRef}
                    onWheel={handleWheel}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                    className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-7 pr-14 md:pr-6 custom-scrollbar space-y-4 sm:space-y-6"
                  >
                    {/* Header tags */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800/40 pb-3">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="text-primary font-bold">{currentQuestion.subject}</span>
                        <span>•</span>
                        <span className="truncate max-w-[100px] sm:max-w-none" title={currentQuestion.topic}>
                          {getTags(currentQuestion).map(t => t.topic).join(', ')}
                        </span>
                        <span>•</span>
                        <span className="font-semibold text-slate-500">{currentQuestion.year}{currentQuestion.set ? ` • Set ${currentQuestion.set}` : ''}</span>
                        <QuestionIdBadge question={currentQuestion} />
                      </div>
                      
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <span className="font-bold text-[9px] uppercase tracking-wide text-indigo-500 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                          {currentQuestion.type}
                        </span>
                        <span className="font-bold text-[9px] uppercase tracking-wide text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded">
                          {currentQuestion.marks} Marks
                        </span>
                        <span className="hidden sm:inline-block font-semibold uppercase px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">
                          {currentQuestion.difficulty}
                        </span>
                      </div>
                    </div>

                    {/* Question text */}
                    <div className="text-sm sm:text-base font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
                      <QuestionText text={currentQuestion.question} />
                    </div>

                    {/* Question Diagram / Image (if present) */}
                    <QuestionImage 
                      src={currentQuestion.imageUrl || currentQuestion.diagramUrl || currentQuestion.image} 
                      alt={currentQuestion.imageAlt || 'Question Diagram'} 
                    />

                    {/* --- TYPE 1: MCQ UI --- */}
                    {currentQuestion.type === 'MCQ' && (
                      <div className="space-y-2 pt-1 sm:space-y-2.5 sm:pt-2">
                        {currentQuestion.options.map((option, idx) => {
                          const ansState = selectedAnswers[currentQuestion.id]
                          const isSelected = ansState === idx
                          const isCorrect = isAcceptedOption(currentQuestion, idx)
                          const hasAnswered = ansState !== undefined

                          let btnStyle = 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-200'
                          let prefixStyle = 'border-slate-300 dark:border-slate-700 text-slate-500'

                          if (hasAnswered) {
                            if (isCorrect) {
                              btnStyle = 'border-success bg-emerald-500/10 text-success font-medium'
                              prefixStyle = 'bg-success border-success text-white'
                            } else if (isSelected) {
                              btnStyle = 'border-error bg-red-500/10 text-error font-medium'
                              prefixStyle = 'bg-error border-error text-white'
                            } else {
                              btnStyle = 'border-slate-100 dark:border-slate-800 opacity-60 text-slate-400'
                            }
                          }

                          return (
                            <button
                              key={idx}
                              onClick={() => handleSelectMCQ(idx)}
                              disabled={hasAnswered}
                              className={`w-full py-2.5 sm:py-3.5 px-4 rounded-btn border text-left text-xs sm:text-sm flex items-start gap-3 transition-all ${
                                !hasAnswered ? 'active:scale-99' : ''
                              } ${btnStyle}`}
                            >
                              <span className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 text-xs font-bold ${prefixStyle}`}>
                                {hasAnswered && isCorrect ? (
                                  <Check size={12} strokeWidth={3} />
                                ) : hasAnswered && isSelected ? (
                                  <X size={12} strokeWidth={3} />
                                ) : (
                                  String.fromCharCode(65 + idx)
                                )}
                              </span>
                              <span className="flex-1 min-w-0 break-words">
                                <QuestionText text={option} inline />
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {/* --- TYPE 2: MSQ UI --- */}
                    {currentQuestion.type === 'MSQ' && (
                      <div className="space-y-4 pt-1 sm:pt-2">
                        <div className="space-y-2 sm:space-y-2.5">
                          {currentQuestion.options.map((option, idx) => {
                            const ansState = selectedAnswers[currentQuestion.id] || { selected: [], submitted: false }
                            const isSelected = ansState.selected.includes(idx)
                            const isCorrect = isAcceptedOption(currentQuestion, idx)
                            const hasSubmitted = ansState.submitted

                            let btnStyle = 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-200'
                            let checkStyle = 'border-slate-300 dark:border-slate-700'

                            if (hasSubmitted) {
                              if (isCorrect) {
                                btnStyle = 'border-success bg-emerald-500/10 text-success font-medium'
                                checkStyle = 'bg-success border-success text-white'
                              } else if (isSelected) {
                                btnStyle = 'border-error bg-red-500/10 text-error font-medium'
                                checkStyle = 'bg-error border-error text-white'
                              } else {
                                btnStyle = 'border-slate-100 dark:border-slate-800 opacity-60 text-slate-400'
                              }
                            } else if (isSelected) {
                              btnStyle = 'border-primary bg-indigo-50/50 dark:bg-indigo-950/20 text-primary font-medium'
                              checkStyle = 'border-primary bg-primary text-white'
                            }

                            return (
                              <button
                                key={idx}
                                onClick={() => handleToggleMSQ(idx)}
                                disabled={hasSubmitted}
                                className={`w-full py-2.5 sm:py-3.5 px-4 rounded-btn border text-left text-xs sm:text-sm flex items-start gap-3 transition-all ${btnStyle}`}
                              >
                                <span className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 text-xs font-bold ${checkStyle}`}>
                                  {isSelected || (hasSubmitted && isCorrect) ? <Check size={12} strokeWidth={3} /> : null}
                                </span>
                                <span className="flex-1 min-w-0 break-words">
                                  <QuestionText text={option} inline />
                                </span>
                              </button>
                            )
                          })}
                        </div>

                        {!(selectedAnswers[currentQuestion.id]?.submitted) && (
                          <button
                            onClick={handleSubmitMSQ}
                            disabled={(selectedAnswers[currentQuestion.id]?.selected || []).length === 0}
                            className="w-full h-10 bg-primary hover:bg-primary-hover text-white font-bold text-xs rounded-btn disabled:opacity-40 transition-all active:scale-95 shadow-sm"
                          >
                            Submit Answer
                          </button>
                        )}
                      </div>
                    )}

                    {/* --- TYPE 3: NAT UI --- */}
                    {currentQuestion.type === 'NAT' && (
                      <div className="space-y-4 pt-1 sm:pt-2">
                        {selectedAnswers[currentQuestion.id] === undefined ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              id={`nat-input-${currentQuestion.id}`}
                              placeholder="Type your numerical answer..."
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleNATSubmit(e.target.value)
                                }
                              }}
                              className="flex-1 h-10 px-4 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-input focus:outline-none focus:border-primary dark:focus:border-primary text-slate-800 dark:text-slate-100"
                            />
                            <button
                              onClick={() => {
                                const input = document.getElementById(`nat-input-${currentQuestion.id}`)
                                if (input) handleNATSubmit(input.value)
                              }}
                              className="h-10 px-5 bg-primary hover:bg-primary-hover text-white font-bold text-xs rounded-btn transition-all active:scale-95 shadow-sm shrink-0"
                            >
                              Submit
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-3 font-medium">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div className={`p-3 rounded border ${
                                isAnswerCorrect(currentQuestion, selectedAnswers[currentQuestion.id])
                                  ? 'border-success bg-emerald-500/10 text-success'
                                  : 'border-error bg-red-500/10 text-error'
                              }`}>
                                <span className="text-[10px] block font-bold text-slate-400 uppercase mb-1">Your Answer:</span>
                                <span>{selectedAnswers[currentQuestion.id]}</span>
                              </div>
                              <div className="p-3 rounded border border-success bg-emerald-500/5 text-success">
                                <span className="text-[10px] block font-bold text-slate-400 uppercase mb-1">Correct Key:</span>
                                <QuestionText inline text={formatAnswer(currentQuestion)} />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Explanation */}
                    {((currentQuestion.type === 'MCQ' && selectedAnswers[currentQuestion.id] !== undefined) ||
                      (currentQuestion.type === 'MSQ' && selectedAnswers[currentQuestion.id]?.submitted) ||
                      (currentQuestion.type === 'NAT' && selectedAnswers[currentQuestion.id] !== undefined)) && (
                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 sm:p-5 rounded-btn bg-indigo-500/5 border border-indigo-500/10 space-y-2 mt-4"
                      >
                        <div className="flex items-center gap-1.5 text-xs text-primary font-bold uppercase tracking-wide">
                          <AlertCircle size={14} />
                          <span>
                            {currentQuestion.type === 'MSQ' 
                              ? isAnswerCorrect(currentQuestion, selectedAnswers[currentQuestion.id]?.selected) ? 'Correct Answer!' : 'Incorrect Answer!'
                              : currentQuestion.type === 'NAT'
                              ? isAnswerCorrect(currentQuestion, selectedAnswers[currentQuestion.id]) ? 'Correct Answer!' : 'Incorrect Answer!'
                              : isAnswerCorrect(currentQuestion, selectedAnswers[currentQuestion.id]) ? 'Correct Answer!' : 'Incorrect Answer!'}
                          </span>
                        </div>
                        <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          <QuestionText text={currentQuestion.explanation} />
                          <AnswerProvenance question={currentQuestion} />
                        </div>
                        {/* Explanation Diagram / Image (if present) */}
                        <QuestionImage 
                          src={currentQuestion.explanationImageUrl || currentQuestion.solutionImageUrl} 
                          alt="Explanation Diagram" 
                        />
                      </motion.div>
                    )}

                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Reels Floating Buttons Panel (Hidden when Discussion is open) */}
            {!activeDiscussionQuestionId && (
              <div className="absolute right-2 md:right-0 top-1/2 -translate-y-1/2 flex flex-col items-center gap-3 sm:gap-3.5 z-20">
                
                {/* Back to practice menu (or the dashboard, for the Problem of the Day) */}
                <button
                  onClick={() => (isPotdSession ? navigate('/dashboard') : setView('hub'))}
                  className="group relative h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-center shadow-md text-primary hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-90"
                >
                  <ArrowLeft size={16} className="sm:size-[18px]" />
                  <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10px] font-bold uppercase tracking-wider rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap border border-white/10">
                    {isPotdSession ? 'Back to Dashboard' : 'Exit Practice'}
                  </span>
                </button>

                <div className="h-px w-5 sm:w-6 bg-slate-200 dark:bg-slate-800"></div>

                {/* Upvote Button */}
                <div className="flex flex-col items-center">
                  <button
                    onClick={() => upvoteQuestion(currentQuestion.id)}
                    className={`group relative h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center shadow-md border transition-all active:scale-90 ${
                      votes[currentQuestion.id] === 'up'
                        ? 'bg-primary border-primary text-white'
                        : 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ThumbsUp size={16} className={votes[currentQuestion.id] === 'up' ? 'fill-white text-white' : 'text-slate-500'} />
                    <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10px] font-bold uppercase tracking-wider rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap border border-white/10">
                      Upvote
                    </span>
                  </button>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-1">
                    {(questionVoteCounts[currentQuestion?.id]?.up || 0)}
                  </span>
                </div>

                {/* Downvote Button */}
                <div className="flex flex-col items-center">
                  <button
                    onClick={() => downvoteQuestion(currentQuestion.id)}
                    className={`group relative h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center shadow-md border transition-all active:scale-90 ${
                      votes[currentQuestion.id] === 'down'
                        ? 'bg-error border-error text-white'
                        : 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ThumbsDown size={16} className={votes[currentQuestion.id] === 'down' ? 'fill-white text-white' : 'text-slate-500'} />
                    <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10px] font-bold uppercase tracking-wider rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap border border-white/10">
                      Downvote
                    </span>
                  </button>
                </div>

                {/* Discussion Drawer Toggle */}
                <div className="flex flex-col items-center">
                  <button
                    onClick={() => setActiveDiscussionQuestionId(currentQuestion.id)}
                    className="group relative h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-center shadow-md text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-90"
                  >
                    <MessageSquare size={16} className="sm:size-[18px]" />
                    <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10px] font-bold uppercase tracking-wider rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap border border-white/10">
                      Discussion
                    </span>
                  </button>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-1">
                    {(() => { const c = discussionCountFor(discussionCounts, currentQuestion?.id); return c.posts + c.replies })()}
                  </span>
                </div>

                {/* Bookmark Button */}
                <button
                  onClick={() => toggleBookmark(currentQuestion.id)}
                  className={`group relative h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center shadow-md border transition-all active:scale-90 ${
                    bookmarks.includes(currentQuestion.id)
                      ? 'bg-primary border-primary text-white'
                      : 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark size={16} className={bookmarks.includes(currentQuestion.id) ? 'fill-white text-white' : 'text-slate-500'} />
                  <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10px] font-bold uppercase tracking-wider rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap border border-white/10">
                    Bookmark
                  </span>
                </button>

                {/* Scratchpad & Notes Button */}
                <button
                  onClick={() => setScratchpadOpenQuestionId(currentQuestion.id)}
                  className={`group relative h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center shadow-md border transition-all active:scale-90 relative ${
                    questionNotes[currentQuestion.id]
                      ? 'bg-success/15 border-success text-success hover:bg-success/20'
                      : 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Edit3 size={16} className="sm:size-[18px]" />
                  {questionNotes[currentQuestion.id] && (
                    <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-success border-2 border-white dark:border-slate-900 animate-pulse" />
                  )}
                  <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10px] font-bold uppercase tracking-wider rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap border border-white/10">
                    Scratchpad
                  </span>
                </button>

                {/* Ask AI about this question */}
                <button
                  onClick={() => openAiChat(currentQuestion.id, !!selectedAnswers[currentQuestion.id]?.submitted)}
                  aria-label="Ask AI about this question"
                  className="group relative h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-primary text-white border border-primary flex items-center justify-center shadow-md hover:bg-primary-hover transition-all active:scale-90"
                >
                  <Sparkles size={16} className="sm:size-[18px]" />
                  <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10px] font-bold uppercase tracking-wider rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap border border-white/10">
                    Ask AI
                  </span>
                </button>

                {/* Report Question Button */}
                <button
                  onClick={() => openReportModal(currentQuestion.id)}
                  title="Report this question"
                  aria-label="Report this question"
                  className="group relative h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-center shadow-md text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-90"
                >
                  <Flag size={16} className="sm:size-[18px]" />
                  <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-900/95 dark:bg-slate-800/95 text-white text-[10px] font-bold uppercase tracking-wider rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap border border-white/10">
                    Report
                  </span>
                </button>

              </div>
            )}

          </div> {/* Closes Wrapper div */}

          </div> {/* Closes Main Question Viewport */}

          {/* Right Panel: Question Navigator Grid Wrapper (Desktop Only) */}
          <div className={`${isPotdSession ? 'hidden' : 'hidden md:flex'} relative flex-col shrink-0 border-t md:border-t-0 md:border-l border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark transition-all duration-300 ${
            isNavigatorCollapsed ? 'w-full md:w-0 border-l-0' : 'w-full md:w-64'
          }`}>
            
            {/* Collapse Toggle Button */}
            <button
              onClick={() => setIsNavigatorCollapsed(!isNavigatorCollapsed)}
              className={`hidden md:flex absolute top-8 h-6 w-6 rounded-full border border-border-light dark:border-border-dark bg-white dark:bg-slate-900/90 backdrop-blur-sm items-center justify-center text-slate-500 hover:text-primary shadow-sm hover:scale-110 transition-all z-30 ${
                isNavigatorCollapsed ? '-left-7' : '-left-3'
              }`}
              title={isNavigatorCollapsed ? "Expand Questions Grid" : "Collapse Questions Grid"}
            >
              {isNavigatorCollapsed ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
            </button>

            {/* Content Container (collapsible) */}
            <div className={`w-full md:w-64 p-5 flex flex-col overflow-y-auto custom-scrollbar h-full ${
              isNavigatorCollapsed ? 'hidden md:hidden' : 'flex'
            }`}>
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-455 dark:text-slate-500 mb-4">Questions Grid</h3>
              
              <div className="grid grid-cols-5 gap-2 p-1">
                {activeQuestions.map((q, idx) => {
                  const isCurrent = idx === activeQuestionIndex
                  const ansState = selectedAnswers[q.id]
                  const hasAnswered = ansState !== undefined

                  let btnClass = 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 outline-none focus:outline-none'
                  if (hasAnswered) {
                    const isMSQSubmitted = q.type === 'MSQ' && ansState?.submitted
                    const isMCQAnswered = q.type === 'MCQ'
                    const isNATAnswered = q.type === 'NAT'
                    
                    if (isMCQAnswered || isNATAnswered || isMSQSubmitted) {
                      const isMCQCorrect = q.type === 'MCQ' && isAnswerCorrect(q, ansState)
                      const isMSQCorrectVal = q.type === 'MSQ' && isAnswerCorrect(q, ansState?.selected)
                      const isNATCorrectVal = q.type === 'NAT' && isAnswerCorrect(q, ansState)
                      
                      const correct = q.type === 'MSQ' ? isMSQCorrectVal : q.type === 'NAT' ? isNATCorrectVal : isMCQCorrect
                      
                      btnClass = correct
                        ? 'bg-success text-white border-success outline-none focus:outline-none'
                        : 'bg-error text-white border-error outline-none focus:outline-none'
                    } else {
                      btnClass = 'bg-primary/20 border-primary text-primary outline-none focus:outline-none'
                    }
                  }

                  if (isCurrent) {
                    btnClass += ' ring-2 ring-primary font-bold scale-105'
                  }

                  return (
                    <button
                      key={q.id}
                      onClick={() => setActiveQuestionIndex(idx)}
                      className={`relative h-9 w-9 rounded-btn flex items-center justify-center text-xs font-bold border transition-all hover:bg-slate-100 dark:hover:bg-slate-800 ${btnClass}`}
                    >
                      {idx + 1}
                      {renderHistoryDot(q)}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Mobile Question Palette Drawer */}
          {showMobilePalette && (
            <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex justify-center items-end md:hidden">
              <div className="w-full max-w-lg h-[50vh] bg-card-light dark:bg-card-dark p-5 flex flex-col justify-between overflow-y-auto animate-slide-up border-t border-border-light dark:border-border-dark shadow-2xl rounded-t-2xl">
                <div>
                  <div className="flex justify-between items-center pb-3 border-b border-border-light dark:border-border-dark mb-4">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-200">Questions Palette</h3>
                    <button
                      onClick={() => setShowMobilePalette(false)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-6 gap-2">
                    {activeQuestions.map((q, idx) => {
                      const isCurrent = idx === activeQuestionIndex
                      const ansState = selectedAnswers[q.id]
                      const hasAnswered = ansState !== undefined

                      let btnClass = 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      if (hasAnswered) {
                        const isMSQSubmitted = q.type === 'MSQ' && ansState?.submitted
                        const isMCQAnswered = q.type === 'MCQ'
                        const isNATAnswered = q.type === 'NAT'
                        
                        if (isMCQAnswered || isNATAnswered || isMSQSubmitted) {
                          const isMCQCorrect = q.type === 'MCQ' && isAnswerCorrect(q, ansState)
                          const isMSQCorrectVal = q.type === 'MSQ' && isAnswerCorrect(q, ansState?.selected)
                          const isNATCorrectVal = q.type === 'NAT' && isAnswerCorrect(q, ansState)
                          
                          const correct = q.type === 'MSQ' ? isMSQCorrectVal : q.type === 'NAT' ? isNATCorrectVal : isMCQCorrect
                          
                          btnClass = correct
                            ? 'bg-success text-white border-success'
                            : 'bg-error text-white border-error'
                        } else {
                          btnClass = 'bg-primary/20 border-primary text-primary'
                        }
                      }

                      if (isCurrent) {
                        btnClass += ' ring-2 ring-primary font-bold'
                      }

                      return (
                        <button
                          key={q.id}
                          onClick={() => {
                            setActiveQuestionIndex(idx)
                            setShowMobilePalette(false)
                          }}
                          className={`relative h-9 w-full rounded-btn flex items-center justify-center text-xs font-bold border transition-all ${btnClass}`}
                        >
                          {idx + 1}
                          {renderHistoryDot(q)}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <div className="border-t border-slate-100 dark:border-slate-800/40 pt-3 flex justify-around text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-success shrink-0"></span>
                      <span>Correct</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-error shrink-0"></span>
                      <span>Incorrect</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0"></span>
                      <span>Unattempted</span>
                    </div>
                  </div>
                  <div className="pt-2 flex justify-around text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-success shrink-0"></span>
                      <span>Solved before</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0"></span>
                      <span>Tried before</span>
                    </div>
                  </div>

                  {/* Clearance space reserved for floating button */}
                  <div className="h-16 w-full shrink-0" />
                </div>
              </div>
            </div>
          )}

          {/* Single Bottom-Center Floating Question Grid Toggle Button (Icon Only) */}
          <button
            onClick={() => setShowMobilePalette(prev => !prev)}
            className={`${isPotdSession ? 'hidden' : 'flex'} fixed bottom-5 left-1/2 -translate-x-1/2 z-50 h-12 w-12 rounded-full bg-primary hover:bg-primary-hover text-white shadow-2xl items-center justify-center border border-white/20 active:scale-95 transition-all md:hidden`}
            title={showMobilePalette ? 'Close Palette' : 'Question Palette'}
          >
            {showMobilePalette ? <X size={22} /> : <Grid size={22} />}
          </button>
        </div>
        )
      )}

          {currentQuestion && (
            <>
              <DiscussionDrawer
                currentQuestion={currentQuestion}
                selectedAnswers={selectedAnswers}
                setSelectedAnswers={setSelectedAnswers}
                handleSelectMCQ={handleSelectMCQ}
                handleToggleMSQ={handleToggleMSQ}
                handleSubmitMSQ={handleSubmitMSQ}
                handleNATSubmit={handleNATSubmit}
              />
              <ScratchpadDrawer
                currentQuestion={currentQuestion}
                selectedAnswers={selectedAnswers}
                setSelectedAnswers={setSelectedAnswers}
                handleSelectMCQ={handleSelectMCQ}
                handleToggleMSQ={handleToggleMSQ}
                handleSubmitMSQ={handleSubmitMSQ}
                handleNATSubmit={handleNATSubmit}
              />
            </>
          )}

      {/* Question Limit Selector Modal */}
      <AnimatePresence>
        {showQuestionLimitModal && (
          <div className="fixed inset-0 z-[100] flex justify-center p-4 overflow-y-auto">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowQuestionLimitModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative my-auto w-full max-w-md bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-card shadow-soft-lg p-6 space-y-6 z-10"
            >
              {/* Header */}
              <div className="space-y-1.5">
                <h3 className="text-lg font-extrabold text-slate-850 dark:text-slate-100 flex items-center gap-2">
                  <BookOpen size={20} className="text-primary" />
                  <span>Customize Practice Session</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Select the number of questions you want to practice out of the total available.
                </p>
              </div>

              {/* Stats Card */}
              <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-btn border border-border-light/60 dark:border-border-dark/60 flex justify-between items-center">
                <div className="min-w-0 flex-1 mr-2">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                    {randomPracticePending ? 'Mode' : view === 'topic' ? 'Selected Topics' : 'Selected Subjects'}
                  </span>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                    {randomPracticePending
                      ? 'Random Question Mode'
                      : view === 'topic'
                      ? selectedTopics.map(t => selectedTopics.filter(x => x.topic === t.topic).length > 1 ? `${t.topic} (${t.subject})` : t.topic).join(', ')
                      : selectedSubjects.join(', ')}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">Total Questions</span>
                  <div className="text-sm font-black text-primary">
                    {maxAvailableQuestions} Qs
                  </div>
                </div>
              </div>

              {/* Slider and Manual Input */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-500 uppercase">Question Limit</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      aria-label="Number of questions"
                      min={1}
                      max={maxAvailableQuestions}
                      value={limitQuestionsCount}
                      onChange={(e) => {
                        let val = parseInt(e.target.value, 10)
                        if (isNaN(val)) val = 1
                        if (val > maxAvailableQuestions) val = maxAvailableQuestions
                        if (val < 1) val = 1
                        setLimitQuestionsCount(val)
                      }}
                      className="w-14 h-8 text-center text-xs font-extrabold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded focus:outline-none focus:border-primary text-slate-800 dark:text-slate-100"
                    />
                    <span className="text-xs font-bold text-slate-400">Questions</span>
                  </div>
                </div>

                <input
                  type="range"
                  aria-label="Number of questions"
                  min={1}
                  max={maxAvailableQuestions}
                  value={limitQuestionsCount}
                  onChange={(e) => setLimitQuestionsCount(parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                />
              </div>

              {/* Quick Select Buttons */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide block">Quick Select</span>
                <div className="flex flex-wrap gap-2">
                  {[5, 10, 15, 20, 25].filter(q => q <= maxAvailableQuestions).map(num => (
                    <button
                      key={num}
                      onClick={() => setLimitQuestionsCount(num)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-btn transition-all border ${
                        limitQuestionsCount === num
                          ? 'bg-primary border-primary text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-900 border-border-light dark:border-border-dark text-slate-650 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      {num} Qs
                    </button>
                  ))}
                  <button
                    onClick={() => setLimitQuestionsCount(maxAvailableQuestions)}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-btn transition-all border ${
                      limitQuestionsCount === maxAvailableQuestions
                        ? 'bg-primary border-primary text-white shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-900 border-border-light dark:border-border-dark text-slate-650 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    All ({maxAvailableQuestions})
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-between items-center gap-3 pt-3 border-t border-border-light dark:border-border-dark">
                <button
                  onClick={() => setShowQuestionLimitModal(false)}
                  className="flex-1 h-10 border border-border-light dark:border-border-dark text-slate-650 dark:text-slate-400 font-bold text-xs rounded-btn hover:bg-slate-50 dark:hover:bg-slate-900 transition-all active:scale-98"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmStartPractice}
                  className="flex-grow flex-grow-1 h-10 bg-primary hover:bg-primary-hover text-white font-extrabold text-xs rounded-btn shadow-sm transition-all active:scale-98 flex items-center justify-center gap-1.5"
                >
                  <Play size={12} className="fill-white text-white" />
                  <span>Start Practice</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
