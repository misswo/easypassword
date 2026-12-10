import React from 'react'
import { FolderOpen, Languages, ShieldCheck, X } from 'lucide-react'
import type { AppSettingsUpdate, LanguageId, ThemeId, VaultStatus } from '@shared/types'
import { useI18n } from '../i18n'

interface SettingsModalProps {
  open: boolean
  status: VaultStatus
  onClose: () => void
  onUpdateSettings: (patch: AppSettingsUpdate) => Promise<void>
  onSelectVaultFile: () => Promise<void>
}

const THEME_VISUALS: Array<{ id: ThemeId; swatch: string; bg: string }> = [
  {
    id: 'cyber',
    swatch: '#8b5cf6',
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #070914 60%, #064e3b 100%)'
  },
  { id: 'porcelain', swatch: '#4f46e5', bg: '#f5f6f8' },
  { id: 'obsidian', swatch: '#34d399', bg: '#0c0e13' },
  { id: 'emerald', swatch: '#d4b483', bg: '#091210' }
]

const LANGUAGES: Array<{ id: LanguageId; label: string }> = [
  { id: 'zh', label: '简体中文' },
  { id: 'en', label: 'English' }
]

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  status,
  onClose,
  onUpdateSettings,
  onSelectVaultFile
}) => {
  const { t } = useI18n()
  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
      <div
        className="w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--ep-modal-bg)',
          border: '1px solid var(--ep-border-strong)'
        }}
      >
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--ep-border)' }}
        >
          <h2 className="text-sm font-semibold" style={{ color: 'var(--ep-text)' }}>
            {t.settingsTitle}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg cursor-pointer"
            style={{ color: 'var(--ep-text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto ep-scroll">
          {/* Language Selector */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold mb-2.5" style={{ color: 'var(--ep-text)' }}>
              <Languages className="w-3.5 h-3.5" style={{ color: 'var(--ep-accent)' }} />
              {t.languageSection}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {LANGUAGES.map((l) => {
                const active = status.language === l.id
                return (
                  <button
                    key={l.id}
                    onClick={() => onUpdateSettings({ language: l.id })}
                    className="py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--ep-accent-soft)' : 'var(--ep-field-bg)',
                      border: `1px solid ${active ? 'var(--ep-accent)' : 'var(--ep-border)'}`,
                      color: active ? 'var(--ep-accent)' : 'var(--ep-text-sub)'
                    }}
                  >
                    {l.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Theme Selection */}
          <div className="pt-3" style={{ borderTop: '1px solid var(--ep-border)' }}>
            <div className="text-xs font-semibold mb-2.5" style={{ color: 'var(--ep-text)' }}>
              {t.themeSection}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {THEME_VISUALS.map((item) => {
                const active = status.theme === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => onUpdateSettings({ theme: item.id })}
                    className="p-3 rounded-xl text-left transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--ep-accent-soft)' : 'var(--ep-field-bg)',
                      border: `1px solid ${active ? 'var(--ep-accent)' : 'var(--ep-border)'}`
                    }}
                  >
                    <div
                      className="h-7 rounded-lg mb-2 flex items-center px-2"
                      style={{ background: item.bg, border: '1px solid rgba(128,128,128,0.25)' }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: item.swatch }}
                      />
                    </div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--ep-text)' }}>
                      {t.themeNames[item.id]}
                    </div>
                    <div className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--ep-text-muted)' }}>
                      {t.themeDescs[item.id]}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Security Options */}
          <div className="space-y-3 pt-3" style={{ borderTop: '1px solid var(--ep-border)' }}>
            <div className="text-xs font-semibold" style={{ color: 'var(--ep-text)' }}>
              {t.securitySection}
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium" style={{ color: 'var(--ep-text)' }}>
                  {t.autoLockLabel}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--ep-text-muted)' }}>
                  {t.autoLockDesc}
                </div>
              </div>
              <select
                value={status.autoLockMinutes}
                onChange={(e) => onUpdateSettings({ autoLockMinutes: Number(e.target.value) })}
                className="px-3 py-1.5 rounded-xl text-xs outline-none"
                style={{
                  backgroundColor: 'var(--ep-input-bg)',
                  border: '1px solid var(--ep-border-strong)',
                  color: 'var(--ep-text)'
                }}
              >
                <option value={1}>{t.autoLockMinutesOpt(1)}</option>
                <option value={3}>{t.autoLockMinutesOpt(3)}</option>
                <option value={5}>{t.autoLockMinutesOpt(5, true)}</option>
                <option value={15}>{t.autoLockMinutesOpt(15)}</option>
                <option value={30}>{t.autoLockMinutesOpt(30)}</option>
                <option value={0}>{t.autoLockNever}</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-xs font-medium" style={{ color: 'var(--ep-text)' }}>
                  {t.screenProtectLabel}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--ep-text-muted)' }}>
                  {t.screenProtectDesc}
                </div>
              </div>
              <input
                type="checkbox"
                checked={status.screenProtection}
                onChange={(e) => onUpdateSettings({ screenProtection: e.target.checked })}
                className="w-4 h-4 accent-indigo-600 cursor-pointer"
              />
            </label>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium" style={{ color: 'var(--ep-text)' }}>
                  {t.rememberMeTtlLabel}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--ep-text-muted)' }}>
                  {t.rememberMeTtlDesc}
                </div>
              </div>
              <select
                value={status.rememberMeMinutes}
                onChange={(e) => onUpdateSettings({ rememberMeMinutes: Number(e.target.value) })}
                className="px-3 py-1.5 rounded-xl text-xs outline-none"
                style={{
                  backgroundColor: 'var(--ep-input-bg)',
                  border: '1px solid var(--ep-border-strong)',
                  color: 'var(--ep-text)'
                }}
              >
                {t.ttlOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {status.rememberMeEnabled && (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium" style={{ color: 'var(--ep-text)' }}>
                    {t.rememberMeEnabledLabel}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--ep-text-muted)' }}>
                    {t.rememberMeEnabledDesc}
                  </div>
                </div>
                <button
                  onClick={() => onUpdateSettings({ rememberMeEnabled: false })}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--ep-danger-soft)',
                    color: 'var(--ep-danger)'
                  }}
                >
                  {t.clearCacheBtn}
                </button>
              </div>
            )}
          </div>

          {/* Vault File & Self-Rescue */}
          <div className="space-y-2.5 pt-3" style={{ borderTop: '1px solid var(--ep-border)' }}>
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--ep-text)' }}>
              <ShieldCheck className="w-4 h-4" style={{ color: 'var(--ep-accent)' }} />
              {t.vaultFileSection}
            </div>
            <div
              className="p-3 rounded-xl text-[11px] font-mono break-all select-text"
              style={{
                backgroundColor: 'var(--ep-field-bg)',
                border: '1px solid var(--ep-border)',
                color: 'var(--ep-text-sub)'
              }}
            >
              {status.dbPath}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.vault.revealVaultInFolder()}
                className="px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                style={{
                  border: '1px solid var(--ep-border-strong)',
                  color: 'var(--ep-text-sub)'
                }}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                {t.locateInExplorer}
              </button>
              <button
                onClick={async () => {
                  onClose()
                  await onSelectVaultFile()
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                style={{
                  border: '1px solid var(--ep-border-strong)',
                  color: 'var(--ep-text-sub)'
                }}
              >
                {t.switchDbFile}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
