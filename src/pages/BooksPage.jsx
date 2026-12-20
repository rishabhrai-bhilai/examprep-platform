import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpenText, Search, X, ChevronRight, ArrowLeft } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { findBranch } from '../utils/exams'
import { bookSubjects, readyBooks, chapterQuestions } from '../utils/books'

const norm = (s) => String(s || '').toLowerCase()

// One topic (book chapter) in a list: its number, name, whether its explanation
// is written yet, and how many PYQs the bank has on it
function TopicRow({ subject, chapter, number, pyqs, showSubject, matched }) {
  return (
    <Link
      to={`/books/${subject.slug}/${chapter.slug}`}
      className="group flex items-center gap-3 px-4 py-3 min-h-[64px] hover:bg-slate-50 dark:hover:bg-slate-900/60 focus-visible:bg-slate-50 dark:focus-visible:bg-slate-900/60 transition-colors"
    >
      <span className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${chapter.book ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
        {number}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-slate-900 dark:text-slate-100 leading-snug">{chapter.name}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          {showSubject && <span>{subject.subject}</span>}
          {matched?.length > 0 && <span className="w-full">Covers {matched.join(', ')}</span>}
          {chapter.book
            ? <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold">Ready to read</span>
            : <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-medium">Explanation coming soon</span>}
          {pyqs > 0 && <span>{pyqs} PYQs</span>}
        </span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-slate-400 group-hover:text-primary transition-colors" />
    </Link>
  )
}

// Books: pick a subject, then a topic, to read its explanation.
// Phones: subjects as a list of large buttons, then that subject's topics (with a
// back button). Wider screens: subjects on the left, topics on the right.
// The chosen subject sits in the address (?subject=), so Back returns to it.
export default function BooksPage() {
  const exam = useAppStore(s => s.exam)
  const branch = useAppStore(s => s.branch)
  const questions = useAppStore(s => s.questions)
  // CE and DA have no past papers yet: their bank loads empty
  const bankLoaded = useAppStore(s => s.loadedBranches.includes(s.branch))
  const branchName = findBranch(exam, branch)?.short || branch
  const subjects = useMemo(() => bookSubjects(branch), [branch])
  const ready = useMemo(() => readyBooks(branch), [branch])
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const listRef = useRef(null)

  const picked = subjects.find(s => s.slug === params.get('subject')) || null
  const active = picked || ready[0]?.subject || subjects[0]

  // PYQs per topic, once the question bank has loaded
  const pyqCounts = useMemo(() => {
    const m = new Map()
    if (!bankLoaded) return m
    for (const s of subjects) for (const c of s.chapters) m.set(`${s.slug}/${c.slug}`, chapterQuestions(questions, c).length)
    return m
  }, [questions, subjects, bankLoaded])

  const pick = (slug) => setParams(slug ? { subject: slug } : {})

  // On phones the topic list replaces the subject list: start at its top
  useEffect(() => {
    if (picked && window.matchMedia('(max-width: 767px)').matches) listRef.current?.scrollIntoView({ block: 'start' })
  }, [picked])

  const terms = norm(query).split(/\s+/).filter(Boolean)
  // A topic matches when every word is in its name, its subject or one of the
  // finer topics it covers (those are shown, so the match makes sense)
  const results = terms.length
    ? subjects.flatMap(s => s.chapters
      .map((c, i) => ({ s, c, i }))
      .filter(({ c }) => terms.every(t => norm(`${c.name} ${s.subject} ${c.keywords.join(' ')}`).includes(t)))
      .map(r => ({ ...r, matched: r.c.keywords.filter(k => terms.some(t => norm(k).includes(t)) && !terms.every(t => norm(`${r.c.name} ${r.s.subject}`).includes(t))).slice(0, 3) })))
    : null

  const readyCount = (s) => s.chapters.filter(c => c.book).length

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-5 font-sans">
      <div className="border-b border-slate-100 dark:border-slate-800/40 pb-4">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <BookOpenText className="text-primary" size={24} />
          <span>Books</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Every topic of GATE {branchName}, chapter by chapter, explained in plain words with diagrams, tricks and solved questions.
          {ready.length === 0 && ' Explanations for these topics are being written.'}
        </p>
      </div>

      <div className="relative">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          id="books-search"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a topic, e.g. cache or K-maps"
          aria-label="Search topics"
          autoComplete="off"
          className="w-full h-12 pl-11 pr-12 text-base rounded-input border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center rounded-btn text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {results ? (
        <section className="rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft overflow-hidden">
          <p className="px-4 py-2.5 text-xs font-semibold text-slate-500 border-b border-border-light dark:border-border-dark">
            {results.length === 1 ? '1 topic matches' : `${results.length} topics match`}
          </p>
          {results.length ? (
            <ul className="divide-y divide-border-light dark:divide-border-dark">
              {results.map(({ s, c, i, matched }) => (
                <li key={`${s.slug}/${c.slug}`}>
                  <TopicRow subject={s} chapter={c} number={i + 1} pyqs={pyqCounts.get(`${s.slug}/${c.slug}`)} showSubject matched={matched} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-8 text-sm text-center text-slate-500">No topic matches “{query}”. Try a shorter word.</p>
          )}
        </section>
      ) : (
        <>
          {ready.length > 0 && !picked && (
            <section aria-labelledby="ready-heading">
              <h2 id="ready-heading" className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Ready to read</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ready.map(({ book, subject, chapters }) => (
                  <Link
                    key={book.id}
                    to={`/books/${subject.slug}/${chapters[0].slug}`}
                    className="group rounded-card p-4 md:p-5 bg-gradient-to-br from-primary to-indigo-800 text-white shadow-soft hover:shadow-lg transition-shadow flex flex-col gap-2"
                  >
                    <span className="text-xs text-white/80">{subject.subject} · {chapters.map(c => c.name).join(' + ')}</span>
                    <span className="text-lg font-extrabold font-display leading-tight">{book.title}</span>
                    <span className="text-sm text-white/85 leading-relaxed">{book.summary}</span>
                    <span className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      {book.stats.map(x => <span key={x} className="px-2 py-0.5 rounded-full bg-white/15">{x}</span>)}
                    </span>
                    <span className="mt-1 inline-flex items-center gap-1 text-sm font-bold">
                      Start reading <ChevronRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="grid md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] gap-4 md:gap-6 items-start">
            <nav aria-label="Subjects" className={`${picked ? 'hidden md:block' : ''} md:sticky md:top-4`}>
              <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                <span className="md:hidden">Pick a subject</span>
                <span className="hidden md:inline">Subjects</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2">
                {subjects.map(s => {
                  const on = s === active
                  const r = readyCount(s)
                  return (
                    <button
                      key={s.slug}
                      type="button"
                      onClick={() => pick(s.slug)}
                      aria-current={on ? 'true' : undefined}
                      className={`w-full min-h-[56px] flex items-center gap-3 text-left px-4 py-2.5 rounded-btn border transition-colors ${
                        on
                          ? 'md:border-primary md:bg-indigo-50 md:dark:bg-indigo-950/40 border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark'
                          : 'border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:border-primary/60'
                      }`}
                    >
                      <span className="flex-1 min-w-0">
                        <span className={`block text-sm font-semibold leading-snug ${on ? 'md:text-primary' : ''} text-slate-900 dark:text-slate-100`}>{s.subject}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                          {s.chapters.length} topics{r > 0 ? ` · ${r} ready` : ''}
                        </span>
                      </span>
                      <ChevronRight size={16} className="shrink-0 text-slate-400 md:hidden" />
                    </button>
                  )
                })}
              </div>
            </nav>

            <section
              ref={listRef}
              aria-labelledby="topics-heading"
              className={`${picked ? '' : 'hidden md:block'} rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft overflow-hidden scroll-mt-4`}
            >
              <div className="flex items-center gap-1 px-2 md:px-4 py-2.5 border-b border-border-light dark:border-border-dark">
                <button
                  type="button"
                  onClick={() => pick(null)}
                  aria-label="All subjects"
                  className="md:hidden h-10 w-10 shrink-0 flex items-center justify-center rounded-btn hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <ArrowLeft size={20} />
                </button>
                <div className="min-w-0">
                  <h2 id="topics-heading" className="font-bold text-slate-900 dark:text-slate-100 truncate">{active.subject}</h2>
                  <p className="text-xs text-slate-500">
                    {active.chapters.length} topics{readyCount(active) > 0 ? ` · ${readyCount(active)} ready to read` : ' · explanations coming soon'}
                  </p>
                </div>
              </div>
              <ul className="divide-y divide-border-light dark:divide-border-dark">
                {active.chapters.map((c, i) => (
                  <li key={c.slug}>
                    <TopicRow subject={active} chapter={c} number={i + 1} pyqs={pyqCounts.get(`${active.slug}/${c.slug}`)} />
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
