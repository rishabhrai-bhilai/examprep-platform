// Renders every piece of maths in the question banks with KaTeX, the way the
// app's QuestionText does, and lists what fails: KaTeX parse errors, a stray
// unmatched $, and LaTeX commands written outside $...$ (shown as raw text).
// Usage: node scripts/check-latex.mjs [--json out.json]
import fs from 'node:fs'
import katex from 'katex'

// KaTeX notes symbols like ₹ that it draws from a fallback font; they render fine
const warn = console.warn
console.warn = (...a) => { if (!/character metrics|LaTeX-incompatible/.test(String(a[0]))) warn(...a) }

const FILES = ['src/data/questions.json', 'src/data/questions_ee.json', 'src/data/questions_ec.json',
  'src/data/questions_me.json', 'src/data/questions_ce.json', 'src/data/questions_da.json', 'shared/originalQuestions.json']
const FIELDS = ['question', 'explanation', 'answer']

const tryRender = (math, displayMode) => {
  try {
    katex.renderToString(math, { displayMode, throwOnError: true, strict: 'ignore', trust: false })
    return null
  } catch (e) {
    return String(e.message || e).replace(/^KaTeX parse error: /, '')
  }
}

// Text the app shows as text, not code
const trimMath = (m) => m.replace(/^\s+/, '').replace(/(?<!\\)\s+$/, '')

const withoutCode = (t) => t.replace(/!\[[^\]\n]*\]\([^)\n]*\)/g, ' ').replace(/'\\[a-z0]'/g, ' ').replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]+`/g, ' ')
  .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')

const INLINE = /(?<!\\)\$\$(?:[^$\\]|\\[\s\S])+\$\$|(?<!\\)\$(?:[^$\\]|\\[\s\S])+\$/g
// Commands QuestionText turns into symbols outside maths, or harmless escapes
const OK_OUTSIDE = new Set(['_', '$', '%', '&', '#', '{', '}', ' ', ',', 'n', 't']) // n, t: a "\n" in a quoted string

export function checkText(text) {
  const problems = []
  if (typeof text !== 'string' || !text) return problems
  let t = withoutCode(text).replace(/(?<!\\)\\(?=\r?\n)/g, '')
  // Display blocks: $$ alone on a line (possibly over several lines)
  t = t.replace(/(^|\n)[ \t]*\$\$([\s\S]*?)\$\$[ \t]*(?=\n|$)/g, (m, pre, math) => {
    const err = tryRender(math.trim(), true)
    if (err) problems.push({ kind: 'katex', math: math.trim().slice(0, 160), err })
    return pre + ' '
  })
  t = t.replace(INLINE, (m) => {
    const display = m.startsWith('$$') && m.endsWith('$$') && m.length > 4
    const math = trimMath(display ? m.slice(2, -2) : m.slice(1, -1))
    if (!math) return ' '
    const err = tryRender(display ? `\\displaystyle ${math}` : math, false)
    if (err) problems.push({ kind: 'katex', math: math.slice(0, 160), err })
    return ' '
  })
  // Bare matrices are rendered by KaTeX too
  t = t.replace(/\\begin\{(bmatrix|pmatrix|vmatrix|matrix)\}[\s\S]*?\\end\{\1\}/g, (m) => {
    const err = tryRender(m, false)
    if (err) problems.push({ kind: 'katex', math: m.slice(0, 160), err })
    return ' '
  })
  const dollars = (t.match(/(?<!\\)\$/g) || []).length
  if (dollars) problems.push({ kind: 'stray-dollar', context: t.slice(Math.max(0, t.search(/(?<!\\)\$/) - 40), t.search(/(?<!\\)\$/) + 40) })
  const cmds = [...t.matchAll(/\\([a-zA-Z]+)/g)].map(m => m[1]).filter(c => !OK_OUTSIDE.has(c))
  if (cmds.length) {
    const at = t.indexOf('\\' + cmds[0])
    problems.push({ kind: 'raw-command', commands: [...new Set(cmds)].slice(0, 6), context: t.slice(Math.max(0, at - 40), at + 50) })
  }
  return problems
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())
if (isMain) {
  const out = []
  const tally = {}
  for (const file of FILES) {
    if (!fs.existsSync(file)) continue
    const list = JSON.parse(fs.readFileSync(file, 'utf8'))
    for (const q of list) {
      const texts = FIELDS.map(f => [f, q[f]]).concat((q.options || []).map((o, i) => [`option ${i + 1}`, o]))
      for (const [field, text] of texts) {
        for (const p of checkText(typeof text === 'string' ? text : '')) {
          out.push({ file, id: q.id, code: q.code, field, ...p })
          tally[`${file} ${p.kind}`] = (tally[`${file} ${p.kind}`] || 0) + 1
        }
      }
    }
  }
  for (const [k, n] of Object.entries(tally)) console.log(n.toString().padStart(5), k)
  console.log(out.length ? `${out.length} problem(s)` : 'No LaTeX problems found')
  const j = process.argv.indexOf('--json')
  if (j !== -1) fs.writeFileSync(process.argv[j + 1], JSON.stringify(out, null, 1))
  process.exitCode = out.some(p => p.kind === 'katex') ? 1 : 0
}
