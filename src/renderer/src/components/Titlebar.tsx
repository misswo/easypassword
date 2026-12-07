import React from 'react'
import { Lock, Minus, Palette, ShieldCheck, Square, X } from 'lucide-react'
import type { ThemeId } from '@shared/types'

interface TitlebarProps {
  unlocked: boolean
  screenProtection: boolean
  theme: ThemeId
  onChangeTheme: (theme: ThemeId) => void
}

const THEMES: Array<{ id: ThemeId; label: string; dot: string }> = [
  { id: 'cyber', label: '赛博极光', dot: '#8b5cf6' },
  { id: 'porcelain', label: '极简瓷白', dot: '#4f46e5' },
  { id: 'obsidian', label: '暗夜极简', dot: '#34d399' },
  { id: 'emerald', label: '深邃金库', dot: '#d4b483' }
]

export const Titlebar: React.FC<TitlebarProps> = ({
  unlocked,
  screenProtection,
  theme,
  onChangeTheme
}) => {
  return (
    <header
      className="app-drag ep-glass-panel h-11 px-4 flex items-center justify-between shrink-0"
      style={{
        backgroundColor: 'var(--ep-titlebar-bg)',
        borderBottom: '1px solid var(--ep-border)'
      }}
    >
      <div className="flex items-center gap-2.5">
        <div
          className="w-6 h-6 rounded-lg flex items-center justify-center"
          style={{
            backgroundColor: 'var(--ep-accent-soft)',
            color: 'var(--ep-accent)'
          }}
        >
          <Lock className="w-3.5 h-3.5" strokeWidth={2.3} />
        </div>
        <span className="text-[13px] font-semibold tracking-tight" style={{ color: 'var(--ep-text)' }}>
          EasyPassword
        </span>
        <span
          className="text-[11px] px-2 py-0.5 rounded-full flex items-center gap-1.5 font-medium"
          style={{
            backgroundColor: unlocked ? 'var(--ep-accent-soft)' : 'var(--ep-field-bg)',
            color: unlocked ? 'var(--ep-accent)' : 'var(--ep-text-muted)'
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              backgroundColor: unlocked ? 'var(--ep-accent)' : 'var(--ep-text-muted)'
            }}
          />
          {unlocked ? 'SQLCipher 4 · 已解锁' : '已锁定'}
        </span>
      </div>

      <div className="app-no-drag flex items-center gap-3">
        {screenProtection && (
          <span
            className="hidden md:flex items-center gap-1 text-[11px]"
            style={{ color: 'var(--ep-text-muted)' }}
            title="窗口内容防截屏保护已开启"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            防截屏保护中
          </span>
        )}

        {/* 1-click 3-theme switcher */}
        <div
          className="flex items-center gap-1 px-1.5 py-1 rounded-full"
          style={{
            backgroundColor: 'var(--ep-field-bg)',
            border: '1px solid var(--ep-border)'
          }}
          title="切换外观主题"
        >
          <Palette className="w-3 h-3 ml-1 mr-0.5" style={{ color: 'var(--ep-text-muted)' }} />
          {THEMES.map((t) => {
            const active = theme === t.id
            return (
              <button
                key={t.id}
                onClick={() => onChangeTheme(t.id)}
                className="px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1.5 transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--ep-accent-soft)' : 'transparent',
                  color: active ? 'var(--ep-accent)' : 'var(--ep-text-muted)',
                  fontWeight: active ? 600 : 400
                }}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: t.dot }}
                />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            )
          })}
        </div>

        {/* Native-like window controls */}
        <div className="flex items-center gap-0.5 ml-1">
          <button
            onClick={() => window.vault.minimizeWindow()}
            className="w-8 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--ep-text-sub)' }}
            aria-label="最小化"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => window.vault.toggleMaximizeWindow()}
            className="w-8 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--ep-text-sub)' }}
            aria-label="最大化"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            onClick={() => window.vault.closeWindow()}
            className="w-8 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-red-500 hover:text-white"
            style={{ color: 'var(--ep-text-sub)' }}
            aria-label="关闭"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  )
}
