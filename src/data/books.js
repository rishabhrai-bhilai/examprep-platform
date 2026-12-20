// Written explanations ("books") shown in the Books section. Each book is a
// self-contained page under public/book-content/ and covers one or more chapters
// of a subject: `chapters` maps a chapter name (exactly as in
// shared/syllabusChapters*.js) to the section of the page it opens at ('' = top).
// Every chapter without a book here shows "Explanation coming soon".
export const BOOKS = [
  {
    id: 'cs-boolean-algebra',
    branch: 'CS',
    subject: 'Digital Logic',
    title: 'Boolean algebra, made simple',
    file: '/book-content/cs/digital-logic/boolean-algebra.html',
    chapters: { 'Boolean Algebra': '', 'K-Maps': 'kmap' },
    summary: 'Laws, gates, De Morgan, XOR, duality, canonical forms, counting functions, NAND/NOR, K-maps and prime implicants, in plain words with diagrams.',
    stats: ['11 chapters', 'Trick sheet', '28 solved questions']
  }
]
