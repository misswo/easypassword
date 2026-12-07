package com.easypassword.vault.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.easypassword.vault.data.*
import com.easypassword.vault.ui.theme.LocalVaultPalette
import kotlinx.coroutines.delay

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VaultHomeScreen(
    groups: List<GroupRecord>,
    entries: List<EntrySummary>,
    selectedGroupId: Long?,
    searchQuery: String,
    currentTheme: VaultThemeId,
    screenProtection: Boolean,
    biometricTtlMinutes: Int,
    clipboardCountdownSeconds: Int,
    clipboardLabel: String,
    snackbarMessage: String?,
    onSelectGroup: (Long?) -> Unit,
    onSearchChange: (String) -> Unit,
    onCopyPassword: (EntrySummary) -> Unit,
    onCopyPlain: (label: String, text: String) -> Unit,
    onClearClipboardNow: () -> Unit,
    onRevealPassword: (Long) -> String?,
    onSaveEntry: (EntryWriteInput) -> Unit,
    onDeleteEntry: (EntrySummary) -> Unit,
    onChangeTheme: (VaultThemeId) -> Unit,
    onToggleScreenProtection: (Boolean) -> Unit,
    onChangeBiometricTtl: (Int) -> Unit,
    onClearBiometricCache: () -> Unit,
    onImportDb: () -> Unit,
    onExportDb: () -> Unit,
    onLock: () -> Unit
) {
    val palette = LocalVaultPalette.current
    var selectedEntry by remember { mutableStateOf<EntrySummary?>(null) }
    var editingEntry by remember { mutableStateOf<EntrySummary?>(null) }
    var showEditorDialog by remember { mutableStateOf(false) }
    var showSettingsDialog by remember { mutableStateOf(false) }

    val totalCount = groups.sumOf { it.entryCount }

    Scaffold(
        containerColor = palette.background,
        topBar = {
            Surface(
                color = palette.surface,
                shadowElevation = if (palette.isDark) 0.dp else 2.dp
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .statusBarsPadding()
                        .padding(horizontal = 16.dp, vertical = 10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Surface(
                                shape = RoundedCornerShape(10.dp),
                                color = palette.accentSoft,
                                modifier = Modifier.size(32.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        Icons.Outlined.Lock,
                                        contentDescription = null,
                                        tint = palette.accent,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                            }
                            Spacer(Modifier.width(10.dp))
                            Column {
                                Text(
                                    text = "EasyPassword",
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    color = palette.textPrimary
                                )
                                Text(
                                    text = "离线 SQLCipher 4 · $totalCount 条凭据",
                                    fontSize = 11.sp,
                                    color = palette.textMuted
                                )
                            }
                        }

                        Row {
                            IconButton(onClick = { showSettingsDialog = true }) {
                                Icon(
                                    Icons.Outlined.Settings,
                                    contentDescription = "设置",
                                    tint = palette.textSecondary
                                )
                            }
                            IconButton(onClick = onLock) {
                                Icon(
                                    Icons.Outlined.Lock,
                                    contentDescription = "立即锁定",
                                    tint = palette.textSecondary
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))

                    // Global Search Bar
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = onSearchChange,
                        placeholder = {
                            Text("搜索名称、网址、主机、账号、备注...", fontSize = 13.sp)
                        },
                        leadingIcon = {
                            Icon(Icons.Outlined.Search, contentDescription = null, modifier = Modifier.size(18.dp))
                        },
                        trailingIcon = {
                            if (searchQuery.isNotEmpty()) {
                                IconButton(onClick = { onSearchChange("") }) {
                                    Icon(Icons.Outlined.Close, contentDescription = "清空", modifier = Modifier.size(16.dp))
                                }
                            }
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    Spacer(Modifier.height(10.dp))

                    // Category Tabs
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        CategoryPill(
                            label = "全部 ($totalCount)",
                            selected = selectedGroupId == null,
                            onClick = { onSelectGroup(null) }
                        )
                        groups.forEach { g ->
                            CategoryPill(
                                label = "${g.name} (${g.entryCount})",
                                selected = selectedGroupId == g.id,
                                onClick = { onSelectGroup(g.id) }
                            )
                        }
                    }
                }
            }
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = {
                    editingEntry = null
                    showEditorDialog = true
                },
                containerColor = palette.accent,
                contentColor = palette.onAccent,
                shape = RoundedCornerShape(16.dp)
            ) {
                Icon(Icons.Outlined.Add, contentDescription = "新建凭据")
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            if (entries.isEmpty()) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = if (searchQuery.isNotBlank()) "未找到匹配条目" else "暂无凭据条目",
                            color = palette.textSecondary,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Medium
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "点右下角 + 新建，或在设置里导入 Windows 的 vault.db",
                            color = palette.textMuted,
                            fontSize = 12.sp
                        )
                    }
                }
            } else {
                LazyColumn(
                    contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 96.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    items(entries, key = { it.id }) { entry ->
                        EntryCard(
                            entry = entry,
                            onClick = { selectedEntry = entry },
                            onQuickCopy = { onCopyPassword(entry) }
                        )
                    }
                }
            }

            // Floating 30s Clipboard Countdown Pill
            Column(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(horizontal = 16.dp, vertical = 14.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (!snackbarMessage.isNullOrBlank()) {
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = palette.textPrimary,
                        shadowElevation = 6.dp
                    ) {
                        Text(
                            text = snackbarMessage,
                            color = palette.surface,
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                        )
                    }
                }

                if (clipboardCountdownSeconds > 0) {
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = palette.textPrimary,
                        shadowElevation = 8.dp
                    ) {
                        Row(
                            modifier = Modifier.padding(start = 16.dp, end = 10.dp, top = 8.dp, bottom = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(
                                text = "已复制「$clipboardLabel」密码 · ${clipboardCountdownSeconds}s 后清空",
                                color = palette.surface,
                                fontSize = 12.sp
                            )
                            TextButton(
                                onClick = onClearClipboardNow,
                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                            ) {
                                Text("立即清除", color = palette.accent, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }
            }
        }
    }

    // Detail Bottom Sheet
    selectedEntry?.let { entry ->
        EntryDetailSheet(
            entry = entry,
            onDismiss = { selectedEntry = null },
            onCopyPassword = { onCopyPassword(entry) },
            onCopyPlain = onCopyPlain,
            onRevealPassword = { onRevealPassword(entry.id) },
            onEdit = {
                selectedEntry = null
                editingEntry = entry
                showEditorDialog = true
            },
            onDelete = {
                selectedEntry = null
                onDeleteEntry(entry)
            }
        )
    }

    // Create / Edit Dialog
    if (showEditorDialog && groups.isNotEmpty()) {
        EntryEditorDialog(
            groups = groups,
            defaultGroupId = selectedGroupId ?: groups.first().id,
            editing = editingEntry,
            onDismiss = { showEditorDialog = false },
            onSave = { input ->
                onSaveEntry(input)
                showEditorDialog = false
            }
        )
    }

    // Settings & DB Exchange Dialog
    if (showSettingsDialog) {
        SettingsDialog(
            currentTheme = currentTheme,
            screenProtection = screenProtection,
            biometricTtlMinutes = biometricTtlMinutes,
            onDismiss = { showSettingsDialog = false },
            onChangeTheme = onChangeTheme,
            onToggleScreenProtection = onToggleScreenProtection,
            onChangeBiometricTtl = onChangeBiometricTtl,
            onClearBiometricCache = onClearBiometricCache,
            onImportDb = {
                showSettingsDialog = false
                onImportDb()
            },
            onExportDb = {
                showSettingsDialog = false
                onExportDb()
            }
        )
    }
}

@Composable
private fun CategoryPill(label: String, selected: Boolean, onClick: () -> Unit) {
    val palette = LocalVaultPalette.current
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(999.dp),
        color = if (selected) palette.accentSoft else palette.fieldBg,
        border = BorderStroke(1.dp, if (selected) palette.accent else palette.border)
    ) {
        Text(
            text = label,
            fontSize = 12.sp,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
            color = if (selected) palette.accent else palette.textSecondary,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
        )
    }
}

@Composable
private fun EntryCard(
    entry: EntrySummary,
    onClick: () -> Unit,
    onQuickCopy: () -> Unit
) {
    val palette = LocalVaultPalette.current
    val subtitle = when {
        entry.url.isNotBlank() -> entry.url.removePrefix("https://").removePrefix("http://")
        entry.host.isNotBlank() -> if (entry.port != null) "${entry.host}:${entry.port}" else entry.host
        else -> entry.username.ifBlank { "无附加信息" }
    }

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        color = palette.card,
        border = BorderStroke(1.dp, palette.border),
        shadowElevation = if (palette.isDark) 0.dp else 1.dp
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Surface(
                        shape = RoundedCornerShape(6.dp),
                        color = palette.accentSoft
                    ) {
                        Text(
                            text = entry.groupName,
                            color = palette.accent,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }
                    Text(
                        text = entry.title,
                        color = palette.textPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    text = subtitle,
                    color = palette.textMuted,
                    fontSize = 12.sp,
                    fontFamily = FontFamily.Monospace,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            if (entry.hasPassword) {
                Spacer(Modifier.width(10.dp))
                FilledTonalButton(
                    onClick = onQuickCopy,
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    colors = ButtonDefaults.filledTonalButtonColors(
                        containerColor = palette.accentSoft,
                        contentColor = palette.accent
                    )
                ) {
                    Icon(Icons.Outlined.ContentCopy, contentDescription = null, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("密码", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun EntryDetailSheet(
    entry: EntrySummary,
    onDismiss: () -> Unit,
    onCopyPassword: () -> Unit,
    onCopyPlain: (label: String, text: String) -> Unit,
    onRevealPassword: () -> String?,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    val palette = LocalVaultPalette.current
    var revealed by remember(entry.id) { mutableStateOf<String?>(null) }
    var revealSeconds by remember(entry.id) { mutableIntStateOf(0) }
    var confirmDelete by remember(entry.id) { mutableStateOf(false) }

    LaunchedEffect(revealSeconds) {
        if (revealSeconds > 0) {
            delay(1000L)
            revealSeconds -= 1
            if (revealSeconds == 0) revealed = null
        }
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = palette.surface
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(entry.groupName, fontSize = 11.sp, color = palette.accent, fontWeight = FontWeight.SemiBold)
                    Text(entry.title, fontSize = 18.sp, color = palette.textPrimary, fontWeight = FontWeight.Bold)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(onClick = onEdit, shape = RoundedCornerShape(10.dp)) {
                        Text("编辑", fontSize = 12.sp)
                    }
                    if (confirmDelete) {
                        Button(
                            onClick = onDelete,
                            colors = ButtonDefaults.buttonColors(containerColor = palette.danger),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text("确认删除", fontSize = 12.sp)
                        }
                    } else {
                        IconButton(onClick = { confirmDelete = true }) {
                            Icon(Icons.Outlined.Delete, contentDescription = "删除", tint = palette.textMuted)
                        }
                    }
                }
            }

            if (entry.url.isNotBlank()) {
                DetailFieldCard("网站地址", entry.url, onCopy = { onCopyPlain("网址", entry.url) })
            }
            if (entry.host.isNotBlank()) {
                val hostPort = if (entry.port != null) "${entry.host}:${entry.port}" else entry.host
                DetailFieldCard("主机 : 端口", hostPort, onCopy = { onCopyPlain("主机地址", hostPort) })
            }
            if (entry.username.isNotBlank()) {
                DetailFieldCard("用户名", entry.username, onCopy = { onCopyPlain("用户名", entry.username) })
            }

            // Password field
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = palette.fieldBg,
                border = BorderStroke(1.dp, palette.border),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("密码", fontSize = 11.sp, color = palette.textMuted)
                        if (revealSeconds > 0) {
                            Text("${revealSeconds}s 后自动隐藏", fontSize = 11.sp, color = palette.accent)
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = when {
                            !entry.hasPassword -> "（未设置密码）"
                            revealed != null -> revealed!!
                            else -> "••••••••••••••••"
                        },
                        fontSize = 15.sp,
                        fontFamily = FontFamily.Monospace,
                        color = palette.textPrimary
                    )
                    if (entry.hasPassword) {
                        Spacer(Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(
                                onClick = {
                                    if (revealed != null) {
                                        revealed = null
                                        revealSeconds = 0
                                    } else {
                                        revealed = onRevealPassword()
                                        if (revealed != null) revealSeconds = 8
                                    }
                                },
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(if (revealed != null) "隐藏" else "临时查看", fontSize = 12.sp)
                            }
                            Button(
                                onClick = onCopyPassword,
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = palette.accent,
                                    contentColor = palette.onAccent
                                ),
                                modifier = Modifier.weight(1f)
                            ) {
                                Text("复制密码", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }
            }

            if (entry.notes.isNotBlank()) {
                DetailFieldCard("备注 / SSH 隧道", entry.notes, onCopy = null)
            }
        }
    }
}

@Composable
private fun DetailFieldCard(label: String, value: String, onCopy: (() -> Unit)?) {
    val palette = LocalVaultPalette.current
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = palette.fieldBg,
        border = BorderStroke(1.dp, palette.border),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(label, fontSize = 11.sp, color = palette.textMuted)
                Spacer(Modifier.height(4.dp))
                Text(value, fontSize = 13.sp, fontFamily = FontFamily.Monospace, color = palette.textPrimary)
            }
            if (onCopy != null) {
                TextButton(onClick = onCopy) {
                    Text("复制", color = palette.accent, fontSize = 12.sp)
                }
            }
        }
    }
}

@Composable
private fun EntryEditorDialog(
    groups: List<GroupRecord>,
    defaultGroupId: Long,
    editing: EntrySummary?,
    onDismiss: () -> Unit,
    onSave: (EntryWriteInput) -> Unit
) {
    var groupId by remember { mutableLongStateOf(editing?.groupId ?: defaultGroupId) }
    var title by remember { mutableStateOf(editing?.title ?: "") }
    var url by remember { mutableStateOf(editing?.url ?: "") }
    var host by remember { mutableStateOf(editing?.host ?: "") }
    var port by remember { mutableStateOf(editing?.port?.toString() ?: "") }
    var username by remember { mutableStateOf(editing?.username ?: "") }
    var password by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf(editing?.notes ?: "") }

    val selectedGroup = groups.firstOrNull { it.id == groupId } ?: groups.first()

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (editing == null) "新建凭据" else "编辑凭据", fontSize = 16.sp, fontWeight = FontWeight.SemiBold) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    groups.forEach { g ->
                        CategoryPill(
                            label = g.name,
                            selected = g.id == groupId,
                            onClick = { groupId = g.id }
                        )
                    }
                }
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("名称 *") }, singleLine = true)
                if (selectedGroup.type == GroupType.WEB) {
                    OutlinedTextField(value = url, onValueChange = { url = it }, label = { Text("网站 URL") }, singleLine = true)
                } else if (selectedGroup.type != GroupType.OTHER) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = host, onValueChange = { host = it }, label = { Text("主机 Host") }, singleLine = true, modifier = Modifier.weight(2f))
                        OutlinedTextField(value = port, onValueChange = { port = it }, label = { Text("端口") }, singleLine = true, modifier = Modifier.weight(1f))
                    }
                }
                OutlinedTextField(value = username, onValueChange = { username = it }, label = { Text("用户名") }, singleLine = true)
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text(if (editing == null) "密码" else "新密码（留空保持不变）") },
                    singleLine = true
                )
                OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text("备注 / SSH 隧道说明") }, minLines = 2)
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (title.isNotBlank()) {
                        onSave(
                            EntryWriteInput(
                                id = editing?.id,
                                groupId = groupId,
                                title = title.trim(),
                                url = url.trim(),
                                host = host.trim(),
                                port = port.trim().toIntOrNull(),
                                username = username.trim(),
                                password = if (editing != null && password.isEmpty()) null else password,
                                notes = notes
                            )
                        )
                    }
                }
            ) {
                Text("保存")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("取消") }
        }
    )
}

@Composable
private fun SettingsDialog(
    currentTheme: VaultThemeId,
    screenProtection: Boolean,
    biometricTtlMinutes: Int,
    onDismiss: () -> Unit,
    onChangeTheme: (VaultThemeId) -> Unit,
    onToggleScreenProtection: (Boolean) -> Unit,
    onChangeBiometricTtl: (Int) -> Unit,
    onClearBiometricCache: () -> Unit,
    onImportDb: () -> Unit,
    onExportDb: () -> Unit
) {
    val palette = LocalVaultPalette.current
    val ttlOptions = listOf(30 to "30分", 60 to "1小时", 120 to "2小时", 240 to "4小时", 480 to "8小时")

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("安全、主题与 .db 交换", fontSize = 16.sp, fontWeight = FontWeight.SemiBold) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Text("界面主题", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = palette.textPrimary)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    VaultThemeId.entries.forEach { t ->
                        CategoryPill(label = t.label, selected = t == currentTheme, onClick = { onChangeTheme(t) })
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("防截屏保护 (FLAG_SECURE)", fontSize = 13.sp, color = palette.textPrimary)
                    Switch(checked = screenProtection, onCheckedChange = onToggleScreenProtection)
                }

                Text("指纹快捷解锁有效期（滑动续期）", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = palette.textPrimary)
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    ttlOptions.forEach { (min, label) ->
                        CategoryPill(
                            label = label,
                            selected = biometricTtlMinutes == min,
                            onClick = { onChangeBiometricTtl(min) }
                        )
                    }
                }

                OutlinedButton(
                    onClick = onClearBiometricCache,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Text("清除本机指纹缓存", color = palette.danger, fontSize = 12.sp)
                }

                HorizontalDivider(color = palette.border)
                Text("跨端单文件交换（与 Windows vault.db 互通）", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = onImportDb, modifier = Modifier.weight(1f), shape = RoundedCornerShape(10.dp)) {
                        Text("导入 .db", fontSize = 12.sp)
                    }
                    Button(onClick = onExportDb, modifier = Modifier.weight(1f), shape = RoundedCornerShape(10.dp)) {
                        Text("导出 .db", fontSize = 12.sp)
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("完成") }
        }
    )
}
