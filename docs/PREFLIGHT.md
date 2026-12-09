# NEXUS CI事前検査（Preflight）

統合台帳 #249 のもとで、既存の品質ゲートを変更せず、ローカルで失敗を早期検出する。

## 開発担当の手順

Python 3.12 / Node 22 の環境で、リポジトリのルートから実行する。

```sh
python -m pip install -r tests/requirements-core.txt -r tests/requirements-style.txt
npm ci --ignore-scripts --no-audit --no-fund
python scripts/code_quality.py --format
```

整形後は差分をレビューし、他担当の変更や意図しない生成物の変更を取り込まない。必要な変更だけをステージしてから実行する。

```sh
python scripts/preflight.py --fail-fast
python tests/test_preflight_hook.py -v
python -m unittest discover -s tests/quality -p test_preflight.py -v
```

事前検査は読み取り専用。9種類の検査を単一のPythonエンジンで実行する。通常モードは全件診断、--fail-fastは最初の失敗で停止し終了コードを伝達する。既存のbash scripts/ci_preflight.shは互換入口で、検査定義は重複させない。Node.jsの試験対象はPython側で展開するため、シェルのglob展開に依存しない。未ステージ変更、未追跡ファイル、検査失敗を非ゼロ終了で通知する。既存のGitHub CI全合格、競合解消、統合担当の承認は引き続き必須。

## 任意の自動化

ローカルcloneで以下を一度実行すると、コミット前に同じ検査を起動する。

```sh
python scripts/install_preflight_hook.py
```

既存のpre-commitフックやcore.hooksPathは上書きしない。標準Gitフックを実行できる環境が必要。pythonコマンドの代わりに別の実行ファイルを使う場合はNEXUS_PYTHONに指定する。解除時は自分が導入したNEXUSフックだけを削除する。既存のフックがある場合は管理者が内容を確認して手動で統合する。

GitHub APIやWeb UIから直接作成したコミットにはローカルフックが適用されない。該当担当は事前検査の実行結果を明示し、実行環境がない場合は未実施と報告する。フックを全担当に強制適用したとは扱わない。

## 95%目標の定義（提案）

対象はmain向けPRの初回NEXUS quality gate実行。PRごとの最初の完了実行について、合格数を合格＋不合格＋その他の非成功完了数で割る。取消・skip・未実行は別掲し、取消を除いた参考値も併記する。最初の失敗を再実行で上書きしない。直近30日、対象件数と対象期間を必ず併記し、最低20件未満は参考値とする。目標は95%以上であり、現時点の実績ではない。

本番データの完全性・原典照合の監査は別の指標とし、合格率を上げる目的で品質ゲートを緩和しない。集計の自動化は別途レビューする。
