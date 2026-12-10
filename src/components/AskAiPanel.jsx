import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles, X, Send, Square, RotateCcw, Link2Off } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { useAuthStore } from '../store/useAuthStore'
import QuestionText from './QuestionText'
import { displayQuestionCode } from '../../shared/questionCodes.js'

// "Ask AI": a side panel chat with the doubt solver (POST /api/chat, Gemini API).
// Opened from a practice question (the model then sees that question, its answer and
// explanation) or from the floating button for general questions about the branch.
// Each attached question keeps its own conversation while the app is open.
const conversations = new Map() // key: question id or 'general' -> [{ role, content }]

const STARTERS = {
  question: ['Explain the question', 'Give me a hint', 'Explain the concept behind this', 'Why is the answer correct?'],
  general: ['Make me a 4-week study plan', 'Which topics carry the most marks?', 'Explain a concept I find hard']
}

let statusPromise = null
const fetchStatus = () => {
  if (!statusPromise) {
    statusPromise = fetch('/api/chat/status').then(r => (r.ok ? r.json() : { enabled: false })).catch(() => ({ enabled: false }))
  }
  return statusPromise
}

export default function AskAiPanel() {
  const { aiChat, closeAiChat, detachAiQuestion, allQuestions, branch } = useAppStore()
  const { isAuthenticated, openAuthPrompt } = useAuthStore()
  const question = useMemo(
    () => (aiChat.questionId ? (allQuestions || []).find(q => q.id === aiChat.questionId) : null),
    [aiChat.questionId, allQuestions]
  )
  const key = question ? question.id : `general-${branch}`
  const [messages, setMessages] = useState(() => conversations.get(key) || [])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState('')
  const [enabled, setEnabled] = useState(null)
  const abortRef = useRef(null)
  const listRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => { if (aiChat.open) fetchStatus().then(s => setEnabled(!!s.enabled)) }, [aiChat.open])

  // Switching question (or branch) switches conversation
  useEffect(() => {
    abortRef.current?.abort()
    setMessages(conversations.get(key) || [])
    setError('')
    setInput('')
  }, [key])

  useEffect(() => { conversations.set(key, messages) }, [key, messages])
  useEffect(() => { listRef.current?.scrollTo(0, listRef.current.scrollHeight) }, [messages])
  useEffect(() => { if (aiChat.open) setTimeout(() => inputRef.current?.focus(), 50) }, [aiChat.open, key])
  useEffect(() => {
    if (!aiChat.open) return
    const onKey = (e) => { if (e.key === 'Escape') closeAiChat() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [aiChat.open, closeAiChat])

  if (!aiChat.open) return null

  const send = async (text) => {
    const content = (text ?? input).trim()
    if (!content || streaming) return
    if (!isAuthenticated) {
      openAuthPrompt('ask the AI assistant', 'Please register or log in to ask the AI assistant your doubts.')
      return
    }
    const history = [...messages, { role: 'user', content }]
    setMessages([...history, { role: 'assistant', content: '' }])
    setInput('')
    setError('')
    setStreaming(true)
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token') || ''}`
        },
        body: JSON.stringify({ messages: history, questionId: question?.id ?? null, answered: !!aiChat.answered, branch }),
        signal: controller.signal
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'The AI assistant is unavailable right now.')
      }
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let reply = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        reply += decoder.decode(value, { stream: true })
        setMessages([...history, { role: 'assistant', content: reply }])
      }
      if (!reply.trim()) throw new Error('No reply came back. Please try again.')
    } catch (e) {
      if (e.name === 'AbortError') {
        setMessages(prev => (prev.at(-1)?.content ? prev : prev.slice(0, -1)))
      } else {
        setMessages(prev => prev.slice(0, -1))
        setError(e.message)
        setInput(content)
      }
    } finally {
      setStreaming(false)
      abortRef.current = null
    }
  }

  const reset = () => { abortRef.current?.abort(); setMessages([]); setError('') }
  const starters = STARTERS[question ? 'question' : 'general']

  return (
    <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-label="Ask AI">
      <div className="absolute inset-0 bg-slate-900/30 md:bg-transparent" onClick={closeAiChat} />
      <div className="relative h-full w-full md:w-[420px] bg-card-light dark:bg-card-dark border-l border-border-light dark:border-border-dark shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border-light dark:border-border-dark">
          <span className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Sparkles size={18} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm text-text-primary-light dark:text-text-primary-dark">Ask AI</p>
            <p className="text-[11px] text-slate-500">Doubt solver · Gemini · can make mistakes</p>
          </div>
          {messages.length > 0 && (
            <button onClick={reset} title="New chat" aria-label="New chat" className="h-8 w-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
              <RotateCcw size={15} />
            </button>
          )}
          <button onClick={closeAiChat} title="Close" aria-label="Close" className="h-8 w-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={17} />
          </button>
        </div>

        {/* Attached question */}
        {question && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-btn border border-primary/30 bg-indigo-50/60 dark:bg-indigo-950/30 flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-primary">About this question</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {displayQuestionCode(question)} · {question.subject}
              </p>
            </div>
            <button onClick={detachAiQuestion} title="Ask without this question" aria-label="Ask without this question" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 mt-0.5">
              <Link2Off size={14} />
            </button>
          </div>
        )}

        {/* Messages */}
        <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {enabled === false && (
            <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-btn px-3 py-2">
              The AI assistant isn&apos;t set up on this server yet (it needs a Gemini API key).
            </p>
          )}
          {messages.length === 0 && (
            <div className="text-center pt-6 space-y-4">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {question ? 'Stuck on this question? Ask for a hint, the concept, or a full solution.' : 'Ask anything about your GATE preparation.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {starters.map(s => (
                  <button key={s} onClick={() => send(s)} disabled={enabled === false}
                    className="text-xs font-semibold px-3 py-1.5 rounded-full border border-border-light dark:border-border-dark hover:border-primary/60 hover:text-primary disabled:opacity-50 transition-colors">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${
                m.role === 'user'
                  ? 'bg-primary text-white rounded-br-md whitespace-pre-wrap'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 rounded-bl-md'
              }`}>
                {m.role === 'user'
                  ? m.content
                  : m.content
                    ? <QuestionText text={m.content} className="text-sm" />
                    : <span className="inline-flex gap-1 py-1" aria-label="Thinking"><Dot /><Dot d="150ms" /><Dot d="300ms" /></span>}
              </div>
            </div>
          ))}
          {error && <p className="text-xs text-error bg-error/10 border border-error/20 rounded-btn px-3 py-2">{error}</p>}
        </div>

        {/* Input */}
        <form onSubmit={(e) => { e.preventDefault(); send() }} className="p-3 border-t border-border-light dark:border-border-dark flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            rows={1}
            maxLength={2000}
            placeholder={question ? 'Ask about this question…' : 'Ask a doubt…'}
            aria-label="Your message"
            className="flex-1 resize-none max-h-32 rounded-btn border border-border-light dark:border-border-dark bg-bg-light dark:bg-bg-dark px-3 py-2 text-sm focus:outline-none focus:border-primary"
          />
          {streaming ? (
            <button type="button" onClick={() => abortRef.current?.abort()} title="Stop" aria-label="Stop" className="h-10 w-10 rounded-btn bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
              <Square size={15} />
            </button>
          ) : (
            <button type="submit" disabled={!input.trim() || enabled === false} title="Send" aria-label="Send" className="h-10 w-10 rounded-btn bg-primary hover:bg-primary-hover text-white flex items-center justify-center disabled:opacity-50">
              <Send size={16} />
            </button>
          )}
        </form>
      </div>
    </div>
  )
}

const Dot = ({ d = '0ms' }) => (
  <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: d }} />
)
