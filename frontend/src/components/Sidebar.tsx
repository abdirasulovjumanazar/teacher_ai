import { useState } from 'react'
import {
  Sparkles,
  MessageSquare,
  ClipboardList,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Plus,
  GraduationCap,
} from 'lucide-react'
import type { AppView, ChatItem } from '../types'
import { LEVEL_LABELS, LANG_FLAGS } from '../types'

interface Props {
  isOpen: boolean
  onToggle: () => void
  chatHistory: ChatItem[]
  currentView: AppView
  onSelectChat: (chatId: string) => void
  onDeleteChat: (chatId: string) => void
  onNewChat: () => void
  onGoTest: () => void
}

export default function Sidebar({
  isOpen,
  onToggle,
  chatHistory,
  currentView,
  onSelectChat,
  onDeleteChat,
  onNewChat,
  onGoTest,
}: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (confirmDelete === id) {
      onDeleteChat(id)
      setConfirmDelete(null)
    } else {
      setConfirmDelete(id)
      setTimeout(() => setConfirmDelete(null), 2500)
    }
  }

  return (
    <aside
      className={`relative flex flex-col bg-sidebar-bg border-r border-sidebar-border sidebar-transition flex-shrink-0 ${
        isOpen ? 'w-[260px]' : 'w-[64px]'
      }`}
    >
      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-6 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface shadow-card text-text-secondary hover:text-brand-500 transition-colors"
      >
        {isOpen ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
      </button>

      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 ${isOpen ? '' : 'justify-center'}`}>
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-brand-500 shadow-md shadow-brand-500/30">
          <GraduationCap size={18} className="text-white" />
        </div>
        {isOpen && (
          <div className="animate-fade-in">
            <p className="text-sm font-bold text-white leading-none">EduBot</p>
            <p className="text-[10px] text-sidebar-text mt-0.5">AI O'qituvchi</p>
          </div>
        )}
      </div>

      {/* Nav actions */}
      <div className={`px-3 space-y-1 ${isOpen ? '' : 'flex flex-col items-center'}`}>
        <button
          onClick={onNewChat}
          className={`flex items-center gap-3 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-400 font-medium text-sm transition-all hover:bg-brand-500/20 active:scale-[0.98] ${
            isOpen ? 'w-full px-3 py-2.5' : 'h-10 w-10 justify-center'
          }`}
          title="Yangi suhbat"
        >
          <Plus size={16} className="flex-shrink-0" />
          {isOpen && <span>Yangi Suhbat</span>}
        </button>

        <button
          onClick={onGoTest}
          className={`flex items-center gap-3 rounded-xl text-sidebar-text font-medium text-sm transition-all hover:bg-sidebar-hover hover:text-white active:scale-[0.98] ${
            currentView.type === 'test-setup' || currentView.type === 'test-result'
              ? 'bg-sidebar-active text-white'
              : ''
          } ${isOpen ? 'w-full px-3 py-2.5' : 'h-10 w-10 justify-center'}`}
          title="Test olish"
        >
          <ClipboardList size={16} className="flex-shrink-0" />
          {isOpen && <span>Test Olish</span>}
        </button>
      </div>

      {/* Divider */}
      {isOpen && (
        <div className="mx-4 my-4 border-t border-sidebar-border" />
      )}
      {!isOpen && <div className="my-3" />}

      {/* Chat history */}
      {isOpen && (
        <div className="flex-1 overflow-y-auto px-3 space-y-0.5 animate-fade-in">
          {chatHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <MessageSquare size={28} className="text-sidebar-muted opacity-50" />
              <p className="text-xs text-sidebar-text leading-snug">
                Hali suhbat yo'q.
                <br />
                Yuqoridagi tugmani bosing.
              </p>
            </div>
          ) : (
            <>
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
                Suhbatlar
              </p>
              {chatHistory.map((chat) => {
                const isActive = currentView.type === 'chat' && currentView.chatId === chat.id
                const isHovered = hoveredId === chat.id

                return (
                  <div
                    key={chat.id}
                    className={`group relative flex cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2.5 transition-all ${
                      isActive
                        ? 'bg-sidebar-active'
                        : 'hover:bg-sidebar-hover'
                    }`}
                    onClick={() => onSelectChat(chat.id)}
                    onMouseEnter={() => setHoveredId(chat.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md bg-sidebar-muted/30">
                      <Sparkles size={10} className="text-sidebar-text" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`truncate text-sm font-medium ${isActive ? 'text-white' : 'text-sidebar-active_text/80'}`}>
                        {chat.title}
                      </p>
                      <p className="text-[11px] text-sidebar-text mt-0.5 truncate">
                        {LANG_FLAGS[chat.language]} {LEVEL_LABELS[chat.level]}
                      </p>
                    </div>

                    {isHovered && (
                      <button
                        onClick={(e) => handleDelete(e, chat.id)}
                        className={`flex-shrink-0 rounded-md p-1 transition-colors ${
                          confirmDelete === chat.id
                            ? 'bg-red-500/20 text-red-400'
                            : 'text-sidebar-muted hover:text-red-400'
                        }`}
                        title={confirmDelete === chat.id ? 'Tasdiqlash' : "O'chirish"}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                )
              })}
            </>
          )}
        </div>
      )}

      {!isOpen && <div className="flex-1" />}

      {/* Footer */}
      <div className={`border-t border-sidebar-border p-3 ${isOpen ? '' : 'flex justify-center'}`}>
        {isOpen ? (
          <div className="animate-fade-in flex items-center gap-2.5 rounded-xl px-2 py-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500/20 text-brand-400 text-xs font-bold">
              D
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">Demo Foydalanuvchi</p>
              <p className="text-[10px] text-sidebar-text">Bepul rejim</p>
            </div>
          </div>
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500/20 text-brand-400 text-xs font-bold">
            D
          </div>
        )}
      </div>
    </aside>
  )
}
