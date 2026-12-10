import React, { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, Copy, Plus, Search, ShieldCheck, X } from 'lucide-react'
import type { MfaLiveItem } from '@shared/types'
import { localizeGroupName, useI18n } from '../i18n'

interface MfaPanelProps {
  onCopyTotp: (entryId: number, title: string) => Promise<void>
  onJumpToEntry: (entryId: number, groupId: number) => void
  onCreateNewMfaEntry: () => void
}

function formatCode(code: string): string {
  if (code.length === 6) return `${code.slice(0, 3)} ${code.slice(3)}`
  if (code.length === 8) return `${code.slice(0, 4)} ${code.slice(4)}`
  return code
}

export const MfaPanel: React.FC<MfaPanelProps> = ({
  onCopyTotp,
  onJumpToEntry,
  onCreateNewMfaEntry
}) => {
  const { lang, t } = useI18n()
  const [items, setItems] = useState<MfaLiveItem[]>([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const res = await window.vault.listMfaLiveItems()
    if (res.ok && res.data) {
      setItems(res.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
    const timer = window.setInterval(refresh, 1000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const q = filter.trim().toLowerCase()
  const filtered = q
    ? items.filter((item) =>
        [item.title, item.username, item.groupName, item.url, item.host]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(q))
      )
    : items

  return (
    <main
      className="ep-glass-panel flex-1 flex flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--ep-detail-bg)' }}
    >
      {/* Header */}
      <div
        className="px-7 py-5 flex flex-wrap items-center justify-between gap-4 shrink-0"
        style={{ borderBottom: '1px solid var(--ep-border)' }}
      >
        <div>
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--ep-accent-soft)',
                color: 'var(--ep-accent)'
              }}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--ep-text)' }}>
              {t.mfaTitle}
            </h1>
            <span
              className="px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums"
              style={{
                backgroundColor: 'var(--ep-accent-soft)',
                color: 'var(--ep-accent)'
              }}
            >
              {t.mfaCountBadge(items.length)}
            </span>
          </div>
          <p className="text-xs mt-1" style={{ color: 'var(--ep-text-muted)' }}>
            {t.mfaSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl w-60"
            style={{
              backgroundColor: 'var(--ep-input-bg)',
              border: '1px solid var(--ep-border-strong)'
            }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ep-text-muted)' }} />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t.mfaFilterPlaceholder}
              className="w-full bg-transparent outline-none text-xs"
              style={{ color: 'var(--ep-text)' }}
            />
            {filter && (
              <button
                onClick={() => setFilter('')}
                className="cursor-pointer"
                style={{ color: 'var(--ep-text-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={onCreateNewMfaEntry}
            className="ep-primary-btn px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--ep-accent)',
              color: 'var(--ep-accent-text)'
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            {t.newMfaBtn}
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="flex-1 overflow-y-auto ep-scroll p-7">
        {loading ? (
          <div className="h-full flex items-center justify-center text-xs" style={{ color: 'var(--ep-text-muted)' }}>
            {t.mfaCalculating}
          </div>
        ) : filtered.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
              style={{
                backgroundColor: 'var(--ep-accent-soft)',
                color: 'var(--ep-accent)'
              }}
            >
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--ep-text)' }}>
              {filter ? t.mfaNoMatch : t.mfaEmptyTitle}
            </h2>
            <p className="text-xs mt-1.5 max-w-md leading-relaxed" style={{ color: 'var(--ep-text-muted)' }}>
              {t.mfaEmptySub}
            </p>
            {!filter && (
              <button
                onClick={onCreateNewMfaEntry}
                className="ep-primary-btn mt-4 px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--ep-accent)',
                  color: 'var(--ep-accent-text)'
                }}
              >
                {t.addFirstMfa}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-5xl">
            {filtered.map((item) => {
              const pct = Math.max(0, Math.min(100, (item.remainingSeconds / item.period) * 100))
              const expiringSoon = item.remainingSeconds <= 5
              return (
                <div
                  key={item.entryId}
                  className="ep-glass-field p-5 rounded-2xl flex flex-col justify-between gap-4 transition-all"
                  style={{
                    backgroundColor: 'var(--ep-field-bg)',
                    border: '1px solid var(--ep-border-strong)'
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'var(--ep-accent-soft)',
                            color: 'var(--ep-accent)'
                          }}
                        >
                          {localizeGroupName(item.groupName, lang)}
                        </span>
                        <span className="text-xs font-semibold truncate" style={{ color: 'var(--ep-text)' }}>
                          {item.title}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono truncate" style={{ color: 'var(--ep-text-muted)' }}>
                        {item.username || item.url || item.host || t.noUsername}
                      </div>
                    </div>

                    <button
                      onClick={() => onJumpToEntry(item.entryId, item.groupId)}
                      className="px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1 shrink-0 transition-opacity hover:opacity-90 cursor-pointer"
                      style={{
                        border: '1px solid var(--ep-border-strong)',
                        color: 'var(--ep-text-sub)'
                      }}
                    >
                      {t.detailBtn}
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Live 6-digit code + Copy */}
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="text-3xl font-bold font-mono tracking-[0.16em] tabular-nums select-text"
                      style={{ color: expiringSoon ? 'var(--ep-danger)' : 'var(--ep-text)' }}
                    >
                      {formatCode(item.code)}
                    </div>

                    <button
                      onClick={() => onCopyTotp(item.entryId, item.title)}
                      className="ep-primary-btn px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--ep-accent)',
                        color: 'var(--ep-accent-text)'
                      }}
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {t.copy}
                    </button>
                  </div>

                  {/* Countdown Progress Bar */}
                  <div className="space-y-1">
                    <div
                      className="w-full h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--ep-border)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: expiringSoon ? 'var(--ep-danger)' : 'var(--ep-accent)'
                        }}
                      />
                    </div>
                    <div
                      className="flex items-center justify-between text-[10px] tabular-nums"
                      style={{ color: expiringSoon ? 'var(--ep-danger)' : 'var(--ep-text-muted)' }}
                    >
                      <span>{t.totpPeriodLabel(item.period)}</span>
                      <span>{t.refreshIn(item.remainingSeconds)}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
