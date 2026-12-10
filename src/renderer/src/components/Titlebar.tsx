import React from 'react'
import { Languages, Lock, Minus, Palette, ShieldCheck, Square, X } from 'lucide-react'
import type { LanguageId, ThemeId } from '@shared/types'
import { useI18n } from '../i18n'

interface TitlebarProps {
  unlocked: boolean
  screenProtection: boolean
  theme: ThemeId
  language: LanguageId
  onChangeTheme: (theme: ThemeId) => void
  onChangeLanguage: (language: LanguageId) => void
}

const THEME_DOTS: Array<{ id: ThemeId; dot: string }> = [
  { id: 'cyber', dot: '#8b5cf6' },
  { id: 'porcelain', dot: '#4f46e5' },
  { id: 'obsidian', dot: '#34d399' },
  { id: 'emerald', dot: '#d4b483' }
]

export const Titlebar: React.FC<TitlebarProps> = ({
  unlocked,
  screenProtection,
  theme,
  language,
  onChangeTheme,
  onChangeLanguage
}) => {
  const { t } = useI18n()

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
          {unlocked ? t.unlockedBadge : t.lockedBadge}
        </span>
      </div>

      <div className="app-no-drag flex items-center gap-2.5">
        {screenProtection && (
          <span
            className="hidden lg:flex items-center gap-1 text-[11px]"
            style={{ color: 'var(--ep-text-muted)' }}
            title={t.screenProtectedTip}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {t.screenProtected}
          </span>
        )}

        {/* 1-click Language Switcher (中 / EN) */}
        <button
          onClick={() => onChangeLanguage(language === 'zh' ? 'en' : 'zh')}
          className="px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer"
          style={{
            backgroundColor: 'var(--ep-field-bg)',
            border: '1px solid var(--ep-border)',
            color: 'var(--ep-text-sub)'
          }}
          title={t.switchLangTip}
        >
          <Languages className="w-3 h-3" style={{ color: 'var(--ep-accent)' }} />
          <span>{language === 'zh' ? 'EN' : '中文'}</span>
        </button>

        {/* 1-click 4-theme switcher */}
        <div
          className="flex items-center gap-1 px-1.5 py-1 rounded-full"
          style={{
            backgroundColor: 'var(--ep-field-bg)',
            border: '1px solid var(--ep-border)'
          }}
          title={t.switchThemeTip}
        >
          <Palette className="w-3 h-3 ml-1 mr-0.5" style={{ color: 'var(--ep-text-muted)' }} />
          {THEME_DOTS.map((item) => {
            const active = theme === item.id
            return (
              <button
                key={item.id}
                onClick={() => onChangeTheme(item.id)}
                className="px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1.5 transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--ep-accent-soft)' : 'transparent',
                  color: active ? 'var(--ep-accent)' : 'var(--ep-text-muted)',
                  fontWeight: active ? 600 : 400
                }}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: item.dot }}
                />
                <span className="hidden xl:inline">{t.themeNames[item.id]}</span>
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
            aria-label={t.minimize}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => window.vault.toggleMaximizeWindow()}
            className="w-8 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--ep-text-sub)' }}
            aria-label={t.maximize}
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            onClick={() => window.vault.closeWindow()}
            className="w-8 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-red-500 hover:text-white"
            style={{ color: 'var(--ep-text-sub)' }}
            aria-label={t.close}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  )
}
