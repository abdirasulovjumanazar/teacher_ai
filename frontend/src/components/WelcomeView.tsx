import { useState } from 'react'
import {
  Sparkles,
  BookOpen,
  FlaskConical,
  Calculator,
  Globe,
  Cpu,
  Music,
  ChevronRight,
  Loader2,
} from 'lucide-react'
import { startChat } from '../api/client'
import type { Level, Language } from '../types'
import { LEVEL_LABELS, LANG_LABELS, LANG_FLAGS } from '../types'

const SUBJECTS = [
  { icon: Calculator, label: 'Matematika', color: 'text-blue-500 bg-blue-50' },
  { icon: FlaskConical, label: 'Fizika', color: 'text-purple-500 bg-purple-50' },
  { icon: Globe, label: 'Tarix', color: 'text-orange-500 bg-orange-50' },
  { icon: BookOpen, label: 'Adabiyot', color: 'text-green-500 bg-green-50' },
  { icon: Cpu, label: 'Informatika', color: 'text-brand-500 bg-brand-50' },
  { icon: Music, label: 'Musiqa', color: 'text-pink-500 bg-pink-50' },
]

interface Props {
  userId: string
  onChatStart: (
    chatId: string,
    title: string,
    meta: { subject: string; level: Level; language: Language },
  ) => void
  onGoTest: () => void
}

export default function WelcomeView({ onChatStart, onGoTest }: Props) {
  const [subject, setSubject] = useState('')
  const [topic, setTopic] = useState('')
  const [level, setLevel] = useState<Level>('intermediate')
  const [language, setLanguage] = useState<Language>('uz')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleQuickSubject = (s: string) => setSubject(s)

  const handleStart = async () => {
    if (!subject.trim() || !topic.trim()) {
      setError("Fan va mavzuni kiriting")
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await startChat({ subject: subject.trim(), topic: topic.trim(), level, language })
      onChatStart(res.chat_id, `${subject} — ${topic}`, { subject: subject.trim(), level, language })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      {/* Hero */}
      <div className="flex flex-col items-center px-6 pt-16 pb-10 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500 shadow-lg shadow-brand-500/30">
          <Sparkles size={28} className="text-white" />
        </div>
        <h1 className="text-3xl font-bold text-text-primary mb-2">
          Qanday yordam bera olaman?
        </h1>
        <p className="text-text-secondary max-w-md text-base">
          Fan va mavzuni tanlang — AI o'qituvchi siz bilan qadamma-qadam ishlaydi
        </p>
      </div>

      {/* Quick subjects */}
      <div className="px-6 pb-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-muted text-center">
          Tezkor tanlash
        </p>
        <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto sm:grid-cols-6">
          {SUBJECTS.map(({ icon: Icon, label, color }) => (
            <button
              key={label}
              onClick={() => handleQuickSubject(label)}
              className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all hover:scale-105 active:scale-100 ${
                subject === label
                  ? 'border-brand-400 bg-brand-50 text-brand-600 shadow-input'
                  : 'border-border bg-surface text-text-secondary hover:border-brand-200'
              }`}
            >
              <div className={`rounded-lg p-1.5 ${color}`}>
                <Icon size={16} />
              </div>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Form card */}
      <div className="px-6 pb-10">
        <div className="card max-w-lg mx-auto p-6 space-y-5">
          {/* Subject */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text-secondary uppercase tracking-wide">
              Fan
            </label>
            <input
              className="input-base"
              placeholder="Masalan: Matematika, Fizika..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          {/* Topic */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text-secondary uppercase tracking-wide">
              Mavzu
            </label>
            <input
              className="input-base"
              placeholder="Masalan: Integral hisob, Nyuton qonunlari..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleStart()}
            />
          </div>

          {/* Level */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text-secondary uppercase tracking-wide">
              Daraja
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['beginner', 'intermediate', 'advanced'] as Level[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                    level === l
                      ? 'border-brand-400 bg-brand-500 text-white shadow-md shadow-brand-500/25'
                      : 'border-border bg-bg text-text-secondary hover:border-brand-200 hover:bg-brand-50'
                  }`}
                >
                  {LEVEL_LABELS[l]}
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text-secondary uppercase tracking-wide">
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

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={handleStart}
              disabled={loading}
              className="btn-primary flex-1 justify-center py-3"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Sparkles size={16} />
              )}
              {loading ? 'Yuklanmoqda...' : "O'qishni boshlash"}
            </button>
            <button onClick={onGoTest} className="btn-secondary px-4">
              Test
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
