<div align="center">

# EasyPassword

**现代化、纯离线的个人跨端密码与连接管理工具（Windows / Android / iOS）**

[English](./README.md) | 简体中文

![Electron](https://img.shields.io/badge/Electron-35-47848F?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![SQLCipher](https://img.shields.io/badge/SQLCipher-4-0F80CC)
![Android](https://img.shields.io/badge/Android-Kotlin%20%2B%20Compose-3DDC84?logo=android&logoColor=white)
![iOS](https://img.shields.io/badge/iOS-Swift%20%2B%20SwiftUI-000000?logo=apple&logoColor=white)
![Offline](https://img.shields.io/badge/Network-100%25%20%E7%BA%AF%E7%A6%BB%E7%BA%BF-10B981)
![i18n](https://img.shields.io/badge/i18n-%E4%B8%AD%E6%96%87%20%7C%20English-6366F1)

</div>

---

## 项目简介

**EasyPassword** 是一款面向个人与开发者的离线密码金库，专门解决日常管理大量 **网站账号、MySQL 数据库、SSH 服务器、Redis 连接及其他通用凭据（如门禁、路由器等）** 的痛点。

- **Windows 桌面端**（Electron + React + TypeScript + SQLCipher 4）、**Android 手机端**（Kotlin + Jetpack Compose + SQLCipher 4）与 **iOS 苹果端**（Swift + SwiftUI + SQLCipher 4）**三端共用同一个单文件加密数据库（`vault.db`）**；
- **不做云端托管、不接第三方同步 API、移动端零网络请求**；通过任意网盘、隔空投送（AirDrop）或本地拷贝手动搬运 `.db` 文件，安全可控，且随时可用标准 SQLCipher 工具自救打开。

---

## 界面预览

### Windows 桌面端（赛博极光暗黑玻璃态）

<p align="center">
  <img src="./img/0.png" alt="EasyPassword Windows 首页解锁界面" width="88%" />
</p>
<p align="center">
  <img src="./img/1.png" alt="EasyPassword Windows 主界面" width="88%" />
</p>
<p align="center">
  <img src="./img/2.png" alt="EasyPassword Windows 独立 MFA 动态验证码视图" width="88%" />
</p>
<p align="center">
  <img src="./img/3.png" alt="EasyPassword Windows 安全、语言与四套主题设置" width="88%" />
</p>
<p align="center">
  <img src="./img/4.png" alt="EasyPassword Windows 多源导入与加密 Excel 导出中心" width="88%" />
</p>

### Android 手机端

<p align="center">
  <img src="./img/10.png" alt="EasyPassword Android 解锁与指纹认证界面" width="250" />
  &nbsp;&nbsp;&nbsp;
  <img src="./img/11.png" alt="EasyPassword Android 凭据列表界面" width="250" />
  &nbsp;&nbsp;&nbsp;
  <img src="./img/12.png" alt="EasyPassword Android 独立 MFA 动态验证码视图" width="250" />
</p>

---

## 核心功能

### 1. 分类管理与全局秒搜
- **内置 5 大常用分类**（支持随时新建自定义分组）：
  - **网站**：网站名称、URL（支持一键浏览器打开）、用户名、密码、备注
  - **MySQL**：连接名、主机、端口、用户名、密码、SSH 隧道备注
  - **SSH**：服务器名、主机、端口、用户名、密码、备注
  - **Redis**：实例名、主机、端口、用户名、密码、备注
  - **其他**：名称、用户名、密码、备注（门禁、内网设备等）
- **全局模糊搜索（`Ctrl + K`）**：对 `名称 / 网址 / 主机 / 用户名 / 备注` 做大小写不敏感的转义 `LIKE` 搜索，支持含 `%`、`_` 字符。
- **快捷操作**：列表悬停一键复制密码；支持 `Ctrl + K`（搜索）、`Ctrl + N`（新建）、`Ctrl + L`（立即锁定）。

### 2. 内置 MFA / 2FA 动态验证码（RFC 6238 TOTP）
- **双入口体验**：
  - **详情页内嵌**：密码卡片下方紧挨着实时跳动的 6 位动态验证码 + 30 秒倒计时条 + 一键复制，登录时“复制密码 → 复制验证码”一气呵成；
  - **独立 MFA 集中管理**：左侧栏（Windows）/ 顶部专属 Tab（Android）提供独立的 **「动态验证码 (MFA)」** 聚合视图，一屏集中查看与复制所有带 MFA 的账号，无需逐个网站翻找。
- **录入便捷**：支持直接粘贴 Base32 密钥（如 `JBSWY3DPEHPK3PXP`）或完整的 `otpauth://totp/...` 链接。
- **零迁移且主进程隔离**：加密存入 `entries.extra_json`（完全兼容旧版 `vault.db`）；Windows 端仅在主进程内存中算码，渲染列表绝不接触原始 TOTP 密钥，双端同一份 `.db` 算码完全一致。

### 3. 多源一键导入 & 加密 Excel 导入导出
所有文件解析、解密与批量入库均在 **Electron 主进程**内完成，渲染界面绝不接触批量明文密码。

| 数据来源 | 文件格式 | 支持能力 |
| :--- | :--- | :--- |
| **Chrome / Edge 密码** | `.csv` | 全自动导入（完整 RFC 4180 解析，兼容 BOM、引号内逗号与多行备注） |
| **Another Redis Desktop Manager** | `.ano` | 全自动 Base64 + JSON 解码，自动导入 `auth` 密码及 SSH 隧道/集群备注 |
| **FinalShell** | 目录 / `.json` | 支持直接选择整个导出目录递归扫描，自动保留子目录名到备注、跳过已删除项、自动解密密码 |
| **Navicat** | `.ncx` | 解析 XML 连接并保留 SSH 隧道信息，自动解密 Navicat 12+（AES-128-CBC）密码 |
| **Excel 表格** | `.xlsx` | 双向导入导出（完整包含 **MFA / TOTP 密钥列**）；导出支持可选 **AES-256-GCM + PBKDF2-SHA256** 加密密码与 MFA 列（`EPENC1:` 前缀），支持自动生成或手填密钥，导入时凭密钥解密还原 |

- **防重复与空密码补全**：默认自动跳过已存在的重复条目；若旧条目密码为空而新导入文件含解密密码，会自动补全密码而不会产生重复数据。

### 4. 安全设计亮点
- **SQLCipher 4 标准加密**：采用 SQLCipher 4 默认参数 + 单文件 `DELETE` 日志模式（不生成 `-wal/-shm` 伴生文件），手动网盘搬运零损坏风险。
- **主进程持钥与窄接口隔离（Windows）**：启用 `contextIsolation`、`sandbox`，禁用 `nodeIntegration`；列表查询不返回明文密码，复制密码由主进程直接写入系统剪贴板。
- **移动端零网络请求（Android & iOS）**：Android 彻底不申请 `INTERNET` 权限并禁用系统云备份；iOS 无任何网络调用并内置 App Store 合规隐私清单（`PrivacyInfo.xcprivacy`）。
- **剪贴板 30 秒自动清空**：复制密码后弹出 30 秒倒计时胶囊（安卓 13+ 自动标记 `EXTRA_IS_SENSITIVE`，iOS 启用 `.localOnly` 禁止 Handoff 通用剪贴板跨设备同步并设系统级 30 秒过期），到点自动清理。
- **单条按需临时查看**：详情页点击「临时查看」仅按需取单条明文，**8 秒后自动重新遮盖**。
- **滑动过期快捷解锁（默认关闭）**：
  - Windows 端使用 `safeStorage`（Windows DPAPI）加密缓存；
  - 安卓端使用系统指纹（`BiometricPrompt`）+ Android Keystore AES-256-GCM 加密缓存；
  - iOS 端使用面容 ID / 触控 ID（`LocalAuthentication`）+ 系统钥匙串（`kSecAttrAccessibleWhenUnlockedThisDeviceOnly`）加密缓存；
  - 默认 **2 小时滑动有效期**（可在 30 分钟 ~ 24 小时之间自由调整），有效期内一键解锁自动续期，超期自动销毁本机缓存并强制重输主密码。
- **防截屏 / 隐私遮罩 & 自动锁定**：默认开启窗口防截屏（Windows `setContentProtection` / Android `FLAG_SECURE` / iOS 后台多任务隐私遮罩），支持闲置超时及系统锁屏/休眠自动锁定。

### 5. 四套现代主题 & 双端中英文国际化
- **中英文实时一键切换（i18n）**：Windows 与 Android 双端均内置完整 **简体中文 / English** 双语词典，点击顶栏 `EN / 中文` 胶囊或进入 **「设置」** 即可零重启实时切换并自动记住偏好；内置默认分组（`网站` / `其他`）在英文模式下自动显示为 `Websites` / `Other`，**绝不改动底层 `vault.db` 数据**。
- **四套现代主题（双端同步）**：
  1. **赛博极光（默认）** — 暗黑玻璃态 + 蓝紫翡翠极光弥散 + 霓虹渐变按钮与呼吸发光边框
  2. **极简瓷白** — 清爽通透的浅灰瓷白画布
  3. **暗夜极简** — Linear / Raycast 风格深炭黑护眼主题
  4. **深邃金库** — 深墨绿炭灰 + 香槟金私人金库质感

---

## Windows ↔ 安卓数据同步教程

本软件坚持离线优先，跨端同步仅需搬运一个加密的 `vault.db` 文件：

1. **在 Windows 端**：打开 **「安全与外观设置 → 在资源管理器中定位」**，找到 `vault.db`；
2. 将 `vault.db` 通过任意网盘、数据线或局域网传到手机；
3. **在安卓端**：在解锁页点击 **「导入 Windows 端的 vault.db」**，选中文件后输入同一个主密码即可解锁全部数据；
4. 若在手机端新增或修改了条目，可在安卓端 **「设置 → 导出 .db」** 导回网盘，再在 Windows 端切换打开即可。

---

## 零锁定自救指南

你的数据完全属于你自己，随时可以用主密码直接通过以下标准工具打开 `vault.db`：
- **[DB Browser for SQLCipher](https://sqlitebrowser.org/)**（打开时选择 **SQLCipher 4 默认参数**）
- **`sqlcipher` 命令行工具**

核心数据表：`meta`（元信息）、`groups`（分组）、`entries`（条目）。

---

## 本地开发与打包

### 环境要求
- **Windows 端**：Node.js `>= 22`（已在 Node 24 下验证）+ npm
- **安卓端**：JDK 17 + Android SDK（`compileSdk 36`，`minSdk 26`）
- **iOS 端**：macOS + Xcode 15/16（iOS `16.0+`）+ XcodeGen（或直接使用内置 GitHub Actions 云端 `macos-15` 自动打包 `.ipa`）

### Windows 桌面端（Electron + React）

```bash
# 安装依赖
npm install

# 启动开发模式
npm run dev

# 类型检查与构建
npm run typecheck
npm run build

# 打包 Windows 便携版 .exe 与安装包（产物在 dist/ 目录）
npm run dist:win
```

### Android 手机端（`android/`）

直接使用 **Android Studio** 打开 `android/` 目录点击 **Build APK(s)**，或命令行编译：

```powershell
$env:JAVA_HOME='C:\你的路径\jdk-17'
$env:ANDROID_HOME='C:\你的路径\Android\Sdk'
gradle -p android :app:assembleDebug
```

生成的安装包路径：`android/app/build/outputs/apk/debug/app-debug.apk`

### iOS 苹果端（`ios/`）

```bash
cd ios
brew install xcodegen
xcodegen generate
open EasyPassword.xcodeproj
```

若无 Mac，也可将仓库推送至 GitHub 后直接运行内置的 `.github/workflows/ios-build.yml` 云端工作流，自动生成未签名 `EasyPassword-unsigned.ipa`。

---

## 目录结构

```text
easypassword/
├── src/
│   ├── shared/types.ts              # 主进程与渲染进程共享类型定义
│   ├── main/
│   │   ├── index.ts                 # Electron 主窗口与安全生命周期
│   │   ├── database.ts              # SQLCipher 4 封装、CRUD、模糊搜索与批量入库
│   │   ├── totp.ts                  # RFC 6238 TOTP / MFA 动态验证码引擎
│   │   ├── security.ts              # safeStorage 滑动续期、30s 剪贴板、自动锁定
│   │   ├── importers.ts             # Chrome/ARDM/FinalShell/Navicat/加密 Excel 引擎
│   │   └── ipc.ts                   # 主进程窄 IPC 处理器
│   ├── preload/index.ts             # contextBridge 窄接口暴露（window.vault）
│   └── renderer/                    # React + Tailwind 四套主题与双语界面
├── android/                         # 独立安卓工程（Kotlin + Compose + SQLCipher 4）
├── ios/                             # 独立苹果工程（Swift + SwiftUI + SQLCipher 4）
├── .github/workflows/ios-build.yml  # GitHub Actions 云端 macOS 自动出 .ipa 流水线
├── electron-builder.yml             # Windows 便携版 & NSIS 安装包配置
├── README.md                        # 英文说明文档
└── README.zh-CN.md                  # 中文说明文档
```

---

## 使用提醒

- 请务必牢记你的**主密码**——纯离线架构没有任何后门或云端找回机制；
- 导出明文 CSV / Excel 用于迁移后请及时删除临时文件，日常备份推荐直接使用加密的 `vault.db` 或启用 **Excel 加密导出（`EPENC1:`）** 并将导出密钥分开保管。
