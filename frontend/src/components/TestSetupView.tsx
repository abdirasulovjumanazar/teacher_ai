import { useState } from 'react'
import {
  ClipboardList,
  Loader2,
  CheckSquare,
  AlignLeft,
  ToggleLeft,
  PenLine,
  Sparkles,
} from 'lucide-react'
import { generateTest, getTest, submitTest } from '../api/client'
import type { Level, Language, QuestionType, TestResult } from '../types'
import { LEVEL_LABELS, LANG_LABELS, LANG_FLAGS } from '../types'
import TestTakeView from './TestTakeView'

const QUESTION_TYPES: { value: QuestionType; label: string; icon: React.ElementType; desc: string }[] = [
  { value: 'single_choice', icon: ToggleLeft, label: 'Bir javob', desc: 'Radio tugmali' },
  { value: 'multi_choice', icon: CheckSquare, label: 'Ko\'p javob', desc: 'Checkbox' },
  { value: 'fill_blank', icon: PenLine, label: 'To\'ldirish', desc: 'Matn kiritish' },
  { value: 'open_ended', icon: AlignLeft, label: 'Ochiq savol', desc: 'Erkin javob' },
]

interface Props {
  userId: string
  onResult: (result: TestResult) => void
}

type Phase =
  | { step: 'setup' }
  | { step: 'generating' }
  | {
      step: 'taking'
      testId: string
      title: string
      questions: Array<{
        id: number
        type: string
        question: string
        options?: string[]
        max_score?: number
      }>
    }

export default function TestSetupView({ onResult }: Props) {
  const [phase, setPhase] = useState<Phase>({ step: 'setup' })

  const [subject, setSubject] = useState('')
  const [topic, setTopic] = useState('')
  const [level, setLevel] = useState<Level>('intermediate')
  const [language, setLanguage] = useState<Language>('uz')
  const [count, setCount] = useState(10)
  const [types, setTypes] = useState<QuestionType[]>(['single_choice'])
  const [error, setError] = useState('')

  const toggleType = (t: QuestionType) => {
    setTypes((prev) =>
      prev.includes(t) ? (prev.length > 1 ? prev.filter((x) => x !== t) : prev) : [...prev, t],
    )
  }

  const handleGenerate = async () => {
    if (!subject.trim() || !topic.trim()) {
      setError('Fan va mavzuni kiriting')
      return
    }
    setError('')
    setPhase({ step: 'generating' })

    try {
      const gen = await generateTest({
        subject: subject.trim(),
        topic: topic.trim(),
        level,
        question_count: count,
        question_types: types,
        language,
      })
      const testData = await getTest(gen.test_id)
      setPhase({
        step: 'taking',
        testId: gen.test_id,
        title: gen.test_title || topic,
        questions: testData.questions,
      })
    } catch (err) {
      setError((err as Error).message)
      setPhase({ step: 'setup' })
    }
  }

  const handleSubmit = async (answers: Record<string, unknown>) => {
    if (phase.step !== 'taking') return
    const result = await submitTest(phase.testId, answers)
    onResult(result)
  }

  if (phase.step === 'generating') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 animate-fade-in">
        <div className="relative">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-50 border border-brand-100">
            <Sparkles size={32} className="text-brand-500 animate-pulse" />
          </div>
          <div className="absolute -right-1 -top-1 h-5 w-5 rounded-full border-2 border-white bg-brand-500 flex items-center justify-center">
            <Loader2 size={10} className="animate-spin text-white" />
          </div>
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-text-primary">Test generatsiya qilinmoqda</p>
          <p className="text-sm text-text-secondary mt-1">
            AI {count} ta savol tayyorlayapti...
          </p>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-1.5 w-8 rounded-full bg-brand-200 animate-pulse"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    )
  }

  if (phase.step === 'taking') {
    return (
      <TestTakeView
        title={phase.title}
        questions={phase.questions}
        onSubmit={handleSubmit}
        onCancel={() => setPhase({ step: 'setup' })}
      />
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      {/* Header */}
      <div className="flex flex-col items-center px-6 pt-12 pb-8 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 shadow-lg shadow-brand-500/30">
          <ClipboardList size={24} className="text-white" />
        </div>
        <h1 className="text-2xl font-bold text-text-primary mb-1">Test Yaratish</h1>
        <p className="text-sm text-text-secondary">
          AI sizga moslashtirilgan test yaratadi va baholaydi
        </p>
      </div>

      {/* Form */}
      <div className="px-6 pb-10">
        <div className="card max-w-xl mx-auto p-6 space-y-6">
          {/* Subject + Topic */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Fan
              </label>
              <input
                className="input-base"
                placeholder="Matematika..."
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Mavzu
              </label>
              <input
                className="input-base"
                placeholder="Integral hisob..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>
          </div>

          {/* Level */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Daraja
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['beginner', 'intermediate', 'advanced'] as Level[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                    level === l
                      ? 'border-brand-400 bg-brand-500 text-white shadow-md shadow-brand-500/20'
                      : 'border-border bg-bg text-text-secondary hover:border-brand-200 hover:bg-brand-50'
                  }`}
                >
                  {LEVEL_LABELS[l]}
                </button>
              ))}
            </div>
          </div>

          {/* Question count */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Savollar soni
              </label>
              <span className="text-sm font-bold text-brand-500">{count} ta</span>
            </div>
            <input
              type="range"
              min={5}
              max={20}
              step={5}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between mt-1">
              {[5, 10, 15, 20].map((n) => (
                <span key={n} className="text-[10px] text-text-muted">
                  {n}
                </span>
              ))}
            </div>
          </div>

          {/* Question types */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Savol turlari
            </label>
            <div className="grid grid-cols-2 gap-2">
              {QUESTION_TYPES.map(({ value, label, icon: Icon, desc }) => {
                const selected = types.includes(value)
                return (
                  <button
                    key={value}
                    onClick={() => toggleType(value)}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      selected
                        ? 'border-brand-400 bg-brand-50 text-brand-700'
                        : 'border-border bg-bg text-text-secondary hover:border-brand-200'
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
                        selected ? 'bg-brand-100 text-brand-600' : 'bg-surface text-text-muted border border-border'
                      }`}
                    >
                      <Icon size={15} />
                    </div>
                    <div>
                      <p className="text-sm font-medium leading-none">{label}</p>
                      <p className="text-[11px] mt-0.5 text-text-muted">{desc}</p>
                    </div>
                    {selected && (
                      <div className="ml-auto h-4 w-4 rounded-full bg-brand-500 flex items-center justify-center">
                        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                          <path d="M1.5 4L3.5 6L6.5 2.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Language */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Til
            </label>
            <div className="flex gap-2">
              {(['uz', 'ru', 'en'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition-all ${
                    language === lang
                      ? 'border-brand-400 bg-brand-500 text-white'
                      : 'border-border bg-bg text-text-secondary hover:border-brand-200'
                  }`}
                >
                  <span>{LANG_FLAGS[lang]}</span>
                  <span>{LANG_LABELS[lang]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="text-sm text-error bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}

          {/* Submit */}
          <button onClick={handleGenerate} className="btn-primary w-full justify-center py-3 text-base">
            <Sparkles size={18} />
            Test Yaratish
          </button>
        </div>
      </div>
    </div>
  )
}
