# NEXUS 歩数連携（iPhone / iPad、HealthKit）
#840 / #898 の直接取得用後続。PWA本体やクラウド、保存データは変更しない、**別途インストールするネイティブアプリのソース**。

## 動作
- iOS/iPadOS 17以降のHealthKitの歩数読み取りのみを本人が許可。今日・昨日をJSTの0時で区切り、HealthKitの統計クエリ（cumulativeSum）で集約する。生サンプルの単純加算はしない。未許可・未取得・無効数の場合は送信しない。
- NEXUS HOMEの万歩計から#898の連携URLを発行し、アプリに登録。トークンは端末内Keychain（ThisDeviceOnly）に保存。公式NEXUS HTTPSの固定ホストと入口パスのみ許可。歩数はURLフラグメントに含め、サーバーへのHTTPリクエストには含まれない。ブラウザの履歴へ一時残る可能性があるので利用者の明示操作で開く。既存の端末/アカウント別受入契約を再利用する。
- 「取得してNEXUSを開く」でHealthKitを直接読み、同じ端末の既定ブラウザでNEXUSを開く。NEXUS側の保存結果は利用者が確認。Safari/PWAで保存領域が異なる場合は同じブラウザで再ペアリングする。
- HealthKitの集約値とヘルスケア画面の表示差、日付境界、端末のロック・アクセス許可・歩数未取得を実機で確認してから使用。バックグラウンド常時計測・自動ブラウザ起動・Android Health Connectは未対応。

## 開発と導入
1. MacのXcode 15以上で NexusSteps.xcodeproj を開く。Signing & Capabilitiesで自分のTeamと固有Bundle Identifierを設定し、HealthKit capability と entitlementsを確認。署名・端末へのインストール可否はAppleのアカウント/端末設定による。追加契約・費用は本PRでは発生させない。
2. 実iPhoneを対象にビルドし、実機のヘルスケアの歩数を照合する。ユーザー自身が読み取り許可を行う。
3. #898が公開済みであることを確認し、HOMEから連携URLを発行・登録して「取得してNEXUSを開く」を押す。
4. 連携解除はNEXUSと本アプリの両方で行う。既存の歩数履歴は削除しない。

## 検査
- `swift test`（純粋CoreのJST・固定origin・URLフラグメント契約）。実Xcode build/署名/HealthKitは別の検査。
- Linux環境ではHealthKit SDKおよびXcodeがないため、Swiftビルドと実機試験は実施できない。未検証の完成認定は禁止。
- 必須実機受入：0と欠測、許可拒否、日付境界・過去日、同一アカウントのNEXUS受入、別アカウント・解除後拒否、再送・減少・既存手動値の保護。説明のみで直接連携済みとはしない。

公式資料：Apple [Authorizing access](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data)、[Statistics collection query](https://developer.apple.com/documentation/healthkit/hkstatisticscollectionquerydescriptor)。Androidは[Health Connect native API](https://developer.android.com/health-and-fitness/health-connect/read-data)。
