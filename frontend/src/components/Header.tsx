import { Bot, ClipboardList, Sparkles } from 'lucide-react'
import type { AppView, ChatItem } from '../types'
import { LEVEL_LABELS, LANG_FLAGS } from '../types'

interface Props {
  view: AppView
  chatHistory: ChatItem[]
}

export default function Header({ view, chatHistory }: Props) {
  if (view.type === 'welcome') {
    return (
      <div className="flex h-14 items-center border-b border-border bg-surface px-6">
        <div className="flex items-center gap-2 text-text-secondary">
          <Sparkles size={16} className="text-brand-500" />
          <span className="text-sm font-medium">Bosh sahifa</span>
        </div>
      </div>
    )
  }

  if (view.type === 'chat') {
    const chat = chatHistory.find((c) => c.id === view.chatId)
    return (
      <div className="flex h-14 items-center gap-3 border-b border-border bg-surface px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 border border-brand-100">
          <Bot size={15} className="text-brand-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-text-primary truncate">
            {chat?.title ?? 'Suhbat'}
          </p>
          {chat && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-text-muted">
                {LANG_FLAGS[chat.language]} {chat.subject}
              </span>
              <span className="text-[11px] text-text-muted">·</span>
              <span className="text-[11px] text-text-muted">{LEVEL_LABELS[chat.level]}</span>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (view.type === 'test-setup' || view.type === 'test-result') {
    return (
      <div className="flex h-14 items-center gap-3 border-b border-border bg-surface px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 border border-brand-100">
          <ClipboardList size={15} className="text-brand-500" />
        </div>
        <p className="text-sm font-semibold text-text-primary">
          {view.type === 'test-result' ? 'Test Natijalari' : 'Test Olish'}
        </p>
      </div>
    )
  }

  return null
}
