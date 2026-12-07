import type { VaultBridgeApi } from '@shared/types'

declare global {
  interface Window {
    vault: VaultBridgeApi
  }
}

export {}
