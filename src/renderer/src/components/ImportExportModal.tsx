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

interface ImportExportModalProps {
  open: boolean
  onClose: () => void
  onImportCompleted: () => Promise<void>
}

interface SourceCardConfig {
  id: ImportSource
  title: string
  ext: string
  badge: string
  fullAuto: boolean
  desc: string
  icon: React.ReactNode
}

function generateExcelSecretKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const bytes = new Uint32Array(24)
  crypto.getRandomValues(bytes)
  const raw = Array.from(bytes, (b) => chars[b % chars.length]).join('')
  return `${raw.slice(0, 6)}-${raw.slice(6, 12)}-${raw.slice(12, 18)}-${raw.slice(18, 24)}`
}

const IMPORT_SOURCES: SourceCardConfig[] = [
  {
    id: 'chrome_csv',
    title: 'Chrome 密码导出',
    ext: '.csv',
    badge: '全自动含密码',
    fullAuto: true,
    desc: '自动解析网站名称、URL、用户名、密码与备注，归入「网站」分组',
    icon: <Globe className="w-4 h-4" />
  },
  {
    id: 'ardm_ano',
    title: 'Another Redis Desktop Manager',
    ext: '.ano',
    badge: '全自动含密码',
    fullAuto: true,
    desc: '自动解码 Base64 + JSON，含密码与 SSH 隧道信息，归入「Redis」分组',
    icon: <Zap className="w-4 h-4" />
  },
  {
    id: 'excel_xlsx',
    title: 'Excel 表格批量导入',
    ext: '.xlsx',
    badge: '支持明文 & 加密',
    fullAuto: true,
    desc: '兼容本软件导出的明文或加密 .xlsx；若密码列已加密，请在下方填入解密密钥',
    icon: <FileSpreadsheet className="w-4 h-4" />
  },
  {
    id: 'finalshell_dir',
    title: 'FinalShell 连接配置',
    ext: '目录 / .json',
    badge: '目录递归 + 自动解密',
    fullAuto: true,
    desc: '直接选整个导出目录（递归子目录、保留目录名到备注并自动解密密码），也支持单独选 JSON',
    icon: <Terminal className="w-4 h-4" />
  },
  {
    id: 'navicat_ncx',
    title: 'Navicat 连接导出',
    ext: '.ncx',
    badge: '支持 12+ 解密',
    fullAuto: true,
    desc: '自动解密 Navicat 12+ 密码并保留主机/端口/账号与 SSH 隧道信息，归入「MySQL」分组',
    icon: <Database className="w-4 h-4" />
  }
]

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  open,
  onClose,
  onImportCompleted
}) => {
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
        setError(res.error ?? '导入失败')
      } else {
        setResult(res.data)
        if (res.data.importedCount > 0) {
          await onImportCompleted()
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入过程发生异常')
    } finally {
      setBusySource(null)
    }
  }

  const handleCopyExportKey = async (): Promise<void> => {
    if (!exportKey.trim()) return
    await window.vault.copyPlainText(exportKey.trim(), 'Excel 加密密钥')
    setCopiedExportKey(true)
    setTimeout(() => setCopiedExportKey(false), 1800)
  }

  const handleExportExcel = async (): Promise<void> => {
    if (busySource) return
    if (encryptOnExport && !exportKey.trim()) {
      setError('请填写或生成一个加密密钥')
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
        if (res.error !== '已取消导出') setError(res.error ?? '导出失败')
      } else {
        setExportSuccessPath(res.data.filePath)
        setExportCount(res.data.exportedCount)
        setExportWasEncrypted(encryptOnExport)
        setAckPlaintextRisk(false)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '导出失败')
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
        {/* Header */}
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--ep-border)' }}
        >
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--ep-text)' }}>
              导入 / 导出中心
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
                批量导入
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
                导出 Excel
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

        {/* Body */}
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
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--ep-text-muted)' }}>
                  所有解析均在主进程本地完成，渲染界面不接触批量明文
                </span>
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
                  自动跳过重复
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
                      导入完成：新增/补全 {result.importedCount} 条
                      {result.skippedCount > 0 ? ` · 跳过重复 ${result.skippedCount} 条` : ''}
                      {result.missingPasswordCount > 0
                        ? ` · 待手动补密码 ${result.missingPasswordCount} 条`
                        : ''}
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
                {IMPORT_SOURCES.map((src) => {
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
                                  backgroundColor: src.fullAuto
                                    ? 'var(--ep-accent-soft)'
                                    : 'var(--ep-card-bg)',
                                  color: src.fullAuto ? 'var(--ep-accent)' : 'var(--ep-text-sub)',
                                  border: src.fullAuto ? 'none' : '1px solid var(--ep-border)'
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
                              选文件
                            </button>
                          )}
                          <button
                            onClick={() => handleImport(src.id)}
                            disabled={busySource !== null}
                            className="px-3.5 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            style={{
                              backgroundColor: 'var(--ep-accent)',
                              color: 'var(--ep-accent-text)'
                            }}
                          >
                            {isBusy
                              ? '导入中...'
                              : src.id === 'finalshell_dir'
                                ? '选择目录'
                                : '选择文件'}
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
                            placeholder="Excel 解密密钥（仅导入加密 Excel 时填写，明文表格留空）"
                            className="w-full bg-transparent outline-none text-xs font-mono"
                            style={{ color: 'var(--ep-text)' }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowDecryptKey((v) => !v)}
                            className="p-1 cursor-pointer"
                            style={{ color: 'var(--ep-text-muted)' }}
                          >
                            {showDecryptKey ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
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
              {/* Encryption Mode Switcher */}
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
                    加密密码字段（推荐）
                  </div>
                  <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--ep-text-muted)' }}>
                    密码列使用 AES-256-GCM 加密，导入时输入同一密钥自动还原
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
                    明文导出
                  </div>
                  <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--ep-text-muted)' }}>
                    密码列直接明文可见，方便人工核对，用完请务必删除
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
                      导出加密密钥（可自动生成或手动填写）
                    </label>
                    <button
                      type="button"
                      onClick={() => setExportKey(generateExcelSecretKey())}
                      className="text-[11px] font-medium flex items-center gap-1 hover:underline cursor-pointer"
                      style={{ color: 'var(--ep-accent)' }}
                    >
                      <RefreshCw className="w-3 h-3" />
                      重新生成
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={exportKey}
                      onChange={(e) => setExportKey(e.target.value)}
                      placeholder="输入自定义加密密钥..."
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
                          已复制
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          复制密钥
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ep-text-muted)' }}>
                    请妥善保存上方密钥（建议与 Excel 文件分开存放）。后续在「批量导入 → Excel」中导入此文件时，填入该密钥即可自动解密还原。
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
                        安全提醒：当前选择为明文导出
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--ep-text-sub)' }}>
                        导出的 Excel 包含所有条目的明文密码，用完后请务必及时彻底删除。日常跨设备同步请直接搬运加密后的{' '}
                        <span className="font-mono">vault.db</span>。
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
                    <span>我已知晓导出的 Excel 包含明文密码，将妥善保管并在使用后删除</span>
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
                    已成功导出 {exportCount} 条记录（{exportWasEncrypted ? '密码已 AES-256-GCM 加密' : '明文模式'}）
                  </div>
                  <div className="text-[11px] font-mono break-all select-text" style={{ color: 'var(--ep-text-sub)' }}>
                    {exportSuccessPath}
                  </div>
                </div>
              )}

              <button
                onClick={handleExportExcel}
                disabled={!canExport || busySource !== null}
                className="w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
                style={{
                  backgroundColor: 'var(--ep-accent)',
                  color: 'var(--ep-accent-text)'
                }}
              >
                <FileSpreadsheet className="w-4 h-4" />
                {busySource === 'export'
                  ? '正在生成 Excel...'
                  : encryptOnExport
                    ? '加密导出全部条目为 .xlsx'
                    : '明文导出全部条目为 .xlsx'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
