import React from 'react'
import { Check, Trash2 } from 'lucide-react'
import type { ClipboardCountdownEvent } from '@shared/types'
import { useI18n } from '../i18n'

interface ClipboardToastProps {
  countdown: ClipboardCountdownEvent
  notice: string | null
  onClearNow: () => void
}

export const ClipboardToast: React.FC<ClipboardToastProps> = ({
  countdown,
  notice,
  onClearNow
}) => {
  const { t } = useI18n()
  if (!countdown.active && !notice) return null

  return (
    <div className="fixed bottom-5 right-6 z-50 flex flex-col items-end gap-2 pointer-events-none">
      {notice && (
        <div
          className="pointer-events-auto px-4 py-2 rounded-full text-xs font-medium flex items-center gap-2 shadow-lg"
          style={{
            backgroundColor: 'var(--ep-toast-bg)',
            color: 'var(--ep-toast-text)',
            border: '1px solid var(--ep-border-strong)'
          }}
        >
          <Check className="w-3.5 h-3.5" style={{ color: 'var(--ep-accent)' }} />
          <span>{notice}</span>
        </div>
      )}

      {countdown.active && (
        <div
          className="pointer-events-auto px-4 py-2.5 rounded-full text-xs font-medium flex items-center gap-3 shadow-xl"
          style={{
            backgroundColor: 'var(--ep-toast-bg)',
            color: 'var(--ep-toast-text)',
            border: '1px solid var(--ep-border-strong)'
          }}
        >
          <span
            className="w-2 h-2 rounded-full animate-pulse shrink-0"
            style={{ backgroundColor: 'var(--ep-accent)' }}
          />
          <span className="tabular-nums">
            {t.copiedSecretCountdown(countdown.label, countdown.remainingSeconds)}
          </span>
          <button
            onClick={onClearNow}
            className="px-2.5 py-1 rounded-full text-[11px] flex items-center gap-1 transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              backgroundColor: 'rgba(255,255,255,0.14)',
              color: '#ffffff'
            }}
          >
            <Trash2 className="w-3 h-3" />
            {t.clearNow}
          </button>
        </div>
      )}
    </div>
  )
}
