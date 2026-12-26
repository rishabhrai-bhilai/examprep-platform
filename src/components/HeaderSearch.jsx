import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search, FileText, Layers, Compass } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { getTags } from '../utils/topics'
import { questionPreview } from '../utils/questionPreview'
import { matchesQuestionRef, displayQuestionCode } from '../../shared/questionCodes.js'
import { BRANCHES, branchOfQuestionId } from '../../shared/practice.js'

// Pages people look for by name ("mock", "study plan", "bookmarks")
const PAGES = [
  { label: 'Mock Tests', to: '/mock-tests', words: 'mock test full length sectional exam series' },
  { label: 'PYQ Papers', to: '/pyq-mock', words: 'pyq mock year paper previous gate 2026 2025 timed' },
  { label: 'PYQ Practice', to: '/pyq', words: 'practice pyq questions topic subject problem of the day' },
  { label: 'PYQ Booklet', to: '/booklet', words: 'booklet chapter book read solutions' },
  { label: 'Books', to: '/books', words: 'books book read explanation chapter topic theory learn concepts tricks boolean algebra' },
  { label: 'Analytics', to: '/analytics', words: 'analytics score rank performance progress report study plan' },
  { label: 'Dashboard', to: '/dashboard', words: 'dashboard home countdown study plan streak' },
  { label: 'Bookmarks', to: '/bookmarks', words: 'bookmark saved folder revision' },
  { label: 'Notes', to: '/notes', words: 'notes scratchpad formula' },
  { label: 'Resources', to: '/resources', words: 'resources playbook pdf free download' },
  { label: 'Discuss', to: '/discussion', words: 'discussion forum doubt community peers' },
  { label: 'Profile & Settings', to: '/profile', words: 'profile settings account goal target year coaching centre' },
  { label: 'Report Issue', to: '/report', words: 'report issue bug feedback' }
]

const MAX = { pages: 3, topics: 5, questions: 5 }
const norm = (s) => String(s || '').toLowerCase()
const matchesAll = (text, terms) => terms.every(t => text.includes(t))

// One anonymous log entry per finished search (not per keystroke), so the
// admin site can see what students look for and what finds nothing
const logSearch = (entry) => {
  try {
    fetch('/api/search-log', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry)
    }).catch(() => {})
  } catch { /* logging must never break the search */ }
}

export default function HeaderSearch() {
  const navigate = useNavigate()
  const location = useLocation()
  const questions = useAppStore(s => s.questions)
  const allQuestions = useAppStore(s => s.allQuestions)
  const setActiveDiscussionQuestionId = useAppStore(s => s.setActiveDiscussionQuestionId)
  const fetchQuestions = useAppStore(s => s.fetchQuestions)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const boxRef = useRef(null)
  const inputRef = useRef(null)
  const branch = useAppStore(s => s.branch)
  // The search being typed: { term, results }, logged once when it ends
  const pendingRef = useRef(null)
  const flushSearch = (opened) => {
    const p = pendingRef.current
    pendingRef.current = null
    if (p && p.term.length >= 2 && BRANCHES.includes(branch)) logSearch({ term: p.term, branch, results: p.results, opened })
  }
  const flushRef = useRef(flushSearch)
  flushRef.current = flushSearch

  // "/" jumps to the search box from anywhere (unless typing somewhere)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const el = document.activeElement
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Start fresh on each page
  useEffect(() => { flushRef.current(false); setQuery(''); setOpen(false) }, [location.pathname])

  useEffect(() => {
    const close = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) { flushRef.current(false); setOpen(false) }
    }
    // Leaving or hiding the tab ends the search too
    const hide = () => { if (document.visibilityState === 'hidden') flushRef.current(false) }
    const leave = () => flushRef.current(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', leave)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', leave)
    }
  }, [])

  const topicIndex = useMemo(() => {
    const map = new Map()
    for (const q of questions) {
      for (const t of getTags(q)) {
        if (!t?.topic) continue
        const key = `${t.subject}::${t.topic}`
        const entry = map.get(key) || { subject: t.subject, topic: t.topic, count: 0 }
        entry.count++
        map.set(key, entry)
      }
    }
    return [...map.values()]
  }, [questions])

  const results = useMemo(() => {
    const terms = norm(query).split(/\s+/).filter(Boolean)
    if (!terms.length) return []
    const pages = PAGES.filter(p => matchesAll(norm(`${p.label} ${p.words}`), terms)).slice(0, MAX.pages)
      .map(p => ({ kind: 'page', key: `p:${p.to}`, label: p.label, run: () => navigate(p.to) }))
    const topics = topicIndex
      .filter(t => matchesAll(norm(`${t.topic} ${t.subject}`), terms))
      .sort((a, b) => b.count - a.count)
      .slice(0, MAX.topics)
      .map(t => ({
        kind: 'topic', key: `t:${t.subject}::${t.topic}`, label: t.topic, sub: `${t.subject} · ${t.count} question${t.count === 1 ? '' : 's'}`,
        run: () => navigate('/pyq', { state: { startTopic: { subject: t.subject, topic: t.topic } } })
      }))
    // A question opens on its discussion page, where its solutions and doubts are
    const openQuestion = (q) => {
      setActiveDiscussionQuestionId?.(q.id)
      navigate(`/discussion?questionId=${encodeURIComponent(q.id)}`)
    }
    const questionResult = (q) => {
      const text = questionPreview(q.question)
      return {
        kind: 'question', key: `q:${q.id}`, label: text.length > 90 ? `${text.slice(0, 90)}…` : text,
        sub: `${displayQuestionCode(q)} · GATE ${q.year || ''} · ${q.subject || ''}`,
        run: () => openQuestion(q)
      }
    }
    // A pasted question code (CS-25-1-Q24, the full code, or #id) finds that
    // question in any branch, ahead of everything else
    const raw = query.trim()
    if (!raw.includes(' ') && /\d/.test(raw)) {
      const exact = (allQuestions?.length ? allQuestions : questions).filter(q => matchesQuestionRef(q, raw)).slice(0, MAX.questions)
      if (exact.length) return exact.map(questionResult)
    }
    const qs = []
    for (const q of questions) {
      if (qs.length >= MAX.questions) break
      const text = questionPreview(q.question)
      if (matchesAll(norm(`${text} ${q.subject} ${q.topic} ${q.year} ${displayQuestionCode(q)}`), terms)) qs.push(questionResult(q))
    }
    return [...pages, ...topics, ...qs]
  }, [query, topicIndex, questions, allQuestions, navigate, setActiveDiscussionQuestionId])

  useEffect(() => { setActive(0) }, [query])

  // Keep the pending search in step with what is typed; clearing the box ends it
  useEffect(() => {
    const term = query.toLowerCase().replace(/\s+/g, ' ').trim()
    const prev = pendingRef.current
    if (!term) flushRef.current(false)
    // Backspacing keeps the longer search it started from
    else if (!(prev && prev.term.startsWith(term))) pendingRef.current = { term, results: results.length }
  }, [query, results])

  // A code or id from another branch: load that branch's questions so it is found
  const loadedBranches = useAppStore(s => s.loadedBranches)
  useEffect(() => {
    const raw = query.trim().toUpperCase().replace(/^#/, '')
    if (!raw || raw.includes(' ') || !/\d/.test(raw)) return
    const parts = raw.split(/[^A-Z0-9]+/)
    const branch = /^\d+$/.test(raw) ? branchOfQuestionId(raw) : parts.find(p => BRANCHES.includes(p))
    if (branch && !loadedBranches.includes(branch)) fetchQuestions(branch)
  }, [query, loadedBranches, fetchQuestions])

  const choose = (r) => { flushSearch(true); r.run(); setOpen(false); setQuery('') }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { flushSearch(false); setOpen(false); return }
    if (!results.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(i => (i + 1) % results.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => (i - 1 + results.length) % results.length) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[active] || results[0]) }
  }

  const icons = { page: Compass, topic: Layers, question: FileText }
  const groupTitle = { page: 'Pages', topic: 'Topics', question: 'Questions' }
  const showList = open && query.trim()

  return (
    <div className="relative w-full" ref={boxRef}>
      <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
        <Search size={18} className="text-slate-400 dark:text-slate-500" />
      </span>
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label="Search questions, subjects, topics"
        aria-expanded={!!showList}
        aria-controls="header-search-results"
        aria-activedescendant={showList && results[active] ? `hs-${active}` : undefined}
        aria-autocomplete="list"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => { fetchQuestions(); setOpen(true) }}
        onKeyDown={onKeyDown}
        placeholder="Search questions, subjects, topics... (press /)"
        className="w-full h-10 pl-10 pr-4 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-input focus:outline-none focus:border-primary dark:focus:border-primary text-text-primary-light dark:text-text-primary-dark transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
      />
      {showList && (
        <div
          id="header-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 max-h-[70vh] overflow-y-auto rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-xl z-50 py-1.5"
        >
          {results.length === 0 ? (
            <p className="px-4 py-3 text-xs text-slate-500">
              {questions.length ? `No matches for "${query.trim()}". Try a topic like "deadlock", or paste a question code like CS-25-1-Q24.` : 'Loading questions…'}
            </p>
          ) : results.map((r, i) => {
            const Icon = icons[r.kind]
            const firstOfGroup = i === 0 || results[i - 1].kind !== r.kind
            return (
              <React.Fragment key={r.key}>
                {firstOfGroup && (
                  <div className="px-4 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{groupTitle[r.kind]}</div>
                )}
                <div
                  id={`hs-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(r)}
                  className={`mx-1.5 px-2.5 py-2 rounded-btn flex items-start gap-2.5 cursor-pointer text-sm ${i === active ? 'bg-primary/10' : ''}`}
                >
                  <Icon size={15} className="mt-0.5 shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block text-text-primary-light dark:text-text-primary-dark line-clamp-2">{r.label}</span>
                    {r.sub && <span className="block text-[11px] text-slate-500">{r.sub}</span>}
                  </span>
                </div>
              </React.Fragment>
            )
          })}
        </div>
      )}
    </div>
  )
}
