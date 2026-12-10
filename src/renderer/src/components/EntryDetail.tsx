import React, { useEffect, useRef, useState } from 'react'
import { Copy, Edit3, ExternalLink, Eye, EyeOff, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import type { EntrySummary, TotpLiveCode } from '@shared/types'
import { localizeGroupName, useI18n } from '../i18n'

interface EntryDetailProps {
  entry: EntrySummary | null
  onEdit: (entry: EntrySummary) => void
  onDelete: (entry: EntrySummary) => Promise<void>
  onCopyPassword: (entry: EntrySummary) => void
  onCopyTotp: (entry: EntrySummary) => void
  onCopyPlain: (text: string, label: string) => void
  onCreateNew: () => void
}

function formatDate(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const EntryDetail: React.FC<EntryDetailProps> = ({
  entry,
  onEdit,
  onDelete,
  onCopyPassword,
  onCopyTotp,
  onCopyPlain,
  onCreateNew
}) => {
  const { lang, t } = useI18n()
  const [revealedPassword, setRevealedPassword] = useState<string | null>(null)
  const [revealSeconds, setRevealSeconds] = useState(0)
  const [totpLive, setTotpLive] = useState<TotpLiveCode | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    if (!entry?.hasTotp) {
      setTotpLive(null)
      return
    }
    let cancelled = false
    const fetchCode = async (): Promise<void> => {
      const res = await window.vault.getEntryTotpCode(entry.id)
      if (!cancelled && res.ok) setTotpLive(res.data ?? null)
    }
    fetchCode()
    const id = window.setInterval(fetchCode, 1000)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [entry?.id, entry?.hasTotp, entry?.updatedAt])

  const clearReveal = (): void => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    setRevealedPassword(null)
    setRevealSeconds(0)
  }

  useEffect(() => {
    clearReveal()
    setConfirmDelete(false)
    return () => clearReveal()
  }, [entry?.id])

  const handleToggleReveal = async (): Promise<void> => {
    if (!entry) return
    if (revealedPassword !== null) {
      clearReveal()
      return
    }
    const res = await window.vault.revealEntryPassword(entry.id)
    if (!res.ok || !res.data) return
    setRevealedPassword(res.data.password)
    setRevealSeconds(8)
    timerRef.current = window.setInterval(() => {
      setRevealSeconds((prev) => {
        if (prev <= 1) {
          clearReveal()
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  if (!entry) {
    return (
      <main
        className="flex-1 flex flex-col items-center justify-center p-8 text-center"
        style={{ backgroundColor: 'var(--ep-detail-bg)' }}
      >
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
          style={{
            backgroundColor: 'var(--ep-accent-soft)',
            color: 'var(--ep-accent)'
          }}
        >
          <Plus className="w-6 h-6" />
        </div>
        <h2 className="text-sm font-semibold" style={{ color: 'var(--ep-text)' }}>
          {t.selectEntryPrompt}
        </h2>
        <p className="text-xs mt-1 max-w-xs" style={{ color: 'var(--ep-text-muted)' }}>
          {t.selectEntrySub}
        </p>
        <button
          onClick={onCreateNew}
          className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: 'var(--ep-accent)',
            color: 'var(--ep-accent-text)'
          }}
        >
          {t.createFirstEntry}
        </button>
      </main>
    )
  }

  const isServerType =
    entry.groupType === 'mysql' || entry.groupType === 'ssh' || entry.groupType === 'redis'

  const openUrl = (): void => {
    if (!entry.url) return
    const target = /^https?:\/\//i.test(entry.url) ? entry.url : `https://${entry.url}`
    window.open(target, '_blank', 'noopener,noreferrer')
  }

  return (
    <main
      className="ep-glass-panel flex-1 overflow-y-auto ep-scroll p-7"
      style={{ backgroundColor: 'var(--ep-detail-bg)' }}
    >
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 mb-2">
              <span
                className="ep-primary-btn px-2.5 py-0.5 rounded-md text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--ep-accent-soft)',
                  color: 'var(--ep-accent)'
                }}
              >
                {localizeGroupName(entry.groupName, lang)}
              </span>
              <span className="text-[11px] tabular-nums" style={{ color: 'var(--ep-text-muted)' }}>
                {t.updatedAt(formatDate(entry.updatedAt))}
              </span>
            </div>
            <h1
              className="text-xl font-semibold tracking-tight break-words"
              style={{ color: 'var(--ep-text)' }}
            >
              {entry.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onEdit(entry)}
              className="px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              style={{
                border: '1px solid var(--ep-border-strong)',
                color: 'var(--ep-text-sub)',
                backgroundColor: 'var(--ep-field-bg)'
              }}
            >
              <Edit3 className="w-3.5 h-3.5" />
              {t.edit}
            </button>

            {confirmDelete ? (
              <button
                onClick={() => onDelete(entry)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--ep-danger)',
                  color: '#ffffff'
                }}
              >
                {t.confirmDelete}
              </button>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="p-2 rounded-xl transition-colors cursor-pointer"
                style={{
                  border: '1px solid var(--ep-border)',
                  color: 'var(--ep-text-muted)'
                }}
                title={t.delete}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Fields */}
        <div className="space-y-3">
          {/* Website URL */}
          {(entry.groupType === 'web' || entry.url) && entry.url && (
            <div
              className="p-4 rounded-2xl flex items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--ep-field-bg)',
                border: '1px solid var(--ep-border)'
              }}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-medium mb-1" style={{ color: 'var(--ep-text-muted)' }}>
                  {t.websiteUrl}
                </div>
                <div className="text-[13px] font-mono truncate" style={{ color: 'var(--ep-text)' }}>
                  {entry.url}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={openUrl}
                  className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1 cursor-pointer"
                  style={{
                    border: '1px solid var(--ep-border-strong)',
                    color: 'var(--ep-text-sub)'
                  }}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t.openLink}
                </button>
                <button
                  onClick={() => onCopyPlain(entry.url, t.labelUrl)}
                  className="px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                  style={{
                    border: '1px solid var(--ep-border-strong)',
                    color: 'var(--ep-text-sub)'
                  }}
                >
                  {t.copy}
                </button>
              </div>
            </div>
          )}

          {/* Host & Port for MySQL / SSH / Redis */}
          {(isServerType || entry.host) && (entry.host || entry.port !== null) && (
            <div className="grid grid-cols-3 gap-3">
              <div
                className="col-span-2 p-4 rounded-2xl flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--ep-field-bg)',
                  border: '1px solid var(--ep-border)'
                }}
              >
                <div className="min-w-0">
                  <div
                    className="text-[11px] font-medium mb-1"
                    style={{ color: 'var(--ep-text-muted)' }}
                  >
                    {t.hostAddress}
                  </div>
                  <div className="text-[13px] font-mono truncate" style={{ color: 'var(--ep-text)' }}>
                    {entry.host || '—'}
                  </div>
                </div>
                {entry.host && (
                  <button
                    onClick={() =>
                      onCopyPlain(
                        entry.port ? `${entry.host}:${entry.port}` : entry.host,
                        entry.port ? t.labelHostPort : t.labelHost
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg text-xs shrink-0 cursor-pointer"
                    style={{
                      border: '1px solid var(--ep-border-strong)',
                      color: 'var(--ep-text-sub)'
                    }}
                  >
                    {t.copy}
                  </button>
                )}
              </div>

              <div
                className="p-4 rounded-2xl"
                style={{
                  backgroundColor: 'var(--ep-field-bg)',
                  border: '1px solid var(--ep-border)'
                }}
              >
                <div className="text-[11px] font-medium mb-1" style={{ color: 'var(--ep-text-muted)' }}>
                  {t.portLabel}
                </div>
                <div className="text-[13px] font-mono tabular-nums" style={{ color: 'var(--ep-text)' }}>
                  {entry.port ?? t.defaultPort}
                </div>
              </div>
            </div>
          )}

          {/* Username */}
          <div
            className="p-4 rounded-2xl flex items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--ep-field-bg)',
              border: '1px solid var(--ep-border)'
            }}
          >
            <div className="min-w-0">
              <div className="text-[11px] font-medium mb-1" style={{ color: 'var(--ep-text-muted)' }}>
                {t.usernameLabel}
              </div>
              <div className="text-[13px] font-mono truncate" style={{ color: 'var(--ep-text)' }}>
                {entry.username || '—'}
              </div>
            </div>
            {entry.username && (
              <button
                onClick={() => onCopyPlain(entry.username, t.labelUsername)}
                className="px-3 py-1.5 rounded-lg text-xs shrink-0 cursor-pointer"
                style={{
                  border: '1px solid var(--ep-border-strong)',
                  color: 'var(--ep-text-sub)'
                }}
              >
                {t.copy}
              </button>
            )}
          </div>

          {/* Password (Main Process Narrow Fetch) */}
          <div
            className="p-4 rounded-2xl flex items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--ep-field-bg)',
              border: '1px solid var(--ep-border)'
            }}
          >
            <div className="min-w-0">
              <div
                className="text-[11px] font-medium mb-1 flex items-center gap-2"
                style={{ color: 'var(--ep-text-muted)' }}
              >
                <span>{t.passwordLabel}</span>
                {revealSeconds > 0 && (
                  <span className="tabular-nums font-semibold" style={{ color: 'var(--ep-accent)' }}>
                    {t.autoHideIn(revealSeconds)}
                  </span>
                )}
              </div>
              <div
                className="text-sm font-mono tracking-wider break-all select-text"
                style={{ color: 'var(--ep-text)' }}
              >
                {!entry.hasPassword
                  ? t.noPasswordSet
                  : revealedPassword !== null
                    ? revealedPassword
                    : '••••••••••••••••'}
              </div>
            </div>

            {entry.hasPassword && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleToggleReveal}
                  className="px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                  style={{
                    border: '1px solid var(--ep-border-strong)',
                    color: 'var(--ep-text-sub)'
                  }}
                >
                  {revealedPassword !== null ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      {t.hidePassword}
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      {t.tempReveal}
                    </>
                  )}
                </button>
                <button
                  onClick={() => onCopyPassword(entry)}
                  className="ep-primary-btn px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'var(--ep-accent)',
                    color: 'var(--ep-accent-text)'
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                  {t.copyPasswordBtn}
                </button>
              </div>
            )}
          </div>

          {/* MFA / TOTP Live Code Card */}
          {entry.hasTotp && totpLive && (
            <div
              className="ep-glass-field p-4 rounded-2xl space-y-2.5"
              style={{
                backgroundColor: 'var(--ep-field-bg)',
                border: '1px solid var(--ep-card-active-border)'
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div
                    className="text-[11px] font-medium mb-1 flex items-center gap-1.5"
                    style={{ color: 'var(--ep-accent)' }}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{t.mfaCardLabel}</span>
                    <span
                      className="tabular-nums ml-1"
                      style={{
                        color: totpLive.remainingSeconds <= 5 ? 'var(--ep-danger)' : 'var(--ep-text-muted)'
                      }}
                    >
                      · {t.refreshIn(totpLive.remainingSeconds)}
                    </span>
                  </div>
                  <div
                    className="text-2xl font-bold font-mono tracking-[0.16em] tabular-nums select-text"
                    style={{
                      color: totpLive.remainingSeconds <= 5 ? 'var(--ep-danger)' : 'var(--ep-text)'
                    }}
                  >
                    {totpLive.code.length === 6
                      ? `${totpLive.code.slice(0, 3)} ${totpLive.code.slice(3)}`
                      : totpLive.code}
                  </div>
                </div>

                <button
                  onClick={() => onCopyTotp(entry)}
                  className="ep-primary-btn px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--ep-accent)',
                    color: 'var(--ep-accent-text)'
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                  {t.copyCodeBtn}
                </button>
              </div>

              <div
                className="w-full h-1 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--ep-border)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.max(0, Math.min(100, (totpLive.remainingSeconds / totpLive.period) * 100))}%`,
                    backgroundColor:
                      totpLive.remainingSeconds <= 5 ? 'var(--ep-danger)' : 'var(--ep-accent)'
                  }}
                />
              </div>
            </div>
          )}

          {/* Notes */}
          <div
            className="p-4 rounded-2xl"
            style={{
              backgroundColor: 'var(--ep-field-bg)',
              border: '1px solid var(--ep-border)'
            }}
          >
            <div className="text-[11px] font-medium mb-1.5" style={{ color: 'var(--ep-text-muted)' }}>
              {entry.groupType === 'mysql' ? t.notesSshLabel : t.notesLabel}
            </div>
            <div
              className="text-[13px] leading-relaxed whitespace-pre-wrap break-words select-text"
              style={{ color: entry.notes ? 'var(--ep-text-sub)' : 'var(--ep-text-muted)' }}
            >
              {entry.notes || t.noNotes}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
