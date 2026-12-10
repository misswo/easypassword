import React, { useState } from 'react'
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Globe,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Terminal,
  X,
  Zap
} from 'lucide-react'
import type { ImportResult, ImportSource } from '@shared/types'
import { useI18n } from '../i18n'

interface ImportExportModalProps {
  open: boolean
  onClose: () => void
  onImportCompleted: () => Promise<void>
}

function generateExcelSecretKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const bytes = new Uint32Array(24)
  crypto.getRandomValues(bytes)
  const raw = Array.from(bytes, (b) => chars[b % chars.length]).join('')
  return `${raw.slice(0, 6)}-${raw.slice(6, 12)}-${raw.slice(12, 18)}-${raw.slice(18, 24)}`
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  open,
  onClose,
  onImportCompleted
}) => {
  const { t } = useI18n()
  const [tab, setTab] = useState<'import' | 'export'>('import')
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const [excelDecryptKey, setExcelDecryptKey] = useState('')
  const [showDecryptKey, setShowDecryptKey] = useState(false)

  const [encryptOnExport, setEncryptOnExport] = useState(true)
  const [exportKey, setExportKey] = useState(() => generateExcelSecretKey())
  const [copiedExportKey, setCopiedExportKey] = useState(false)
  const [ackPlaintextRisk, setAckPlaintextRisk] = useState(false)

  const [busySource, setBusySource] = useState<ImportSource | 'export' | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [exportSuccessPath, setExportSuccessPath] = useState<string | null>(null)
  const [exportCount, setExportCount] = useState<number>(0)
  const [exportWasEncrypted, setExportWasEncrypted] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const importSources: Array<{
    id: ImportSource
    title: string
    ext: string
    badge: string
    desc: string
    icon: React.ReactNode
  }> = [
    { id: 'chrome_csv', ext: '.csv', ...t.sources.chrome, icon: <Globe className="w-4 h-4" /> },
    { id: 'ardm_ano', ext: '.ano', ...t.sources.ardm, icon: <Zap className="w-4 h-4" /> },
    { id: 'excel_xlsx', ext: '.xlsx', ...t.sources.excel, icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'finalshell_dir', ext: 'Dir / .json', ...t.sources.finalshell, icon: <Terminal className="w-4 h-4" /> },
    { id: 'navicat_ncx', ext: '.ncx', ...t.sources.navicat, icon: <Database className="w-4 h-4" /> }
  ]

  const handleImport = async (source: ImportSource): Promise<void> => {
    if (busySource) return
    setBusySource(source)
    setError(null)
    setResult(null)
    try {
      const res = await window.vault.importFromSource(
        source,
        skipDuplicates,
        source === 'excel_xlsx' ? excelDecryptKey.trim() || undefined : undefined
      )
      if (!res.ok || !res.data) {
        setError(res.error ?? 'Error')
      } else {
        setResult(res.data)
        if (res.data.importedCount > 0) {
          await onImportCompleted()
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error')
    } finally {
      setBusySource(null)
    }
  }

  const handleCopyExportKey = async (): Promise<void> => {
    if (!exportKey.trim()) return
    await window.vault.copyPlainText(exportKey.trim(), t.labelExportKey)
    setCopiedExportKey(true)
    setTimeout(() => setCopiedExportKey(false), 1800)
  }

  const handleExportExcel = async (): Promise<void> => {
    if (busySource) return
    if (encryptOnExport && !exportKey.trim()) {
      setError(t.errExportKeyRequired)
      return
    }
    if (!encryptOnExport && !ackPlaintextRisk) return

    setBusySource('export')
    setError(null)
    setExportSuccessPath(null)
    try {
      const res = await window.vault.exportToExcel(
        encryptOnExport ? exportKey.trim() : undefined
      )
      if (!res.ok || !res.data) {
        if (res.error !== '已取消导出') setError(res.error ?? 'Error')
      } else {
        setExportSuccessPath(res.data.filePath)
        setExportCount(res.data.exportedCount)
        setExportWasEncrypted(encryptOnExport)
        setAckPlaintextRisk(false)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error')
    } finally {
      setBusySource(null)
    }
  }

  const canExport = encryptOnExport ? exportKey.trim().length > 0 : ackPlaintextRisk

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
      <div
        className="w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--ep-modal-bg)',
          border: '1px solid var(--ep-border-strong)'
        }}
      >
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--ep-border)' }}
        >
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--ep-text)' }}>
              {t.importExportCenter}
            </h2>
            <div
              className="inline-flex rounded-lg p-0.5 text-xs"
              style={{
                backgroundColor: 'var(--ep-field-bg)',
                border: '1px solid var(--ep-border)'
              }}
            >
              <button
                onClick={() => {
                  setTab('import')
                  setError(null)
                }}
                className="px-3 py-1 rounded-md flex items-center gap-1.5 font-medium transition-all cursor-pointer"
                style={{
                  backgroundColor: tab === 'import' ? 'var(--ep-accent)' : 'transparent',
                  color: tab === 'import' ? 'var(--ep-accent-text)' : 'var(--ep-text-sub)'
                }}
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                {t.importTab}
              </button>
              <button
                onClick={() => {
                  setTab('export')
                  setError(null)
                }}
                className="px-3 py-1 rounded-md flex items-center gap-1.5 font-medium transition-all cursor-pointer"
                style={{
                  backgroundColor: tab === 'export' ? 'var(--ep-accent)' : 'transparent',
                  color: tab === 'export' ? 'var(--ep-accent-text)' : 'var(--ep-text-sub)'
                }}
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                {t.exportTab}
              </button>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg cursor-pointer"
            style={{ color: 'var(--ep-text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto ep-scroll">
          {error && (
            <div
              className="px-4 py-3 rounded-xl text-xs"
              style={{ backgroundColor: 'var(--ep-danger-soft)', color: 'var(--ep-danger)' }}
            >
              {error}
            </div>
          )}

          {tab === 'import' ? (
            <>
              <div className="flex items-center justify-between text-xs gap-2">
                <span style={{ color: 'var(--ep-text-muted)' }}>{t.importLocalNote}</span>
                <label
                  className="flex items-center gap-2 cursor-pointer shrink-0 font-medium"
                  style={{ color: 'var(--ep-text-sub)' }}
                >
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="w-3.5 h-3.5 accent-indigo-600 cursor-pointer"
                  />
                  {t.skipDuplicatesLabel}
                </label>
              </div>

              {result && (
                <div
                  className="p-4 rounded-xl space-y-1.5 text-xs"
                  style={{
                    backgroundColor: 'var(--ep-accent-soft)',
                    border: '1px solid var(--ep-card-active-border)'
                  }}
                >
                  <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--ep-accent)' }}>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {t.importDoneSummary(
                        result.importedCount,
                        result.skippedCount,
                        result.missingPasswordCount
                      )}
                    </span>
                  </div>
                  {result.warnings.length > 0 && (
                    <ul className="pl-6 list-disc space-y-0.5 text-[11px]" style={{ color: 'var(--ep-text-sub)' }}>
                      {result.warnings.slice(0, 5).map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                {importSources.map((src) => {
                  const isBusy = busySource === src.id
                  return (
                    <div
                      key={src.id}
                      className="p-4 rounded-2xl space-y-2.5 transition-all"
                      style={{
                        backgroundColor: 'var(--ep-field-bg)',
                        border: '1px solid var(--ep-border)'
                      }}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                            style={{
                              backgroundColor: 'var(--ep-accent-soft)',
                              color: 'var(--ep-accent)'
                            }}
                          >
                            {src.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[13px] font-semibold" style={{ color: 'var(--ep-text)' }}>
                                {src.title}
                              </span>
                              <span
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono"
                                style={{
                                  backgroundColor: 'var(--ep-card-bg)',
                                  border: '1px solid var(--ep-border)',
                                  color: 'var(--ep-text-muted)'
                                }}
                              >
                                {src.ext}
                              </span>
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                                style={{
                                  backgroundColor: 'var(--ep-accent-soft)',
                                  color: 'var(--ep-accent)'
                                }}
                              >
                                {src.badge}
                              </span>
                            </div>
                            <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--ep-text-muted)' }}>
                              {src.desc}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {src.id === 'finalshell_dir' && (
                            <button
                              onClick={() => handleImport('finalshell_json')}
                              disabled={busySource !== null}
                              className="px-2.5 py-2 rounded-xl text-xs font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                              style={{
                                border: '1px solid var(--ep-border-strong)',
                                color: 'var(--ep-text-sub)'
                              }}
                            >
                              {t.chooseFilesShort}
                            </button>
                          )}
                          <button
                            onClick={() => handleImport(src.id)}
                            disabled={busySource !== null}
                            className="ep-primary-btn px-3.5 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            style={{
                              backgroundColor: 'var(--ep-accent)',
                              color: 'var(--ep-accent-text)'
                            }}
                          >
                            {isBusy
                              ? t.importing
                              : src.id === 'finalshell_dir'
                                ? t.chooseDir
                                : t.chooseFile}
                          </button>
                        </div>
                      </div>

                      {src.id === 'excel_xlsx' && (
                        <div
                          className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
                          style={{
                            backgroundColor: 'var(--ep-input-bg)',
                            border: '1px solid var(--ep-border-strong)'
                          }}
                        >
                          <KeyRound className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ep-text-muted)' }} />
                          <input
                            type={showDecryptKey ? 'text' : 'password'}
                            value={excelDecryptKey}
                            onChange={(e) => setExcelDecryptKey(e.target.value)}
                            placeholder={t.excelDecryptPlaceholder}
                            className="w-full bg-transparent outline-none text-xs font-mono"
                            style={{ color: 'var(--ep-text)' }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowDecryptKey((v) => !v)}
                            className="p-1 cursor-pointer"
                            style={{ color: 'var(--ep-text-muted)' }}
                          >
                            {showDecryptKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEncryptOnExport(true)
                    setError(null)
                  }}
                  className="p-3.5 rounded-xl text-left transition-all cursor-pointer"
                  style={{
                    backgroundColor: encryptOnExport ? 'var(--ep-accent-soft)' : 'var(--ep-field-bg)',
                    border: `1px solid ${encryptOnExport ? 'var(--ep-accent)' : 'var(--ep-border)'}`
                  }}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--ep-text)' }}>
                    <ShieldCheck className="w-4 h-4" style={{ color: 'var(--ep-accent)' }} />
                    {t.encryptExportTitle}
                  </div>
                  <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--ep-text-muted)' }}>
                    {t.encryptExportDesc}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEncryptOnExport(false)
                    setError(null)
                  }}
                  className="p-3.5 rounded-xl text-left transition-all cursor-pointer"
                  style={{
                    backgroundColor: !encryptOnExport ? 'var(--ep-danger-soft)' : 'var(--ep-field-bg)',
                    border: `1px solid ${!encryptOnExport ? 'var(--ep-danger)' : 'var(--ep-border)'}`
                  }}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--ep-text)' }}>
                    <AlertTriangle className="w-4 h-4" style={{ color: 'var(--ep-danger)' }} />
                    {t.plaintextExportTitle}
                  </div>
                  <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--ep-text-muted)' }}>
                    {t.plaintextExportDesc}
                  </p>
                </button>
              </div>

              {encryptOnExport ? (
                <div
                  className="p-4 rounded-2xl space-y-3"
                  style={{
                    backgroundColor: 'var(--ep-field-bg)',
                    border: '1px solid var(--ep-border)'
                  }}
                >
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold" style={{ color: 'var(--ep-text)' }}>
                      {t.exportKeyLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => setExportKey(generateExcelSecretKey())}
                      className="text-[11px] font-medium flex items-center gap-1 hover:underline cursor-pointer"
                      style={{ color: 'var(--ep-accent)' }}
                    >
                      <RefreshCw className="w-3 h-3" />
                      {t.regenerateKey}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={exportKey}
                      onChange={(e) => setExportKey(e.target.value)}
                      placeholder={t.exportKeyPlaceholder}
                      className="flex-1 px-3 py-2 rounded-xl text-xs font-mono outline-none"
                      style={{
                        backgroundColor: 'var(--ep-input-bg)',
                        border: '1px solid var(--ep-border-strong)',
                        color: 'var(--ep-text)'
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleCopyExportKey}
                      className="px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1 shrink-0 cursor-pointer"
                      style={{
                        border: '1px solid var(--ep-border-strong)',
                        color: 'var(--ep-text-sub)',
                        backgroundColor: 'var(--ep-input-bg)'
                      }}
                    >
                      {copiedExportKey ? (
                        <>
                          <Check className="w-3.5 h-3.5" style={{ color: 'var(--ep-accent)' }} />
                          {t.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          {t.copyKey}
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ep-text-muted)' }}>
                    {t.exportKeyHint}
                  </p>
                </div>
              ) : (
                <>
                  <div
                    className="p-4 rounded-2xl flex items-start gap-3"
                    style={{
                      backgroundColor: 'var(--ep-danger-soft)',
                      border: '1px solid rgba(220, 38, 38, 0.22)'
                    }}
                  >
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--ep-danger)' }} />
                    <div className="space-y-1">
                      <div className="text-xs font-semibold" style={{ color: 'var(--ep-danger)' }}>
                        {t.plaintextWarnTitle}
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--ep-text-sub)' }}>
                        {t.plaintextWarnDesc}
                      </p>
                    </div>
                  </div>

                  <label
                    className="flex items-center gap-2.5 p-3.5 rounded-xl text-xs cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ep-field-bg)',
                      border: '1px solid var(--ep-border)',
                      color: 'var(--ep-text)'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={ackPlaintextRisk}
                      onChange={(e) => setAckPlaintextRisk(e.target.checked)}
                      className="w-4 h-4 accent-indigo-600 cursor-pointer"
                    />
                    <span>{t.plaintextAckLabel}</span>
                  </label>
                </>
              )}

              {exportSuccessPath && (
                <div
                  className="p-4 rounded-xl text-xs space-y-1"
                  style={{
                    backgroundColor: 'var(--ep-accent-soft)',
                    border: '1px solid var(--ep-card-active-border)'
                  }}
                >
                  <div className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--ep-accent)' }}>
                    <CheckCircle2 className="w-4 h-4" />
                    {t.exportSuccessTitle(exportCount, exportWasEncrypted)}
                  </div>
                  <div className="text-[11px] font-mono break-all select-text" style={{ color: 'var(--ep-text-sub)' }}>
                    {exportSuccessPath}
                  </div>
                </div>
              )}

              <button
                onClick={handleExportExcel}
                disabled={!canExport || busySource !== null}
                className="ep-primary-btn w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
                style={{
                  backgroundColor: 'var(--ep-accent)',
                  color: 'var(--ep-accent-text)'
                }}
              >
                <FileSpreadsheet className="w-4 h-4" />
                {busySource === 'export'
                  ? t.generatingExcel
                  : encryptOnExport
                    ? t.exportEncryptedBtn
                    : t.exportPlaintextBtn}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
