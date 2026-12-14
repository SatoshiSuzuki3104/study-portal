# NEXUS 静的API・DB契約索引

[生成済み索引](API_DB_GENERATED.md)から、認証・同期、観測取得・保存、AI接続の宣言を固定コミットの該当行へたどれます。入力・応答の詳細と制約の初版は [Issue #527](https://github.com/SatoshiSuzuki3104/study-portal/issues/527) を参照してください。

## 使用方法
Python 3.10以上とGitが必要です。リポジトリルートで実行します。

```sh
python scripts/doc_contract_inventory.py --ref HEAD
python scripts/doc_contract_inventory.py --ref HEAD --format markdown
python scripts/doc_contract_inventory.py --base <old-commit> --ref HEAD
python -m unittest discover -s tests -p test_doc_contract_inventory.py -v
python -m unittest discover -s tests -p test_doc_freshness.py -v
```

CLIはGitオブジェクトから固定9ファイルを読み、標準出力に結果を出します。差分では抽出候補の追加・削除・件数変更・行移動を区別します。抽出候補に差がなくても、対象blobが変われば再校閲が必要です。

## 検証範囲と制約
簡易正規表現による候補抽出です。SQLブロックコメント、引用識別子、テンプレート、文字列連結や動的経路には未捕捉・誤検出があり得ます。`fixture` は隔離試験の定義、`source` はリポジトリの宣言です。本番配備、RLSの実効権限、意味的な互換性は個別の検証が必要です。生成結果は公開前に内容を確認してください。

## 生成済み索引の更新と照合

対象ソースをコミットし、そのコミットから索引を生成します。出力をレビューしたうえで索引を別コミットに含め、整合性を確認します。

```sh
python scripts/doc_contract_inventory.py --ref HEAD --format markdown > docs/API_DB_GENERATED.md
# 内容確認・文書コミット後:
python scripts/doc_contract_inventory.py --ref HEAD --check-doc docs/API_DB_GENERATED.md
```

- 終了コード `0` は対象blobと生成文書の一致を示します。
- `1` は文書の不一致または対象blobの変更を示します。対象ソースを再校閲してください。
- `2` は文書・基準コミット・対象ソースの取得不能や基準コミットが祖先に含まれない場合です。浅いクローンでは基準コミットまでの履歴が必要です。

自動化する場合は既存品質ゲートで全履歴を取得し、非必須の報告から始める設計です。誤警報率と実行時間を測定した後、中央統合担当が必須化を判断します。
