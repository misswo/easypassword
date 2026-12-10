package com.easypassword.vault.data

enum class GroupType(val dbValue: String, val defaultTitle: String) {
    WEB("web", "网站"),
    MYSQL("mysql", "MySQL"),
    SSH("ssh", "SSH"),
    REDIS("redis", "Redis"),
    OTHER("other", "其他");

    companion object {
        fun fromDb(raw: String): GroupType =
            entries.firstOrNull { it.dbValue.equals(raw, ignoreCase = true) } ?: OTHER
    }
}

enum class VaultThemeId(val key: String, val label: String) {
    CYBER("cyber", "赛博极光"),
    PORCELAIN("porcelain", "极简瓷白"),
    OBSIDIAN("obsidian", "暗夜极简"),
    EMERALD("emerald", "深邃金库");

    companion object {
        fun fromKey(raw: String?): VaultThemeId =
            entries.firstOrNull { it.key == raw } ?: CYBER
    }
}

data class GroupRecord(
    val id: Long,
    val name: String,
    val type: GroupType,
    val sortOrder: Int,
    val entryCount: Int,
    val createdAt: Long
)

/**
 * List/detail view model — intentionally omits plaintext `password`.
 */
data class EntrySummary(
    val id: Long,
    val groupId: Long,
    val groupName: String,
    val groupType: GroupType,
    val title: String,
    val url: String,
    val host: String,
    val port: Int?,
    val username: String,
    val hasPassword: Boolean,
    val hasTotp: Boolean,
    val notes: String,
    val extraJson: String,
    val createdAt: Long,
    val updatedAt: Long
)

data class EntryWriteInput(
    val id: Long? = null,
    val groupId: Long,
    val title: String,
    val url: String = "",
    val host: String = "",
    val port: Int? = null,
    val username: String = "",
    /** null when editing means keep existing password unchanged */
    val password: String? = null,
    val totpInput: String? = null,
    val removeTotp: Boolean = false,
    val notes: String = "",
    val extraJson: String = "{}"
)
