import { useState, useEffect, useRef, useCallback } from 'react'
import { Send, Loader2, Bot, User, AlertCircle, RotateCcw } from 'lucide-react'
import { getChatHistory, streamMessage } from '../api/client'
import type { Message } from '../types'

interface Props {
  chatId: string
  userId: string
}

function renderMarkdown(text: string): string {
  return text
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hup]|<pre|<li|<ul|<ol)(.+)$/gm, '<p>$1</p>')
}

function MessageBubble({ msg, streaming }: { msg: Message; streaming?: boolean }) {
  const isUser = msg.role === 'user'

  return (
    <div
      className={`flex items-start gap-3 animate-slide-in ${
        isUser ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Avatar */}
      <div
        className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl ${
          isUser
            ? 'bg-brand-500 shadow-md shadow-brand-500/25'
            : 'bg-white border border-border shadow-card'
        }`}
      >
        {isUser ? (
          <User size={14} className="text-white" />
        ) : (
          <Bot size={14} className="text-brand-500" />
        )}
      </div>

      {/* Bubble */}
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-brand-500 text-white rounded-tr-md'
            : 'bg-white border border-border shadow-card rounded-tl-md'
        }`}
      >
        {isUser ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
        ) : (
          <div
            className={`prose-ai ${streaming ? 'cursor-blink' : ''}`}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
          />
        )}
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 animate-slide-in">
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-white border border-border shadow-card">
        <Bot size={14} className="text-brand-500" />
      </div>
      <div className="rounded-2xl rounded-tl-md bg-white border border-border shadow-card px-4 py-3">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="block h-2 w-2 rounded-full bg-brand-300 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function ChatView({ chatId }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [error, setError] = useState('')
  const [loadingHistory, setLoadingHistory] = useState(true)

  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const streamingIdRef = useRef<string | null>(null)

  const scrollToBottom = useCallback((smooth = true) => {
    bottomRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' })
  }, [])

  useEffect(() => {
    setMessages([])
    setError('')
    setLoadingHistory(true)

    getChatHistory(chatId)
      .then((data) => {
        setMessages(data.messages)
        setTimeout(() => scrollToBottom(false), 50)
      })
      .catch(() => setError('Tarix yuklanmadi'))
      .finally(() => setLoadingHistory(false))

    return () => {
      abortRef.current?.abort()
    }
  }, [chatId, scrollToBottom])

  useEffect(() => {
    scrollToBottom()
  }, [messages.length, scrollToBottom])

  const adjustTextarea = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 160) + 'px'
  }

  const handleSend = async () => {
    const content = input.trim()
    if (!content || isStreaming) return

    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    setError('')

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMsg])
    setIsTyping(true)

    const assistantId = crypto.randomUUID()
    streamingIdRef.current = assistantId

    let started = false
    let buffer = ''

    abortRef.current = streamMessage(
      chatId,
      content,
      (token) => {
        if (!started) {
          started = true
          setIsTyping(false)
          setIsStreaming(true)
          const placeholder: Message = {
            id: assistantId,
            role: 'assistant',
            content: '',
            created_at: new Date().toISOString(),
          }
          setMessages((prev) => [...prev, placeholder])
        }
        buffer += token
        const snap = buffer
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: snap } : m)),
        )
      },
      () => {
        setIsStreaming(false)
        setIsTyping(false)
        streamingIdRef.current = null
      },
      (err) => {
        setIsStreaming(false)
        setIsTyping(false)
        setError(err)
        if (!started) {
          setMessages((prev) => prev.filter((m) => m.id !== assistantId))
        }
      },
    )
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleRetry = () => {
    setError('')
    const last = messages.findLast((m) => m.role === 'user')
    if (last) {
      setMessages((prev) => prev.filter((m) => m.id !== last.id))
      setInput(last.content)
      textareaRef.current?.focus()
    }
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {loadingHistory ? (
          <div className="flex flex-col items-center justify-center gap-3 h-full">
            <Loader2 size={28} className="animate-spin text-brand-400" />
            <p className="text-sm text-text-secondary">Yuklanmoqda...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 h-full text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 border border-brand-100">
              <Bot size={24} className="text-brand-500" />
            </div>
            <p className="text-base font-medium text-text-primary">
              Suhbat boshlandi!
            </p>
            <p className="text-sm text-text-secondary max-w-xs">
              Savolingizni yozing — AI o'qituvchi javob beradi
            </p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                msg={msg}
                streaming={isStreaming && msg.id === streamingIdRef.current}
              />
            ))}
            {isTyping && <TypingIndicator />}

            {error && (
              <div className="flex items-start gap-3 animate-slide-in">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-red-50 border border-red-100">
                  <AlertCircle size={14} className="text-error" />
                </div>
                <div className="flex-1 rounded-2xl rounded-tl-md bg-red-50 border border-red-100 px-4 py-3">
                  <p className="text-sm text-error mb-2">{error}</p>
                  <button onClick={handleRetry} className="flex items-center gap-1.5 text-xs font-medium text-error hover:underline">
                    <RotateCcw size={12} />
                    Qayta urinish
                  </button>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="border-t border-border bg-surface px-6 py-4">
        <div className="max-w-3xl mx-auto">
          <div className={`flex items-end gap-3 rounded-2xl border bg-bg px-4 py-3 transition-all ${
            isStreaming ? 'border-brand-200' : 'border-border focus-within:border-brand-400 focus-within:shadow-input'
          }`}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                adjustTextarea()
              }}
              onKeyDown={handleKeyDown}
              placeholder="Savolingizni yozing... (Enter — yuborish, Shift+Enter — yangi qator)"
              rows={1}
              disabled={isStreaming || loadingHistory}
              className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted disabled:opacity-50 leading-relaxed"
              style={{ maxHeight: '160px' }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isStreaming || loadingHistory}
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-md shadow-brand-500/25 transition-all hover:bg-brand-600 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
            >
              {isStreaming ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} />
              )}
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-text-muted">
            AI xatolik qilishi mumkin — muhim ma'lumotni tekshiring
          </p>
        </div>
      </div>
    </div>
  )
}
