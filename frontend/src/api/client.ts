import type { Message, TestResult } from '../types'

const BASE = '/api'

export const DEMO_USER_ID = '00000000-0000-0000-0000-000000000001'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? 'Server xatosi')
  }
  return res.json()
}

// ── Chat ─────────────────────────────────────────────────────────────────────

export async function startChat(params: {
  subject: string
  topic: string
  level: string
  language: string
}): Promise<{ chat_id: string }> {
  return request('/ai/chat/start', {
    method: 'POST',
    body: JSON.stringify({ user_id: DEMO_USER_ID, topic_id: null, ...params }),
  })
}

export function streamMessage(
  chatId: string,
  content: string,
  onToken: (token: string) => void,
  onDone: () => void,
  onError: (err: string) => void,
): AbortController {
  const controller = new AbortController()

  ;(async () => {
    try {
      const res = await fetch(`${BASE}/ai/chat/${chatId}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
        signal: controller.signal,
      })

      if (!res.ok || !res.body) {
        onError('Server javobi xato')
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') {
            onDone()
            return
          }
          try {
            const parsed = JSON.parse(data)
            if (parsed.token) onToken(parsed.token)
            if (parsed.error) onError(parsed.error)
          } catch {
            // ignore malformed line
          }
        }
      }
      onDone()
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        onError((err as Error).message)
      }
    }
  })()

  return controller
}

export async function getChatHistory(chatId: string): Promise<{ messages: Message[] }> {
  return request(`/ai/chat/${chatId}/history`)
}

export async function deleteChat(chatId: string): Promise<void> {
  await request(`/ai/chat/${chatId}`, { method: 'DELETE' })
}

// ── Test ──────────────────────────────────────────────────────────────────────

export async function generateTest(params: {
  subject: string
  topic: string
  level: string
  question_count: number
  question_types: string[]
  language: string
}): Promise<{ test_id: string; test_title: string; level: string; question_count: number }> {
  return request('/ai/test/generate', {
    method: 'POST',
    body: JSON.stringify({ topic_id: null, ...params }),
  })
}

export async function getTest(testId: string): Promise<{
  test_id: string
  test_title: string
  topic: string
  level: string
  questions: Array<{
    id: number
    type: string
    question: string
    options?: string[]
    max_score?: number
  }>
}> {
  return request(`/ai/test/${testId}`)
}

export async function submitTest(
  testId: string,
  answers: Record<string, unknown>,
): Promise<TestResult> {
  return request(`/ai/test/${testId}/submit`, {
    method: 'POST',
    body: JSON.stringify({ user_id: DEMO_USER_ID, answers }),
  })
}

// ── Embeddings ────────────────────────────────────────────────────────────────

export async function indexMaterial(params: {
  topic_id: string
  text: string
  metadata?: Record<string, unknown>
}): Promise<{ chunk_count: number }> {
  return request('/ai/embeddings/index', {
    method: 'POST',
    body: JSON.stringify(params),
  })
}
