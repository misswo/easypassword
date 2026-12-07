import React from 'react'
import { FolderOpen, ShieldCheck, X } from 'lucide-react'
import type { AppSettingsUpdate, ThemeId, VaultStatus } from '@shared/types'

interface SettingsModalProps {
  open: boolean
  status: VaultStatus
  onClose: () => void
  onUpdateSettings: (patch: AppSettingsUpdate) => Promise<void>
  onSelectVaultFile: () => Promise<void>
}

const THEME_CARDS: Array<{ id: ThemeId; name: string; desc: string; swatch: string; bg: string }> = [
  {
    id: 'cyber',
    name: '赛博极光（默认）',
    desc: '暗黑玻璃态 + 紫蓝极光弥散与呼吸高亮',
    swatch: '#8b5cf6',
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #070914 60%, #064e3b 100%)'
  },
  {
    id: 'porcelain',
    name: '极简瓷白',
    desc: 'Apple / Things 3 清爽瓷白画布',
    swatch: '#4f46e5',
    bg: '#f5f6f8'
  },
  {
    id: 'obsidian',
    name: '暗夜极简',
    desc: 'Linear / Raycast 深炭黑护眼质感',
    swatch: '#34d399',
    bg: '#0c0e13'
  },
  {
    id: 'emerald',
    name: '深邃金库',
    desc: '深墨绿炭灰 + 香槟金点缀',
    swatch: '#d4b483',
    bg: '#091210'
  }
]

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  status,
  onClose,
  onUpdateSettings,
  onSelectVaultFile
}) => {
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
            安全与外观设置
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
          {/* Theme Selection */}
          <div>
            <div className="text-xs font-semibold mb-2.5" style={{ color: 'var(--ep-text)' }}>
              界面主题风格
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {THEME_CARDS.map((t) => {
                const active = status.theme === t.id
                return (
                  <button
                    key={t.id}
                    onClick={() => onUpdateSettings({ theme: t.id })}
                    className="p-3 rounded-xl text-left transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--ep-accent-soft)' : 'var(--ep-field-bg)',
                      border: `1px solid ${active ? 'var(--ep-accent)' : 'var(--ep-border)'}`
                    }}
                  >
                    <div
                      className="h-7 rounded-lg mb-2 flex items-center px-2"
                      style={{ background: t.bg, border: '1px solid rgba(128,128,128,0.25)' }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: t.swatch }}
                      />
                    </div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--ep-text)' }}>
                      {t.name}
                    </div>
                    <div className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--ep-text-muted)' }}>
                      {t.desc}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Security Options */}
          <div className="space-y-3 pt-3" style={{ borderTop: '1px solid var(--ep-border)' }}>
            <div className="text-xs font-semibold" style={{ color: 'var(--ep-text)' }}>
              安全保护
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium" style={{ color: 'var(--ep-text)' }}>
                  自动锁定时间
                </div>
                <div className="text-[11px]" style={{ color: 'var(--ep-text-muted)' }}>
                  无操作超时或系统锁屏/休眠时自动锁定金库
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
                <option value={1}>1 分钟</option>
                <option value={3}>3 分钟</option>
                <option value={5}>5 分钟（推荐）</option>
                <option value={15}>15 分钟</option>
                <option value={30}>30 分钟</option>
                <option value={0}>不自动超时</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-xs font-medium" style={{ color: 'var(--ep-text)' }}>
                  窗口防截屏保护
                </div>
                <div className="text-[11px]" style={{ color: 'var(--ep-text-muted)' }}>
                  防止录屏或第三方截图工具捕获窗口内容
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
                  本机记住我免密有效期
                </div>
                <div className="text-[11px]" style={{ color: 'var(--ep-text-muted)' }}>
                  有效期内一键解锁自动续期，超期自动销毁缓存需重输主密码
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
                <option value={30}>30 分钟</option>
                <option value={60}>1 小时</option>
                <option value={120}>2 小时（推荐）</option>
                <option value={240}>4 小时</option>
                <option value={480}>8 小时</option>
                <option value={1440}>24 小时</option>
              </select>
            </div>

            {status.rememberMeEnabled && (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium" style={{ color: 'var(--ep-text)' }}>
                    本机记住我（已开启）
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--ep-text-muted)' }}>
                    关闭后将立即清除本机 DPAPI 缓存凭据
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
                  清除缓存
                </button>
              </div>
            )}
          </div>

          {/* Vault File & Self-Rescue */}
          <div className="space-y-2.5 pt-3" style={{ borderTop: '1px solid var(--ep-border)' }}>
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--ep-text)' }}>
              <ShieldCheck className="w-4 h-4" style={{ color: 'var(--ep-accent)' }} />
              金库文件（单文件 SQLCipher 4 · 可直接网盘搬运与自救）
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
                在资源管理器中定位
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
                切换其他 .db 文件
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
