<div align="center">

# EasyPassword

**A Modern, Offline-First Personal Password Vault for Windows, Android & iOS**

English | [简体中文](./README.zh-CN.md)

![Electron](https://img.shields.io/badge/Electron-35-47848F?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![SQLCipher](https://img.shields.io/badge/SQLCipher-4-0F80CC)
![Android](https://img.shields.io/badge/Android-Kotlin%20%2B%20Compose-3DDC84?logo=android&logoColor=white)
![iOS](https://img.shields.io/badge/iOS-Swift%20%2B%20SwiftUI-000000?logo=apple&logoColor=white)
![Offline](https://img.shields.io/badge/Network-100%25%20Offline-10B981)
![i18n](https://img.shields.io/badge/i18n-English%20%7C%20%E4%B8%AD%E6%96%87-6366F1)

</div>

---

## Overview

**EasyPassword** is a lightweight, zero-cloud, personal password & connection manager designed for developers and everyday users who manage websites, MySQL databases, SSH servers, Redis instances, and misc credentials (door access, router logins, etc.).

The **Windows desktop app** (Electron + React + TypeScript), **Android companion app** (Kotlin + Jetpack Compose), and **iOS companion app** (Swift + SwiftUI) all read and write the **exact same single-file SQLCipher 4 encrypted database (`vault.db`)** — no cloud servers, no proprietary sync APIs, and full self-rescue compatibility with standard SQLCipher tools.

---

## Screenshots

### Windows Desktop (Cyber Obsidian & Multi-Theme)

<p align="center">
  <img src="./img/0-en.png" alt="EasyPassword Windows Unlock Screen (English)" width="88%" />
</p>
<p align="center">
  <img src="./img/1-en.png" alt="EasyPassword Windows Main Workspace (English)" width="88%" />
</p>
<p align="center">
  <img src="./img/2-en.png" alt="EasyPassword Windows MFA Authenticator View (English)" width="88%" />
</p>
<p align="center">
  <img src="./img/3-en.png" alt="EasyPassword Windows Settings & Themes (English)" width="88%" />
</p>
<p align="center">
  <img src="./img/4-en.png" alt="EasyPassword Windows Multi-Source Import & Encrypted Excel (English)" width="88%" />
</p>

### Android Companion App

<p align="center">
  <img src="./img/10-en.png" alt="EasyPassword Android Unlock Screen (English)" width="250" />
  &nbsp;&nbsp;&nbsp;
  <img src="./img/11-en.png" alt="EasyPassword Android Vault List (English)" width="250" />
  &nbsp;&nbsp;&nbsp;
  <img src="./img/12-en.png" alt="EasyPassword Android MFA Authenticator (English)" width="250" />
</p>

---

## Features

### 1. Structured Categories & Fast Search
- **5 Built-in Categories** (plus custom groups):
  - **Websites** (`title`, `url`, `username`, `password`, `notes`)
  - **MySQL** (`title`, `host`, `port`, `username`, `password`, SSH tunnel `notes`)
  - **SSH** (`title`, `host`, `port`, `username`, `password`, `notes`)
  - **Redis** (`title`, `host`, `port`, `username`, `password`, `notes`)
  - **Other** (`title`, `username`, `password`, `notes`)
- **Global Fuzzy Search** (`Ctrl + K`): Case-insensitive escaped `LIKE` search across `title`, `url`, `host`, `username`, and `notes`.
- **Keyboard Shortcuts**: `Ctrl + K` (Search), `Ctrl + N` (New Entry), `Ctrl + L` (Lock Vault).

### 2. Built-In MFA / 2FA Authenticator (RFC 6238 TOTP)
- **Dual Access**:
  - **Embedded in Entry Details**: Live 6-digit TOTP code with a 30-second countdown bar and one-click copy right below the password field.
  - **Dedicated MFA Management View**: Standalone **MFA** view in the sidebar (Windows) / top tab (Android) showing all MFA-enabled accounts in one screen without digging through individual websites.
- **Easy Setup**: Paste either a raw Base32 secret (e.g. `JBSWY3DPEHPK3PXP`) or a full `otpauth://totp/...` URI.
- **Zero-Migration & Main-Process Isolated**: Stored encrypted inside `entries.extra_json` (100% compatible with existing `vault.db`); TOTP secrets are computed strictly in the main process and never exposed to renderer lists.

### 3. Multi-Source Import & Encrypted Excel Export
All parsing and file I/O execute strictly inside the **Electron main process** so bulk plaintext passwords never enter the renderer.

| Source | Format | Capabilities |
| :--- | :--- | :--- |
| **Chrome / Edge** | `.csv` | Full auto import (RFC 4180 CSV with BOM, quotes & multiline notes) |
| **Another Redis Desktop Manager** | `.ano` | Full auto Base64 + JSON decode, including `auth` password & SSH tunnel info |
| **FinalShell** | Directory / `.json` | Recursive folder scan, preserves folder path in notes, skips deleted items, auto-decrypts passwords |
| **Navicat** | `.ncx` | XML parse, preserves SSH tunnel info, auto-decrypts Navicat 12+ AES-128-CBC passwords |
| **Excel** | `.xlsx` | Bidirectional import & export (including **MFA / TOTP** column) with optional **AES-256-GCM + PBKDF2-SHA256** encryption (`EPENC1:`) |

- **Smart Deduplication & Backfill**: Re-importing skips existing duplicates and automatically backfills empty passwords if decrypted credentials become available.

### 4. Security-First Architecture
- **SQLCipher 4 Standard Encryption**: Uses SQLCipher 4 default parameters with single-file `DELETE` journal mode (no `-wal`/`-shm` sidecar files) for safe manual cloud-drive transfer.
- **Process Isolation (Windows)**: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. Main process holds the database handle and key; list queries never return plaintext passwords to the renderer.
- **Zero Network Calls (Android & iOS)**: Android omits `android.permission.INTERNET` and disables cloud backup; iOS makes zero network requests and ships with an App Store Privacy Manifest (`PrivacyInfo.xcprivacy`).
- **Clipboard Protection**: One-click password copy writes directly from the main/native layer, tags `EXTRA_IS_SENSITIVE` on Android 13+, uses `.localOnly` + OS expiration on iOS (blocking Handoff Universal Clipboard leakage), and **auto-clears after 30 seconds**.
- **On-Demand Temporary Reveal**: Viewing a single password masks itself again automatically after **8 seconds**.
- **Sliding-Expiration Quick Unlock** (Default OFF):
  - Windows: `safeStorage` (Windows DPAPI) encrypted credential cache.
  - Android: `BiometricPrompt` + Android Keystore AES-256-GCM.
  - iOS: `Face ID / Touch ID` (`LocalAuthentication`) + Keychain (`kSecAttrAccessibleWhenUnlockedThisDeviceOnly`).
  - Configurable TTL (**2 hours default**, 30m – 24h) that auto-renews on unlock and auto-purges upon expiration.
- **Anti-Screenshot & Auto-Lock**: Window content protection (`setContentProtection` on Windows, `FLAG_SECURE` on Android, App-Switcher privacy shield on iOS) enabled by default, plus idle timeout and OS lock/sleep auto-lock.

### 5. Four Built-In Modern Themes & Bilingual i18n (EN / 中文)
- **Instant Language Switching**: Full **English / Simplified Chinese** support on both Windows and Android. Switch in real time via the `EN / 中文` pill in the top bar or in **Settings** (persisted automatically, no restart required). Built-in group names (`Websites` / `Other`) localize dynamically without modifying `vault.db`.
- **4 Switchable Themes** (synchronized across Windows & Android):
  1. **Cyber Obsidian (Default)** — Dark glassmorphic aurora aesthetic with neon gradient highlights & breathing active borders.
  2. **Nordic Porcelain** — Clean, airy light porcelain theme.
  3. **Obsidian Frost** — Minimalist charcoal dark theme.
  4. **Vault Emerald** — Deep evergreen & champagne-gold private vault theme.

---

## Windows ↔ Android Data Sync

EasyPassword intentionally avoids cloud sync APIs. To use the same vault on both devices:

1. **On Windows**: Open **Settings → Reveal in Explorer** to locate your encrypted `vault.db`.
2. Transfer `vault.db` to your phone via any cloud drive, USB cable, or local file transfer.
3. **On Android**: Tap **Import `vault.db`** on the unlock screen, pick the file, and unlock with the same master password.
4. If you edit entries on Android, use **Settings → Export `.db`** to copy `vault.db` back to Windows.

---

## Self-Rescue (Zero Vendor Lock-In)

Your data is never trapped in a proprietary format. You can open `vault.db` directly at any time with your master password using:
- **[DB Browser for SQLCipher](https://sqlitebrowser.org/)** (select **SQLCipher 4 defaults**)
- **`sqlcipher` CLI**

Core tables: `meta`, `groups`, `entries`.

---

## Development & Build

### Prerequisites
- **Windows Desktop**: Node.js `>= 22` (tested on Node 24) + npm
- **Android**: JDK 17 + Android SDK (`compileSdk 36`, `minSdk 26`)
- **iOS**: macOS + Xcode 15/16 (iOS `16.0+`) + XcodeGen (or GitHub Actions `macos-15` workflow)

### Windows Desktop (Electron + React)

```bash
# Install dependencies
npm install

# Start in development mode
npm run dev

# Typecheck & production bundle
npm run typecheck
npm run build

# Package Windows portable .exe & NSIS installer (outputs to dist/)
npm run dist:win
```

### Android App (`android/`)

Open `android/` directly in **Android Studio**, or build from CLI:

```powershell
$env:JAVA_HOME='C:\path\to\jdk-17'
$env:ANDROID_HOME='C:\path\to\Android\Sdk'
gradle -p android :app:assembleDebug
```

Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`

### iOS App (`ios/`)

```bash
cd ios
brew install xcodegen
xcodegen generate
open EasyPassword.xcodeproj
```

Or run the included GitHub Actions workflow (`.github/workflows/ios-build.yml`) on `macos-15` to produce `EasyPassword-unsigned.ipa` without a Mac.

---

## Project Structure

```text
easypassword/
├── src/
│   ├── shared/types.ts              # Shared TypeScript contracts & IPC types
│   ├── main/
│   │   ├── index.ts                 # Electron BrowserWindow & lifecycle
│   │   ├── database.ts              # SQLCipher 4 engine & CRUD/search/batch import
│   │   ├── totp.ts                  # RFC 6238 TOTP / MFA code generator
│   │   ├── security.ts              # safeStorage sliding TTL, 30s clipboard, auto-lock
│   │   ├── importers.ts             # Chrome/ARDM/FinalShell/Navicat/Encrypted Excel
│   │   └── ipc.ts                   # Narrow IPC handlers
│   ├── preload/index.ts             # contextBridge narrow API (`window.vault`)
│   └── renderer/                    # React + Tailwind 4-theme desktop UI (i18n)
├── android/                         # Standalone Kotlin + Compose + SQLCipher 4 app
├── ios/                             # Standalone Swift + SwiftUI + SQLCipher 4 app
├── .github/workflows/ios-build.yml  # Cloud macOS CI workflow for unsigned .ipa
├── electron-builder.yml             # Windows portable & NSIS packaging config
└── README.zh-CN.md                  # Chinese documentation
```

---

## Disclaimer & Security Notes

- Always remember your **master password** — there is no backdoor or password reset.
- When exporting plaintext Excel/CSV files for migration, delete the temporary plaintext files immediately after use, or use **Encrypted Excel Export** (`EPENC1:`) and store the export key separately.
