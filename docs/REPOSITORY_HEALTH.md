# NEXUS リポジトリ品質の読み取り専用比較

並行開発中も、既存UI・収集・保存処理を変更せず構造上の変化を把握する。
既存の collector_inventory.py、legacy_inventory.py、check_config_aliases.py を置き換えない。

## 実行

リポジトリのルートで次を実行する。必要なコミットは事前に取得しておく。

```sh
python scripts/repository_health.py --ref HEAD
python scripts/repository_health.py --ref HEAD --base f302eeafae70fa9cce0b12ba0b37496a73c7d4b0
python -m unittest discover -s tests/quality -v
```

比較対象は Git commit に固定し、作業ツリーの未保存変更や一時ファイルを集計しない。
追跡済み通常ファイルの容量、著者管理JSと生成JS、テストファイル数、
workflow数、登録済みworkflowの存在、設定alias数、観測マスターの状態を集計する。
JSの差分は増加順に並べ、追加・削除も検出する。
設定値・Secrets・DB・ネットワークには接続しない。
Gitオブジェクトと既存マスターを読み取るだけで、ファイルの削除・変更やCIの設定変更を行わない。

## 解釈上の注意

- ファイル容量は複雑性や性能の実測値ではない。
- テストファイル数はテスト合格数やカバレッジではない。
- registry登録とファイル存在は、実際の共通runner利用や稼働を証明しない。
- catalog stageは保存率や真正性検証の完了率ではない。
- 未実装フラグを勝手に更新しない。観測データ品質監査は別工程。
- 既存CIの設定は変更していない。専用テストは上記コマンドで独立実行する。
- Pythonの標準ライブラリのみを使用する。

## 並行開発時の優先順位

1. 読み取り専用レポート・設計文書・独立テスト。
2. 既存動作を変更しない共通化・静的検査。
3. 他担当と変更範囲が重ならない内部改善。
4. 画面・収集・DBの変更は担当間の重複を解消し、専用PRで検証。

この順序は低影響の品質改善を優先するための作業方針であり、他PRを停止しない。
