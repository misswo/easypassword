import Foundation
import SQLCipher

enum VaultDatabaseError: LocalizedError {
    case invalidPasswordOrFile
    case passwordTooShort
    case notInitialized
    case databaseLocked
    case sqlError(String)
    case ioError(String)

    var errorDescription: String? {
        switch self {
        case .invalidPasswordOrFile:
            return "主密码错误，或该文件不是有效的 SQLCipher 4 金库 / Wrong password or invalid SQLCipher 4 vault"
        case .passwordTooShort:
            return "主密码请至少输入 6 位字符 / Password must be at least 6 characters"
        case .notInitialized:
            return "尚未创建或导入 vault.db / Vault not initialized"
        case .databaseLocked:
            return "金库已锁定 / Vault is locked"
        case .sqlError(let msg):
            return msg
        case .ioError(let msg):
            return msg
        }
    }
}

/// SQLCipher 4 Vault Engine for iOS — 100% schema & cipher compatible with Windows & Android EasyPassword (`vault.db`).
/// Uses SQLCipher 4 default parameters and single-file `DELETE` journal mode for lossless cross-device file sync.
final class VaultDatabaseManager {
    private static let vaultFileName = "vault.db"
    private static let schemaVersion = "1"
    private static let sqliteTransient = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

    private var db: OpaquePointer?

    var vaultFileURL: URL {
        let appSupport = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        try? FileManager.default.createDirectory(at: appSupport, withIntermediateDirectories: true)
        return appSupport.appendingPathComponent(Self.vaultFileName)
    }

    var isVaultInitialized: Bool {
        guard FileManager.default.fileExists(atPath: vaultFileURL.path) else { return false }
        let size = (try? FileManager.default.attributesOfItem(atPath: vaultFileURL.path)[.size] as? NSNumber)?.int64Value ?? 0
        return size > 0
    }

    var isUnlocked: Bool {
        db != nil
    }

    // MARK: - Lifecycle

    func createVault(masterPassword: String) throws {
        guard masterPassword.count >= 6 else { throw VaultDatabaseError.passwordTooShort }
        close()
        if FileManager.default.fileExists(atPath: vaultFileURL.path) {
            try? FileManager.default.removeItem(at: vaultFileURL)
        }
        var handle: OpaquePointer?
        guard sqlite3_open(vaultFileURL.path, &handle) == SQLITE_OK, let database = handle else {
            throw VaultDatabaseError.ioError("Unable to create vault.db")
        }
        do {
            try applyKey(database, masterPassword: masterPassword)
            try configureSingleFilePragmas(database)
            try initSchema(database)
            try seedDefaultGroups(database)
            self.db = database
        } catch {
            sqlite3_close(database)
            try? FileManager.default.removeItem(at: vaultFileURL)
            throw error
        }
    }

    func openVault(masterPassword: String) throws {
        guard !masterPassword.isEmpty else { throw VaultDatabaseError.invalidPasswordOrFile }
        guard isVaultInitialized else { throw VaultDatabaseError.notInitialized }
        close()

        var handle: OpaquePointer?
        guard sqlite3_open(vaultFileURL.path, &handle) == SQLITE_OK, let database = handle else {
            throw VaultDatabaseError.invalidPasswordOrFile
        }
        do {
            try applyKey(database, masterPassword: masterPassword)
            // Verify HMAC & page 1 decryption
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(database, "SELECT count(*) FROM sqlite_master;", -1, &stmt, nil) == SQLITE_OK else {
                throw VaultDatabaseError.invalidPasswordOrFile
            }
            defer { sqlite3_finalize(stmt) }
            guard sqlite3_step(stmt) == SQLITE_ROW else {
                throw VaultDatabaseError.invalidPasswordOrFile
            }
            try configureSingleFilePragmas(database)
            try initSchema(database)
            try ensureDefaultGroupsIfEmpty(database)
            self.db = database
        } catch {
            sqlite3_close(database)
            throw VaultDatabaseError.invalidPasswordOrFile
        }
    }

    func close() {
        if let database = db {
            sqlite3_close(database)
            db = nil
        }
    }

    // MARK: - Single-File Import / Export

    func importVaultFile(from sourceURL: URL) throws {
        close()
        let accessed = sourceURL.startAccessingSecurityScopedResource()
        defer { if accessed { sourceURL.stopAccessingSecurityScopedResource() } }

        let data = try Data(contentsOf: sourceURL)
        guard !data.isEmpty else {
            throw VaultDatabaseError.ioError("Selected file is empty")
        }
        try data.write(to: vaultFileURL, options: .atomic)
    }

    func readVaultFileData() throws -> Data {
        guard isVaultInitialized else { throw VaultDatabaseError.notInitialized }
        return try Data(contentsOf: vaultFileURL)
    }

    // MARK: - Queries & Mutations

    func listGroups() -> [GroupRecord] {
        guard let database = db else { return [] }
        let sql = """
        SELECT g.id, g.name, g.type, g.sort_order, COUNT(e.id) AS entry_count
        FROM groups g
        LEFT JOIN entries e ON e.group_id = g.id
        GROUP BY g.id
        ORDER BY g.sort_order ASC, g.id ASC
        """
        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(database, sql, -1, &stmt, nil) == SQLITE_OK else { return [] }
        defer { sqlite3_finalize(stmt) }

        var result: [GroupRecord] = []
        while sqlite3_step(stmt) == SQLITE_ROW {
            let id = sqlite3_column_int64(stmt, 0)
            let name = columnText(stmt, 1)
            let type = GroupType.fromDb(columnText(stmt, 2))
            let sortOrder = Int(sqlite3_column_int(stmt, 3))
            let count = Int(sqlite3_column_int(stmt, 4))
            result.append(GroupRecord(id: id, name: name, type: type, sortOrder: sortOrder, entryCount: count))
        }
        return result
    }

    func searchEntries(groupId: Int64?, query: String) -> [EntrySummary] {
        guard let database = db else { return [] }
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)

        var conditions: [String] = []
        var bindStrings: [String] = []
        var bindGroupId: Int64? = nil

        if let gid = groupId {
            conditions.append("e.group_id = ?")
            bindGroupId = gid
        }
        if !trimmed.isEmpty {
            let escaped = trimmed
                .lowercased()
                .replacingOccurrences(of: "\\", with: "\\\\")
                .replacingOccurrences(of: "%", with: "\\%")
                .replacingOccurrences(of: "_", with: "\\_")
            let pattern = "%\(escaped)%"
            conditions.append("""
                (LOWER(e.title) LIKE ? ESCAPE '\\'
                 OR LOWER(e.url) LIKE ? ESCAPE '\\'
                 OR LOWER(e.host) LIKE ? ESCAPE '\\'
                 OR LOWER(e.username) LIKE ? ESCAPE '\\'
                 OR LOWER(e.notes) LIKE ? ESCAPE '\\')
            """)
            for _ in 0..<5 { bindStrings.append(pattern) }
        }

        let whereClause = conditions.isEmpty ? "" : "WHERE " + conditions.joined(separator: " AND ")
        let sql = """
        SELECT e.id, e.group_id, g.name, g.type, e.title, e.url, e.host, e.port,
               e.username, e.notes,
               CASE WHEN LENGTH(e.password) > 0 THEN 1 ELSE 0 END AS has_password,
               e.extra_json, e.created_at, e.updated_at
        FROM entries e
        JOIN groups g ON g.id = e.group_id
        \(whereClause)
        ORDER BY e.updated_at DESC, e.id DESC
        """

        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(database, sql, -1, &stmt, nil) == SQLITE_OK else { return [] }
        defer { sqlite3_finalize(stmt) }

        var paramIdx: Int32 = 1
        if let gid = bindGroupId {
            sqlite3_bind_int64(stmt, paramIdx, gid)
            paramIdx += 1
        }
        for str in bindStrings {
            bindText(stmt, paramIdx, str)
            paramIdx += 1
        }

        var list: [EntrySummary] = []
        while sqlite3_step(stmt) == SQLITE_ROW {
            let port: Int? = sqlite3_column_type(stmt, 7) == SQLITE_NULL ? nil : Int(sqlite3_column_int(stmt, 7))
            let extraJson = columnText(stmt, 11)
            let hasTotp = TotpGenerator.extractFromExtraJson(extraJson) != nil
            list.append(
                EntrySummary(
                    id: sqlite3_column_int64(stmt, 0),
                    groupId: sqlite3_column_int64(stmt, 1),
                    groupName: columnText(stmt, 2),
                    groupType: GroupType.fromDb(columnText(stmt, 3)),
                    title: columnText(stmt, 4),
                    url: columnText(stmt, 5),
                    host: columnText(stmt, 6),
                    port: port,
                    username: columnText(stmt, 8),
                    notes: columnText(stmt, 9),
                    hasPassword: sqlite3_column_int(stmt, 10) == 1,
                    hasTotp: hasTotp,
                    createdAt: sqlite3_column_int64(stmt, 12),
                    updatedAt: sqlite3_column_int64(stmt, 13)
                )
            )
        }
        return list
    }

    func getEntrySecret(entryId: Int64) -> (title: String, password: String)? {
        guard let database = db else { return nil }
        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(database, "SELECT title, password FROM entries WHERE id = ?;", -1, &stmt, nil) == SQLITE_OK else {
            return nil
        }
        defer { sqlite3_finalize(stmt) }
        sqlite3_bind_int64(stmt, 1, entryId)
        guard sqlite3_step(stmt) == SQLITE_ROW else { return nil }
        return (columnText(stmt, 0), columnText(stmt, 1))
    }

    func getEntryTotpCode(entryId: Int64) -> TotpLiveCode? {
        guard let database = db else { return nil }
        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(database, "SELECT extra_json FROM entries WHERE id = ?;", -1, &stmt, nil) == SQLITE_OK else {
            return nil
        }
        defer { sqlite3_finalize(stmt) }
        sqlite3_bind_int64(stmt, 1, entryId)
        guard sqlite3_step(stmt) == SQLITE_ROW else { return nil }
        let extra = columnText(stmt, 0)
        guard let cfg = TotpGenerator.extractFromExtraJson(extra) else { return nil }
        return TotpGenerator.generate(config: cfg)
    }

    func saveEntry(_ input: EntryWriteInput) throws {
        guard let database = db else { throw VaultDatabaseError.databaseLocked }
        let nowMs = Int64(Date().timeIntervalSince1970 * 1000)

        if let editId = input.id {
            // Read existing password & extra_json
            var existingPwd = ""
            var existingExtra = "{}"
            var readStmt: OpaquePointer?
            if sqlite3_prepare_v2(database, "SELECT password, extra_json FROM entries WHERE id = ?;", -1, &readStmt, nil) == SQLITE_OK {
                sqlite3_bind_int64(readStmt, 1, editId)
                if sqlite3_step(readStmt) == SQLITE_ROW {
                    existingPwd = columnText(readStmt, 0)
                    existingExtra = columnText(readStmt, 1)
                }
                sqlite3_finalize(readStmt)
            }

            let finalPassword = input.password ?? existingPwd
            let finalExtra: String
            if let rawTotp = input.totpInput {
                let trimmed = rawTotp.trimmingCharacters(in: .whitespacesAndNewlines)
                if trimmed.isEmpty {
                    finalExtra = TotpGenerator.mergeIntoExtraJson(existingJson: existingExtra, config: nil)
                } else {
                    guard let parsed = TotpGenerator.parseInput(trimmed) else {
                        throw VaultDatabaseError.sqlError("Invalid MFA / TOTP secret or otpauth:// URI")
                    }
                    finalExtra = TotpGenerator.mergeIntoExtraJson(existingJson: existingExtra, config: parsed)
                }
            } else {
                finalExtra = existingExtra
            }

            let sql = """
            UPDATE entries
            SET group_id = ?, title = ?, url = ?, host = ?, port = ?,
                username = ?, password = ?, notes = ?, extra_json = ?, updated_at = ?
            WHERE id = ?;
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(database, sql, -1, &stmt, nil) == SQLITE_OK else {
                throw VaultDatabaseError.sqlError("Failed to prepare update")
            }
            defer { sqlite3_finalize(stmt) }
            sqlite3_bind_int64(stmt, 1, input.groupId)
            bindText(stmt, 2, input.title)
            bindText(stmt, 3, input.url)
            bindText(stmt, 4, input.host)
            if let port = input.port { sqlite3_bind_int(stmt, 5, Int32(port)) } else { sqlite3_bind_null(stmt, 5) }
            bindText(stmt, 6, input.username)
            bindText(stmt, 7, finalPassword)
            bindText(stmt, 8, input.notes)
            bindText(stmt, 9, finalExtra)
            sqlite3_bind_int64(stmt, 10, nowMs)
            sqlite3_bind_int64(stmt, 11, editId)
            guard sqlite3_step(stmt) == SQLITE_DONE else {
                throw VaultDatabaseError.sqlError("Failed to update entry")
            }
        } else {
            var extraJson = "{}"
            if let rawTotp = input.totpInput?.trimmingCharacters(in: .whitespacesAndNewlines), !rawTotp.isEmpty {
                guard let parsed = TotpGenerator.parseInput(rawTotp) else {
                    throw VaultDatabaseError.sqlError("Invalid MFA / TOTP secret or otpauth:// URI")
                }
                extraJson = TotpGenerator.mergeIntoExtraJson(existingJson: "{}", config: parsed)
            }

            let sql = """
            INSERT INTO entries (group_id, title, url, host, port, username, password, notes, extra_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(database, sql, -1, &stmt, nil) == SQLITE_OK else {
                throw VaultDatabaseError.sqlError("Failed to prepare insert")
            }
            defer { sqlite3_finalize(stmt) }
            sqlite3_bind_int64(stmt, 1, input.groupId)
            bindText(stmt, 2, input.title)
            bindText(stmt, 3, input.url)
            bindText(stmt, 4, input.host)
            if let port = input.port { sqlite3_bind_int(stmt, 5, Int32(port)) } else { sqlite3_bind_null(stmt, 5) }
            bindText(stmt, 6, input.username)
            bindText(stmt, 7, input.password ?? "")
            bindText(stmt, 8, input.notes)
            bindText(stmt, 9, extraJson)
            sqlite3_bind_int64(stmt, 10, nowMs)
            sqlite3_bind_int64(stmt, 11, nowMs)
            guard sqlite3_step(stmt) == SQLITE_DONE else {
                throw VaultDatabaseError.sqlError("Failed to insert entry")
            }
        }
    }

    func deleteEntry(entryId: Int64) {
        guard let database = db else { return }
        var stmt: OpaquePointer?
        if sqlite3_prepare_v2(database, "DELETE FROM entries WHERE id = ?;", -1, &stmt, nil) == SQLITE_OK {
            sqlite3_bind_int64(stmt, 1, entryId)
            sqlite3_step(stmt)
            sqlite3_finalize(stmt)
        }
    }

    // MARK: - Private SQL Helpers

    private func applyKey(_ database: OpaquePointer, masterPassword: String) throws {
        let rc = masterPassword.withCString { cStr in
            sqlite3_key(database, cStr, Int32(strlen(cStr)))
        }
        guard rc == SQLITE_OK else {
            throw VaultDatabaseError.invalidPasswordOrFile
        }
    }

    private func configureSingleFilePragmas(_ database: OpaquePointer) throws {
        try exec(database, "PRAGMA journal_mode = DELETE;")
        try exec(database, "PRAGMA foreign_keys = ON;")
    }

    private func initSchema(_ database: OpaquePointer) throws {
        try exec(database, """
        CREATE TABLE IF NOT EXISTS meta (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
        """)
        try exec(database, """
        CREATE TABLE IF NOT EXISTS groups (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('web', 'mysql', 'ssh', 'redis', 'other')),
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL
        );
        """)
        try exec(database, """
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
        """)
        try exec(database, "CREATE INDEX IF NOT EXISTS idx_entries_group_id ON entries(group_id);")
        try exec(database, "CREATE INDEX IF NOT EXISTS idx_entries_updated_at ON entries(updated_at DESC);")
        try exec(database, "INSERT OR IGNORE INTO meta (key, value) VALUES ('app_name', 'EasyPassword');")
        try exec(database, "INSERT OR IGNORE INTO meta (key, value) VALUES ('schema_version', '\(Self.schemaVersion)');")
        try exec(database, "INSERT OR IGNORE INTO meta (key, value) VALUES ('cipher_standard', 'sqlcipher-4-default');")
    }

    private func seedDefaultGroups(_ database: OpaquePointer) throws {
        let nowMs = Int64(Date().timeIntervalSince1970 * 1000)
        let defaults: [(String, String, Int32)] = [
            ("网站", "web", 1),
            ("MySQL", "mysql", 2),
            ("SSH", "ssh", 3),
            ("Redis", "redis", 4),
            ("其他", "other", 5)
        ]
        try exec(database, "BEGIN TRANSACTION;")
        do {
            for (name, type, order) in defaults {
                var stmt: OpaquePointer?
                guard sqlite3_prepare_v2(
                    database,
                    "INSERT INTO groups (name, type, sort_order, created_at) VALUES (?, ?, ?, ?);",
                    -1,
                    &stmt,
                    nil
                ) == SQLITE_OK else {
                    throw VaultDatabaseError.sqlError("Failed to seed groups")
                }
                bindText(stmt, 1, name)
                bindText(stmt, 2, type)
                sqlite3_bind_int(stmt, 3, order)
                sqlite3_bind_int64(stmt, 4, nowMs)
                sqlite3_step(stmt)
                sqlite3_finalize(stmt)
            }
            try exec(database, "COMMIT;")
        } catch {
            try? exec(database, "ROLLBACK;")
            throw error
        }
    }

    private func ensureDefaultGroupsIfEmpty(_ database: OpaquePointer) throws {
        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(database, "SELECT count(*) FROM groups;", -1, &stmt, nil) == SQLITE_OK else { return }
        defer { sqlite3_finalize(stmt) }
        if sqlite3_step(stmt) == SQLITE_ROW && sqlite3_column_int(stmt, 0) == 0 {
            try seedDefaultGroups(database)
        }
    }

    private func exec(_ database: OpaquePointer, _ sql: String) throws {
        var errMsg: UnsafeMutablePointer<CChar>?
        if sqlite3_exec(database, sql, nil, nil, &errMsg) != SQLITE_OK {
            let msg = errMsg.map { String(cString: $0) } ?? "SQLite error"
            sqlite3_free(errMsg)
            throw VaultDatabaseError.sqlError(msg)
        }
    }

    private func bindText(_ stmt: OpaquePointer?, _ idx: Int32, _ text: String) {
        sqlite3_bind_text(stmt, idx, text, -1, Self.sqliteTransient)
    }

    private func columnText(_ stmt: OpaquePointer?, _ idx: Int32) -> String {
        guard let cStr = sqlite3_column_text(stmt, idx) else { return "" }
        return String(cString: cStr)
    }
}
