import React, { useCallback, useEffect, useRef, useState } from 'react'
import type {
  AppSettingsUpdate,
  ClipboardCountdownEvent,
  CreateEntryInput,
  EntrySummary,
  GroupRecord,
  GroupType,
  ThemeId,
  UpdateEntryInput,
  VaultStatus
} from '@shared/types'
import { ClipboardToast } from './components/ClipboardToast'
import { EntryDetail } from './components/EntryDetail'
import { EntryList } from './components/EntryList'
import { EntryModal } from './components/EntryModal'
import { ImportExportModal } from './components/ImportExportModal'
import { SettingsModal } from './components/SettingsModal'
import { Sidebar } from './components/Sidebar'
import { Titlebar } from './components/Titlebar'
import { UnlockScreen } from './components/UnlockScreen'

export default function App(): React.ReactElement {
  const [status, setStatus] = useState<VaultStatus | null>(null)
  const [lockReason, setLockReason] = useState<string | null>(null)

  const [groups, setGroups] = useState<GroupRecord[]>([])
  const [entries, setEntries] = useState<EntrySummary[]>([])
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
    const res = await window.vault.listGroups()
    if (res.ok && res.data) setGroups(res.data)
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
      showNotice(`已创建分组「${res.data.name}」`)
    }
  }

  const handleSaveCreate = async (input: CreateEntryInput): Promise<void> => {
    const res = await window.vault.createEntry(input)
    if (!res.ok || !res.data) throw new Error(res.error ?? '创建失败')
    await loadGroups()
    await loadEntries(selectedGroupId, searchQuery)
    setSelectedEntryId(res.data.id)
    showNotice(`已保存「${res.data.title}」`)
  }

  const handleSaveUpdate = async (input: UpdateEntryInput): Promise<void> => {
    const res = await window.vault.updateEntry(input)
    if (!res.ok || !res.data) throw new Error(res.error ?? '更新失败')
    await loadGroups()
    await loadEntries(selectedGroupId, searchQuery)
    setSelectedEntryId(res.data.id)
    showNotice(`已更新「${res.data.title}」`)
  }

  const handleDeleteEntry = async (entry: EntrySummary): Promise<void> => {
    const res = await window.vault.deleteEntry(entry.id)
    if (res.ok) {
      await loadGroups()
      await loadEntries(selectedGroupId, searchQuery)
      showNotice(`已删除「${entry.title}」`)
    }
  }

  const handleCopyPassword = async (entry: EntrySummary): Promise<void> => {
    const res = await window.vault.copyEntryPassword(entry.id)
    if (!res.ok) {
      showNotice(res.error ?? '复制失败')
    }
  }

  const handleCopyPlain = async (text: string, label: string): Promise<void> => {
    const res = await window.vault.copyPlainText(text, label)
    if (res.ok) showNotice(`已复制${label}`)
  }

  if (!status) {
    return (
      <div
        className="h-screen flex items-center justify-center text-xs"
        style={{ backgroundColor: 'var(--ep-win-bg)', color: 'var(--ep-text-muted)' }}
      >
        正在初始化...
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
        onChangeTheme={handleChangeTheme}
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
            selectedGroupId={selectedGroupId}
            onSelectGroup={setSelectedGroupId}
            onCreateGroup={handleCreateGroup}
            onLock={handleLock}
            onOpenImportExport={() => setImportExportOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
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
            onCopyPlain={handleCopyPlain}
            onCreateNew={() => {
              setEditingEntry(null)
              setEntryModalOpen(true)
            }}
          />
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
