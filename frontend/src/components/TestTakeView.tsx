import { useState } from 'react'
import { ChevronRight, ChevronLeft, Send, Loader2, X } from 'lucide-react'

interface Question {
  id: number
  type: string
  question: string
  options?: string[]
  max_score?: number
}

interface Props {
  title: string
  questions: Question[]
  onSubmit: (answers: Record<string, unknown>) => Promise<void>
  onCancel: () => void
}

export default function TestTakeView({ title, questions, onSubmit, onCancel }: Props) {
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [submitting, setSubmitting] = useState(false)

  const q = questions[current]
  const progress = ((current + 1) / questions.length) * 100
  const key = String(q.id)
  const ans = answers[key]

  const setAnswer = (val: unknown) => setAnswers((prev) => ({ ...prev, [key]: val }))

  const toggleMulti = (option: string) => {
    const current = (ans as string[] | undefined) ?? []
    if (current.includes(option)) {
      setAnswer(current.filter((x) => x !== option))
    } else {
      setAnswer([...current, option])
    }
  }

  const hasAnswer = () => {
    if (!ans) return false
    if (Array.isArray(ans)) return ans.length > 0
    if (typeof ans === 'string') return ans.trim().length > 0
    return true
  }

  const handleNext = () => {
    if (current < questions.length - 1) setCurrent(current + 1)
  }

  const handlePrev = () => {
    if (current > 0) setCurrent(current - 1)
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      await onSubmit(answers)
    } finally {
      setSubmitting(false)
    }
  }

  const isLast = current === questions.length - 1
  const answeredCount = Object.keys(answers).filter((k) => {
    const v = answers[k]
    if (Array.isArray(v)) return v.length > 0
    if (typeof v === 'string') return v.trim().length > 0
    return !!v
  }).length

  return (
    <div className="flex flex-1 flex-col overflow-hidden animate-fade-in">
      {/* Top bar */}
      <div className="border-b border-border bg-surface px-6 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Test</p>
              <p className="text-sm font-semibold text-text-primary truncate max-w-xs">{title}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-text-secondary">
                {answeredCount}/{questions.length} javoblandi
              </span>
              <button
                onClick={onCancel}
                className="btn-ghost text-text-muted hover:text-error p-1.5"
                title="Bekor qilish"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-bg overflow-hidden border border-border">
              <div
                className="h-full rounded-full bg-brand-500 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-xs font-bold text-brand-500 w-12 text-right">
              {current + 1}/{questions.length}
            </span>
          </div>

          {/* Step dots */}
          <div className="flex gap-1 mt-2">
            {questions.map((q2, i) => {
              const k = String(q2.id)
              const done = (() => {
                const v = answers[k]
                if (Array.isArray(v)) return v.length > 0
                if (typeof v === 'string') return v.trim().length > 0
                return !!v
              })()
              return (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    i === current
                      ? 'bg-brand-500'
                      : done
                      ? 'bg-brand-200'
                      : 'bg-border'
                  }`}
                />
              )
            })}
          </div>
        </div>
      </div>

      {/* Question area */}
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-2xl mx-auto animate-slide-in" key={q.id}>
          {/* Type badge */}
          <div className="mb-4">
            <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold border ${
              q.type === 'single_choice'
                ? 'bg-blue-50 text-blue-600 border-blue-100'
                : q.type === 'multi_choice'
                ? 'bg-purple-50 text-purple-600 border-purple-100'
                : q.type === 'fill_blank'
                ? 'bg-orange-50 text-orange-600 border-orange-100'
                : 'bg-green-50 text-green-600 border-green-100'
            }`}>
              {q.type === 'single_choice' && 'Bitta javob'}
              {q.type === 'multi_choice' && "Ko'p javob"}
              {q.type === 'fill_blank' && "Bo'sh joyni to'ldiring"}
              {q.type === 'open_ended' && 'Ochiq savol'}
              {q.max_score ? ` · ${q.max_score} ball` : ''}
            </span>
          </div>

          {/* Question text */}
          <h2 className="text-xl font-semibold text-text-primary leading-relaxed mb-8">
            {q.question}
          </h2>

          {/* Answer input */}
          {q.type === 'single_choice' && q.options && (
            <div className="space-y-3">
              {q.options.map((opt, i) => {
                const letters = 'ABCDE'
                const selected = ans === opt
                return (
                  <button
                    key={i}
                    onClick={() => setAnswer(opt)}
                    className={`flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-all ${
                      selected
                        ? 'border-brand-400 bg-brand-50 shadow-input'
                        : 'border-border bg-surface hover:border-brand-200 hover:bg-brand-50/30'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl text-sm font-bold transition-all ${
                        selected
                          ? 'bg-brand-500 text-white'
                          : 'bg-bg border border-border text-text-secondary'
                      }`}
                    >
                      {letters[i]}
                    </span>
                    <span className={`text-sm ${selected ? 'text-brand-700 font-medium' : 'text-text-primary'}`}>
                      {opt}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {q.type === 'multi_choice' && q.options && (
            <div className="space-y-3">
              <p className="text-xs text-text-muted mb-1">Bir nechta javob belgilash mumkin</p>
              {q.options.map((opt, i) => {
                const letters = 'ABCDE'
                const selected = ((ans as string[] | undefined) ?? []).includes(opt)
                return (
                  <button
                    key={i}
                    onClick={() => toggleMulti(opt)}
                    className={`flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-all ${
                      selected
                        ? 'border-brand-400 bg-brand-50 shadow-input'
                        : 'border-border bg-surface hover:border-brand-200'
                    }`}
                  >
                    <div
                      className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border-2 transition-all ${
                        selected
                          ? 'border-brand-500 bg-brand-500'
                          : 'border-border'
                      }`}
                    >
                      {selected && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4.5 7.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    <span className={`text-xs font-bold w-6 ${selected ? 'text-brand-600' : 'text-text-muted'}`}>
                      {letters[i]}
                    </span>
                    <span className={`text-sm ${selected ? 'text-brand-700 font-medium' : 'text-text-primary'}`}>
                      {opt}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {q.type === 'fill_blank' && (
            <div>
              <input
                className="input-base text-base py-4 px-5"
                placeholder="Javobingizni yozing..."
                value={(ans as string | undefined) ?? ''}
                onChange={(e) => setAnswer(e.target.value)}
                autoFocus
              />
              <p className="mt-2 text-xs text-text-muted">
                AI javobingizni semantik jihatdan baholaydi
              </p>
            </div>
          )}

          {q.type === 'open_ended' && (
            <div>
              <textarea
                className="input-base text-sm py-4 px-5"
                style={{ resize: 'vertical', minHeight: '140px', overflow: 'auto' }}
                placeholder="Batafsil javobingizni yozing..."
                value={(ans as string | undefined) ?? ''}
                onChange={(e) => setAnswer(e.target.value)}
                autoFocus
              />
              <p className="mt-2 text-xs text-text-muted">
                {q.max_score ? `Maksimal ball: ${q.max_score}` : ''} AI mantiq, to'liqlik va aniqlikni baholaydi
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom nav */}
      <div className="border-t border-border bg-surface px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
          <button
            onClick={handlePrev}
            disabled={current === 0}
            className="btn-secondary disabled:opacity-30"
          >
            <ChevronLeft size={16} />
            Oldingi
          </button>

          {!isLast ? (
            <button
              onClick={handleNext}
              className={`btn-primary ${hasAnswer() ? '' : 'opacity-70'}`}
            >
              Keyingi
              <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting || answeredCount === 0}
              className="btn-primary px-6 py-2.5"
            >
              {submitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
              {submitting ? 'Baholanmoqda...' : 'Testni Yakunlash'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
