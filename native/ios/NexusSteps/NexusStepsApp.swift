import SwiftUI
import UIKit

@main
@MainActor
struct NexusStepsApp: App {
    var body: some Scene {
        WindowGroup { StepsView() }
    }
}

@MainActor
struct StepsView: View {
    @Environment(\.openURL) private var openURL
    @State private var pairing: Pairing?
    @State private var template = ""
    @State private var snapshot: StepSnapshot?
    @State private var offset = 0
    @State private var isReading = false
    @State private var status = "NEXUSのHOMEで発行した連携URLを登録してください。"
    private let reader = HealthKitReader()

    var body: some View {
        NavigationStack {
            Form {
                Section("NEXUSとの連携") {
                    Text(pairing == nil ? "未連携" : "連携設定済み")
                    SecureField("発行された連携URL", text: $template)
                        .textContentType(.none)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Button("連携URLを登録", action: savePairing)
                        .disabled(isReading || template.isEmpty)
                    Button("端末の連携設定を削除", role: .destructive, action: clearPairing)
                        .disabled(isReading || pairing == nil)
                    Text("URLは端末のKeychainに保存し、外部サーバーへ送信しません。NEXUS側の連携解除も行えます。")
                        .font(.footnote)
                }
                Section("歩数（日本時間）") {
                    Picker("日付", selection: $offset) {
                        Text("今日").tag(0)
                        Text("昨日").tag(-1)
                    }
                    .pickerStyle(.segmented)
                    .disabled(isReading)
                    .onChange(of: offset) { _, _ in snapshot = nil }
                    if let snapshot {
                        Text(snapshot.day.label + "　" + snapshot.count.formatted() + " 歩")
                            .font(.title2.bold())
                        Text("HealthKit集約値・取得時刻（端末時刻） \(snapshot.readAt.formatted(.dateTime.hour().minute()))")
                            .font(.footnote)
                    } else {
                        Text("未取得").font(.title2)
                    }
                    Button("HealthKitから歩数を取得") {
                        Task { await readAndOpen(transfer: false) }
                    }
                    .disabled(isReading)
                    Button("取得してNEXUSを開く") {
                        Task { await readAndOpen(transfer: true) }
                    }
                    .disabled(isReading || pairing == nil)
                    if isReading { ProgressView("取得中…") }
                }
                Section("状態") {
                    Text(status).accessibilityAddTraits(.updatesFrequently)
                    Text("歩数の読み取りのみを許可してください。未許可・未取得は0歩にしません。NEXUSでの保存結果を確認してください。バックグラウンド常時計測ではありません。")
                        .font(.footnote)
                }
            }
            .navigationTitle("NEXUS 歩数連携")
            .task {
                do { pairing = try PairingVault.load() }
                catch { status = "連携設定を読み込めませんでした。再登録してください。" }
            }
        }
    }

    private func savePairing() {
        do {
            let value = try Pairing(template: template)
            try PairingVault.save(value)
            pairing = value
            template = ""
            status = "連携URLを登録しました。NEXUSと同じ端末・ブラウザ・アカウントで使用してください。"
        } catch {
            status = "連携URLを確認してください。NEXUSの正規URL以外は登録できません。"
        }
    }

    private func clearPairing() {
        do {
            try PairingVault.clear()
            pairing = nil
            template = ""
            snapshot = nil
            status = "端末の連携設定を削除しました。必要に応じてNEXUS側も連携解除してください。"
        } catch {
            status = "連携設定を削除できませんでした。"
        }
    }

    @MainActor
    private func readAndOpen(transfer: Bool) async {
        guard !isReading else { return }
        isReading = true
        snapshot = nil
        defer { isReading = false }
        do {
            let value = try await reader.read(offset: offset)
            snapshot = value
            if transfer, let pairing {
                let url = try pairing.transferURL(day: value.day, steps: value.count)
                openURL(url) { accepted in
                    status = accepted
                        ? "ブラウザを開きました。NEXUSの保存結果を確認してください。"
                        : "ブラウザを開けませんでした。連携設定を確認してください。"
                }
            } else {
                status = "HealthKitの歩数を取得しました。"
            }
        } catch ReaderError.noData {
            status = "歩数未取得。ヘルスケアのデータ・読み取り許可をご確認ください。"
        } catch ReaderError.unavailable {
            status = "この端末ではHealthKitの歩数読み取りが利用できません。"
        } catch {
            status = "歩数を取得できませんでした。送信していません。"
        }
    }
}
