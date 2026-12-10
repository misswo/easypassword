import React from 'react'
import { Copy, Plus, Search, X } from 'lucide-react'
import type { EntrySummary } from '@shared/types'
import { useI18n } from '../i18n'
import { getGroupIcon } from './Sidebar'

interface EntryListProps {
  entries: EntrySummary[]
  selectedId: number | null
  searchQuery: string
  searchInputRef: React.RefObject<HTMLInputElement>
  onSearchChange: (q: string) => void
  onSelectEntry: (id: number) => void
  onQuickCopyPassword: (entry: EntrySummary) => void
  onCreateEntry: () => void
}

export const EntryList: React.FC<EntryListProps> = ({
  entries,
  selectedId,
  searchQuery,
  searchInputRef,
  onSearchChange,
  onSelectEntry,
  onQuickCopyPassword,
  onCreateEntry
}) => {
  const { t } = useI18n()
  return (
    <section
      className="ep-glass-panel w-[330px] shrink-0 flex flex-col"
      style={{
        backgroundColor: 'var(--ep-list-bg)',
        borderRight: '1px solid var(--ep-border)'
      }}
    >
      {/* Search + New Button Header */}
      <div className="p-3 flex items-center gap-2" style={{ borderBottom: '1px solid var(--ep-border)' }}>
        <div
          className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl transition-all"
          style={{
            backgroundColor: 'var(--ep-input-bg)',
            border: '1px solid var(--ep-border-strong)'
          }}
        >
          <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ep-text-muted)' }} />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-transparent outline-none text-xs"
            style={{ color: 'var(--ep-text)' }}
          />
          {searchQuery ? (
            <button
              onClick={() => onSearchChange('')}
              className="p-0.5 rounded hover:opacity-80 cursor-pointer"
              style={{ color: 'var(--ep-text-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span
              className="px-1.5 py-0.5 rounded text-[10px] font-mono shrink-0"
              style={{
                backgroundColor: 'var(--ep-field-bg)',
                color: 'var(--ep-text-muted)',
                border: '1px solid var(--ep-border)'
              }}
            >
              Ctrl K
            </span>
          )}
        </div>

        <button
          onClick={onCreateEntry}
          className="ep-primary-btn h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer"
          style={{
            backgroundColor: 'var(--ep-accent)',
            color: 'var(--ep-accent-text)'
          }}
          title={t.newEntryTip}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Entry Cards */}
      <div className="flex-1 overflow-y-auto ep-scroll p-2.5 space-y-1.5">
        {entries.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <p className="text-xs font-medium" style={{ color: 'var(--ep-text-sub)' }}>
              {searchQuery ? t.noMatchEntries : t.noEntriesInGroup}
            </p>
            <p className="text-[11px] mt-1" style={{ color: 'var(--ep-text-muted)' }}>
              {searchQuery ? t.tryAnotherKeyword : t.clickPlusToAdd}
            </p>
          </div>
        ) : (
          entries.map((entry) => {
            const active = entry.id === selectedId
            const subtitle =
              entry.url
                ? entry.url.replace(/^https?:\/\//, '')
                : entry.host
                  ? `${entry.host}${entry.port ? `:${entry.port}` : ''}`
                  : entry.username || t.noExtraInfo

            return (
              <div
                key={entry.id}
                onClick={() => onSelectEntry(entry.id)}
                className={`group relative p-3.5 rounded-2xl cursor-pointer transition-all ${
                  active ? 'ep-entry-active' : 'ep-glass-field'
                }`}
                style={{
                  backgroundColor: active ? 'var(--ep-card-active)' : 'var(--ep-card-bg)',
                  border: `1px solid ${active ? 'var(--ep-card-active-border)' : 'var(--ep-border)'}`,
                  boxShadow: active ? 'var(--ep-card-active-shadow)' : 'none'
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: active ? 'var(--ep-accent-soft)' : 'var(--ep-field-bg)',
                        color: active ? 'var(--ep-accent)' : 'var(--ep-text-muted)'
                      }}
                    >
                      {getGroupIcon(entry.groupType)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <div
                          className="text-[13px] font-medium truncate"
                          style={{ color: 'var(--ep-text)' }}
                        >
                          {entry.title}
                        </div>
                        {entry.hasTotp && (
                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-semibold shrink-0"
                            style={{
                              backgroundColor: 'var(--ep-accent-soft)',
                              color: 'var(--ep-accent)'
                            }}
                          >
                            MFA
                          </span>
                        )}
                      </div>
                      <div
                        className="text-[11px] font-mono truncate mt-0.5"
                        style={{ color: 'var(--ep-text-muted)' }}
                      >
                        {subtitle}
                      </div>
                    </div>
                  </div>

                  {entry.hasPassword && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onQuickCopyPassword(entry)
                      }}
                      className="opacity-0 group-hover:opacity-100 shrink-0 px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-all cursor-pointer"
                      style={{
                        backgroundColor: 'var(--ep-accent)',
                        color: 'var(--ep-accent-text)'
                      }}
                      title={t.quickCopyPasswordTip}
                    >
                      <Copy className="w-3 h-3" />
                      {t.quickCopyPassword}
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}
