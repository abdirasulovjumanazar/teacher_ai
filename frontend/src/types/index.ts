export type Level = 'beginner' | 'intermediate' | 'advanced'
export type Language = 'uz' | 'ru' | 'en'
export type QuestionType = 'single_choice' | 'multi_choice' | 'fill_blank' | 'open_ended'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface ChatItem {
  id: string
  title: string
  subject: string
  level: Level
  language: Language
  createdAt: string
}

export interface Question {
  id: number
  type: QuestionType
  question: string
  options?: string[]
  max_score?: number
}

export interface QuestionResult {
  question_id: number
  question: string
  user_answer: string | string[]
  correct_answer: string | string[]
  is_correct: boolean
  score: number
  max_score: number
  explanation: string
  ai_feedback: Record<string, unknown> | null
}

export interface TestResult {
  attempt_id: string
  total_score: number
  max_score: number
  percentage: number
  grade: string
  ai_summary: string
  questions: QuestionResult[]
}

export type AppView =
  | { type: 'welcome' }
  | { type: 'chat'; chatId: string }
  | { type: 'test-setup' }
  | { type: 'test-result'; result: TestResult }

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: "Boshlang'ich",
  intermediate: "O'rta",
  advanced: 'Yuqori',
}

export const LANG_LABELS: Record<Language, string> = {
  uz: "O'zbek",
  ru: 'Русский',
  en: 'English',
}

export const LANG_FLAGS: Record<Language, string> = {
  uz: '🇺🇿',
  ru: '🇷🇺',
  en: '🇬🇧',
}

export const GRADE_COLORS: Record<string, string> = {
  "A'lo": 'text-success bg-green-50 border-green-200',
  Yaxshi: 'text-brand-600 bg-brand-50 border-brand-200',
  Qoniqarli: 'text-warning bg-yellow-50 border-yellow-200',
  Qoniqarsiz: 'text-error bg-red-50 border-red-200',
}
