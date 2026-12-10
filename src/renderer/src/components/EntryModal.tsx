import React, { useEffect, useState } from 'react'
import { Eye, EyeOff, RefreshCw, X } from 'lucide-react'
import type { CreateEntryInput, EntrySummary, GroupRecord, UpdateEntryInput } from '@shared/types'
import { localizeGroupName, useI18n } from '../i18n'

interface EntryModalProps {
  open: boolean
  groups: GroupRecord[]
  defaultGroupId: number | null
  editingEntry: EntrySummary | null
  onClose: () => void
  onSaveCreate: (input: CreateEntryInput) => Promise<void>
  onSaveUpdate: (input: UpdateEntryInput) => Promise<void>
}

function generateStrongPassword(length = 18): string {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+='
  const bytes = new Uint32Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => charset[b % charset.length]).join('')
}

export const EntryModal: React.FC<EntryModalProps> = ({
  open,
  groups,
  defaultGroupId,
  editingEntry,
  onClose,
  onSaveCreate,
  onSaveUpdate
}) => {
  const { lang, t } = useI18n()
  const [groupId, setGroupId] = useState<number>(defaultGroupId ?? groups[0]?.id ?? 1)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [host, setHost] = useState('')
  const [port, setPort] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [passwordTouched, setPasswordTouched] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [totpInput, setTotpInput] = useState('')
  const [totpTouched, setTotpTouched] = useState(false)
  const [removeExistingTotp, setRemoveExistingTotp] = useState(false)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setShowPassword(false)
    if (editingEntry) {
      setGroupId(editingEntry.groupId)
      setTitle(editingEntry.title)
      setUrl(editingEntry.url)
      setHost(editingEntry.host)
      setPort(editingEntry.port !== null ? String(editingEntry.port) : '')
      setUsername(editingEntry.username)
      setPassword('')
      setPasswordTouched(false)
      setTotpInput('')
      setTotpTouched(false)
      setRemoveExistingTotp(false)
      setNotes(editingEntry.notes)
    } else {
      const initialGroup = groups.find((g) => g.id === defaultGroupId) ?? groups[0]
      setGroupId(initialGroup?.id ?? 1)
      setTitle('')
      setUrl('')
      setHost('')
      setPort(
        initialGroup?.type === 'mysql'
          ? '3306'
          : initialGroup?.type === 'ssh'
            ? '22'
            : initialGroup?.type === 'redis'
              ? '6379'
              : ''
      )
      setUsername('')
      setPassword('')
      setPasswordTouched(true)
      setTotpInput('')
      setTotpTouched(false)
      setRemoveExistingTotp(false)
      setNotes('')
    }
  }, [open, editingEntry, defaultGroupId, groups])

  if (!open) return null

  const activeGroup = groups.find((g) => g.id === groupId)
  const groupType = activeGroup?.type ?? 'other'
  const showServerFields = groupType === 'mysql' || groupType === 'ssh' || groupType === 'redis'
  const showUrlField = groupType === 'web'

  const handleGroupChange = (nextId: number): void => {
    setGroupId(nextId)
    if (!editingEntry && !port) {
      const target = groups.find((g) => g.id === nextId)
      if (target?.type === 'mysql') setPort('3306')
      else if (target?.type === 'ssh') setPort('22')
      else if (target?.type === 'redis') setPort('6379')
    }
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!title.trim()) {
      setError(t.errFillName)
      return
    }
    const parsedPort = port.trim() ? Number(port.trim()) : null
    if (parsedPort !== null && (Number.isNaN(parsedPort) || parsedPort <= 0 || parsedPort > 65535)) {
      setError(t.errPortRange)
      return
    }

    setSaving(true)
    setError(null)
    try {
      if (editingEntry) {
        const nextTotp: string | null | undefined = removeExistingTotp
          ? null
          : totpTouched
            ? totpInput.trim()
            : undefined
        await onSaveUpdate({
          id: editingEntry.id,
          groupId,
          title: title.trim(),
          url: url.trim(),
          host: host.trim(),
          port: parsedPort,
          username: username.trim(),
          password: passwordTouched ? password : undefined,
          totpInput: nextTotp,
          notes
        })
      } else {
        await onSaveCreate({
          groupId,
          title: title.trim(),
          url: url.trim(),
          host: host.trim(),
          port: parsedPort,
          username: username.trim(),
          password,
          totpInput: totpInput.trim() || undefined,
          notes
        })
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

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
            {editingEntry ? t.editEntryTitle : t.newEntryTitle}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg cursor-pointer"
            style={{ color: 'var(--ep-text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto ep-scroll">
          {error && (
            <div
              className="px-3.5 py-2 rounded-xl text-xs"
              style={{ backgroundColor: 'var(--ep-danger-soft)', color: 'var(--ep-danger)' }}
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--ep-text-sub)' }}>
                {t.categoryLabel}
              </label>
              <select
                value={groupId}
                onChange={(e) => handleGroupChange(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                style={{
                  backgroundColor: 'var(--ep-input-bg)',
                  border: '1px solid var(--ep-border-strong)',
                  color: 'var(--ep-text)'
                }}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {localizeGroupName(g.name, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--ep-text-sub)' }}>
                {t.nameRequiredLabel}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  groupType === 'web'
                    ? t.placeholderWeb
                    : groupType === 'mysql'
                      ? t.placeholderMysql
                      : t.placeholderOther
                }
                autoFocus
                className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                style={{
                  backgroundColor: 'var(--ep-input-bg)',
                  border: '1px solid var(--ep-border-strong)',
                  color: 'var(--ep-text)'
                }}
              />
            </div>
          </div>

          {showUrlField && (
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--ep-text-sub)' }}>
                {t.websiteUrlLabel}
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 rounded-xl text-xs font-mono outline-none"
                style={{
                  backgroundColor: 'var(--ep-input-bg)',
                  border: '1px solid var(--ep-border-strong)',
                  color: 'var(--ep-text)'
                }}
              />
            </div>
          )}

          {showServerFields && (
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--ep-text-sub)' }}>
                  {t.hostIpLabel}
                </label>
                <input
                  type="text"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  placeholder="10.0.12.45"
                  className="w-full px-3 py-2 rounded-xl text-xs font-mono outline-none"
                  style={{
                    backgroundColor: 'var(--ep-input-bg)',
                    border: '1px solid var(--ep-border-strong)',
                    color: 'var(--ep-text)'
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--ep-text-sub)' }}>
                  {t.portFieldLabel}
                </label>
                <input
                  type="text"
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  placeholder="3306"
                  className="w-full px-3 py-2 rounded-xl text-xs font-mono outline-none"
                  style={{
                    backgroundColor: 'var(--ep-input-bg)',
                    border: '1px solid var(--ep-border-strong)',
                    color: 'var(--ep-text)'
                  }}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--ep-text-sub)' }}>
              {t.usernameLabel}
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin / root / your@email.com"
              className="w-full px-3 py-2 rounded-xl text-xs font-mono outline-none"
              style={{
                backgroundColor: 'var(--ep-input-bg)',
                border: '1px solid var(--ep-border-strong)',
                color: 'var(--ep-text)'
              }}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium" style={{ color: 'var(--ep-text-sub)' }}>
                {editingEntry ? t.newPasswordOptionalLabel : t.passwordLabel}
              </label>
              <button
                type="button"
                onClick={() => {
                  setPassword(generateStrongPassword())
                  setPasswordTouched(true)
                  setShowPassword(true)
                }}
                className="text-[11px] font-medium flex items-center gap-1 hover:underline cursor-pointer"
                style={{ color: 'var(--ep-accent)' }}
              >
                <RefreshCw className="w-3 h-3" />
                {t.generateStrongPass}
              </button>
            </div>
            <div
              className="flex items-center rounded-xl px-3"
              style={{
                backgroundColor: 'var(--ep-input-bg)',
                border: '1px solid var(--ep-border-strong)'
              }}
            >
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setPasswordTouched(true)
                }}
                placeholder={editingEntry ? t.passwordUnchangedPlaceholder : t.passwordInputPlaceholder}
                className="w-full py-2 bg-transparent outline-none text-xs font-mono"
                style={{ color: 'var(--ep-text)' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="p-1 cursor-pointer"
                style={{ color: 'var(--ep-text-muted)' }}
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium" style={{ color: 'var(--ep-text-sub)' }}>
                {t.mfaSecretLabel}
              </label>
              {editingEntry?.hasTotp && (
                <button
                  type="button"
                  onClick={() => {
                    setRemoveExistingTotp((v) => !v)
                    setTotpInput('')
                    setTotpTouched(false)
                  }}
                  className="text-[11px] font-medium hover:underline cursor-pointer"
                  style={{ color: removeExistingTotp ? 'var(--ep-accent)' : 'var(--ep-danger)' }}
                >
                  {removeExistingTotp ? t.undoRemoveMfa : t.removeBoundMfa}
                </button>
              )}
            </div>
            <input
              type="text"
              disabled={removeExistingTotp}
              value={totpInput}
              onChange={(e) => {
                setTotpInput(e.target.value)
                setTotpTouched(true)
              }}
              placeholder={
                removeExistingTotp
                  ? t.mfaWillBeRemoved
                  : editingEntry?.hasTotp
                    ? t.mfaAlreadyBound
                    : t.mfaInputPlaceholder
              }
              className="w-full px-3 py-2 rounded-xl text-xs font-mono outline-none disabled:opacity-50"
              style={{
                backgroundColor: 'var(--ep-input-bg)',
                border: '1px solid var(--ep-border-strong)',
                color: 'var(--ep-text)'
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--ep-text-sub)' }}>
              {groupType === 'mysql' ? t.notesSshLabel : t.notesLabel}
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={groupType === 'mysql' ? t.notesSshPlaceholder : t.notesPlaceholder}
              className="w-full px-3 py-2 rounded-xl text-xs outline-none resize-none"
              style={{
                backgroundColor: 'var(--ep-input-bg)',
                border: '1px solid var(--ep-border-strong)',
                color: 'var(--ep-text)'
              }}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
              style={{
                border: '1px solid var(--ep-border-strong)',
                color: 'var(--ep-text-sub)'
              }}
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="ep-primary-btn px-5 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              style={{
                backgroundColor: 'var(--ep-accent)',
                color: 'var(--ep-accent-text)'
              }}
            >
              {saving ? t.saving : t.saveEntryBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
