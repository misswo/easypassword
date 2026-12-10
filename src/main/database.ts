import fs from 'fs'
import path from 'path'
import Database from 'better-sqlite3-multiple-ciphers'
import type {
  CreateEntryInput,
  EntrySummary,
  GroupRecord,
  GroupType,
  MfaLiveItem,
  SearchEntriesParams,
  TotpLiveCode,
  UpdateEntryInput
} from '../shared/types'
import {
  extractTotpFromExtraJson,
  generateTotpCode,
  mergeTotpIntoExtraJson,
  sanitizeExtraJsonForRenderer
} from './totp'

const SCHEMA_VERSION = '1'

const DEFAULT_GROUPS: Array<{ name: string; type: GroupType; sortOrder: number }> = [
  { name: '网站', type: 'web', sortOrder: 1 },
  { name: 'MySQL', type: 'mysql', sortOrder: 2 },
  { name: 'SSH', type: 'ssh', sortOrder: 3 },
  { name: 'Redis', type: 'redis', sortOrder: 4 },
  { name: '其他', type: 'other', sortOrder: 5 }
]

function escapePragmaString(value: string): string {
  return value.replace(/'/g, "''")
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`)
}

interface RawGroupRow {
  id: number
  name: string
  type: GroupType
  sort_order: number
  entry_count: number
  created_at: number
}

interface RawEntryRow {
  id: number
  group_id: number
  group_name: string
  group_type: GroupType
  title: string
  url: string
  host: string
  port: number | null
  username: string
  has_password: number
  notes: string
  extra_json: string
  created_at: number
  updated_at: number
}

function mapGroupRow(row: RawGroupRow): GroupRecord {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    sortOrder: row.sort_order,
    entryCount: row.entry_count,
    createdAt: row.created_at
  }
}

function mapEntryRow(row: RawEntryRow): EntrySummary {
  const hasTotp = extractTotpFromExtraJson(row.extra_json) !== null
  return {
    id: row.id,
    groupId: row.group_id,
    groupName: row.group_name,
    groupType: row.group_type,
    title: row.title,
    url: row.url,
    host: row.host,
    port: row.port,
    username: row.username,
    hasPassword: Boolean(row.has_password),
    hasTotp,
    notes: row.notes,
    extraJson: sanitizeExtraJsonForRenderer(row.extra_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

export class VaultDatabase {
  private db: Database.Database | null = null
  private currentPath: string | null = null

  public isUnlocked(): boolean {
    return this.db !== null
  }

  public getCurrentPath(): string | null {
    return this.currentPath
  }

  /**
   * Create a brand new SQLCipher 4 vault database with default schema & 5 groups.
   */
  public createVault(dbPath: string, masterPassword: string): void {
    if (!masterPassword) {
      throw new Error('主密码不能为空')
    }
    this.close()

    const dir = path.dirname(dbPath)
    fs.mkdirSync(dir, { recursive: true })

    if (fs.existsSync(dbPath)) {
      throw new Error('目标路径已存在数据库文件，请直接解锁或更换文件路径')
    }

    let db: Database.Database | null = null
    try {
      db = new Database(dbPath)
      this.applySqlCipher4Pragmas(db, masterPassword)
      this.initSchema(db)
      this.seedDefaultGroups(db)
      this.db = db
      this.currentPath = dbPath
    } catch (err) {
      if (db) {
        try {
          db.close()
        } catch {
          // ignore close error
        }
      }
      if (fs.existsSync(dbPath)) {
        try {
          fs.unlinkSync(dbPath)
        } catch {
          // ignore cleanup error
        }
      }
      throw err
    }
  }

  /**
   * Open and verify an existing SQLCipher 4 vault database.
   */
  public openVault(dbPath: string, masterPassword: string): void {
    if (!masterPassword) {
      throw new Error('请输入主密码')
    }
    if (!fs.existsSync(dbPath)) {
      throw new Error('找不到金库文件：' + dbPath)
    }

    this.close()

    const db = new Database(dbPath)
    try {
      this.applySqlCipher4Pragmas(db, masterPassword)
      // Force SQLCipher to read page 1 and verify HMAC / decryption
      db.prepare('SELECT count(*) AS cnt FROM sqlite_master').get()
      // Ensure schema exists (supports opening empty/migrated SQLCipher DBs safely)
      this.initSchema(db)
      this.ensureDefaultGroupsIfEmpty(db)

      this.db = db
      this.currentPath = dbPath
    } catch {
      try {
        db.close()
      } catch {
        // ignore
      }
      throw new Error('主密码错误，或该文件不是有效的 SQLCipher 4 金库')
    }
  }

  public close(): void {
    if (this.db) {
      try {
        this.db.close()
      } catch {
        // ignore
      }
      this.db = null
    }
    this.currentPath = null
  }

  private applySqlCipher4Pragmas(db: Database.Database, masterPassword: string): void {
    // SQLCipher 4 default parameters for 100% compatibility with
    // DB Browser for SQLCipher, sqlcipher CLI, and Android sqlcipher 4.x
    db.pragma("cipher = 'sqlcipher'")
    db.pragma('legacy = 4')
    db.pragma(`key = '${escapePragmaString(masterPassword)}'`)
    // Single-file DELETE journal mode guarantees safe manual cloud-drive transfer without -wal/-shm sidecar files
    db.pragma('journal_mode = DELETE')
    db.pragma('foreign_keys = ON')
  }

  private initSchema(db: Database.Database): void {
    db.exec(`
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS groups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('web', 'mysql', 'ssh', 'redis', 'other')),
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        url TEXT NOT NULL DEFAULT '',
        host TEXT NOT NULL DEFAULT '',
        port INTEGER,
        username TEXT NOT NULL DEFAULT '',
        password TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        extra_json TEXT NOT NULL DEFAULT '{}',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE RESTRICT
      );

      CREATE INDEX IF NOT EXISTS idx_entries_group_id ON entries(group_id);
      CREATE INDEX IF NOT EXISTS idx_entries_updated_at ON entries(updated_at DESC);
    `)

    const upsertMeta = db.prepare(`
      INSERT INTO meta (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO NOTHING
    `)
    upsertMeta.run('app_name', 'EasyPassword')
    upsertMeta.run('schema_version', SCHEMA_VERSION)
    upsertMeta.run('cipher_standard', 'sqlcipher-4-default')
  }

  private seedDefaultGroups(db: Database.Database): void {
    const now = Date.now()
    const insert = db.prepare(
      'INSERT INTO groups (name, type, sort_order, created_at) VALUES (?, ?, ?, ?)'
    )
    const tx = db.transaction(() => {
      for (const g of DEFAULT_GROUPS) {
        insert.run(g.name, g.type, g.sortOrder, now)
      }
    })
    tx()
  }

  private ensureDefaultGroupsIfEmpty(db: Database.Database): void {
    const row = db.prepare('SELECT count(*) AS cnt FROM groups').get() as { cnt: number }
    if (row.cnt === 0) {
      this.seedDefaultGroups(db)
    }
  }

  private requireDb(): Database.Database {
    if (!this.db) {
      throw new Error('金库未解锁')
    }
    return this.db
  }

  // -------------------- Groups --------------------

  public listGroups(): GroupRecord[] {
    const db = this.requireDb()
    const rows = db
      .prepare(
        `
        SELECT
          g.id,
          g.name,
          g.type,
          g.sort_order,
          g.created_at,
          COUNT(e.id) AS entry_count
        FROM groups g
        LEFT JOIN entries e ON e.group_id = g.id
        GROUP BY g.id
        ORDER BY g.sort_order ASC, g.id ASC
        `
      )
      .all() as RawGroupRow[]
    return rows.map(mapGroupRow)
  }

  public createGroup(name: string, type: GroupType): GroupRecord {
    const db = this.requireDb()
    const trimmed = name.trim()
    if (!trimmed) throw new Error('分组名称不能为空')

    const maxRow = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM groups').get() as {
      m: number
    }
    const now = Date.now()
    const info = db
      .prepare('INSERT INTO groups (name, type, sort_order, created_at) VALUES (?, ?, ?, ?)')
      .run(trimmed, type, maxRow.m + 1, now)

    return {
      id: Number(info.lastInsertRowid),
      name: trimmed,
      type,
      sortOrder: maxRow.m + 1,
      entryCount: 0,
      createdAt: now
    }
  }

  public renameGroup(id: number, name: string): void {
    const db = this.requireDb()
    const trimmed = name.trim()
    if (!trimmed) throw new Error('分组名称不能为空')
    db.prepare('UPDATE groups SET name = ? WHERE id = ?').run(trimmed, id)
  }

  public deleteGroup(id: number): void {
    const db = this.requireDb()
    const countRow = db
      .prepare('SELECT count(*) AS cnt FROM entries WHERE group_id = ?')
      .get(id) as { cnt: number }
    if (countRow.cnt > 0) {
      throw new Error('该分组下仍有条目，请先移动或删除条目后再删除分组')
    }
    db.prepare('DELETE FROM groups WHERE id = ?').run(id)
  }

  // -------------------- Entries --------------------

  public searchEntries(params: SearchEntriesParams): EntrySummary[] {
    const db = this.requireDb()
    const conditions: string[] = []
    const bindings: unknown[] = []

    if (params.groupId != null) {
      conditions.push('e.group_id = ?')
      bindings.push(params.groupId)
    }

    const q = (params.query ?? '').trim()
    if (q.length > 0) {
      const pattern = `%${escapeLikePattern(q)}%`
      conditions.push(`(
        LOWER(e.title) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(e.url) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(e.host) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(e.username) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(e.notes) LIKE LOWER(?) ESCAPE '\\'
      )`)
      bindings.push(pattern, pattern, pattern, pattern, pattern)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    const rows = db
      .prepare(
        `
        SELECT
          e.id,
          e.group_id,
          g.name AS group_name,
          g.type AS group_type,
          e.title,
          e.url,
          e.host,
          e.port,
          e.username,
          CASE WHEN LENGTH(e.password) > 0 THEN 1 ELSE 0 END AS has_password,
          e.notes,
          e.extra_json,
          e.created_at,
          e.updated_at
        FROM entries e
        INNER JOIN groups g ON g.id = e.group_id
        ${whereClause}
        ORDER BY e.updated_at DESC, e.id DESC
        `
      )
      .all(...bindings) as RawEntryRow[]

    return rows.map(mapEntryRow)
  }

  public getEntrySummaryById(id: number): EntrySummary | null {
    const db = this.requireDb()
    const row = db
      .prepare(
        `
        SELECT
          e.id,
          e.group_id,
          g.name AS group_name,
          g.type AS group_type,
          e.title,
          e.url,
          e.host,
          e.port,
          e.username,
          CASE WHEN LENGTH(e.password) > 0 THEN 1 ELSE 0 END AS has_password,
          e.notes,
          e.extra_json,
          e.created_at,
          e.updated_at
        FROM entries e
        INNER JOIN groups g ON g.id = e.group_id
        WHERE e.id = ?
        `
      )
      .get(id) as RawEntryRow | undefined
    return row ? mapEntryRow(row) : null
  }

  public createEntry(input: CreateEntryInput): EntrySummary {
    const db = this.requireDb()
    const title = input.title.trim()
    if (!title) throw new Error('名称不能为空')

    const now = Date.now()
    const mergedExtra = mergeTotpIntoExtraJson(input.extraJson ?? '{}', input.totpInput)
    const info = db
      .prepare(
        `
        INSERT INTO entries (
          group_id, title, url, host, port, username, password, notes, extra_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        input.groupId,
        title,
        (input.url ?? '').trim(),
        (input.host ?? '').trim(),
        input.port ?? null,
        (input.username ?? '').trim(),
        input.password ?? '',
        input.notes ?? '',
        mergedExtra,
        now,
        now
      )

    const created = this.getEntrySummaryById(Number(info.lastInsertRowid))
    if (!created) throw new Error('创建条目失败')
    return created
  }

  public updateEntry(input: UpdateEntryInput): EntrySummary {
    const db = this.requireDb()
    const title = input.title.trim()
    if (!title) throw new Error('名称不能为空')

    const existingRow = db
      .prepare('SELECT extra_json FROM entries WHERE id = ?')
      .get(input.id) as { extra_json: string } | undefined
    if (!existingRow) throw new Error('条目不存在')

    const mergedExtra = mergeTotpIntoExtraJson(existingRow.extra_json, input.totpInput)
    const now = Date.now()
    if (input.password !== undefined) {
      db.prepare(
        `
        UPDATE entries
        SET group_id = ?, title = ?, url = ?, host = ?, port = ?,
            username = ?, password = ?, notes = ?, extra_json = ?, updated_at = ?
        WHERE id = ?
        `
      ).run(
        input.groupId,
        title,
        (input.url ?? '').trim(),
        (input.host ?? '').trim(),
        input.port ?? null,
        (input.username ?? '').trim(),
        input.password,
        input.notes ?? '',
        mergedExtra,
        now,
        input.id
      )
    } else {
      db.prepare(
        `
        UPDATE entries
        SET group_id = ?, title = ?, url = ?, host = ?, port = ?,
            username = ?, notes = ?, extra_json = ?, updated_at = ?
        WHERE id = ?
        `
      ).run(
        input.groupId,
        title,
        (input.url ?? '').trim(),
        (input.host ?? '').trim(),
        input.port ?? null,
        (input.username ?? '').trim(),
        input.notes ?? '',
        mergedExtra,
        now,
        input.id
      )
    }

    const updated = this.getEntrySummaryById(input.id)
    if (!updated) throw new Error('条目不存在')
    return updated
  }

  public deleteEntry(id: number): void {
    const db = this.requireDb()
    db.prepare('DELETE FROM entries WHERE id = ?').run(id)
  }

  /**
   * Narrow secret lookup — used ONLY by main process clipboard copy or explicit single-entry reveal.
   */
  public getEntrySecret(id: number): { title: string; password: string } | null {
    const db = this.requireDb()
    const row = db
      .prepare('SELECT title, password FROM entries WHERE id = ?')
      .get(id) as { title: string; password: string } | undefined
    return row ?? null
  }

  public getEntryTotpCode(id: number): TotpLiveCode | null {
    const db = this.requireDb()
    const row = db
      .prepare('SELECT extra_json FROM entries WHERE id = ?')
      .get(id) as { extra_json: string } | undefined
    if (!row) return null
    const cfg = extractTotpFromExtraJson(row.extra_json)
    if (!cfg) return null
    return generateTotpCode(cfg)
  }

  public getEntryTotpForCopy(id: number): { title: string; code: string } | null {
    const db = this.requireDb()
    const row = db
      .prepare('SELECT title, extra_json FROM entries WHERE id = ?')
      .get(id) as { title: string; extra_json: string } | undefined
    if (!row) return null
    const cfg = extractTotpFromExtraJson(row.extra_json)
    if (!cfg) return null
    return { title: row.title, code: generateTotpCode(cfg).code }
  }

  public listMfaLiveItems(): MfaLiveItem[] {
    const db = this.requireDb()
    const rows = db
      .prepare(
        `
        SELECT
          e.id, e.group_id, g.name AS group_name, g.type AS group_type,
          e.title, e.username, e.url, e.host, e.extra_json
        FROM entries e
        INNER JOIN groups g ON g.id = e.group_id
        WHERE e.extra_json LIKE '%"totp"%'
        ORDER BY e.updated_at DESC, e.id DESC
        `
      )
      .all() as Array<{
      id: number
      group_id: number
      group_name: string
      group_type: GroupType
      title: string
      username: string
      url: string
      host: string
      extra_json: string
    }>

    const now = Date.now()
    const items: MfaLiveItem[] = []
    for (const r of rows) {
      const cfg = extractTotpFromExtraJson(r.extra_json)
      if (!cfg) continue
      try {
        const live = generateTotpCode(cfg, now)
        items.push({
          entryId: r.id,
          groupId: r.group_id,
          groupName: r.group_name,
          groupType: r.group_type,
          title: r.title,
          username: r.username,
          url: r.url,
          host: r.host,
          code: live.code,
          remainingSeconds: live.remainingSeconds,
          period: live.period
        })
      } catch {
        // skip corrupted secret safely
      }
    }
    return items
  }

  /**
   * Main-process-only batch import inside a single atomic transaction.
   */
  public bulkImportEntries(
    items: Array<{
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
    }>,
    skipDuplicates: boolean
  ): { importedCount: number; skippedCount: number; missingPasswordCount: number } {
    const db = this.requireDb()
    const findGroupByName = db.prepare('SELECT id FROM groups WHERE LOWER(name) = LOWER(?) LIMIT 1')
    const findGroupByType = db.prepare(
      'SELECT id FROM groups WHERE type = ? ORDER BY sort_order ASC, id ASC LIMIT 1'
    )
    const maxSortStmt = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM groups')
    const createGroupStmt = db.prepare(
      'INSERT INTO groups (name, type, sort_order, created_at) VALUES (?, ?, ?, ?)'
    )
    const existsStmt = db.prepare(
      `
      SELECT id, password, extra_json FROM entries
      WHERE group_id = ?
        AND LOWER(title) = LOWER(?)
        AND LOWER(username) = LOWER(?)
        AND LOWER(host) = LOWER(?)
        AND LOWER(url) = LOWER(?)
      LIMIT 1
      `
    )
    const backfillPasswordStmt = db.prepare(
      'UPDATE entries SET password = ?, updated_at = ? WHERE id = ?'
    )
    const backfillExtraStmt = db.prepare(
      'UPDATE entries SET extra_json = ?, updated_at = ? WHERE id = ?'
    )
    const insertEntryStmt = db.prepare(
      `
      INSERT INTO entries (
        group_id, title, url, host, port, username, password, notes, extra_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
    )

    const defaultNames: Record<GroupType, string> = {
      web: '网站',
      mysql: 'MySQL',
      ssh: 'SSH',
      redis: 'Redis',
      other: '其他'
    }

    let importedCount = 0
    let skippedCount = 0
    let missingPasswordCount = 0
    const now = Date.now()

    const resolveGroupId = (groupType: GroupType, groupName?: string): number => {
      const trimmedName = (groupName ?? '').trim()
      if (trimmedName) {
        const byName = findGroupByName.get(trimmedName) as { id: number } | undefined
        if (byName) return byName.id
        const maxSort = (maxSortStmt.get() as { m: number }).m
        const info = createGroupStmt.run(trimmedName, groupType, maxSort + 1, now)
        return Number(info.lastInsertRowid)
      }
      const byType = findGroupByType.get(groupType) as { id: number } | undefined
      if (byType) return byType.id
      const maxSort = (maxSortStmt.get() as { m: number }).m
      const info = createGroupStmt.run(defaultNames[groupType], groupType, maxSort + 1, now)
      return Number(info.lastInsertRowid)
    }

    const tx = db.transaction(() => {
      for (const raw of items) {
        const title = (raw.title ?? '').trim()
        if (!title) {
          skippedCount += 1
          continue
        }
        const groupId = resolveGroupId(raw.groupType, raw.groupName)
        const url = (raw.url ?? '').trim()
        const host = (raw.host ?? '').trim()
        const port =
          typeof raw.port === 'number' && Number.isFinite(raw.port) && raw.port > 0
            ? Math.trunc(raw.port)
            : null
        const username = (raw.username ?? '').trim()
        const password = raw.password ?? ''
        const notes = raw.notes ?? ''
        const extraJson = mergeTotpIntoExtraJson(raw.extraJson ?? '{}', raw.totpInput)

        if (skipDuplicates) {
          const dup = existsStmt.get(groupId, title, username, host, url) as
            | { id: number; password: string; extra_json: string }
            | undefined
          if (dup) {
            let updated = false
            if (!dup.password && password) {
              backfillPasswordStmt.run(password, now, dup.id)
              updated = true
            }
            if (raw.totpInput && extractTotpFromExtraJson(dup.extra_json) === null) {
              const merged = mergeTotpIntoExtraJson(dup.extra_json, raw.totpInput)
              backfillExtraStmt.run(merged, now, dup.id)
              updated = true
            }
            if (updated) {
              importedCount += 1
            } else {
              skippedCount += 1
            }
            continue
          }
        }

        insertEntryStmt.run(
          groupId,
          title,
          url,
          host,
          port,
          username,
          password,
          notes,
          extraJson,
          now,
          now
        )
        importedCount += 1
        if (!password) missingPasswordCount += 1
      }
    })

    tx()
    return { importedCount, skippedCount, missingPasswordCount }
  }

  /**
   * Main-process-only full dump used strictly for explicit Excel export.
   */
  public exportAllEntriesForExcel(): Array<{
    groupName: string
    groupType: GroupType
    title: string
    url: string
    host: string
    port: number | null
    username: string
    password: string
    totpSecret: string
    notes: string
    updatedAt: number
  }> {
    const db = this.requireDb()
    const rows = db
      .prepare(
        `
        SELECT
          g.name AS group_name,
          g.type AS group_type,
          e.title,
          e.url,
          e.host,
          e.port,
          e.username,
          e.password,
          e.extra_json,
          e.notes,
          e.updated_at
        FROM entries e
        INNER JOIN groups g ON g.id = e.group_id
        ORDER BY g.sort_order ASC, e.updated_at DESC, e.id DESC
        `
      )
      .all() as Array<{
      group_name: string
      group_type: GroupType
      title: string
      url: string
      host: string
      port: number | null
      username: string
      password: string
      extra_json: string
      notes: string
      updated_at: number
    }>

    return rows.map((r) => ({
      groupName: r.group_name,
      groupType: r.group_type,
      title: r.title,
      url: r.url,
      host: r.host,
      port: r.port,
      username: r.username,
      password: r.password,
      totpSecret: extractTotpFromExtraJson(r.extra_json)?.secret ?? '',
      notes: r.notes,
      updatedAt: r.updated_at
    }))
  }
}
