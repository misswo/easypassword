# EasyPassword iOS (SwiftUI + SQLCipher 4)

Native, 100% offline iOS companion app for **EasyPassword**, reading and writing the exact same single-file SQLCipher 4 encrypted database (`vault.db`) as Windows and Android.

## Features
- **SQLCipher 4 Single-File Sync**: Import/Export `vault.db` via iOS **Files**, **AirDrop**, or **iCloud Drive** (`PRAGMA journal_mode = DELETE`, zero `-wal`/`-shm` sidecars).
- **100% Offline & Zero Tracking**: No network calls anywhere; includes Apple Privacy Manifest (`PrivacyInfo.xcprivacy`).
- **Face ID / Touch ID Sliding TTL**: Stores session key in iOS Keychain (`kSecAttrAccessibleWhenUnlockedThisDeviceOnly`) with configurable sliding expiration (default 2 hours).
- **30s Local-Only Clipboard Protection**: Uses `UIPasteboard.general.setItems(..., options: [.localOnly: true, .expirationDate: ...])` so copied passwords never sync over Handoff/Universal Clipboard and auto-expire in 30s.
- **App-Switcher Privacy Shield**: Automatically masks screen content when backgrounded.
- **Built-In RFC 6238 TOTP (MFA)**: Native Apple `CryptoKit` implementation with dedicated `MFA (N)` tab and embedded detail view.
- **4 Modern Themes + Instant Bilingual i18n**: Cyber Obsidian (default), Nordic Porcelain, Obsidian Frost, Vault Emerald + real-time `中文 / EN` toggle.

## How to Build on macOS (Xcode 15 / 16)

### Option 1: One-Command XcodeGen (Recommended)
```bash
cd ios
brew install xcodegen
xcodegen generate
open EasyPassword.xcodeproj
```
Then select your Apple Developer Team in **Signing & Capabilities** and press **Cmd + R** to run on your iPhone or Simulator.

### Option 2: Direct Xcode Project Creation
If you prefer not to install XcodeGen:
1. Create a new iOS App in Xcode (`SwiftUI`, Bundle ID `com.easypassword.vault`, iOS 16.0+).
2. Add Swift Package: `https://github.com/sqlcipher/SQLCipher.swift.git` (version `4.10.0+`).
3. In **Build Settings → Preprocessor Macros**, add `SQLITE_HAS_CODEC=1`.
4. Drag the `EasyPassword/` folder into your project target and build.

### Option 3: Build Unsigned `.ipa` in the Cloud Without a Mac
Push this repository to GitHub and trigger the included **GitHub Actions** workflow (`.github/workflows/ios-build.yml`) on `macos-15`. Download the built `EasyPassword-unsigned.ipa` artifact and install it onto your iPhone with **AltStore**, **SideStore**, or **TrollStore**.
