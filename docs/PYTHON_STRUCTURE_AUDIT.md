# Python内部構造の読み取り専用監査

既存の repository_health.py、dependency_audit.py、legacy_inventory.py と責務を分け、
world_backend と scripts のPython内部構造を調べる。Git commit固定のため作業ツリーは変更しない。

```sh
python scripts/python_structure_audit.py --ref HEAD
python -m unittest discover -s tests/quality -p test_python_structure_audit.py -v
```

- ローカルimport候補、曖昧な参照、循環参照候補をJSON出力する。
- importの流入がないモジュールはレビュー候補に限る。CLI、Actions、動的import、外部利用を確認するまで削除禁止。
- docstringを除いた関数本体のASTが完全一致し、30ノード以上のものを重複候補にする。引数、デコレータ、外部状態、業務上の意味が異なる場合は共通化しない。
- 条件付きimportや実行されない分岐も含むため、循環候補は実行時エラーの証明ではない。
- テスト、外部ライブラリ、JavaScript、SQL、DB、ネットワーク、Secretsは対象外。
- 既存の品質ゲートは変更しない。独立した NEXUS audit verification が専用テストを実行し、0件のテストを失敗扱いとする。
- CIは固定checkoutの構造を分析し、JSONを成果物として保存する。循環参照候補は再発防止テストで0組を要求する。重複・未参照候補はレビュー対象に限る。
- `entrypoint_evidence` は未参照候補の `__main__` ガード、Actions YAML、収集レジストリ、シェル、Python内のパス文字列を分類して出力する。行番号と参照種別だけを報告し、内容や設定値は出力しない。
- 一意のベース名による一致も候補に含む。コメント、テスト、文字列、動的な経路を区別しきれないため、参照は実行の証明ではない。参照なしも削除の根拠ではない。
- `test_repository_has_no_static_cycle_candidates` はGit HEADを監査する。CIのcheckoutまたはローカルでコミット済みの内容が対象で、未コミット変更は対象外。

## 改修前の判断

呼び出し元、入力・出力契約、例外処理、観測単位・時刻・データ種別、
既存の回帰テストと他PRの変更範囲を確認してから個別PRで共通化する。
監査結果だけで削除・移動・名称変更は実行しない。
