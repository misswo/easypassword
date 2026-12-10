package com.easypassword.vault.data

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import com.easypassword.vault.security.TotpGenerator
import com.easypassword.vault.security.TotpLiveCode
import net.zetetic.database.sqlcipher.SQLiteDatabase
import java.io.File

/**
 * SQLCipher 4 Vault Engine — 100% schema & cipher compatible with Windows EasyPassword (vault.db).
 * Uses SQLCipher 4 default parameters and single-file DELETE journal mode for lossless manual cloud transfer.
 */
class VaultDatabaseManager(private val context: Context) {

    companion object {
        private const val VAULT_FILE_NAME = "vault.db"
        private const val SCHEMA_VERSION = "1"

        init {
            System.loadLibrary("sqlcipher")
        }
    }

    private var db: SQLiteDatabase? = null

    val vaultFile: File
        get() = File(context.filesDir, VAULT_FILE_NAME)

    fun isVaultInitialized(): Boolean = vaultFile.exists() && vaultFile.length() > 0

    fun isUnlocked(): Boolean = db?.isOpen == true

    /**
     * Create a brand new encrypted SQLCipher 4 vault on Android.
     */
    fun createVault(masterPassword: String) {
        require(masterPassword.length >= 6) { "为了安全，主密码请至少设置 6 位字符" }
        close()
        if (vaultFile.exists()) {
            vaultFile.delete()
        }
        val database = SQLiteDatabase.openOrCreateDatabase(
            vaultFile.absolutePath,
            masterPassword,
            null,
            null
        )
        try {
            configureSingleFilePragmas(database)
            initSchema(database)
            seedDefaultGroups(database)
            db = database
        } catch (e: Exception) {
            runCatching { database.close() }
            runCatching { vaultFile.delete() }
            throw e
        }
    }

    /**
     * Open and verify an existing SQLCipher 4 vault (works directly with Windows vault.db).
     */
    fun openVault(masterPassword: String) {
        require(masterPassword.isNotEmpty()) { "请输入主密码" }
        require(isVaultInitialized()) { "尚未导入或创建金库文件" }
        close()

        val database = try {
            SQLiteDatabase.openDatabase(
                vaultFile.absolutePath,
                masterPassword,
                null,
                SQLiteDatabase.OPEN_READWRITE,
                null
            )
        } catch (e: Exception) {
            throw IllegalArgumentException("主密码错误，或该文件不是有效的 SQLCipher 4 金库")
        }

        try {
            // Verify HMAC / page 1 decryption
            database.rawQuery("SELECT count(*) FROM sqlite_master", null).use { c ->
                c.moveToFirst()
            }
            configureSingleFilePragmas(database)
            initSchema(database)
            ensureDefaultGroupsIfEmpty(database)
            db = database
        } catch (e: Exception) {
            runCatching { database.close() }
            throw IllegalArgumentException("主密码错误，或该文件不是有效的 SQLCipher 4 金库")
        }
    }

    fun close() {
        db?.let {
            runCatching { it.close() }
        }
        db = null
    }

    /**
     * Import a .db file selected via Android Storage Access Framework (e.g. downloaded from cloud drive).
     */
    fun importVaultFile(uri: Uri) {
        close()
        val tempFile = File(context.cacheDir, "vault_import_tmp.db")
        context.contentResolver.openInputStream(uri)?.use { input ->
            tempFile.outputStream().use { output ->
                input.copyTo(output)
            }
        } ?: throw IllegalStateException("无法读取所选文件")

        if (tempFile.length() == 0L) {
            tempFile.delete()
            throw IllegalArgumentException("所选文件为空")
        }
        if (vaultFile.exists()) vaultFile.delete()
        if (!tempFile.renameTo(vaultFile)) {
            tempFile.copyTo(vaultFile, overwrite = true)
            tempFile.delete()
        }
    }

    /**
     * Export the current encrypted vault.db to a user-chosen SAF destination (to copy back to Windows).
     */
    fun exportVaultFile(uri: Uri) {
        require(isVaultInitialized()) { "当前没有可导出的金库文件" }
        // Flush and close/re-check clean single file
        context.contentResolver.openOutputStream(uri)?.use { output ->
            vaultFile.inputStream().use { input ->
                input.copyTo(output)
            }
        } ?: throw IllegalStateException("无法写入目标文件")
    }

    private fun configureSingleFilePragmas(database: SQLiteDatabase) {
        database.rawExecSQL("PRAGMA journal_mode = DELETE;")
        database.rawExecSQL("PRAGMA foreign_keys = ON;")
    }

    private fun initSchema(database: SQLiteDatabase) {
        database.execSQL(
            """
            CREATE TABLE IF NOT EXISTS meta (
              key TEXT PRIMARY KEY,
              value TEXT NOT NULL
            )
            """.trimIndent()
        )
        database.execSQL(
            """
            CREATE TABLE IF NOT EXISTS groups (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              name TEXT NOT NULL,
              type TEXT NOT NULL CHECK (type IN ('web', 'mysql', 'ssh', 'redis', 'other')),
              sort_order INTEGER NOT NULL DEFAULT 0,
              created_at INTEGER NOT NULL
            )
            """.trimIndent()
        )
        database.execSQL(
            """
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
            )
            """.trimIndent()
        )
        database.execSQL("CREATE INDEX IF NOT EXISTS idx_entries_group_id ON entries(group_id)")
        database.execSQL("CREATE INDEX IF NOT EXISTS idx_entries_updated_at ON entries(updated_at DESC)")

        database.execSQL(
            "INSERT OR IGNORE INTO meta (key, value) VALUES ('app_name', 'EasyPassword')"
        )
        database.execSQL(
            "INSERT OR IGNORE INTO meta (key, value) VALUES ('schema_version', '$SCHEMA_VERSION')"
        )
        database.execSQL(
            "INSERT OR IGNORE INTO meta (key, value) VALUES ('cipher_standard', 'sqlcipher-4-default')"
        )
    }

    private fun seedDefaultGroups(database: SQLiteDatabase) {
        val now = System.currentTimeMillis()
        val defaults = listOf(
            Triple("网站", "web", 1),
            Triple("MySQL", "mysql", 2),
            Triple("SSH", "ssh", 3),
            Triple("Redis", "redis", 4),
            Triple("其他", "other", 5)
        )
        database.beginTransaction()
        try {
            defaults.forEach { (name, type, order) ->
                val cv = ContentValues().apply {
                    put("name", name)
                    put("type", type)
                    put("sort_order", order)
                    put("created_at", now)
                }
                database.insert("groups", null, cv)
            }
            database.setTransactionSuccessful()
        } finally {
            database.endTransaction()
        }
    }

    private fun ensureDefaultGroupsIfEmpty(database: SQLiteDatabase) {
        database.rawQuery("SELECT count(*) FROM groups", null).use { c ->
            if (c.moveToFirst() && c.getInt(0) == 0) {
                seedDefaultGroups(database)
            }
        }
    }

    private fun requireDb(): SQLiteDatabase =
        db?.takeIf { it.isOpen } ?: throw IllegalStateException("金库未解锁")

    // -------------------- Groups --------------------

    fun listGroups(): List<GroupRecord> {
        val database = requireDb()
        val result = mutableListOf<GroupRecord>()
        val sql = """
            SELECT g.id, g.name, g.type, g.sort_order, g.created_at, COUNT(e.id) AS entry_count
            FROM groups g
            LEFT JOIN entries e ON e.group_id = g.id
            GROUP BY g.id
            ORDER BY g.sort_order ASC, g.id ASC
        """.trimIndent()
        database.rawQuery(sql, null).use { c ->
            while (c.moveToNext()) {
                result += GroupRecord(
                    id = c.getLong(0),
                    name = c.getString(1),
                    type = GroupType.fromDb(c.getString(2)),
                    sortOrder = c.getInt(3),
                    createdAt = c.getLong(4),
                    entryCount = c.getInt(5)
                )
            }
        }
        return result
    }

    // -------------------- Entries --------------------

    private fun escapeLike(raw: String): String =
        raw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")

    fun searchEntries(groupId: Long?, query: String): List<EntrySummary> {
        val database = requireDb()
        val conditions = mutableListOf<String>()
        val args = mutableListOf<String>()

        if (groupId != null) {
            conditions += "e.group_id = ?"
            args += groupId.toString()
        }
        val trimmed = query.trim()
        if (trimmed.isNotEmpty()) {
            val pattern = "%${escapeLike(trimmed)}%"
            conditions += """
                (
                  LOWER(e.title) LIKE LOWER(?) ESCAPE '\'
                  OR LOWER(e.url) LIKE LOWER(?) ESCAPE '\'
                  OR LOWER(e.host) LIKE LOWER(?) ESCAPE '\'
                  OR LOWER(e.username) LIKE LOWER(?) ESCAPE '\'
                  OR LOWER(e.notes) LIKE LOWER(?) ESCAPE '\'
                )
            """.trimIndent()
            repeat(5) { args += pattern }
        }

        val where = if (conditions.isNotEmpty()) "WHERE ${conditions.joinToString(" AND ")}" else ""
        val sql = """
            SELECT
              e.id, e.group_id, g.name, g.type,
              e.title, e.url, e.host, e.port, e.username,
              CASE WHEN LENGTH(e.password) > 0 THEN 1 ELSE 0 END AS has_password,
              e.notes, e.extra_json, e.created_at, e.updated_at
            FROM entries e
            INNER JOIN groups g ON g.id = e.group_id
            $where
            ORDER BY e.updated_at DESC, e.id DESC
        """.trimIndent()

        val result = mutableListOf<EntrySummary>()
        database.rawQuery(sql, args.toTypedArray()).use { c ->
            while (c.moveToNext()) {
                val rawExtra = c.getString(11)
                result += EntrySummary(
                    id = c.getLong(0),
                    groupId = c.getLong(1),
                    groupName = c.getString(2),
                    groupType = GroupType.fromDb(c.getString(3)),
                    title = c.getString(4),
                    url = c.getString(5),
                    host = c.getString(6),
                    port = if (c.isNull(7)) null else c.getInt(7),
                    username = c.getString(8),
                    hasPassword = c.getInt(9) == 1,
                    hasTotp = TotpGenerator.extractFromExtraJson(rawExtra) != null,
                    notes = c.getString(10),
                    extraJson = "{}",
                    createdAt = c.getLong(12),
                    updatedAt = c.getLong(13)
                )
            }
        }
        return result
    }

    fun saveEntry(input: EntryWriteInput): Long {
        val database = requireDb()
        val title = input.title.trim()
        require(title.isNotEmpty()) { "名称不能为空" }
        val now = System.currentTimeMillis()

        val existingExtra = if (input.id != null) {
            database.rawQuery("SELECT extra_json FROM entries WHERE id = ?", arrayOf(input.id.toString()))
                .use { c -> if (c.moveToFirst()) c.getString(0) else "{}" }
        } else {
            input.extraJson
        }
        val mergedExtra = TotpGenerator.mergeIntoExtraJson(existingExtra, input.totpInput, input.removeTotp)

        val cv = ContentValues().apply {
            put("group_id", input.groupId)
            put("title", title)
            put("url", input.url.trim())
            put("host", input.host.trim())
            if (input.port != null) put("port", input.port) else putNull("port")
            put("username", input.username.trim())
            if (input.password != null) put("password", input.password)
            put("notes", input.notes)
            put("extra_json", mergedExtra)
            put("updated_at", now)
        }

        return if (input.id == null) {
            cv.put("created_at", now)
            if (input.password == null) cv.put("password", "")
            database.insert("entries", null, cv)
        } else {
            database.update("entries", cv, "id = ?", arrayOf(input.id.toString()))
            input.id
        }
    }

    fun deleteEntry(id: Long) {
        requireDb().delete("entries", "id = ?", arrayOf(id.toString()))
    }

    /**
     * Narrow single-entry secret lookup — called only on explicit copy or 8s reveal.
     */
    fun getEntrySecret(id: Long): Pair<String, String>? {
        val database = requireDb()
        database.rawQuery("SELECT title, password FROM entries WHERE id = ?", arrayOf(id.toString()))
            .use { c ->
                return if (c.moveToFirst()) c.getString(0) to c.getString(1) else null
            }
    }

    fun getEntryTotpCode(id: Long): TotpLiveCode? {
        val database = requireDb()
        database.rawQuery("SELECT extra_json FROM entries WHERE id = ?", arrayOf(id.toString()))
            .use { c ->
                if (!c.moveToFirst()) return null
                val cfg = TotpGenerator.extractFromExtraJson(c.getString(0)) ?: return null
                return TotpGenerator.generate(cfg)
            }
    }
}
