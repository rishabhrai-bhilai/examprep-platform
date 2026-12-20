import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, ListTree, ExternalLink, X, Hourglass, Target, BookOpenText, Loader2 } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { bookSubjects, readyBooks, chapterQuestions, bookSrc } from '../utils/books'

// A book's page without its theme and section, e.g. /book-content/cs/digital-logic/boolean-algebra.html
const pageOf = (src) => src.split(/[?#]/)[0]

// The topic switcher: every topic of a subject (any subject can be picked at the
// top), the open one marked. A sheet from the bottom on phones, a panel on the
// right from tablet size up.
function TopicSheet({ subjects, subject, chapter, onClose, onPractise, pyqs }) {
  const [shown, setShown] = useState(subject)
  const panelRef = useRef(null)
  const currentRef = useRef(null)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    panelRef.current?.focus()
    currentRef.current?.scrollIntoView({ block: 'center' })
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="topic-sheet-title">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 max-h-[85dvh] md:inset-x-auto md:right-4 md:top-20 md:bottom-4 md:w-[400px] md:max-h-none flex flex-col rounded-t-modal md:rounded-modal bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark shadow-2xl outline-none"
      >
        <div className="md:hidden mx-auto mt-2 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
        <div className="flex items-center gap-2 px-4 pt-3 pb-2">
          <h2 id="topic-sheet-title" className="flex-1 font-bold text-slate-900 dark:text-slate-100">Pick a topic</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="h-10 w-10 -mr-2 flex items-center justify-center rounded-btn text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={20} />
          </button>
        </div>
        <div className="px-4 pb-3 border-b border-border-light dark:border-border-dark">
          <label htmlFor="topic-sheet-subject" className="sr-only">Subject</label>
          <select
            id="topic-sheet-subject"
            value={shown.slug}
            onChange={(e) => setShown(subjects.find(s => s.slug === e.target.value) || subject)}
            className="w-full h-11 px-3 text-base rounded-input border border-border-light dark:border-border-dark bg-bg-light dark:bg-bg-dark text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            {subjects.map(s => <option key={s.slug} value={s.slug}>{s.subject}</option>)}
          </select>
        </div>
        <ul className="flex-1 overflow-y-auto overscroll-contain py-1">
          {shown.chapters.map((c, i) => {
            const current = shown === subject && c === chapter
            return (
              <li key={c.slug}>
                <Link
                  ref={current ? currentRef : undefined}
                  to={`/books/${shown.slug}/${c.slug}`}
                  onClick={onClose}
                  aria-current={current ? 'page' : undefined}
                  className={`flex items-center gap-3 px-4 min-h-[56px] py-2 transition-colors ${current ? 'bg-indigo-50 dark:bg-indigo-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'}`}
                >
                  <span className={`h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${c.book ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>{i + 1}</span>
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm font-semibold leading-snug ${current ? 'text-primary' : 'text-slate-900 dark:text-slate-100'}`}>{c.name}</span>
                    <span className={`block text-xs ${c.book ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>
                      {c.book ? 'Ready to read' : 'Explanation coming soon'}
                    </span>
                  </span>
                  {current && <span className="text-[11px] font-bold text-primary">Open</span>}
                </Link>
              </li>
            )
          })}
        </ul>
        {onPractise && (
          <div className="shrink-0 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-border-light dark:border-border-dark">
            <button type="button" onClick={onPractise} className="w-full h-11 rounded-btn border border-border-light dark:border-border-dark font-semibold text-sm text-slate-700 dark:text-slate-200 hover:border-primary inline-flex items-center justify-center gap-2">
              <Target size={16} /> Practise PYQs on {chapter.name}{pyqs ? ` (${pyqs})` : ''}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// One topic of the Books section: the written explanation when there is one,
// shown in a frame below a bar for moving between topics; otherwise a
// "coming soon" card with a way to practise the topic's PYQs.
export default function BookReaderPage() {
  const { subjectSlug, chapterSlug } = useParams()
  const navigate = useNavigate()
  const branch = useAppStore(s => s.branch)
  const theme = useAppStore(s => s.theme)
  const questions = useAppStore(s => s.questions)
  const bankLoaded = useAppStore(s => s.loadedBranches.includes(s.branch))
  const subjects = useMemo(() => bookSubjects(branch), [branch])
  const subject = subjects.find(s => s.slug === subjectSlug)
  const index = subject ? subject.chapters.findIndex(c => c.slug === chapterSlug) : -1
  const chapter = index >= 0 ? subject.chapters[index] : null
  const prev = index > 0 ? subject.chapters[index - 1] : null
  const next = subject && index >= 0 && index < subject.chapters.length - 1 ? subject.chapters[index + 1] : null

  const [sheetOpen, setSheetOpen] = useState(false)
  const closeSheet = useCallback(() => setSheetOpen(false), [])
  // null until the branch's bank has loaded (CE and DA have no past papers yet: 0)
  const pyqs = useMemo(() => (chapter && bankLoaded ? chapterQuestions(questions, chapter).length : null), [chapter, questions, bankLoaded])

  // The frame keeps its page while only the section changes (Boolean Algebra and
  // K-Maps are one book), so moving between them scrolls instead of reloading
  const frameRef = useRef(null)
  const wanted = chapter?.book ? bookSrc(chapter, theme) : ''
  const [src, setSrc] = useState(wanted)
  const [loading, setLoading] = useState(!!wanted)
  const shownRef = useRef({ page: pageOf(wanted), chapter })

  useEffect(() => {
    const shown = shownRef.current
    if (shown.chapter === chapter) return
    shownRef.current = { page: pageOf(wanted), chapter }
    if (wanted && shown.page === pageOf(wanted)) {
      const target = chapter.anchor && frameRef.current?.contentDocument?.getElementById(chapter.anchor)
      if (target) target.scrollIntoView({ block: 'start' })
      else frameRef.current?.contentWindow?.scrollTo(0, 0)
      return
    }
    setSrc(wanted)
    setLoading(!!wanted)
    // only when the topic changes; the theme is applied to the open page below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter])

  // Follow the app's light/dark switch without reloading the book
  const applyTheme = useCallback(() => {
    const doc = frameRef.current?.contentDocument
    if (doc?.documentElement) doc.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light'
  }, [theme])
  useEffect(applyTheme, [applyTheme])

  if (!subject || !chapter) return <Navigate to={subject ? `/books?subject=${subject.slug}` : '/books'} replace />

  const practise = () => navigate('/pyq', {
    state: { startTopic: { subject: subject.subject, topic: chapter.name, tags: chapter.tags, scheme: chapter.scheme, label: `Topic: ${chapter.name}` } }
  })
  const canPractise = pyqs === null || pyqs > 0
  const otherReady = readyBooks(branch).filter(r => !r.chapters.includes(chapter))
  const chapterLink = (c) => `/books/${subject.slug}/${c.slug}`
  const navBtn = 'h-10 w-10 shrink-0 flex items-center justify-center rounded-btn text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors'

  return (
    <div className="h-full flex flex-col font-sans">
      <div className="shrink-0 flex items-center gap-1 md:gap-2 px-2 md:px-4 py-2 border-b border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark">
        <Link to={`/books?subject=${subject.slug}`} aria-label={`All ${subject.subject} topics`} title={`All ${subject.subject} topics`} className={navBtn}>
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0 px-1">
          <h1 className="font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">{chapter.name}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{subject.subject} · Topic {index + 1} of {subject.chapters.length}</p>
        </div>
        {chapter.book && canPractise && (
          <button type="button" onClick={practise} className="hidden lg:inline-flex items-center gap-1.5 h-10 px-3 rounded-btn text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <Target size={16} /> Practise PYQs{pyqs ? ` (${pyqs})` : ''}
          </button>
        )}
        {[[prev, 'Previous', ChevronLeft], [next, 'Next', ChevronRight]].map(([c, label, Icon]) => c ? (
          <Link key={label} to={chapterLink(c)} aria-label={`${label} topic: ${c.name}`} title={`${label}: ${c.name}`} className={`hidden md:flex ${navBtn}`}>
            <Icon size={20} />
          </Link>
        ) : (
          <span key={label} aria-hidden="true" className={`hidden md:flex ${navBtn} opacity-30 pointer-events-none`}><Icon size={20} /></span>
        ))}
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          className="shrink-0 inline-flex items-center gap-1.5 h-10 px-3 rounded-btn bg-primary text-white text-sm font-bold hover:bg-primary-hover active:scale-95 transition"
        >
          <ListTree size={17} /> <span>Topics</span>
        </button>
        {chapter.book && (
          <a href={bookSrc(chapter, theme)} target="_blank" rel="noopener" aria-label="Open the book full screen in a new tab" title="Open in a new tab" className={navBtn}>
            <ExternalLink size={18} />
          </a>
        )}
      </div>

      {chapter.book ? (
        <div className="relative flex-1 min-h-0 bg-white dark:bg-[#0f1217]">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={18} className="animate-spin" /> Opening the book…
            </div>
          )}
          {src && (
            <iframe
              ref={frameRef}
              key={pageOf(src)}
              src={src}
              title={`${chapter.book.title}: ${chapter.name}`}
              onLoad={() => { applyTheme(); setLoading(false) }}
              className={`block w-full h-full border-0 transition-opacity ${loading ? 'opacity-0' : 'opacity-100'}`}
            />
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="max-w-xl mx-auto p-4 md:p-8 space-y-4">
            <section className="rounded-card border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark shadow-soft p-5 md:p-6 text-center">
              <span className="mx-auto h-12 w-12 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Hourglass size={22} />
              </span>
              <h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-slate-100">Explanation coming soon</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                The plain-words explanation of <span className="font-semibold text-slate-700 dark:text-slate-200">{chapter.name}</span> is being written.
                {canPractise ? ' Till then, practise its previous-year questions with full solutions.' : ' Till then, test yourself on it in a topic test.'}
              </p>
              <div className="mt-5 flex flex-col sm:flex-row gap-2 justify-center">
                {canPractise ? (
                  <button type="button" onClick={practise} className="h-12 px-5 rounded-btn bg-primary hover:bg-primary-hover text-white font-bold inline-flex items-center justify-center gap-2 active:scale-95 transition">
                    <Target size={18} /> Practise PYQs{pyqs ? ` (${pyqs})` : ''}
                  </button>
                ) : (
                  <Link to="/mock-tests" className="h-12 px-5 rounded-btn bg-primary hover:bg-primary-hover text-white font-bold inline-flex items-center justify-center gap-2 active:scale-95 transition">
                    <Target size={18} /> Topic tests
                  </Link>
                )}
                <button type="button" onClick={() => setSheetOpen(true)} className="h-12 px-5 rounded-btn border border-border-light dark:border-border-dark font-semibold text-slate-700 dark:text-slate-200 hover:border-primary inline-flex items-center justify-center gap-2">
                  <ListTree size={18} /> Other topics
                </button>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-2">
              {prev ? (
                <Link to={chapterLink(prev)} className="min-h-[56px] flex items-center gap-2 px-3 py-2 rounded-btn border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:border-primary">
                  <ChevronLeft size={18} className="shrink-0 text-slate-400" />
                  <span className="min-w-0"><span className="block text-[11px] text-slate-500">Previous</span><span className="block text-sm font-semibold truncate">{prev.name}</span></span>
                </Link>
              ) : <span />}
              {next ? (
                <Link to={chapterLink(next)} className="min-h-[56px] flex items-center justify-end gap-2 px-3 py-2 rounded-btn border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:border-primary text-right">
                  <span className="min-w-0"><span className="block text-[11px] text-slate-500">Next</span><span className="block text-sm font-semibold truncate">{next.name}</span></span>
                  <ChevronRight size={18} className="shrink-0 text-slate-400" />
                </Link>
              ) : <span />}
            </div>

            {otherReady.length > 0 && (
              <section>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Ready to read now</h3>
                <div className="space-y-2">
                  {otherReady.map(({ book, subject: s, chapters }) => (
                    <Link key={book.id} to={`/books/${s.slug}/${chapters[0].slug}`} className="flex items-center gap-3 p-3 rounded-btn border border-border-light dark:border-border-dark bg-card-light dark:bg-card-dark hover:border-primary">
                      <span className="h-10 w-10 shrink-0 rounded-full bg-primary text-white flex items-center justify-center"><BookOpenText size={18} /></span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{book.title}</span>
                        <span className="block text-xs text-slate-500 truncate">{s.subject} · {chapters.map(c => c.name).join(', ')}</span>
                      </span>
                      <ChevronRight size={16} className="shrink-0 text-slate-400" />
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      {sheetOpen && <TopicSheet subjects={subjects} subject={subject} chapter={chapter} onClose={closeSheet} onPractise={chapter.book && canPractise ? practise : null} pyqs={pyqs} />}
    </div>
  )
}
