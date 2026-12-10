import React, { useState } from 'react'
import { Eye, EyeOff, FolderOpen, KeyRound } from 'lucide-react'
import type { VaultStatus } from '@shared/types'
import { useI18n } from '../i18n'

interface UnlockScreenProps {
  status: VaultStatus
  lockReason: string | null
  onUnlocked: (status: VaultStatus) => void
  onSelectVaultFile: () => Promise<void>
}

function formatRemaining(expiresAt: number | null): string {
  if (!expiresAt) return ''
  const diffMin = Math.max(1, Math.ceil((expiresAt - Date.now()) / 60_000))
  if (diffMin >= 60) {
    const h = Math.floor(diffMin / 60)
    const m = diffMin % 60
    return m > 0 ? `${h}小时${m}分` : `${h}小时`
  }
  return `${diffMin}分钟`
}

function formatDurationLabel(minutes: number): string {
  if (minutes >= 60 && minutes % 60 === 0) return `${minutes / 60} 小时`
  return `${minutes} 分钟`
}

/**
 * Bespoke Cyber-Glass Shield + Key Hero Emblem matching the split-screen welcome design.
 */
const CyberShieldHero: React.FC = () => (
  <div className="relative w-52 h-52 flex items-center justify-center select-none">
    {/* Ambient dual-tone aura */}
    <div
      className="absolute inset-2 rounded-full blur-2xl opacity-75 pointer-events-none"
      style={{
        background:
          'radial-gradient(circle at 38% 35%, rgba(56, 189, 248, 0.55) 0%, rgba(139, 92, 246, 0.45) 48%, transparent 72%)'
      }}
    />

    <svg viewBox="0 0 220 220" className="relative w-full h-full drop-shadow-[0_0_24px_rgba(99,102,241,0.55)]">
      <defs>
        <linearGradient id="epShieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="52%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <linearGradient id="epShieldFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#4f46e5" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id="epKeyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="50%" stopColor="#a5b4fc" />
          <stop offset="100%" stopColor="#d8b4fe" />
        </linearGradient>
        <linearGradient id="epRingGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#818cf8" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#c084fc" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* Bottom holographic concentric rings */}
      <ellipse
        cx="110"
        cy="184"
        rx="74"
        ry="15"
        fill="none"
        stroke="url(#epRingGrad)"
        strokeWidth="1.5"
        strokeOpacity="0.55"
      />
      <ellipse
        cx="110"
        cy="184"
        rx="52"
        ry="10"
        fill="none"
        stroke="url(#epRingGrad)"
        strokeWidth="2"
        strokeOpacity="0.85"
      />
      <ellipse cx="110" cy="184" rx="28" ry="5" fill="#6366f1" fillOpacity="0.28" />

      {/* Orbiting cyber accent ring */}
      <ellipse
        cx="110"
        cy="104"
        rx="82"
        ry="30"
        transform="rotate(-18 110 104)"
        fill="none"
        stroke="url(#epRingGrad)"
        strokeWidth="2.2"
        strokeDasharray="10 6"
        strokeOpacity="0.7"
      />

      {/* Floating micro lock left */}
      <g opacity="0.82" transform="translate(26, 72)">
        <rect x="0" y="7" width="16" height="13" rx="3" fill="#38bdf8" fillOpacity="0.24" stroke="#38bdf8" strokeWidth="1.4" />
        <path d="M4 7V5a4 4 0 0 1 8 0v2" fill="none" stroke="#38bdf8" strokeWidth="1.4" />
      </g>

      {/* Floating micro lock right */}
      <g opacity="0.85" transform="translate(174, 118)">
        <rect x="0" y="8" width="18" height="15" rx="3.5" fill="#c084fc" fillOpacity="0.24" stroke="#c084fc" strokeWidth="1.5" />
        <path d="M4.5 8V5.5a4.5 4.5 0 0 1 9 0V8" fill="none" stroke="#c084fc" strokeWidth="1.5" />
      </g>

      {/* Outer Shield */}
      <path
        d="M110 26 L166 48 V102 C166 140 141 167 110 179 C79 167 54 140 54 102 V48 L110 26 Z"
        fill="url(#epShieldFill)"
        stroke="url(#epShieldGrad)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Inner beveled Shield rim */}
      <path
        d="M110 38 L155 56 V101 C155 132 135 155 110 166 C85 155 65 132 65 101 V56 L110 38 Z"
        fill="rgba(10, 14, 30, 0.45)"
        stroke="url(#epShieldGrad)"
        strokeWidth="1.4"
        strokeOpacity="0.65"
        strokeLinejoin="round"
      />

      {/* 3D Stylized Key inside Shield */}
      <g>
        <circle
          cx="110"
          cy="86"
          r="19"
          fill="url(#epKeyGrad)"
          fillOpacity="0.22"
          stroke="url(#epKeyGrad)"
          strokeWidth="3.2"
        />
        <circle cx="110" cy="86" r="7" fill="#0b1024" stroke="url(#epKeyGrad)" strokeWidth="2.2" />
        <path
          d="M110 105 V146 M110 124 H123 M110 137 H120"
          fill="none"
          stroke="url(#epKeyGrad)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Sparkle dots */}
      <circle cx="52" cy="48" r="2.2" fill="#38bdf8" />
      <circle cx="176" cy="54" r="2.5" fill="#c084fc" />
      <circle cx="42" cy="142" r="2" fill="#818cf8" />
      <circle cx="182" cy="90" r="1.8" fill="#34d399" />
    </svg>
  </div>
)

export const UnlockScreen: React.FC<UnlockScreenProps> = ({
  status,
  lockReason,
  onUnlocked,
  onSelectVaultFile
}) => {
  const { t } = useI18n()
  const isSetup = !status.initialized

  const formatRemainingI18n = (expiresAt: number | null): string => {
    if (!expiresAt) return ''
    const diffMin = Math.max(1, Math.ceil((expiresAt - Date.now()) / 60_000))
    if (diffMin >= 60) {
      const h = Math.floor(diffMin / 60)
      const m = diffMin % 60
      return m > 0 ? t.formatHoursMins(h, m) : t.formatHours(h)
    }
    return t.formatMins(diffMin)
  }

  const formatDurationI18n = (minutes: number): string => {
    if (minutes >= 60 && minutes % 60 === 0) return t.formatHours(minutes / 60)
    return t.formatMins(minutes)
  }

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(status.rememberMeEnabled)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [shake, setShake] = useState(false)

  const triggerShake = (msg: string): void => {
    setError(msg)
    setShake(true)
    setTimeout(() => setShake(false), 350)
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (loading) return
    setError(null)

    if (isSetup) {
      if (password.length < 6) {
        triggerShake(t.errMinPassword)
        return
      }
      if (password !== confirmPassword) {
        triggerShake(t.errPasswordMismatch)
        return
      }
      setLoading(true)
      const res = await window.vault.setupVault(password, rememberMe)
      setLoading(false)
      if (!res.ok || !res.data) {
        triggerShake(res.error ?? t.errCreateFailed)
        return
      }
      setPassword('')
      setConfirmPassword('')
      onUnlocked(res.data)
    } else {
      if (!password) {
        triggerShake(t.errEnterPassword)
        return
      }
      setLoading(true)
      const res = await window.vault.unlockVault(password, rememberMe)
      setLoading(false)
      if (!res.ok || !res.data) {
        triggerShake(res.error ?? t.errWrongPassword)
        return
      }
      setPassword('')
      onUnlocked(res.data)
    }
  }

  const handleSavedUnlock = async (): Promise<void> => {
    if (loading) return
    setLoading(true)
    setError(null)
    const res = await window.vault.unlockWithSavedKey()
    setLoading(false)
    if (!res.ok || !res.data) {
      triggerShake(res.error ?? t.errAutoUnlockFailed)
      return
    }
    onUnlocked(res.data)
  }

  return (
    <div
      className="flex-1 flex items-center justify-center p-6 overflow-y-auto"
      style={{ background: 'var(--ep-unlock-backdrop)' }}
    >
      <div
        className={`ep-glass-panel w-full max-w-[840px] rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 transition-all ${
          shake ? 'animate-shake' : ''
        }`}
        style={{
          backgroundColor: 'var(--ep-modal-bg)',
          border: '1px solid var(--ep-border-strong)',
          boxShadow:
            status.theme === 'cyber'
              ? '0 28px 90px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(139, 92, 246, 0.32), 0 0 42px rgba(99, 102, 241, 0.18)'
              : '0 24px 64px rgba(15, 23, 42, 0.16)'
        }}
      >
        {/* LEFT HALF: Cyber Shield Hero Brand Panel */}
        <div
          className="md:col-span-5 relative flex flex-col items-center justify-center p-8 text-center overflow-hidden"
          style={{
            background:
              status.theme === 'porcelain'
                ? 'linear-gradient(160deg, #111827 0%, #1e1b4b 58%, #0f172a 100%)'
                : 'radial-gradient(circle at 50% 42%, rgba(99, 102, 241, 0.22) 0%, rgba(7, 9, 20, 0.96) 72%)',
            borderRight: '1px solid var(--ep-border)'
          }}
        >
          {/* Subtle bottom cyber perspective grid */}
          <div
            className="absolute inset-x-0 bottom-0 h-28 opacity-25 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(rgba(129, 140, 248, 0.38) 1px, transparent 1px), linear-gradient(90deg, rgba(129, 140, 248, 0.38) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              maskImage: 'linear-gradient(to top, black 0%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to top, black 0%, transparent 100%)'
            }}
          />

          <CyberShieldHero />

          <h2
            className="mt-3 text-3xl font-bold tracking-tight bg-clip-text text-transparent"
            style={{
              backgroundImage: 'linear-gradient(90deg, #38bdf8 0%, #818cf8 52%, #c084fc 100%)'
            }}
          >
            EasyPassword
          </h2>
          <p className="mt-2 text-xs tracking-wide" style={{ color: '#94a3b8' }}>
            {t.brandTagline}
          </p>
        </div>

        {/* RIGHT HALF: Welcome & Vault Unlock Panel */}
        <div
          className="md:col-span-7 relative p-8 md:p-9 flex flex-col justify-between"
          style={{
            background:
              status.theme === 'cyber'
                ? 'radial-gradient(ellipse 60% 55% at 80% 25%, rgba(16, 185, 129, 0.14) 0%, transparent 65%), radial-gradient(ellipse 55% 55% at 35% 78%, rgba(139, 92, 246, 0.16) 0%, transparent 65%)'
                : 'transparent'
          }}
        >
          <div>
            <div className="mb-6">
              <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--ep-text)' }}>
                {isSetup ? t.welcomeSetupTitle : t.welcomeBackTitle}
              </h1>
              <p className="text-xs mt-1.5" style={{ color: 'var(--ep-text-muted)' }}>
                {t.welcomeSub}
              </p>
            </div>

            {lockReason && (
              <div
                className="mb-4 px-3.5 py-2.5 rounded-xl text-xs"
                style={{
                  backgroundColor: 'var(--ep-accent-soft)',
                  color: 'var(--ep-accent)'
                }}
              >
                {lockReason}
              </div>
            )}

            {error && (
              <div
                className="mb-4 px-3.5 py-2.5 rounded-xl text-xs"
                style={{
                  backgroundColor: 'var(--ep-danger-soft)',
                  color: 'var(--ep-danger)'
                }}
              >
                {error}
              </div>
            )}

            {/* Vault File Path Row */}
            <div className="mb-4">
              <label
                className="block text-xs font-medium mb-1.5"
                style={{ color: 'var(--ep-text-sub)' }}
              >
                {t.vaultFileLocation}
              </label>
              <div className="flex items-center gap-2">
                <div
                  className="flex-1 px-3.5 py-2 rounded-xl text-xs font-mono truncate select-text"
                  style={{
                    backgroundColor: 'var(--ep-input-bg)',
                    border: '1px solid var(--ep-border-strong)',
                    color: 'var(--ep-text-sub)'
                  }}
                  title={status.dbPath}
                >
                  {status.dbPath}
                </div>
                <button
                  type="button"
                  onClick={onSelectVaultFile}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 shrink-0 transition-all hover:opacity-90 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--ep-field-bg)',
                    border: '1px solid var(--ep-border-strong)',
                    color: 'var(--ep-text)'
                  }}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  {t.browse}
                </button>
              </div>
            </div>

            {!isSetup && status.canAutoUnlock && (
              <button
                type="button"
                onClick={handleSavedUnlock}
                disabled={loading}
                className="ep-primary-btn w-full mb-4 py-2.5 px-4 rounded-xl text-xs font-semibold flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer"
                style={{
                  backgroundColor: 'var(--ep-accent)',
                  color: 'var(--ep-accent-text)'
                }}
              >
                <span className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4" />
                  {t.oneClickUnlock}
                </span>
                {status.rememberMeExpiresAt && (
                  <span className="text-[10px] opacity-85 font-normal tabular-nums">
                    {t.remainingAndRenew(formatRemainingI18n(status.rememberMeExpiresAt))}
                  </span>
                )}
              </button>
            )}

            <form id="vault-unlock-form" onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--ep-text-sub)' }}
                >
                  {isSetup ? t.setMasterPassword : t.masterPassword}
                </label>
                <div
                  className="flex items-center rounded-xl px-3.5 transition-all"
                  style={{
                    backgroundColor: 'var(--ep-input-bg)',
                    border: '1px solid var(--ep-border-strong)'
                  }}
                >
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSetup ? t.setupPasswordPlaceholder : t.unlockPasswordPlaceholder}
                    autoFocus
                    className="w-full py-2.5 bg-transparent outline-none text-sm"
                    style={{ color: 'var(--ep-text)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="p-1 cursor-pointer"
                    style={{ color: 'var(--ep-text-muted)' }}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSetup && (
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--ep-text-sub)' }}
                  >
                    {t.confirmMasterPassword}
                  </label>
                  <div
                    className="flex items-center rounded-xl px-3.5"
                    style={{
                      backgroundColor: 'var(--ep-input-bg)',
                      border: '1px solid var(--ep-border-strong)'
                    }}
                  >
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={t.confirmPasswordPlaceholder}
                      className="w-full py-2.5 bg-transparent outline-none text-sm"
                      style={{ color: 'var(--ep-text)' }}
                    />
                  </div>
                </div>
              )}

              <label
                className="flex items-center gap-2.5 pt-1 text-xs cursor-pointer"
                style={{ color: 'var(--ep-text-sub)' }}
              >
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-indigo-500 cursor-pointer"
                />
                <span>{t.rememberMeLabel(formatDurationI18n(status.rememberMeMinutes))}</span>
              </label>
            </form>
          </div>

          {/* Bottom Bar */}
          <div
            className="mt-7 pt-4 flex items-center justify-between gap-4"
            style={{ borderTop: '1px solid var(--ep-border)' }}
          >
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--ep-accent)' }} />
                <span className="w-1.5 h-1.5 rounded-full opacity-40" style={{ backgroundColor: 'var(--ep-text-muted)' }} />
                <span className="w-1.5 h-1.5 rounded-full opacity-40" style={{ backgroundColor: 'var(--ep-text-muted)' }} />
                <span className="w-1.5 h-1.5 rounded-full opacity-40" style={{ backgroundColor: 'var(--ep-text-muted)' }} />
              </div>
              <div className="text-[11px]" style={{ color: 'var(--ep-text-muted)' }}>
                {t.offlineFooter}
              </div>
            </div>

            <button
              type="submit"
              form="vault-unlock-form"
              disabled={loading}
              className="ep-primary-btn px-7 py-2.5 rounded-full text-xs font-semibold transition-all disabled:opacity-60 cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--ep-accent)',
                color: 'var(--ep-accent-text)'
              }}
            >
              {loading ? t.processing : isSetup ? t.initVaultBtn : t.unlockNowBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
