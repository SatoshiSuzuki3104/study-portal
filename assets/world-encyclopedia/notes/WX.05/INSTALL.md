# 導入時の確認

現在は作成中の候補。最新の本文・status・マスタ・旧manifest・基盤を再照合し、revisionが競合する場合は内容を統合し最大+1に修正。差分ZIPはリポジトリルート相対。本文とstatusおよび図版を同一コミットに含める。共有ファイル変更なし。公開前に実画面、数式、意味色、スマホ、キャッシュ、学習状態を検証し、完成承認後にstatusを更新する。

## 残りの受入試験（ネットワーク接続可能な環境で実施）

1. 最新リポジトリを取得して、適用前に `python world_backend/encyclopedia_contract/validate.py --repo /path/to/latest-repo --pack /path/to/unpacked-item-zip` および `python world_backend/encyclopedia_contract/editorial_validate.py --repo /path/to/latest-repo --pack /path/to/unpacked-item-zip` を実行する。
2. リポジトリルートから `python world_backend/extra510.py --source era5_climate510 --mode probe --days 1` を実行し、WX.05が出力されること、値・単位・日付を確認する。probeは保存しない。失敗時はエラーを記録し、作成中を維持する。既存collectの設定・環境変数は変更しない。
3. テスト環境で本文・status・図を同時適用し、実装のMathJax、意味色、4タブ、スマホ、暗色、現在値、比較、学習状態、キャッシュ、既存記事、整備一覧を確認。すべての必要な検証と承認後に本文content_statusとstatus JSONを一致させて更新する。
