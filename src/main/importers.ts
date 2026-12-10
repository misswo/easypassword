import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import CryptoJS from 'crypto-js'
import ExcelJS from 'exceljs'
import type { GroupType } from '../shared/types'

export interface ParsedImportEntry {
  groupName?: string
  groupType: GroupType
  title: string
  url?: string
  host?: string
  port?: number | null
  username?: string
  password?: string
  totpInput?: string
  notes?: string
  extraJson?: string
}

export interface ParsedImportBundle {
  entries: ParsedImportEntry[]
  warnings: string[]
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function toPort(val: unknown, fallback: number | null = null): number | null {
  if (val === null || val === undefined || val === '') return fallback
  const n = Number(String(val).trim())
  if (!Number.isFinite(n) || n <= 0 || n > 65535) return fallback
  return Math.trunc(n)
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

/**
 * Exact java.util.Random 48-bit LCG implementation for FinalShell key derivation.
 */
class JavaRandom {
  private seed: bigint
  private static readonly MULTIPLIER = 0x5deece66dn
  private static readonly ADDEND = 0xbn
  private static readonly MASK = (1n << 48n) - 1n

  constructor(seed: bigint) {
    this.seed = (seed ^ JavaRandom.MULTIPLIER) & JavaRandom.MASK
  }

  private next(bits: number): number {
    this.seed = (this.seed * JavaRandom.MULTIPLIER + JavaRandom.ADDEND) & JavaRandom.MASK
    const unsigned = Number(this.seed >> BigInt(48 - bits))
    // Java's next(int bits) returns a signed 32-bit int
    return unsigned | 0
  }

  public nextInt(bound: number): number {
    if ((bound & -bound) === bound) {
      return Number((BigInt(bound) * BigInt(this.next(31))) >> 31n) | 0
    }
    let bits: number
    let val: number
    do {
      bits = this.next(31)
      val = bits % bound
    } while (bits - val + (bound - 1) < 0)
    return val
  }

  public nextLong(): bigint {
    const hi = BigInt(this.next(32))
    const lo = BigInt(this.next(32))
    return BigInt.asIntN(64, (hi << 32n) + lo)
  }
}

function bufferToWordArray(buf: Buffer): CryptoJS.lib.WordArray {
  return CryptoJS.enc.Hex.parse(buf.toString('hex'))
}

function wordArrayToBuffer(wa: CryptoJS.lib.WordArray): Buffer {
  return Buffer.from(CryptoJS.enc.Hex.stringify(wa), 'hex')
}

function tryDesEcbDecrypt(ciphertext: Buffer, key8: Buffer): string | null {
  try {
    const decryptedWa = CryptoJS.DES.decrypt(
      { ciphertext: bufferToWordArray(ciphertext) } as CryptoJS.lib.CipherParams,
      bufferToWordArray(key8),
      { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.NoPadding }
    )
    const raw = wordArrayToBuffer(decryptedWa)
    if (raw.length === 0) return null
    // Verify PKCS#5/PKCS#7 padding strictly (1..8)
    const padLen = raw[raw.length - 1]
    if (padLen < 1 || padLen > 8 || padLen > raw.length) return null
    for (let i = raw.length - padLen; i < raw.length; i++) {
      if (raw[i] !== padLen) return null
    }
    const plainBuf = raw.subarray(0, raw.length - padLen)
    const text = plainBuf.toString('utf8')
    // Reject invalid UTF-8 replacement chars or NUL bytes
    if (text.includes('\uFFFD') || text.includes('\0')) return null
    return text
  } catch {
    return null
  }
}

/**
 * FinalShell 3.x password decryption (DES-ECB with Java Random + MD5 derived key).
 * Returns null gracefully if ciphertext is empty or from an unsupported version.
 */
export function decryptFinalShellPassword(base64Ciphertext: string): string | null {
  const cleaned = base64Ciphertext.trim()
  if (!cleaned) return null
  try {
    const buf = Buffer.from(cleaned, 'base64')
    if (buf.length < 16 || (buf.length - 8) % 8 !== 0) return null

    const head = buf.subarray(0, 8)
    const data = buf.subarray(8)
    const h = Array.from({ length: 8 }, (_, i) => head.readInt8(i))

    const divisor = new JavaRandom(BigInt(h[5])).nextInt(127)
    if (divisor === 0) return null

    const ks = 3680984568597093857n / BigInt(divisor)
    const random = new JavaRandom(ks)
    const t = h[0]
    for (let i = 0; i < t; i++) {
      random.nextLong()
    }
    const n = random.nextLong()
    const r2 = new JavaRandom(n)
    const ld = [
      BigInt(h[4]),
      r2.nextLong(),
      BigInt(h[7]),
      BigInt(h[3]),
      r2.nextLong(),
      BigInt(h[1]),
      random.nextLong(),
      BigInt(h[2])
    ]

    const keyMaterial = Buffer.alloc(64)
    for (let i = 0; i < 8; i++) {
      keyMaterial.writeBigInt64BE(ld[i], i * 8)
    }

    // Standard FinalShell DESUtil uses MD5(keyMaterial) first 8 bytes as DESKeySpec
    const md5Key = crypto.createHash('md5').update(keyMaterial).digest().subarray(0, 8)
    const withMd5 = tryDesEcbDecrypt(data, md5Key)
    if (withMd5 !== null) return withMd5

    // Fallback: direct first 8 bytes of keyMaterial
    return tryDesEcbDecrypt(data, keyMaterial.subarray(0, 8))
  } catch {
    return null
  }
}

/**
 * Navicat 12+ (.ncx) standard AES-128-CBC password decryption.
 * Returns null if the ciphertext is empty, non-hex, or from an unsupported legacy version.
 */
export function decryptNavicat12Password(hexCiphertext: string): string | null {
  const cleaned = hexCiphertext.trim()
  if (!cleaned || cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleaned)) {
    return null
  }
  try {
    const key = Buffer.from('libcckeylibcckey', 'utf8')
    const iv = Buffer.from('libcciv libcciv ', 'utf8')
    const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv)
    const encrypted = Buffer.from(cleaned, 'hex')
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()])
    return decrypted.toString('utf8')
  } catch {
    return null
  }
}

function inferGroupType(typeHint: string, groupName: string, url: string, host: string): GroupType {
  const combined = `${typeHint} ${groupName}`.toLowerCase()
  if (combined.includes('mysql') || combined.includes('mariadb')) return 'mysql'
  if (combined.includes('ssh') || combined.includes('finalshell') || combined.includes('linux')) {
    return 'ssh'
  }
  if (combined.includes('redis')) return 'redis'
  if (combined.includes('web') || combined.includes('网站') || combined.includes('chrome')) {
    return 'web'
  }
  if (url && !host) return 'web'
  return 'other'
}

/**
 * RFC 4180 compliant CSV parser (handles quotes, escaped "", commas and newlines inside fields).
 */
export function parseCsvRows(rawText: string): string[][] {
  const text = stripBom(rawText)
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        row.push(field)
        field = ''
      } else if (ch === '\r') {
        if (text[i + 1] === '\n') i++
        row.push(field)
        rows.push(row)
        row = []
        field = ''
      } else if (ch === '\n') {
        row.push(field)
        rows.push(row)
        row = []
        field = ''
      } else {
        field += ch
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}

/**
 * 1. Chrome Passwords CSV (name,url,username,password[,note])
 */
export function parseChromeCsv(rawText: string): ParsedImportBundle {
  const rows = parseCsvRows(rawText)
  const warnings: string[] = []
  if (rows.length < 2) {
    throw new Error('CSV 文件为空或缺少数据行')
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase())
  const idxName = headers.findIndex((h) => h === 'name' || h === 'title' || h === '名称')
  const idxUrl = headers.findIndex((h) => h === 'url' || h === 'website' || h === '网址')
  const idxUser = headers.findIndex((h) => h === 'username' || h === 'user' || h === '用户名')
  const idxPass = headers.findIndex((h) => h === 'password' || h === '密码')
  const idxNote = headers.findIndex((h) => h === 'note' || h === 'notes' || h === '备注')

  if (idxUrl === -1 && idxUser === -1 && idxPass === -1) {
    throw new Error('未识别到 Chrome CSV 表头（需要包含 url / username / password 列）')
  }

  const entries: ParsedImportEntry[] = []
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i]
    const url = idxUrl >= 0 ? (r[idxUrl] ?? '').trim() : ''
    const username = idxUser >= 0 ? (r[idxUser] ?? '').trim() : ''
    const password = idxPass >= 0 ? (r[idxPass] ?? '') : ''
    const note = idxNote >= 0 ? (r[idxNote] ?? '').trim() : ''
    let title = idxName >= 0 ? (r[idxName] ?? '').trim() : ''

    if (!title && url) {
      try {
        title = new URL(url).hostname
      } catch {
        title = url
      }
    }
    if (!title) {
      warnings.push(`第 ${i + 1} 行缺少名称与网址，已跳过`)
      continue
    }

    entries.push({
      groupType: 'web',
      title,
      url,
      username,
      password,
      notes: note
    })
  }

  return { entries, warnings }
}

/**
 * 2. Another Redis Desktop Manager (.ano = Base64-encoded JSON, or raw JSON)
 */
export function parseArdmAno(rawText: string): ParsedImportBundle {
  const trimmed = stripBom(rawText).trim()
  if (!trimmed) throw new Error('.ano 文件为空')

  let jsonText = trimmed
  if (!trimmed.startsWith('[') && !trimmed.startsWith('{')) {
    try {
      jsonText = Buffer.from(trimmed.replace(/\s+/g, ''), 'base64').toString('utf-8').trim()
    } catch {
      throw new Error('.ano Base64 解码失败，请确认文件来源为 Another Redis Desktop Manager')
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    throw new Error('.ano 内容不是有效的 JSON 格式')
  }

  const list: Record<string, unknown>[] = Array.isArray(parsed)
    ? (parsed as Record<string, unknown>[])
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).connections)
      ? ((parsed as Record<string, unknown>).connections as Record<string, unknown>[])
      : parsed && typeof parsed === 'object'
        ? [parsed as Record<string, unknown>]
        : []

  const entries: ParsedImportEntry[] = []
  const warnings: string[] = []

  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const host = String(item.host ?? '127.0.0.1').trim()
    const port = toPort(item.port, 6379)
    const title = String(item.name ?? '').trim() || `${host}:${port ?? 6379}`
    const username = String(item.username ?? '').trim()
    const password = String(item.auth ?? item.password ?? '')

    const noteLines: string[] = []
    if (item.cluster) noteLines.push('模式：Redis Cluster 集群')
    if (item.sentinelOptions && typeof item.sentinelOptions === 'object') {
      const s = item.sentinelOptions as Record<string, unknown>
      if (s.masterName) noteLines.push(`Sentinel Master：${String(s.masterName)}`)
    }
    if (item.sshOptions && typeof item.sshOptions === 'object') {
      const ssh = item.sshOptions as Record<string, unknown>
      if (ssh.host) {
        noteLines.push(
          `SSH 隧道：${String(ssh.username ?? '')}@${String(ssh.host)}:${String(ssh.port ?? 22)}`
        )
      }
    }

    entries.push({
      groupType: 'redis',
      title,
      host,
      port,
      username,
      password,
      notes: noteLines.join('\n')
    })
  }

  if (entries.length === 0) {
    warnings.push('未在 .ano 文件中解析到有效 Redis 连接')
  }

  return { entries, warnings }
}

/**
 * Recursively collect all .json files from a FinalShell exported directory tree.
 */
export function collectFinalShellDirFiles(
  rootDir: string
): Array<{ fileName: string; folderPath: string; content: string }> {
  const results: Array<{ fileName: string; folderPath: string; content: string }> = []

  const walk = (currentDir: string): void => {
    const dirents = fs.readdirSync(currentDir, { withFileTypes: true })
    for (const dirent of dirents) {
      const fullPath = path.join(currentDir, dirent.name)
      if (dirent.isDirectory()) {
        walk(fullPath)
      } else if (dirent.isFile() && dirent.name.toLowerCase().endsWith('.json')) {
        const relDir = path.relative(rootDir, currentDir)
        const folderPath = relDir && relDir !== '.' ? relDir.split(path.sep).join(' / ') : ''
        try {
          results.push({
            fileName: dirent.name,
            folderPath,
            content: fs.readFileSync(fullPath, 'utf-8')
          })
        } catch {
          // ignore unreadable file
        }
      }
    }
  }

  walk(rootDir)
  return results
}

/**
 * 3. FinalShell JSON metadata import (supports recursive folder tree, single/multiple *_connect_config.json, or array JSON)
 */
export function parseFinalShellFiles(
  files: Array<{ fileName: string; folderPath?: string; content: string }>
): ParsedImportBundle {
  const entries: ParsedImportEntry[] = []
  const warnings: string[] = []

  for (const file of files) {
    let parsed: unknown
    try {
      parsed = JSON.parse(stripBom(file.content))
    } catch {
      warnings.push(`文件「${file.fileName}」不是有效的 JSON，已跳过`)
      continue
    }

    const items: Record<string, unknown>[] = Array.isArray(parsed)
      ? (parsed as Record<string, unknown>[])
      : parsed && typeof parsed === 'object'
        ? [parsed as Record<string, unknown>]
        : []

    for (const item of items) {
      if (!item || typeof item !== 'object') continue
      // Skip soft-deleted FinalShell entries
      if (typeof item.delete_time === 'number' && item.delete_time > 0) continue

      const host = String(item.host ?? '').trim()
      if (!host) continue
      const port = toPort(item.port, 22)
      const title = String(item.name ?? '').trim() || `${host}:${port ?? 22}`
      const username = String(item.user_name ?? item.username ?? '').trim()
      const desc = String(item.description ?? '').trim()

      const noteLines: string[] = []
      if (file.folderPath) noteLines.push(`目录：${file.folderPath}`)
      if (desc) noteLines.push(desc)
      if (item.authentication_type === 2 || item.secret_key_id) {
        noteLines.push('认证方式：公钥 / 私钥认证')
      }

      const rawEncryptedPass = String(item.password ?? '').trim()
      let password = ''
      if (rawEncryptedPass) {
        const decrypted = decryptFinalShellPassword(rawEncryptedPass)
        if (decrypted !== null) {
          password = decrypted
        } else {
          noteLines.push('[FinalShell 导入 · 密码格式未识别，请手动补充]')
          warnings.push(`「${title}」的 FinalShell 密码未能自动解密，已留空`)
        }
      }

      entries.push({
        groupType: 'ssh',
        title,
        host,
        port,
        username,
        password,
        notes: noteLines.join('\n')
      })
    }
  }

  if (entries.length === 0 && warnings.length === 0) {
    warnings.push('未在所选 FinalShell 目录/文件中找到有效的连接配置')
  }

  return { entries, warnings }
}

/**
 * 4. Navicat .ncx (XML) metadata import — preserves SSH tunnel info in notes, leaves password blank
 */
export function parseNavicatNcx(rawText: string): ParsedImportBundle {
  const text = stripBom(rawText)
  const entries: ParsedImportEntry[] = []
  const warnings: string[] = []

  const connTagRegex = /<Connection\b([^>]*?)\/?>/gi
  const attrRegex = /([A-Za-z0-9_:-]+)\s*=\s*"([^"]*)"/g

  let match: RegExpExecArray | null
  while ((match = connTagRegex.exec(text)) !== null) {
    const attrStr = match[1]
    const attrs: Record<string, string> = {}
    let attrMatch: RegExpExecArray | null
    while ((attrMatch = attrRegex.exec(attrStr)) !== null) {
      attrs[attrMatch[1]] = decodeXmlEntities(attrMatch[2])
    }

    const host = (attrs.Host ?? '').trim()
    const title = (attrs.ConnectionName ?? '').trim() || host
    if (!title) continue

    const connType = (attrs.ConnType ?? 'MYSQL').toUpperCase()
    const groupType: GroupType = connType.includes('REDIS') ? 'redis' : 'mysql'
    const defaultPort = groupType === 'redis' ? 6379 : 3306
    const port = toPort(attrs.Port, defaultPort)
    const username = (attrs.UserName ?? '').trim()

    const noteLines: string[] = []
    if (connType && connType !== 'MYSQL') {
      noteLines.push(`数据库类型：${connType}`)
    }
    if ((attrs.SSH ?? '').toLowerCase() === 'true' && attrs.SSH_Host) {
      const sshPass = attrs.SSH_Password ? decryptNavicat12Password(attrs.SSH_Password) : null
      noteLines.push(
        `SSH 隧道：${attrs.SSH_UserName ?? ''}@${attrs.SSH_Host}:${attrs.SSH_Port ?? '22'}${
          sshPass ? `（SSH 密码已保存）` : ''
        }`
      )
    }

    const rawEncryptedPass = (attrs.Password ?? '').trim()
    let password = ''
    if (rawEncryptedPass) {
      const decrypted = decryptNavicat12Password(rawEncryptedPass)
      if (decrypted !== null) {
        password = decrypted
      } else {
        noteLines.push('[Navicat 导入 · 密码格式未识别，请手动补充]')
        warnings.push(`「${title}」的 Navicat 密码无法按 12+ 格式解密，已留空`)
      }
    }

    entries.push({
      groupType,
      title,
      host,
      port,
      username,
      password,
      notes: noteLines.join('\n')
    })
  }

  if (entries.length === 0) {
    throw new Error('未在 .ncx 文件中解析到 <Connection> 节点，请确认文件由 Navicat 导出')
  }

  return { entries, warnings }
}

const EXCEL_ENC_PREFIX = 'EPENC1:'

/**
 * Encrypt a password cell for Excel export using AES-256-GCM + PBKDF2-SHA256.
 * Empty passwords remain empty.
 */
export function encryptExcelPassword(plain: string, secretKey: string): string {
  if (!plain) return ''
  const salt = crypto.randomBytes(16)
  const iv = crypto.randomBytes(12)
  const derivedKey = crypto.pbkdf2Sync(secretKey, salt, 100_000, 32, 'sha256')
  const cipher = crypto.createCipheriv('aes-256-gcm', derivedKey, iv)
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return (
    EXCEL_ENC_PREFIX +
    [
      salt.toString('base64'),
      iv.toString('base64'),
      authTag.toString('base64'),
      encrypted.toString('base64')
    ].join(':')
  )
}

/**
 * Decrypt an EPENC1:... password cell from an encrypted Excel file.
 */
export function decryptExcelPassword(encoded: string, secretKey: string): string {
  if (!encoded.startsWith(EXCEL_ENC_PREFIX)) return encoded
  if (!secretKey) {
    throw new Error('该 Excel 包含加密密码（EPENC1），请先在下方填写解密密钥后再导入')
  }
  const parts = encoded.slice(EXCEL_ENC_PREFIX.length).split(':')
  if (parts.length !== 4) {
    throw new Error('Excel 中的加密密码格式损坏，无法解密')
  }
  try {
    const [saltB64, ivB64, tagB64, dataB64] = parts
    const salt = Buffer.from(saltB64, 'base64')
    const iv = Buffer.from(ivB64, 'base64')
    const authTag = Buffer.from(tagB64, 'base64')
    const encrypted = Buffer.from(dataB64, 'base64')
    const derivedKey = crypto.pbkdf2Sync(secretKey, salt, 100_000, 32, 'sha256')
    const decipher = crypto.createDecipheriv('aes-256-gcm', derivedKey, iv)
    decipher.setAuthTag(authTag)
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()])
    return decrypted.toString('utf8')
  } catch {
    throw new Error('Excel 解密密钥错误，无法解密密码字段，请检查密钥是否正确')
  }
}

/**
 * 5a. Excel (.xlsx) Import
 */
export async function parseExcelFile(
  filePath: string,
  decryptKey?: string
): Promise<ParsedImportBundle> {
  if (!fs.existsSync(filePath)) {
    throw new Error('找不到 Excel 文件')
  }
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(filePath)
  const sheet = workbook.worksheets[0]
  if (!sheet || sheet.rowCount < 2) {
    throw new Error('Excel 工作表为空或缺少数据行')
  }

  const cellText = (val: ExcelJS.CellValue): string => {
    if (val === null || val === undefined) return ''
    if (typeof val === 'object') {
      if ('text' in val && typeof val.text === 'string') return val.text
      if ('richText' in val && Array.isArray(val.richText)) {
        return val.richText.map((r) => r.text).join('')
      }
      if ('result' in val && val.result !== undefined && val.result !== null) {
        return String(val.result)
      }
    }
    return String(val)
  }

  const headerRow = sheet.getRow(1)
  const headers: string[] = []
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    headers[colNumber] = cellText(cell.value).trim().toLowerCase()
  })

  const findCol = (aliases: string[]): number => {
    for (let col = 1; col < headers.length; col++) {
      const h = headers[col]
      if (h && aliases.includes(h)) return col
    }
    return -1
  }

  const colGroup = findCol(['分类', '分组', 'group', 'category', 'tab'])
  const colType = findCol(['分类类型', '类型', 'type', 'grouptype'])
  const colTitle = findCol(['名称', '标题', '网站名称', '连接名', 'title', 'name'])
  const colUrl = findCol(['网址', '链接', 'url', 'website'])
  const colHost = findCol(['主机', '主机地址', '地址', 'host', 'ip'])
  const colPort = findCol(['端口', 'port'])
  const colUser = findCol(['用户名', '账号', '用户', 'username', 'user', 'account'])
  const colPass = findCol(['密码', 'password', 'pass'])
  const colMfa = findCol(['mfa 密钥', 'mfa密钥', 'mfa', 'totp', '2fa', '动态验证码密钥', 'totp_secret'])
  const colNotes = findCol(['备注', '说明', 'notes', 'note', 'ssh'])

  if (colTitle === -1 && colUrl === -1 && colHost === -1) {
    throw new Error('未识别到有效表头（至少需包含「名称 / 网址 / 主机」列之一）')
  }

  const entries: ParsedImportEntry[] = []
  const warnings: string[] = []

  for (let rowIdx = 2; rowIdx <= sheet.rowCount; rowIdx++) {
    const row = sheet.getRow(rowIdx)
    const get = (col: number): string => (col > 0 ? cellText(row.getCell(col).value) : '')

    const groupName = get(colGroup).trim()
    const typeHint = get(colType).trim()
    const url = get(colUrl).trim()
    const host = get(colHost).trim()
    const port = toPort(get(colPort), null)
    const username = get(colUser).trim()
    const rawPassword = get(colPass)
    const password = rawPassword.startsWith(EXCEL_ENC_PREFIX)
      ? decryptExcelPassword(rawPassword.trim(), (decryptKey ?? '').trim())
      : rawPassword
    const rawMfa = get(colMfa).trim()
    const totpInput = rawMfa
      ? rawMfa.startsWith(EXCEL_ENC_PREFIX)
        ? decryptExcelPassword(rawMfa, (decryptKey ?? '').trim())
        : rawMfa
      : undefined
    const notes = get(colNotes).trim()
    let title = get(colTitle).trim()

    if (!title && !url && !host && !username && !password) continue
    if (!title) title = url || host || username
    if (!title) {
      warnings.push(`第 ${rowIdx} 行缺少名称，已跳过`)
      continue
    }

    const groupType = inferGroupType(typeHint, groupName, url, host)

    entries.push({
      groupName: groupName || undefined,
      groupType,
      title,
      url,
      host,
      port,
      username,
      password,
      totpInput,
      notes
    })
  }

  return { entries, warnings }
}

/**
 * 5b. Excel (.xlsx) Export
 */
export async function writeEntriesToExcel(
  filePath: string,
  rows: Array<{
    groupName: string
    groupType: GroupType
    title: string
    url: string
    host: string
    port: number | null
    username: string
    password: string
    totpSecret?: string
    notes: string
    updatedAt: number
  }>,
  encryptKey?: string
): Promise<number> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'EasyPassword'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('EasyPassword', {
    views: [{ state: 'frozen', ySplit: 1 }]
  })

  sheet.columns = [
    { header: '分类', key: 'groupName', width: 14 },
    { header: '分类类型', key: 'groupType', width: 12 },
    { header: '名称', key: 'title', width: 26 },
    { header: '网址', key: 'url', width: 32 },
    { header: '主机', key: 'host', width: 22 },
    { header: '端口', key: 'port', width: 10 },
    { header: '用户名', key: 'username', width: 22 },
    { header: '密码', key: 'password', width: 24 },
    { header: 'MFA 密钥', key: 'totpSecret', width: 26 },
    { header: '备注', key: 'notes', width: 38 },
    { header: '更新时间', key: 'updatedAt', width: 20 }
  ]

  const headerRow = sheet.getRow(1)
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF4F46E5' }
  }
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' }
  headerRow.height = 24

  const pad = (n: number): string => String(n).padStart(2, '0')
  const formatTs = (ts: number): string => {
    const d = new Date(ts)
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const cleanKey = (encryptKey ?? '').trim()
  for (const r of rows) {
    const mfa = (r.totpSecret ?? '').trim()
    sheet.addRow({
      groupName: r.groupName,
      groupType: r.groupType,
      title: r.title,
      url: r.url,
      host: r.host,
      port: r.port ?? '',
      username: r.username,
      password: cleanKey ? encryptExcelPassword(r.password, cleanKey) : r.password,
      totpSecret: cleanKey && mfa ? encryptExcelPassword(mfa, cleanKey) : mfa,
      notes: r.notes,
      updatedAt: formatTs(r.updatedAt)
    })
  }

  await workbook.xlsx.writeFile(filePath)
  return rows.length
}
