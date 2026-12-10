import crypto from 'crypto'

export interface TotpConfig {
  secret: string
  digits: number
  period: number
  algorithm: 'SHA1' | 'SHA256' | 'SHA512'
}

export interface TotpCodeResult {
  code: string
  remainingSeconds: number
  period: number
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

/**
 * Decode RFC 4648 Base32 string (case-insensitive, ignores spaces/hyphens/padding) to Buffer.
 */
export function decodeBase32(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[\s\-=]/g, '')
  if (!cleaned) {
    throw new Error('MFA 密钥不能为空')
  }

  let bits = 0
  let value = 0
  const bytes: number[] = []

  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i])
    if (idx === -1) {
      throw new Error('MFA 密钥不是有效的 Base32 字符（仅允许 A-Z 与 2-7）')
    }
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }

  if (bytes.length === 0) {
    throw new Error('MFA 密钥长度过短')
  }

  return Buffer.from(bytes)
}

/**
 * Parse either a raw Base32 secret or an `otpauth://totp/...` URI into a validated TotpConfig.
 */
export function parseTotpInput(rawInput: string): TotpConfig {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    throw new Error('MFA 密钥不能为空')
  }

  if (trimmed.toLowerCase().startsWith('otpauth://')) {
    let parsedUrl: URL
    try {
      parsedUrl = new URL(trimmed)
    } catch {
      throw new Error('无效的 otpauth:// 链接格式')
    }

    const secretParam = (parsedUrl.searchParams.get('secret') ?? '').trim()
    if (!secretParam) {
      throw new Error('otpauth:// 链接中缺少 secret 参数')
    }
    // Validate Base32
    decodeBase32(secretParam)

    const digitsRaw = Number(parsedUrl.searchParams.get('digits') ?? '6')
    const digits = digitsRaw === 8 ? 8 : 6

    const periodRaw = Number(parsedUrl.searchParams.get('period') ?? '30')
    const period = Number.isFinite(periodRaw) && periodRaw >= 15 && periodRaw <= 120 ? Math.trunc(periodRaw) : 30

    const algRaw = (parsedUrl.searchParams.get('algorithm') ?? 'SHA1').toUpperCase()
    const algorithm: TotpConfig['algorithm'] =
      algRaw === 'SHA256' || algRaw === 'SHA512' ? algRaw : 'SHA1'

    return {
      secret: secretParam.toUpperCase().replace(/[\s\-=]/g, ''),
      digits,
      period,
      algorithm
    }
  }

  // Raw Base32 secret
  decodeBase32(trimmed)
  return {
    secret: trimmed.toUpperCase().replace(/[\s\-=]/g, ''),
    digits: 6,
    period: 30,
    algorithm: 'SHA1'
  }
}

/**
 * Generate RFC 6238 TOTP code for the given config and timestamp (defaults to Date.now()).
 */
export function generateTotpCode(config: TotpConfig, nowMs: number = Date.now()): TotpCodeResult {
  const period = config.period > 0 ? config.period : 30
  const digits = config.digits === 8 ? 8 : 6
  const epochSeconds = Math.floor(nowMs / 1000)
  const counter = Math.floor(epochSeconds / period)
  const remainingSeconds = period - (epochSeconds % period)

  const counterBuf = Buffer.alloc(8)
  counterBuf.writeBigUInt64BE(BigInt(counter), 0)

  const keyBuf = decodeBase32(config.secret)
  const hmacAlg =
    config.algorithm === 'SHA256'
      ? 'sha256'
      : config.algorithm === 'SHA512'
        ? 'sha512'
        : 'sha1'

  const digest = crypto.createHmac(hmacAlg, keyBuf).update(counterBuf).digest()
  const offset = digest[digest.length - 1] & 0x0f
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff)

  const mod = 10 ** digits
  const code = String(binary % mod).padStart(digits, '0')

  return {
    code,
    remainingSeconds,
    period
  }
}

export function extractTotpFromExtraJson(extraJson: string): TotpConfig | null {
  if (!extraJson || extraJson === '{}') return null
  try {
    const obj = JSON.parse(extraJson) as Record<string, unknown>
    const totp = obj?.totp
    if (!totp || typeof totp !== 'object') return null
    const t = totp as Record<string, unknown>
    if (typeof t.secret !== 'string' || !t.secret.trim()) return null
    return {
      secret: t.secret.trim(),
      digits: t.digits === 8 ? 8 : 6,
      period: typeof t.period === 'number' && t.period > 0 ? t.period : 30,
      algorithm:
        t.algorithm === 'SHA256' || t.algorithm === 'SHA512' ? t.algorithm : 'SHA1'
    }
  } catch {
    return null
  }
}

export function mergeTotpIntoExtraJson(
  existingExtraJson: string,
  totpInput: string | null | undefined
): string {
  if (totpInput === undefined) return existingExtraJson || '{}'

  let obj: Record<string, unknown> = {}
  try {
    const parsed = JSON.parse(existingExtraJson || '{}')
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      obj = parsed as Record<string, unknown>
    }
  } catch {
    obj = {}
  }

  if (totpInput === null || totpInput.trim() === '') {
    delete obj.totp
  } else {
    obj.totp = parseTotpInput(totpInput)
  }

  return JSON.stringify(obj)
}

/**
 * Strip `totp` secret from extraJson before sending EntrySummary to renderer.
 */
export function sanitizeExtraJsonForRenderer(extraJson: string): string {
  if (!extraJson || extraJson === '{}') return '{}'
  try {
    const parsed = JSON.parse(extraJson) as Record<string, unknown>
    if (!parsed || typeof parsed !== 'object' || !('totp' in parsed)) return extraJson
    const copy = { ...parsed }
    delete copy.totp
    return JSON.stringify(copy)
  } catch {
    return '{}'
  }
}
