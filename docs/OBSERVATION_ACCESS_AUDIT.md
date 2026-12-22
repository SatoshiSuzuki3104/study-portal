# 観測DBアクセス権限の読み取り専用監査

対象は公開観測4表と書込み用5 RPCのみ。個人記録、Storage、全RPC、認証設定、
外部サービス、実運用の秘密情報を対象とする全システム監査ではない。

所有者が正しいプロジェクトを確認し、SQL Editorで
`world_backend/observation_access_audit.sql` を手動実行する。
表データを取得せず、権限やRLS設定を変更しない。運用への自動接続は行わない。

42項目をPASS/FAIL/UNKNOWNに分類する。
RLS有効、anon/authenticatedの読み取り権限と表・列への書込み権限の不存在、
書込みRPCの実行禁止、service_roleのRPC権限、SECURITY INVOKER、
anon/authenticatedのRLSバイパス属性を検査する。
存在しない表・RPCは未確認。権限不足・ロール欠落・タイムアウトは監査失敗として扱う。
PASSは当該権限条件のみの成立であり、RLSポリシー内容の網羅性、公開データの
個人情報非包含、関数本体の安全性、実際の認証経路を証明しない。
本番でFAIL/UNKNOWNを確認した場合も自動修正・権限拡大をしない。

隔離PostgreSQLのCIは既存schemaと意図的な権限逸脱を用いて検査の感度を確認する。
意図的なGRANT、RLS無効化、RPC削除は使い捨てfixture限定。
本番の測定・認証や秘密情報監査は別工程。
