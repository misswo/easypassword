import React, { useState } from 'react'
import {
  ArrowDownUp,
  Database,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Plus,
  Settings,
  Terminal,
  Zap
} from 'lucide-react'
import type { GroupRecord, GroupType } from '@shared/types'

interface SidebarProps {
  groups: GroupRecord[]
  totalCount: number
  selectedGroupId: number | null
  onSelectGroup: (groupId: number | null) => void
  onCreateGroup: (name: string, type: GroupType) => Promise<void>
  onLock: () => void
  onOpenImportExport: () => void
  onOpenSettings: () => void
}

export function getGroupIcon(type: GroupType): React.ReactNode {
  switch (type) {
    case 'web':
      return <Globe className="w-4 h-4 shrink-0" />
    case 'mysql':
      return <Database className="w-4 h-4 shrink-0" />
    case 'ssh':
      return <Terminal className="w-4 h-4 shrink-0" />
    case 'redis':
      return <Zap className="w-4 h-4 shrink-0" />
    default:
      return <KeyRound className="w-4 h-4 shrink-0" />
  }
}

export const Sidebar: React.FC<SidebarProps> = ({
  groups,
  totalCount,
  selectedGroupId,
  onSelectGroup,
  onCreateGroup,
  onLock,
  onOpenImportExport,
  onOpenSettings
}) => {
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState<GroupType>('web')

  const handleAdd = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!newName.trim()) return
    await onCreateGroup(newName.trim(), newType)
    setNewName('')
    setAdding(false)
  }

  return (
    <aside
      className="ep-glass-panel w-[216px] shrink-0 flex flex-col justify-between p-3 select-none"
      style={{
        backgroundColor: 'var(--ep-sidebar-bg)',
        borderRight: '1px solid var(--ep-border)'
      }}
    >
      <div className="flex-1 overflow-y-auto ep-scroll space-y-1">
        <div className="flex items-center justify-between px-2.5 pb-1.5">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--ep-text-muted)' }}
          >
            金库分类
          </span>
          <button
            onClick={() => setAdding((v) => !v)}
            className="p-1 rounded-md transition-colors hover:bg-black/5 cursor-pointer"
            style={{ color: 'var(--ep-text-muted)' }}
            title="新建分组"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={() => onSelectGroup(null)}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
            selectedGroupId === null ? 'ep-sidebar-active' : ''
          }`}
          style={{
            backgroundColor: selectedGroupId === null ? 'var(--ep-accent-soft)' : 'transparent',
            color: selectedGroupId === null ? 'var(--ep-accent)' : 'var(--ep-text-sub)',
            fontWeight: selectedGroupId === null ? 600 : 500
          }}
        >
          <span className="flex items-center gap-2.5 truncate">
            <Layers className="w-4 h-4 shrink-0" />
            <span className="truncate">全部条目</span>
          </span>
          <span className="tabular-nums text-xs opacity-80">{totalCount}</span>
        </button>

        <div className="my-1.5" style={{ borderTop: '1px solid var(--ep-border)' }} />

        {groups.map((group) => {
          const active = selectedGroupId === group.id
          return (
            <button
              key={group.id}
              onClick={() => onSelectGroup(group.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                active ? 'ep-sidebar-active' : ''
              }`}
              style={{
                backgroundColor: active ? 'var(--ep-accent-soft)' : 'transparent',
                color: active ? 'var(--ep-accent)' : 'var(--ep-text-sub)',
                fontWeight: active ? 600 : 500
              }}
            >
              <span className="flex items-center gap-2.5 truncate">
                {getGroupIcon(group.type)}
                <span className="truncate">{group.name}</span>
              </span>
              <span className="tabular-nums text-xs opacity-80">{group.entryCount}</span>
            </button>
          )
        })}

        {adding && (
          <form
            onSubmit={handleAdd}
            className="mt-2 p-2.5 rounded-xl space-y-2"
            style={{
              backgroundColor: 'var(--ep-card-active)',
              border: '1px solid var(--ep-border-strong)'
            }}
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="新分组名称"
              autoFocus
              className="w-full px-2.5 py-1.5 rounded-lg text-xs outline-none"
              style={{
                backgroundColor: 'var(--ep-field-bg)',
                border: '1px solid var(--ep-border)',
                color: 'var(--ep-text)'
              }}
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as GroupType)}
              className="w-full px-2 py-1.5 rounded-lg text-xs outline-none"
              style={{
                backgroundColor: 'var(--ep-field-bg)',
                border: '1px solid var(--ep-border)',
                color: 'var(--ep-text)'
              }}
            >
              <option value="web">网站模板</option>
              <option value="mysql">MySQL 模板</option>
              <option value="ssh">SSH 模板</option>
              <option value="redis">Redis 模板</option>
              <option value="other">其他模板</option>
            </select>
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="px-2 py-1 rounded-md text-xs cursor-pointer"
                style={{ color: 'var(--ep-text-muted)' }}
              >
                取消
              </button>
              <button
                type="submit"
                className="px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--ep-accent)',
                  color: 'var(--ep-accent-text)'
                }}
              >
                添加
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="pt-3 space-y-1.5" style={{ borderTop: '1px solid var(--ep-border)' }}>
        <button
          onClick={onOpenImportExport}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--ep-accent-soft)',
            color: 'var(--ep-accent)'
          }}
        >
          <ArrowDownUp className="w-3.5 h-3.5" />
          导入 / 导出中心
        </button>
        <button
          onClick={onLock}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--ep-card-bg)',
            border: '1px solid var(--ep-border)',
            color: 'var(--ep-text-sub)'
          }}
        >
          <Lock className="w-3.5 h-3.5" />
          立即锁定金库
        </button>
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer"
          style={{ color: 'var(--ep-text-muted)' }}
        >
          <Settings className="w-3.5 h-3.5" />
          安全与外观设置
        </button>
      </div>
    </aside>
  )
}
