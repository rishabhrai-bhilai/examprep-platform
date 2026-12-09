// "Ask AI": a small doubt-solver chat backed by Google's Gemini API (free tier).
//
// POST /api/chat  { messages: [{ role: 'user'|'assistant', content }], questionId?, answered?, branch? }
// Streams the reply back as plain text. With a questionId the model sees that
// question, its options, the official answer and the explanation, so it can help
// with the question the student is on.
//
// Needs GEMINI_API_KEY in server/.env (or on Render under Environment); get a free
// key at https://aistudio.google.com/apikey. GEMINI_MODEL picks the model (default
// below). Without a key the route answers 503 and the app shows that the assistant
// isn't set up.
import { GoogleGenAI, ApiError } from '@google/genai'

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
const MAX_TURNS = 12 // most recent messages sent to the model
const MAX_CHARS = 2000 // per message from the student

const BRANCH_NAMES = {
  CS: 'Computer Science & IT',
  EE: 'Electrical Engineering',
  EC: 'Electronics & Communication Engineering',
  ME: 'Mechanical Engineering',
  CE: 'Civil Engineering'
}

const SYSTEM = `You are Pareekshaa's study assistant for students preparing for GATE (Graduate Aptitude Test in Engineering) in India.
Help the student understand concepts and past GATE questions. Be clear, friendly and brief: short paragraphs or numbered steps, usually under 200 words unless the student asks for more.
Write maths in KaTeX: inline $...$ and display $$...$$.
When a question is attached below, use its official answer and explanation as the ground truth. If the student has not answered it yet, give hints and guide them step by step instead of revealing the answer, unless they ask for the answer outright.
If something is outside GATE preparation, answer briefly and steer back to studying. If you are not sure, say so rather than guessing.`

const LETTERS = ['A', 'B', 'C', 'D']

const formatAnswer = (q) => {
  if (q.marksToAll) return 'Marks to all (no single accepted answer)'
  if (q.type === 'MCQ' && Number.isInteger(q.answer)) return LETTERS[q.answer] || String(q.answer)
  if (q.type === 'MSQ' && Array.isArray(q.answer)) return q.answer.map(i => LETTERS[i]).join(', ')
  return String(q.answer ?? 'unknown')
}

// The attached question as context for the model
const questionContext = (q, answered) => {
  const lines = [
    `Attached question (GATE ${q.branch || 'CS'} ${q.year}${q.set && q.set !== 1 ? ` set ${q.set}` : ''}, Q${q.questionNumber}, ${q.subject}, ${q.marks} mark ${q.type}):`,
    q.question
  ]
  if (q.options?.length) q.options.forEach((o, i) => lines.push(`(${LETTERS[i]}) ${o}`))
  lines.push(`Official answer: ${formatAnswer(q)}${q.answerSource === 'unofficial' ? ' (no official key; solved by AI, may be wrong)' : ''}`)
  if (q.explanation) lines.push(`Explanation: ${q.explanation}`)
  lines.push(answered ? 'The student has already answered this question.' : 'The student has NOT answered this question yet.')
  return lines.join('\n')
}

// Gemini takes { role: 'user'|'model', parts: [{ text }] } and must start with the user
const toContents = (raw) => {
  if (!Array.isArray(raw)) return null
  const msgs = raw
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content.slice(0, MAX_CHARS) }] }))
    .slice(-MAX_TURNS)
  while (msgs.length && msgs[0].role !== 'user') msgs.shift()
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return null
  return msgs
}

export function registerChatRoutes(app, { questions, requireAuth, limiter }) {
  const byId = new Map(questions.map(q => [q.id, q]))
  const ai = process.env.GEMINI_API_KEY
    ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      // Only for local testing against a stand-in server
      ...(process.env.GEMINI_BASE_URL ? { httpOptions: { baseUrl: process.env.GEMINI_BASE_URL } } : {})
    })
    : null

  app.get('/api/chat/status', (req, res) => res.status(200).json({ enabled: !!ai, model: MODEL }))

  app.post('/api/chat', requireAuth, limiter, async (req, res) => {
    if (!ai) return res.status(503).json({ error: "The AI assistant isn't set up on this server yet." })
    const contents = toContents(req.body?.messages)
    if (!contents) return res.status(400).json({ error: 'Send at least one message.' })

    const question = byId.get(Number(req.body?.questionId)) || null
    const branch = BRANCH_NAMES[String(req.body?.branch || question?.branch || 'CS').toUpperCase()] || BRANCH_NAMES.CS
    const systemInstruction = `${SYSTEM}\n\nThe student is preparing for GATE ${branch}.${question ? `\n\n${questionContext(question, !!req.body?.answered)}` : ''}`

    const abort = new AbortController()
    res.on('close', () => { if (!res.writableEnded) abort.abort() })

    try {
      const stream = await ai.models.generateContentStream({
        model: MODEL,
        contents,
        config: { systemInstruction, maxOutputTokens: 2048, abortSignal: abort.signal }
      })
      let wrote = false
      let finish = null
      let blocked = null
      for await (const chunk of stream) {
        const text = chunk.text
        if (text) {
          if (!wrote) {
            res.setHeader('Content-Type', 'text/plain; charset=utf-8')
            res.setHeader('Cache-Control', 'no-cache')
            res.setHeader('X-Accel-Buffering', 'no')
            wrote = true
          }
          res.write(text)
          res.flush?.() // the compression middleware buffers otherwise
        }
        finish = chunk.candidates?.[0]?.finishReason || finish
        blocked = chunk.promptFeedback?.blockReason || blocked
      }
      if (!wrote) {
        const error = blocked || finish === 'SAFETY'
          ? "Sorry, I can't help with that one. Try asking about the concept in another way."
          : 'No reply came back. Please try again.'
        return res.status(502).json({ error })
      }
      if (finish === 'MAX_TOKENS') res.write('\n\n(The answer was cut short. Ask me to continue.)')
      else if (finish === 'SAFETY') res.write("\n\n(The rest of this answer was blocked by the model's safety filter.)")
      res.end()
    } catch (err) {
      if (abort.signal.aborted) return
      let message = 'The AI assistant is unavailable right now. Please try again in a moment.'
      if (err instanceof ApiError && err.status === 429) message = 'The AI assistant has hit its free usage limit. Please try again in a minute.'
      else if (err instanceof ApiError && (err.status === 400 || err.status === 403) && /api key/i.test(err.message)) message = "The AI assistant's API key isn't valid. Ask the site admin to check it."
      console.error('Chat error:', err?.status || '', err?.message || err)
      if (!res.headersSent) res.status(502).json({ error: message })
      else res.end(`\n\n${message}`)
    }
  })
}
