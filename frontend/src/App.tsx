import { useState, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import WelcomeView from './components/WelcomeView'
import ChatView from './components/ChatView'
import TestSetupView from './components/TestSetupView'
import TestResultView from './components/TestResultView'
import { DEMO_USER_ID } from './api/client'
import type { AppView, ChatItem, Level, Language, TestResult } from './types'

const STORAGE_KEY = 'edubot_chats_v2'

function loadChats(): ChatItem[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

export default function App() {
  const [view, setView] = useState<AppView>({ type: 'welcome' })
  const [chatHistory, setChatHistory] = useState<ChatItem[]>(loadChats)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const persist = useCallback((chats: ChatItem[]) => {
    setChatHistory(chats)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats))
  }, [])

  const handleChatStart = useCallback(
    (
      chatId: string,
      title: string,
      meta: { subject: string; level: Level; language: Language },
    ) => {
      const item: ChatItem = {
        id: chatId,
        title,
        subject: meta.subject,
        level: meta.level,
        language: meta.language,
        createdAt: new Date().toISOString(),
      }
      persist([item, ...chatHistory.filter((c) => c.id !== chatId)])
      setView({ type: 'chat', chatId })
    },
    [chatHistory, persist],
  )

  const handleDeleteChat = useCallback(
    (chatId: string) => {
      persist(chatHistory.filter((c) => c.id !== chatId))
      if (view.type === 'chat' && view.chatId === chatId) {
        setView({ type: 'welcome' })
      }
    },
    [chatHistory, persist, view],
  )

  const handleTestResult = useCallback((result: TestResult) => {
    setView({ type: 'test-result', result })
  }, [])

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((o) => !o)}
        chatHistory={chatHistory}
        currentView={view}
        onSelectChat={(id) => setView({ type: 'chat', chatId: id })}
        onDeleteChat={handleDeleteChat}
        onNewChat={() => setView({ type: 'welcome' })}
        onGoTest={() => setView({ type: 'test-setup' })}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Header view={view} chatHistory={chatHistory} />

        <main className="flex flex-1 overflow-hidden bg-bg">
          {view.type === 'welcome' && (
            <WelcomeView
              userId={DEMO_USER_ID}
              onChatStart={handleChatStart}
              onGoTest={() => setView({ type: 'test-setup' })}
            />
          )}

          {view.type === 'chat' && (
            <ChatView key={view.chatId} chatId={view.chatId} userId={DEMO_USER_ID} />
          )}

          {view.type === 'test-setup' && (
            <TestSetupView userId={DEMO_USER_ID} onResult={handleTestResult} />
          )}

          {view.type === 'test-result' && (
            <TestResultView
              result={view.result}
              onReset={() => setView({ type: 'test-setup' })}
              onHome={() => setView({ type: 'welcome' })}
            />
          )}
        </main>
      </div>
    </div>
  )
}
