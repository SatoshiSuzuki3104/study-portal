# 観測マスターの変更追跡（読み取り専用）

PR #130の独立品質レポートに追加する。既存のnexus_catalog.pyの検証を再利用し、
マスター・ブラウザ投影・収集・保存・CI設定を変更しない。
PR #27のデータ分類・真正性監査を置き換えない。

```sh
python scripts/catalog_metadata_audit.py --ref HEAD
python scripts/catalog_metadata_audit.py --ref HEAD --base f302eeafae70fa9cce0b12ba0b37496a73c7d4b0
python -m unittest discover -s tests/quality -p test_catalog_metadata_audit.py -v
```

分類別の項目数・stage・未設定単位、空欄単位、対応済みフラグの未設定単位、
同分類の正規化名称の重複候補、追加・削除ID、変更されたフィールド、
単位の変更前後を出力する。名称候補の統合や単位の自動修正は行わない。
空欄単位は文字列等では正当な場合がある。stageや対応フラグは保存・真正性を
証明しない。旧コミットに同じマスター形式が存在する範囲で比較する。

## 2026-12-08の実測スナップショット

比較基準: f302eeafae70fa9cce0b12ba0b37496a73c7d4b0
監査対象: a4e0ec318deef93a1edf3a854406753a46b70de3

- 700項目、29分類。ID追加・削除なし、21項目のメタデータ変更。
- 単位の変更12項目（いずれも旧「未設定」からの変更。空欄の2件を含む）。
- 単位「未設定」57項目、空欄11項目、対応済みフラグの「未設定」0項目。
- 同分類内のNFKC・空白正規化名称の一致候補0組。
- adapter_unverified 638項目、not_implemented 62項目。
- 未実装フラグ内訳: AIR 6、RIV 15、PWR 2、FIN 13、BIO 8、SOC 13、GLB 5。

上記は指定SHAのマスター内容を読み取った結果であり、最新本番保存率ではない。
収集担当が作業中の項目を自動的に変更しない。原典・保存値・観測地点の照合は別工程。
