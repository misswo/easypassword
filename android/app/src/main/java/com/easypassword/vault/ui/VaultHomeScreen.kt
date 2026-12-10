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
import com.easypassword.vault.security.TotpLiveCode
import com.easypassword.vault.ui.theme.LocalVaultPalette
import kotlinx.coroutines.delay

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VaultHomeScreen(
    groups: List<GroupRecord>,
    entries: List<EntrySummary>,
    selectedGroupId: Long?,
    mfaOnly: Boolean,
    mfaCount: Int,
    searchQuery: String,
    currentTheme: VaultThemeId,
    currentLanguage: AppLanguage,
    screenProtection: Boolean,
    biometricTtlMinutes: Int,
    clipboardCountdownSeconds: Int,
    clipboardLabel: String,
    snackbarMessage: String?,
    onSelectGroup: (Long?) -> Unit,
    onSelectMfaOnly: () -> Unit,
    onSearchChange: (String) -> Unit,
    onCopyPassword: (EntrySummary) -> Unit,
    onCopyTotp: (EntrySummary) -> Unit,
    onGetTotpCode: (Long) -> TotpLiveCode?,
    onCopyPlain: (label: String, text: String) -> Unit,
    onClearClipboardNow: () -> Unit,
    onRevealPassword: (Long) -> String?,
    onSaveEntry: (EntryWriteInput) -> Unit,
    onDeleteEntry: (EntrySummary) -> Unit,
    onChangeTheme: (VaultThemeId) -> Unit,
    onChangeLanguage: (AppLanguage) -> Unit,
    onToggleScreenProtection: (Boolean) -> Unit,
    onChangeBiometricTtl: (Int) -> Unit,
    onClearBiometricCache: () -> Unit,
    onImportDb: () -> Unit,
    onExportDb: () -> Unit,
    onLock: () -> Unit
) {
    val palette = LocalVaultPalette.current
    val s = LocalAppStrings.current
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
                                    text = s.homeSubCount(totalCount),
                                    fontSize = 11.sp,
                                    color = palette.textMuted
                                )
                            }
                        }

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Surface(
                                onClick = {
                                    onChangeLanguage(
                                        if (currentLanguage == AppLanguage.ZH) AppLanguage.EN else AppLanguage.ZH
                                    )
                                },
                                shape = RoundedCornerShape(999.dp),
                                color = palette.accentSoft,
                                border = BorderStroke(1.dp, palette.accent.copy(alpha = 0.5f))
                            ) {
                                Text(
                                    text = if (currentLanguage == AppLanguage.ZH) "EN" else "中文",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = palette.accent,
                                    maxLines = 1,
                                    softWrap = false,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                            IconButton(onClick = { showSettingsDialog = true }) {
                                Icon(
                                    Icons.Outlined.Settings,
                                    contentDescription = s.settingsTitle,
                                    tint = palette.textSecondary
                                )
                            }
                            IconButton(onClick = onLock) {
                                Icon(
                                    Icons.Outlined.Lock,
                                    contentDescription = "Lock",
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
                            Text(s.searchPlaceholder, fontSize = 13.sp)
                        },
                        leadingIcon = {
                            Icon(Icons.Outlined.Search, contentDescription = null, modifier = Modifier.size(18.dp))
                        },
                        trailingIcon = {
                            if (searchQuery.isNotEmpty()) {
                                IconButton(onClick = { onSearchChange("") }) {
                                    Icon(Icons.Outlined.Close, contentDescription = null, modifier = Modifier.size(16.dp))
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
                            label = s.allTab(totalCount),
                            selected = !mfaOnly && selectedGroupId == null,
                            onClick = { onSelectGroup(null) }
                        )
                        CategoryPill(
                            label = "MFA ($mfaCount)",
                            selected = mfaOnly,
                            onClick = onSelectMfaOnly
                        )
                        groups.forEach { g ->
                            CategoryPill(
                                label = "${localizeGroupName(g.name, s.lang)} (${g.entryCount})",
                                selected = !mfaOnly && selectedGroupId == g.id,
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
                Icon(Icons.Outlined.Add, contentDescription = s.newEntryTitle)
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
                            text = if (searchQuery.isNotBlank()) s.emptySearch else s.emptyVault,
                            color = palette.textSecondary,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Medium
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = s.emptyHint,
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
                        if (mfaOnly && entry.hasTotp) {
                            MfaLiveCard(
                                entry = entry,
                                onGetTotpCode = { onGetTotpCode(entry.id) },
                                onCopyTotp = { onCopyTotp(entry) },
                                onClick = { selectedEntry = entry }
                            )
                        } else {
                            EntryCard(
                                entry = entry,
                                onClick = { selectedEntry = entry },
                                onQuickCopy = { onCopyPassword(entry) }
                            )
                        }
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
                                text = s.copiedCountdown(clipboardLabel, clipboardCountdownSeconds),
                                color = palette.surface,
                                fontSize = 12.sp
                            )
                            TextButton(
                                onClick = onClearClipboardNow,
                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                            ) {
                                Text(s.clearNow, color = palette.accent, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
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
            onCopyTotp = { onCopyTotp(entry) },
            onGetTotpCode = { onGetTotpCode(entry.id) },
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
            currentLanguage = currentLanguage,
            screenProtection = screenProtection,
            biometricTtlMinutes = biometricTtlMinutes,
            onDismiss = { showSettingsDialog = false },
            onChangeTheme = onChangeTheme,
            onChangeLanguage = onChangeLanguage,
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
private fun CategoryPill(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val palette = LocalVaultPalette.current
    Surface(
        onClick = onClick,
        modifier = modifier,
        shape = RoundedCornerShape(999.dp),
        color = if (selected) palette.accentSoft else palette.fieldBg,
        border = BorderStroke(1.dp, if (selected) palette.accent else palette.border)
    ) {
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
        ) {
            Text(
                text = label,
                fontSize = 12.sp,
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                color = if (selected) palette.accent else palette.textSecondary,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
private fun EntryCard(
    entry: EntrySummary,
    onClick: () -> Unit,
    onQuickCopy: () -> Unit
) {
    val palette = LocalVaultPalette.current
    val s = LocalAppStrings.current
    val subtitle = when {
        entry.url.isNotBlank() -> entry.url.removePrefix("https://").removePrefix("http://")
        entry.host.isNotBlank() -> if (entry.port != null) "${entry.host}:${entry.port}" else entry.host
        else -> entry.username.ifBlank { s.noExtraInfo }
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
                            text = localizeGroupName(entry.groupName, s.lang),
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
                    Text(s.quickCopyPwd, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}

@Composable
private fun MfaLiveCard(
    entry: EntrySummary,
    onGetTotpCode: () -> TotpLiveCode?,
    onCopyTotp: () -> Unit,
    onClick: () -> Unit
) {
    val palette = LocalVaultPalette.current
    val s = LocalAppStrings.current
    var live by remember(entry.id) { mutableStateOf(onGetTotpCode()) }

    LaunchedEffect(entry.id) {
        while (true) {
            live = onGetTotpCode()
            delay(1000L)
        }
    }

    val codeStr = live?.code?.let {
        if (it.length == 6) "${it.substring(0, 3)} ${it.substring(3)}" else it
    } ?: "--- ---"
    val rem = live?.remainingSeconds ?: 30
    val expiring = rem <= 5

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        color = palette.card,
        border = BorderStroke(1.dp, palette.accent.copy(alpha = 0.45f)),
        shadowElevation = if (palette.isDark) 0.dp else 2.dp
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(entry.title, fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = palette.textPrimary)
                    if (entry.username.isNotBlank()) {
                        Text(entry.username, fontSize = 11.sp, fontFamily = FontFamily.Monospace, color = palette.textMuted)
                    }
                }
                Text(
                    text = "${rem}s",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = if (expiring) palette.danger else palette.accent
                )
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = codeStr,
                    fontSize = 26.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = FontFamily.Monospace,
                    color = if (expiring) palette.danger else palette.textPrimary
                )
                Button(
                    onClick = onCopyTotp,
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = palette.accent,
                        contentColor = palette.onAccent
                    )
                ) {
                    Text(s.copyCode, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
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
    onCopyTotp: () -> Unit,
    onGetTotpCode: () -> TotpLiveCode?,
    onCopyPlain: (label: String, text: String) -> Unit,
    onRevealPassword: () -> String?,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    val palette = LocalVaultPalette.current
    val s = LocalAppStrings.current
    var revealed by remember(entry.id) { mutableStateOf<String?>(null) }
    var revealSeconds by remember(entry.id) { mutableIntStateOf(0) }
    var totpLive by remember(entry.id) { mutableStateOf(if (entry.hasTotp) onGetTotpCode() else null) }
    var confirmDelete by remember(entry.id) { mutableStateOf(false) }

    LaunchedEffect(entry.id, entry.hasTotp) {
        if (!entry.hasTotp) return@LaunchedEffect
        while (true) {
            totpLive = onGetTotpCode()
            delay(1000L)
        }
    }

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
                    Text(localizeGroupName(entry.groupName, s.lang), fontSize = 11.sp, color = palette.accent, fontWeight = FontWeight.SemiBold)
                    Text(entry.title, fontSize = 18.sp, color = palette.textPrimary, fontWeight = FontWeight.Bold)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(onClick = onEdit, shape = RoundedCornerShape(10.dp)) {
                        Text(s.edit, fontSize = 12.sp)
                    }
                    if (confirmDelete) {
                        Button(
                            onClick = onDelete,
                            colors = ButtonDefaults.buttonColors(containerColor = palette.danger),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text(s.confirmDelete, fontSize = 12.sp)
                        }
                    } else {
                        IconButton(onClick = { confirmDelete = true }) {
                            Icon(Icons.Outlined.Delete, contentDescription = s.confirmDelete, tint = palette.textMuted)
                        }
                    }
                }
            }

            if (entry.url.isNotBlank()) {
                DetailFieldCard(s.websiteUrl, entry.url, onCopy = { onCopyPlain(s.websiteUrl, entry.url) })
            }
            if (entry.host.isNotBlank()) {
                val hostPort = if (entry.port != null) "${entry.host}:${entry.port}" else entry.host
                DetailFieldCard(s.hostPort, hostPort, onCopy = { onCopyPlain(s.hostPort, hostPort) })
            }
            if (entry.username.isNotBlank()) {
                DetailFieldCard(s.username, entry.username, onCopy = { onCopyPlain(s.username, entry.username) })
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
                        Text(s.password, fontSize = 11.sp, color = palette.textMuted)
                        if (revealSeconds > 0) {
                            Text(s.autoHideIn(revealSeconds), fontSize = 11.sp, color = palette.accent)
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = when {
                            !entry.hasPassword -> s.noPasswordSet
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
                                Text(if (revealed != null) s.hide else s.reveal, fontSize = 12.sp)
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
                                Text(s.copyPassword, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }
            }

            if (entry.hasTotp && totpLive != null) {
                val live = totpLive!!
                val formatted = if (live.code.length == 6) {
                    "${live.code.substring(0, 3)} ${live.code.substring(3)}"
                } else {
                    live.code
                }
                val expiring = live.remainingSeconds <= 5
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = palette.fieldBg,
                    border = BorderStroke(1.dp, palette.accent.copy(alpha = 0.5f)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = s.mfaRefreshIn(live.remainingSeconds),
                                fontSize = 11.sp,
                                color = if (expiring) palette.danger else palette.accent
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = formatted,
                                fontSize = 22.sp,
                                fontWeight = FontWeight.Bold,
                                fontFamily = FontFamily.Monospace,
                                color = if (expiring) palette.danger else palette.textPrimary
                            )
                        }
                        Button(
                            onClick = onCopyTotp,
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = palette.accent,
                                contentColor = palette.onAccent
                            )
                        ) {
                            Text(s.copy, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            if (entry.notes.isNotBlank()) {
                DetailFieldCard(s.notesLabel, entry.notes, onCopy = null)
            }
        }
    }
}

@Composable
private fun DetailFieldCard(label: String, value: String, onCopy: (() -> Unit)?) {
    val palette = LocalVaultPalette.current
    val s = LocalAppStrings.current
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
                    Text(s.copy, color = palette.accent, fontSize = 12.sp)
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
    val s = LocalAppStrings.current
    var groupId by remember { mutableLongStateOf(editing?.groupId ?: defaultGroupId) }
    var title by remember { mutableStateOf(editing?.title ?: "") }
    var url by remember { mutableStateOf(editing?.url ?: "") }
    var host by remember { mutableStateOf(editing?.host ?: "") }
    var port by remember { mutableStateOf(editing?.port?.toString() ?: "") }
    var username by remember { mutableStateOf(editing?.username ?: "") }
    var password by remember { mutableStateOf("") }
    var totpInput by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf(editing?.notes ?: "") }

    val selectedGroup = groups.firstOrNull { it.id == groupId } ?: groups.first()

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (editing == null) s.newEntryTitle else s.editEntryTitle, fontSize = 16.sp, fontWeight = FontWeight.SemiBold) },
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
                            label = localizeGroupName(g.name, s.lang),
                            selected = g.id == groupId,
                            onClick = { groupId = g.id }
                        )
                    }
                }
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text(s.titleRequired) }, singleLine = true)
                if (selectedGroup.type == GroupType.WEB) {
                    OutlinedTextField(value = url, onValueChange = { url = it }, label = { Text(s.websiteUrl) }, singleLine = true)
                } else if (selectedGroup.type != GroupType.OTHER) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = host, onValueChange = { host = it }, label = { Text(s.hostLabel) }, singleLine = true, modifier = Modifier.weight(2f))
                        OutlinedTextField(value = port, onValueChange = { port = it }, label = { Text(s.portLabel) }, singleLine = true, modifier = Modifier.weight(1f))
                    }
                }
                OutlinedTextField(value = username, onValueChange = { username = it }, label = { Text(s.username) }, singleLine = true)
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text(if (editing == null) s.password else s.newPasswordOptional) },
                    singleLine = true
                )
                OutlinedTextField(
                    value = totpInput,
                    onValueChange = { totpInput = it },
                    label = {
                        Text(
                            if (editing?.hasTotp == true) s.mfaBoundHint
                            else s.mfaOptionalHint
                        )
                    },
                    singleLine = true
                )
                OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text(s.notesLabel) }, minLines = 2)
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
                                totpInput = totpInput.trim().ifEmpty { null },
                                notes = notes
                            )
                        )
                    }
                }
            ) {
                Text(s.save)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text(s.cancel) }
        }
    )
}

@Composable
private fun SettingsDialog(
    currentTheme: VaultThemeId,
    currentLanguage: AppLanguage,
    screenProtection: Boolean,
    biometricTtlMinutes: Int,
    onDismiss: () -> Unit,
    onChangeTheme: (VaultThemeId) -> Unit,
    onChangeLanguage: (AppLanguage) -> Unit,
    onToggleScreenProtection: (Boolean) -> Unit,
    onChangeBiometricTtl: (Int) -> Unit,
    onClearBiometricCache: () -> Unit,
    onImportDb: () -> Unit,
    onExportDb: () -> Unit
) {
    val palette = LocalVaultPalette.current
    val s = LocalAppStrings.current

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(s.settingsTitle, fontSize = 16.sp, fontWeight = FontWeight.SemiBold) },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Text(s.languageTitle, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = palette.textPrimary)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    CategoryPill(
                        label = "简体中文",
                        selected = currentLanguage == AppLanguage.ZH,
                        onClick = { onChangeLanguage(AppLanguage.ZH) },
                        modifier = Modifier.weight(1f)
                    )
                    CategoryPill(
                        label = "English",
                        selected = currentLanguage == AppLanguage.EN,
                        onClick = { onChangeLanguage(AppLanguage.EN) },
                        modifier = Modifier.weight(1f)
                    )
                }

                Text(s.themeTitle, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = palette.textPrimary)
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    VaultThemeId.entries.chunked(2).forEach { rowItems ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            rowItems.forEach { t ->
                                CategoryPill(
                                    label = s.themeLabels[t] ?: t.label,
                                    selected = t == currentTheme,
                                    onClick = { onChangeTheme(t) },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(s.screenProtect, fontSize = 13.sp, color = palette.textPrimary, modifier = Modifier.weight(1f))
                    Switch(checked = screenProtection, onCheckedChange = onToggleScreenProtection)
                }

                Text(s.biometricTtlTitle, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = palette.textPrimary)
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    s.ttlLabels.forEach { (min, label) ->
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
                    Text(s.clearBiometricCache, color = palette.danger, fontSize = 12.sp)
                }

                HorizontalDivider(color = palette.border)
                Text(s.dbExchangeTitle, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = onImportDb, modifier = Modifier.weight(1f), shape = RoundedCornerShape(10.dp)) {
                        Text(s.importDb, fontSize = 12.sp)
                    }
                    Button(onClick = onExportDb, modifier = Modifier.weight(1f), shape = RoundedCornerShape(10.dp)) {
                        Text(s.exportDb, fontSize = 12.sp)
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text(s.done) }
        }
    )
}
