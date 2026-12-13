# NEXUS 依存関係と静的セキュリティ監査

既存のアプリケーション・収集・保存・CIの動作を変更しない独立監査。
Git commitを固定して読み取り、外部サービスへ接続しない。

```sh
python scripts/dependency_audit.py --ref HEAD
python -m unittest discover -s tests/quality -p test_dependency_audit.py -v
```

確認範囲: Actionsの外部参照（40桁コミット、バージョンタグ、その他）、
workflow直下のpermissions宣言の有無、requirementsの固定・include・
hash宣言の有無、npm直接依存とlockの一致。参照先の設定値や認証情報は出力しない。
既存のcollector_inventory.pyやcheck_config_aliases.pyを置き換えない。

## 限界

- 文字列パターンによる限定的な棚卸し。一般的なYAML/requirements解析器ではない。
- ローカルAction、Docker参照、インラインpip install、推移的依存は未監査。
- hashの存在はhash照合の成功を意味しない。
- permissionsの宣言は実効権限の証明ではない。
- CVE・供給網安全性、Actionsの実行互換性、Supabase本番RLSは別途検証する。
- 既存依存の更新・Action固定・権限変更は一切実施しない。

## SQL定義確認（2026-12-08）

world_backend/setup.sqlおよびmigration_502.sqlに観測関連テーブルのRLS有効化、
anon/authenticatedの読み取り許可とservice_roleへの書き込み権限、
収集RPCの実行権限をservice_roleへ制限する記述を確認した。
公開読み取りの内容・実際の適用状況・既存の追加ポリシー・
RPCの実効権限は本番側で別途検証が必要。学習データの権限監査は未実施。

今回のCIログには旧Node.js世代を対象とするActionの警告がある。
今後、互換性と安全性を個別確認して更新する。現時点では変更しない。
