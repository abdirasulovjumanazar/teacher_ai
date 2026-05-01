import { useState } from 'react'
import {
  Trophy,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Home,
  Bot,
  Lightbulb,
} from 'lucide-react'
import type { TestResult, QuestionResult } from '../types'
import { GRADE_COLORS } from '../types'

interface Props {
  result: TestResult
  onReset: () => void
  onHome: () => void
}

function ScoreRing({ percentage }: { percentage: number }) {
  const r = 54
  const circ = 2 * Math.PI * r
  const dash = circ * (percentage / 100)

  const color =
    percentage >= 85
      ? '#10B981'
      : percentage >= 65
      ? '#6366F1'
      : percentage >= 45
      ? '#F59E0B'
      : '#EF4444'

  return (
    <div className="relative flex items-center justify-center">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle
          cx="70" cy="70" r={r}
          fill="none"
          stroke="#E4E6F0"
          strokeWidth="10"
        />
        <circle
          cx="70" cy="70" r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          strokeDashoffset={circ / 4}
          style={{ transition: 'stroke-dasharray 1s ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-text-primary">{Math.round(percentage)}%</span>
        <span className="text-xs text-text-secondary">ball</span>
      </div>
    </div>
  )
}

function QuestionCard({ q, index }: { q: QuestionResult; index: number }) {
  const [open, setOpen] = useState(false)
  const hasAiFeedback = q.ai_feedback && Object.keys(q.ai_feedback).length > 0

  return (
    <div className={`card overflow-hidden transition-all`}>
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-bg/50 transition-colors"
      >
        <div
          className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
            q.is_correct
              ? 'bg-green-100 text-green-600'
              : 'bg-red-100 text-red-500'
          }`}
        >
          {index + 1}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-primary truncate pr-4">{q.question}</p>
          <div className="flex items-center gap-2 mt-0.5">
            {q.is_correct ? (
              <CheckCircle2 size={12} className="text-success" />
            ) : (
              <XCircle size={12} className="text-error" />
            )}
            <span className={`text-xs ${q.is_correct ? 'text-success' : 'text-error'}`}>
              {q.is_correct ? "To'g'ri" : "Noto'g'ri"}
            </span>
            <span className="text-xs text-text-muted">·</span>
            <span className="text-xs text-text-muted">
              {q.score}/{q.max_score} ball
            </span>
          </div>
        </div>

        {open ? (
          <ChevronUp size={16} className="text-text-muted flex-shrink-0" />
        ) : (
          <ChevronDown size={16} className="text-text-muted flex-shrink-0" />
        )}
      </button>

      {open && (
        <div className="border-t border-border px-5 py-4 space-y-4 animate-slide-in bg-bg/30">
          {/* Answers */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-surface border border-border p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-text-muted mb-1">
                Sizning javobingiz
              </p>
              <p className={`text-sm ${q.is_correct ? 'text-success font-medium' : 'text-error'}`}>
                {Array.isArray(q.user_answer) ? q.user_answer.join(', ') : String(q.user_answer || '—')}
              </p>
            </div>
            <div className="rounded-xl bg-green-50 border border-green-100 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-green-600 mb-1">
                To'g'ri javob
              </p>
              <p className="text-sm text-green-700 font-medium">
                {Array.isArray(q.correct_answer) ? q.correct_answer.join(', ') : String(q.correct_answer)}
              </p>
            </div>
          </div>

          {/* Explanation */}
          {q.explanation && (
            <div className="flex gap-2.5 rounded-xl bg-brand-50 border border-brand-100 p-3">
              <Lightbulb size={15} className="text-brand-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-brand-700 leading-relaxed">{q.explanation}</p>
            </div>
          )}

          {/* AI feedback for open_ended */}
          {hasAiFeedback && (
            <div className="flex gap-2.5 rounded-xl bg-surface border border-border p-3">
              <Bot size={15} className="text-brand-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-brand-600 mb-1">AI Bahosi</p>
                {q.ai_feedback && 'feedback' in q.ai_feedback && (
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {q.ai_feedback.feedback as string}
                  </p>
                )}
                {q.ai_feedback && 'improvement_tips' in q.ai_feedback &&
                  Array.isArray(q.ai_feedback.improvement_tips) && (
                  <ul className="mt-2 space-y-1">
                    {(q.ai_feedback.improvement_tips as string[]).map((tip: string, i: number) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-text-secondary">
                        <span className="text-brand-400 mt-0.5">•</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function TestResultView({ result, onReset, onHome }: Props) {
  const gradeClass = GRADE_COLORS[result.grade] ?? 'text-text-secondary bg-bg border-border'

  return (
    <div className="flex flex-1 flex-col overflow-y-auto animate-fade-in">
      {/* Hero section */}
      <div className="bg-gradient-to-b from-brand-50 to-bg border-b border-border px-6 py-10">
        <div className="max-w-2xl mx-auto text-center">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <ScoreRing percentage={result.percentage} />
              <div className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-brand-500 shadow-md shadow-brand-500/30">
                <Trophy size={16} className="text-white" />
              </div>
            </div>
          </div>

          <div className={`inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-semibold mb-3 ${gradeClass}`}>
            {result.grade}
          </div>

          <h2 className="text-2xl font-bold text-text-primary mb-1">
            {result.total_score.toFixed(1)} / {result.max_score.toFixed(1)} ball
          </h2>
          <p className="text-text-secondary text-sm">
            {result.questions.filter((q) => q.is_correct).length} ta to'g'ri /{' '}
            {result.questions.length} ta savol
          </p>
        </div>
      </div>

      {/* AI Summary */}
      <div className="px-6 py-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="card p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 border border-brand-100">
                <Bot size={16} className="text-brand-500" />
              </div>
              <p className="font-semibold text-text-primary">AI Xulosasi</p>
            </div>
            <p className="text-sm text-text-secondary leading-relaxed">{result.ai_summary}</p>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              {
                label: "To'g'ri",
                value: result.questions.filter((q) => q.is_correct).length,
                color: 'text-success',
                bg: 'bg-green-50 border-green-100',
              },
              {
                label: "Noto'g'ri",
                value: result.questions.filter((q) => !q.is_correct).length,
                color: 'text-error',
                bg: 'bg-red-50 border-red-100',
              },
              {
                label: 'Foiz',
                value: `${Math.round(result.percentage)}%`,
                color: 'text-brand-500',
                bg: 'bg-brand-50 border-brand-100',
              },
            ].map(({ label, value, color, bg }) => (
              <div key={label} className={`rounded-2xl border p-4 text-center ${bg}`}>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-text-muted mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {/* Question details */}
          <div>
            <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wide mb-3">
              Savollar bo'yicha tafsilot
            </h3>
            <div className="space-y-2">
              {result.questions.map((q, i) => (
                <QuestionCard key={q.question_id} q={q} index={i} />
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pb-4">
            <button onClick={onHome} className="btn-secondary flex-1 justify-center py-3">
              <Home size={16} />
              Bosh sahifa
            </button>
            <button onClick={onReset} className="btn-primary flex-1 justify-center py-3">
              <RotateCcw size={16} />
              Yangi Test
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
