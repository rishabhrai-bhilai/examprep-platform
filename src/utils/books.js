import { SUBJECTS_BY_BRANCH } from './subjects'
import { hasTag } from './topics'
import { SYLLABUS_CHAPTERS } from '../../shared/syllabusChapters.js'
import { SYLLABUS_CHAPTERS_EE } from '../../shared/syllabusChaptersEE.js'
import { SYLLABUS_CHAPTERS_EC, SYLLABUS_CHAPTERS_ME, EXTRA_TOPICS } from '../../shared/syllabusChaptersECME.js'
import { SYLLABUS_CHAPTERS_CE, SYLLABUS_CHAPTERS_DA, CE_MATH_SKIP } from '../../shared/syllabusChaptersCEDA.js'
import { BOOKS } from '../data/books'

// The Books section: one written explanation per chapter, in the order of a
// standard GATE book. Chapters come from the same lists the topic papers use
// (shared/syllabusChapters*.js). General Aptitude is shared by every branch
// (CS list); EC, ME and CE take Engineering Mathematics from EE, as their
// papers do (CE without Complex Variables, which its syllabus leaves out).
// A chapter with no book in src/data/books.js shows "Explanation coming soon".

export const slugify = (s) => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const OWN_CHAPTERS = { CS: SYLLABUS_CHAPTERS, EE: SYLLABUS_CHAPTERS_EE, EC: SYLLABUS_CHAPTERS_EC, ME: SYLLABUS_CHAPTERS_ME, CE: SYLLABUS_CHAPTERS_CE, DA: SYLLABUS_CHAPTERS_DA }

function chaptersFor(branch, subject) {
  const own = OWN_CHAPTERS[branch]?.[subject]
  if (own) return own
  if (subject === 'General Aptitude') return SYLLABUS_CHAPTERS[subject]
  if (subject === 'Engineering Mathematics' && (branch === 'EC' || branch === 'ME')) return SYLLABUS_CHAPTERS_EE[subject]
  if (subject === 'Engineering Mathematics' && branch === 'CE') return SYLLABUS_CHAPTERS_EE[subject].filter(c => !CE_MATH_SKIP.includes(c.name))
  return null
}

// The question-bank tags of a chapter, for "practise this chapter's PYQs".
// GATE CS questions carry the chapter itself as a tag (the 'chapters' scheme);
// the other branches' questions carry the topic names the chapter lists.
function practiceTags(branch, subject, chapter) {
  if (branch === 'CS') return { tags: [{ subject, topic: chapter.name }], scheme: 'chapters' }
  const extra = branch === 'EC' || branch === 'ME' ? EXTRA_TOPICS[subject]?.[chapter.name] || [] : []
  const tags = [...(chapter.topics || []), ...extra].map(t => {
    const i = t.indexOf(': ')
    return i > 0 ? { subject: t.slice(0, i), topic: t.slice(i + 2) } : { subject, topic: t }
  })
  return { tags, scheme: undefined }
}

const BOOK_INDEX = new Map()
for (const book of BOOKS) {
  for (const [chapter, anchor] of Object.entries(book.chapters)) {
    BOOK_INDEX.set(`${book.branch}::${book.subject}::${chapter}`, { book, anchor })
  }
}

// The finer topic names a chapter covers ("Cache Memory" in Memory Organization),
// so searching for a familiar topic finds its chapter
function keywords(branch, subject, chapter) {
  const extra = branch === 'EC' || branch === 'ME' ? EXTRA_TOPICS[subject]?.[chapter.name] || [] : []
  const names = [...(chapter.topics || []), ...extra].map(t => t.slice(t.indexOf(': ') + 1).trim())
  return [...new Set(names)].filter(n => n.toLowerCase() !== chapter.name.toLowerCase())
}

/** [{ subject, slug, chapters: [{ name, slug, book, anchor, keywords, tags, scheme }] }] for a branch */
export function bookSubjects(branch = 'CS') {
  const subjects = SUBJECTS_BY_BRANCH[branch] || SUBJECTS_BY_BRANCH.CS
  return subjects
    .map(subject => {
      const list = chaptersFor(branch, subject)
      if (!list) return null
      const chapters = list.map(c => {
        const found = BOOK_INDEX.get(`${branch}::${subject}::${c.name}`)
        return { name: c.name, slug: slugify(c.name), book: found?.book || null, anchor: found?.anchor || '', keywords: keywords(branch, subject, c), ...practiceTags(branch, subject, c) }
      })
      return { subject, slug: slugify(subject), chapters }
    })
    .filter(Boolean)
}

/** The books written for a branch, each with the first chapter it opens at */
export function readyBooks(branch = 'CS') {
  const subjects = bookSubjects(branch)
  return BOOKS.filter(b => b.branch === branch).map(book => {
    const s = subjects.find(x => x.subject === book.subject)
    const chapters = s ? s.chapters.filter(c => c.book === book) : []
    return { book, subject: s, chapters }
  }).filter(r => r.subject && r.chapters.length)
}

/** Questions of the bank that belong to a chapter */
export const chapterQuestions = (questions, chapter) =>
  (questions || []).filter(q => chapter.tags.some(t => hasTag(q, t.subject, t.topic, chapter.scheme)))

/** The address the reader loads: the book's page, in the app's theme, at the chapter's section */
export const bookSrc = (chapter, theme) =>
  `${chapter.book.file}?theme=${theme === 'dark' ? 'dark' : 'light'}${chapter.anchor ? `#${chapter.anchor}` : ''}`
