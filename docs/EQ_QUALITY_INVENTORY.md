# 地震・地球科学 49項目品質監査

EQ.01～EQ.49 の最新保存レコードを実際のアダプターの source_id で照会する読取専用監査。
選択日の全データが揃うことや、原典を再取得して完全一致することは保証しない。

- VALUE / PARTIAL_VALUE: 保存値あり（完了日と部分期間を区別）
- NO_EVENT / PARTIAL_NO_EVENT: 該当イベントなし（期間の完全性を区別）
- PUBLISHED_HISTORY: 過去の公表履歴。現在の警報ではない
- STATUS_SNAPSHOT: 警戒レベル取得時点の記録
- PROVISIONAL_UTC: IERS Bulletin A のUTC日付の速報観測
- NO_SAVED_RECORD: 正式取得元の保存値がない。発生なしとは断定しない
- INVALID / QUERY_OR_VALIDATION_ERROR: 不整合または照会失敗。監査を不合格にする
- CATALOG_SOURCE_MISMATCH: カタログの候補元と実装の不一致を別途表示

毎日11:35 JST、mainの対象変更時、手動実行時に読み取る。PRでは固定データのテストのみ。
既存の取得処理・保存データ・画面には変更を加えない。
