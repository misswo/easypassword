# EasyPassword Android 端

纯离线个人密码金库安卓客户端，与 Windows 端 100% 共用同一个 SQLCipher 4 加密 `.db` 文件。

## 核心特性
- **零网络权限**：`AndroidManifest.xml` 不申请 `INTERNET` 权限，物理级断网安全；
- **SQLCipher 4 无缝互通**：使用 `net.zetetic:sqlcipher-android:4.6.1`，与 Windows 端 `vault.db` 完全同构（`meta` / `groups` / `entries` 表 + 单文件 `DELETE` 日志模式）；
- **三套同步主题**：默认「极简瓷白」，支持一键切换「暗夜极简」和「深邃金库」；
- **安全细节**：默认开启防截屏（`FLAG_SECURE`）、Android 13+ 剪贴板隐私遮罩（`EXTRA_IS_SENSITIVE`）+ 30 秒自动清空、8 秒临时查看密码、可选指纹解锁（Android Keystore AES-256-GCM 缓存 + 2 小时滑动续期）。

## 构建 APK 步骤
1. 使用 **Android Studio（Ladybug / 2024.2+，自带 JDK 17）** 直接打开 `d:\ai\easypassword\android` 目录；
2. 等待 Gradle Sync 完成；
3. 菜单选择 **Build → Build Bundle(s) / APK(s) → Build APK(s)**，生成的 APK 位于 `android/app/build/outputs/apk/debug/app-debug.apk`，传到手机安装即可。

## 与 Windows 端数据交换
1. 在 Windows 端点击 **安全与外观设置 → 在资源管理器中定位**，把 `vault.db` 放到任意网盘或传到手机；
2. 在安卓端解锁页点击 **导入 Windows 端的 vault.db**，选中该文件后输入同一个主密码即可解锁全部数据；
3. 如果在手机上新增/修改了条目，可在安卓端 **设置 → 导出 .db** 导回网盘，再在 Windows 端打开即可。
