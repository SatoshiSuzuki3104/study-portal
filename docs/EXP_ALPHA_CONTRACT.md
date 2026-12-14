# EXP-α / v1.1 独立コア・連携契約案

対象 EX01/EX03/EX08。共通契約は統合管理担当承認待ち。合成データのみで検証し、本番接続・保存は未実装。

## EX01 → EXP-γ
createKnowledgeIndex(scope) は認証済み画面が所有する単一インスタンス。既存の安定ID・kind・title・scope・origin・revision・tagsを渡す。検索はメタデータだけ。upsert/remove/clear は差分更新に使用。scope は信頼済みアダプターが決定し、アカウント切替時に clear 後破棄する。画面遷移は既存のID解決器を使用し、検索文字列をURLにしない。related は共通キーワードの推定関係のみ。明示関係・公式タグの区別・小規模図・キャッシュ版・既存ソース接続は次工程。共通ヘッダーは同一インスタンスを使用する。

## EX03 ← EXP-β
prepareNote と applyNoteSave は純粋な検証・変更提案。実際の保存成功を意味しない。グラフ/AI参照は kind/id/scope、metricId/sourceId/location/dataType/unit/start/end/timeBasis/aggregation/quality/missingRate（0〜1）/updatedAt/source/analysisVersion/inputVersion/revision/origin を受け渡す。AI文と本人文を分離。欠落情報は補造しない。保存は本人の明示操作のみ、operationId と expectedRevision を用いる。現段階の冪等性は直近操作のみ。統合時は既存 portalDB の保存・flush 成功、アカウント分離、競合、版付きバックアップ復元を検証する。既存保存キーを追加・変更せず、DB変更は別承認。参照改訂の解決器・削除確認・永続化は未接続。

## EX08 → EXP-γ
selectRecall(rows,{today,scope,kind,mode,limit}) は保存済み候補の読取のみ。today は既存 todayJST()、資格は sp32ReviewRows() と learn() / activityNavigate()、論文は paperRows()/paperDue() を再利用する接続候補。文献・百科事典は実在の登録済み候補のみ。期限なしは記録なし。既存 weak/lastCorrect/due を使用し、誤答・苦手・期限を説明可能な順序で提示。同じ kind/id を除外。別IDの同一問題は既存正規化IDの供給が必要。completed は本人の既存記録のみ、未知は null。閲覧や候補選択では書き込まない。EX10 は認証済み候補から total を要約し、未接続なら unavailable とする。評価・取消は既存処理を維持。

## 接続・検査
メインHTML、portal4.js、生成元、cloud.js、storage.js、sw.js、共通CIは本PRで変更しない。各UI接続と実データアダプター、端末別操作、オフライン、保存障害、同期競合、正式CIおよび実機性能は別段階。専用試験: node --test tests/frontend/exp-alpha.test.cjs 。本番への追加通信・API・DB変更なし。撤回はDraft PRを統合しないこと。統合後は対象コミットのみrevertし、他担当の変更を保持する。
