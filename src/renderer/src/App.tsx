import React, { useCallback, useEffect, useRef, useState } from 'react'
import type {
  AppSettingsUpdate,
  ClipboardCountdownEvent,
  CreateEntryInput,
  EntrySummary,
  GroupRecord,
  GroupType,
  LanguageId,
  ThemeId,
  UpdateEntryInput,
  VaultStatus
} from '@shared/types'
import { I18nProvider, useI18n } from './i18n'
import { ClipboardToast } from './components/ClipboardToast'
import { EntryDetail } from './components/EntryDetail'
import { EntryList } from './components/EntryList'
import { EntryModal } from './components/EntryModal'
import { ImportExportModal } from './components/ImportExportModal'
import { MfaPanel } from './components/MfaPanel'
import { SettingsModal } from './components/SettingsModal'
import { Sidebar } from './components/Sidebar'
import { Titlebar } from './components/Titlebar'
import { UnlockScreen } from './components/UnlockScreen'

export default function App(): React.ReactElement {
  const [status, setStatus] = useState<VaultStatus | null>(null)
  const lang: LanguageId = status?.language ?? 'zh'
  return (
    <I18nProvider lang={lang}>
      <AppInner status={status} setStatus={setStatus} />
    </I18nProvider>
  )
}

function AppInner({
  status,
  setStatus
}: {
  status: VaultStatus | null
  setStatus: React.Dispatch<React.SetStateAction<VaultStatus | null>>
}): React.ReactElement {
  const { t } = useI18n()
  const [lockReason, setLockReason] = useState<string | null>(null)

  const [groups, setGroups] = useState<GroupRecord[]>([])
  const [entries, setEntries] = useState<EntrySummary[]>([])
  const [mfaCount, setMfaCount] = useState(0)
  const [mfaViewActive, setMfaViewActive] = useState(false)
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null)
  const [selectedEntryId, setSelectedEntryId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<EntrySummary | null>(null)
  const [importExportOpen, setImportExportOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const [countdown, setCountdown] = useState<ClipboardCountdownEvent>({
    active: false,
    label: '',
    remainingSeconds: 0
  })
  const [notice, setNotice] = useState<string | null>(null)
  const noticeTimerRef = useRef<number | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const showNotice = useCallback((msg: string) => {
    setNotice(msg)
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2200)
  }, [])

  // Apply theme to root document
  useEffect(() => {
    const theme = status?.theme ?? 'cyber'
    document.documentElement.setAttribute('data-theme', theme)
  }, [status?.theme])

  // Initial status + main process event subscriptions
  useEffect(() => {
    window.vault.getStatus().then(setStatus)

    const unsubLock = window.vault.onVaultLocked((reason) => {
      setLockReason(reason)
      setGroups([])
      setEntries([])
      setSelectedEntryId(null)
      setEntryModalOpen(false)
      setImportExportOpen(false)
      setSettingsOpen(false)
      window.vault.getStatus().then(setStatus)
    })

    const unsubClip = window.vault.onClipboardCountdown((evt) => {
      setCountdown(evt)
    })

    return () => {
      unsubLock()
      unsubClip()
    }
  }, [])

  // Global keyboard shortcuts (Ctrl+K focus search, Ctrl+N new entry, Ctrl+L lock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (!status?.unlocked) return
      window.vault.notifyActivity()
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        setEditingEntry(null)
        setEntryModalOpen(true)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        handleLock()
      }
    }
    const onClick = (): void => {
      if (status?.unlocked) window.vault.notifyActivity()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mousedown', onClick)
    }
  }, [status?.unlocked])

  const loadGroups = useCallback(async () => {
    const [groupRes, mfaRes] = await Promise.all([
      window.vault.listGroups(),
      window.vault.listMfaLiveItems()
    ])
    if (groupRes.ok && groupRes.data) setGroups(groupRes.data)
    if (mfaRes.ok && mfaRes.data) setMfaCount(mfaRes.data.length)
  }, [])

  const loadEntries = useCallback(async (groupId: number | null, query: string) => {
    const res = await window.vault.searchEntries({ groupId, query })
    if (res.ok && res.data) {
      setEntries(res.data)
      setSelectedEntryId((prev) => {
        if (prev && res.data?.some((e) => e.id === prev)) return prev
        return res.data?.[0]?.id ?? null
      })
    }
  }, [])

  useEffect(() => {
    if (!status?.unlocked) return
    loadGroups()
  }, [status?.unlocked, loadGroups])

  useEffect(() => {
    if (!status?.unlocked) return
    loadEntries(selectedGroupId, searchQuery)
  }, [status?.unlocked, selectedGroupId, searchQuery, loadEntries])

  const handleUnlocked = (nextStatus: VaultStatus): void => {
    setLockReason(null)
    setStatus(nextStatus)
  }

  const handleLock = async (): Promise<void> => {
    const res = await window.vault.lockVault()
    if (res.ok && res.data) {
      setGroups([])
      setEntries([])
      setSelectedEntryId(null)
      setEntryModalOpen(false)
      setImportExportOpen(false)
      setSettingsOpen(false)
      setStatus(res.data)
    }
  }

  const handleChangeTheme = async (theme: ThemeId): Promise<void> => {
    const res = await window.vault.updateSettings({ theme })
    if (res.ok && res.data) setStatus(res.data)
  }

  const handleChangeLanguage = async (language: LanguageId): Promise<void> => {
    const res = await window.vault.updateSettings({ language })
    if (res.ok && res.data) setStatus(res.data)
  }

  const handleUpdateSettings = async (patch: AppSettingsUpdate): Promise<void> => {
    const res = await window.vault.updateSettings(patch)
    if (res.ok && res.data) setStatus(res.data)
  }

  const handleSelectVaultFile = async (): Promise<void> => {
    const res = await window.vault.selectVaultFile()
    if (res.ok && res.data) {
      setGroups([])
      setEntries([])
      setSelectedEntryId(null)
      setLockReason(null)
      setStatus(res.data)
    }
  }

  const handleCreateGroup = async (name: string, type: GroupType): Promise<void> => {
    const res = await window.vault.createGroup(name, type)
    if (res.ok && res.data) {
      await loadGroups()
      setSelectedGroupId(res.data.id)
      showNotice(t.noticeCreatedGroup(res.data.name))
    }
  }

  const handleSaveCreate = async (input: CreateEntryInput): Promise<void> => {
    const res = await window.vault.createEntry(input)
    if (!res.ok || !res.data) throw new Error(res.error ?? t.errSaveFailed)
    await loadGroups()
    await loadEntries(selectedGroupId, searchQuery)
    setSelectedEntryId(res.data.id)
    showNotice(t.noticeSaved(res.data.title))
  }

  const handleSaveUpdate = async (input: UpdateEntryInput): Promise<void> => {
    const res = await window.vault.updateEntry(input)
    if (!res.ok || !res.data) throw new Error(res.error ?? t.errSaveFailed)
    await loadGroups()
    await loadEntries(selectedGroupId, searchQuery)
    setSelectedEntryId(res.data.id)
    showNotice(t.noticeUpdated(res.data.title))
  }

  const handleDeleteEntry = async (entry: EntrySummary): Promise<void> => {
    const res = await window.vault.deleteEntry(entry.id)
    if (res.ok) {
      await loadGroups()
      await loadEntries(selectedGroupId, searchQuery)
      showNotice(t.noticeDeleted(entry.title))
    }
  }

  const handleCopyPassword = async (entry: EntrySummary): Promise<void> => {
    const res = await window.vault.copyEntryPassword(entry.id)
    if (!res.ok) {
      showNotice(res.error ?? 'Error')
    }
  }

  const handleCopyTotpById = async (entryId: number): Promise<void> => {
    const res = await window.vault.copyEntryTotp(entryId)
    if (!res.ok) {
      showNotice(res.error ?? 'Error')
    }
  }

  const handleCopyPlain = async (text: string, label: string): Promise<void> => {
    const res = await window.vault.copyPlainText(text, label)
    if (res.ok) showNotice(t.noticeCopied(label))
  }

  if (!status) {
    return (
      <div
        className="h-screen flex items-center justify-center text-xs"
        style={{ backgroundColor: 'var(--ep-win-bg)', color: 'var(--ep-text-muted)' }}
      >
        {t.loading}
      </div>
    )
  }

  const totalCount = groups.reduce((acc, g) => acc + g.entryCount, 0)
  const selectedEntry = entries.find((e) => e.id === selectedEntryId) ?? null

  return (
    <div
      className="ep-aurora-canvas h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--ep-win-bg)' }}
    >
      <Titlebar
        unlocked={status.unlocked}
        screenProtection={status.screenProtection}
        theme={status.theme}
        language={status.language}
        onChangeTheme={handleChangeTheme}
        onChangeLanguage={handleChangeLanguage}
      />

      {!status.unlocked ? (
        <UnlockScreen
          status={status}
          lockReason={lockReason}
          onUnlocked={handleUnlocked}
          onSelectVaultFile={handleSelectVaultFile}
        />
      ) : (
        <div className="flex-1 flex min-h-0">
          <Sidebar
            groups={groups}
            totalCount={totalCount}
            mfaCount={mfaCount}
            mfaViewActive={mfaViewActive}
            selectedGroupId={selectedGroupId}
            onSelectGroup={(gid) => {
              setMfaViewActive(false)
              setSelectedGroupId(gid)
            }}
            onSelectMfaView={() => setMfaViewActive(true)}
            onCreateGroup={handleCreateGroup}
            onLock={handleLock}
            onOpenImportExport={() => setImportExportOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
          {mfaViewActive ? (
            <MfaPanel
              onCopyTotp={async (entryId) => {
                await handleCopyTotpById(entryId)
              }}
              onJumpToEntry={(entryId, groupId) => {
                setMfaViewActive(false)
                setSelectedGroupId(groupId)
                setSearchQuery('')
                setSelectedEntryId(entryId)
              }}
              onCreateNewMfaEntry={() => {
                setEditingEntry(null)
                setEntryModalOpen(true)
              }}
            />
          ) : (
            <>
              <EntryList
                entries={entries}
                selectedId={selectedEntryId}
                searchQuery={searchQuery}
                searchInputRef={searchInputRef}
                onSearchChange={setSearchQuery}
                onSelectEntry={setSelectedEntryId}
                onQuickCopyPassword={handleCopyPassword}
                onCreateEntry={() => {
                  setEditingEntry(null)
                  setEntryModalOpen(true)
                }}
              />
              <EntryDetail
                entry={selectedEntry}
                onEdit={(entry) => {
                  setEditingEntry(entry)
                  setEntryModalOpen(true)
                }}
                onDelete={handleDeleteEntry}
                onCopyPassword={handleCopyPassword}
                onCopyTotp={(entry) => handleCopyTotpById(entry.id)}
                onCopyPlain={handleCopyPlain}
                onCreateNew={() => {
                  setEditingEntry(null)
                  setEntryModalOpen(true)
                }}
              />
            </>
          )}
        </div>
      )}

      <EntryModal
        open={entryModalOpen}
        groups={groups}
        defaultGroupId={selectedGroupId}
        editingEntry={editingEntry}
        onClose={() => setEntryModalOpen(false)}
        onSaveCreate={handleSaveCreate}
        onSaveUpdate={handleSaveUpdate}
      />

      <ImportExportModal
        open={importExportOpen}
        onClose={() => setImportExportOpen(false)}
        onImportCompleted={async () => {
          await loadGroups()
          await loadEntries(selectedGroupId, searchQuery)
        }}
      />

      <SettingsModal
        open={settingsOpen}
        status={status}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onSelectVaultFile={handleSelectVaultFile}
      />

      <ClipboardToast
        countdown={countdown}
        notice={notice}
        onClearNow={() => window.vault.clearClipboardNow()}
      />
    </div>
  )
}
