import SwiftUI
import UniformTypeIdentifiers

@main
struct EasyPasswordApp: App {
    @StateObject private var vm = VaultViewModel()
    @Environment(\.scenePhase) private var scenePhase

    var body: some Scene {
        WindowGroup {
            ZStack {
                if vm.isUnlocked {
                    VaultHomeView(vm: vm)
                } else {
                    UnlockView(vm: vm)
                }

                // App-switcher / background privacy shield overlay
                if vm.privacyBlurEnabled && scenePhase != .active {
                    ZStack {
                        vm.palette.background.ignoresSafeArea()
                        VStack(spacing: 12) {
                            Image(systemName: "lock.shield.fill")
                                .font(.system(size: 46))
                                .foregroundStyle(vm.palette.accent)
                            Text(vm.strings.privacyShieldTitle)
                                .font(.system(size: 16, weight: .semibold))
                                .foregroundStyle(vm.palette.textPrimary)
                        }
                    }
                    .transition(.opacity)
                }
            }
            .preferredColorScheme(vm.palette.isDark ? .dark : .light)
            .fileImporter(
                isPresented: $vm.showFileImporter,
                allowedContentTypes: [.data, .item],
                allowsMultipleSelection: false
            ) { result in
                vm.handleImportResult(result)
            }
            .fileExporter(
                isPresented: $vm.showFileExporter,
                document: vm.exportDocument,
                contentType: .data,
                defaultFilename: "vault.db"
            ) { result in
                vm.handleExportResult(result)
            }
        }
    }
}
