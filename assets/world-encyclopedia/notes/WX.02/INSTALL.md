# WX.02 Ver.3.1 revision 6 の導入

## 使用する2つのパック

1. 本文：NEXUS_WX.02_Ver3.1_r6.zip。本ZIPのassetsをリポジトリ直下に重ねる。WX.02だけの25ファイルで、共有JS・マスタ・manifestは変更しない。図の参照は検証済みの-r5.svgを継続する。
2. 共通の色対応：NEXUS_Encyclopedia_5Color_Update.zip。WX.04制作で作られた既存パックを共用する。すでに同パックを適用済みなら再適用不要。初回のみworld-encyclopedia.jsを適用し、CHANGELOG.mdは先頭の5色更新節を既存履歴に追記する。

色対応後JSのSHA-256：45395246d5aaeb76b471ae9b31b7cd0077412f29cec07a0eb4e17b503d5022a5。
比較基準のJS：339aef7f80a65114b90598d2e1b7142c8923f6d759bfb0f69cac1704e9e37979。
別の色対応パックや新しい共有JSがすでにある場合は丸ごと上書きしない。semanticKeyColors、semanticKeyClass、rich526のkey描画、initのテーマCSSの差分だけを確認して統合する。

## 改訂番号と公開

公開mainの取得済み版はrevision 2、直前の制作版はrevision 5。本稿はitem/statusともrevision 6。適用先が6以上なら内容を比較し、必要に応じて現行最大+1に両方を揃えて再検証する。公開・コミットは本制作では行っていない。

契約のvalidate.pyとeditorial_validate.pyを適用先に対して実行する。既存のGitHub Pages公開手順で反映後、オンラインで再読み込みする。SQL、APIキー、Actions変数、probe、collectの変更は不要。

## 残る画面確認

最低気温を開き、360px・390px・PC幅で確認する。4タブに各5章、導入のWikipediaリンク2つ、図20点、数式12点、理解度チェック25問が表示され、末尾の解答も開くこと。標準・薄緑・セピア・ダークで5色タグと本文が読めること。横はみ出し、図の欠落、数式エラー、キーボード操作を確認する。

この実画面確認は環境制限で未完了。コード検査や別項目の表示結果をWX.02の表示合格に置き換えていない。確認完了まではstatus「作成中」を維持する。戻す場合は本適用前のWX.02 item/statusへ戻す。色対応を戻す場合は適用前の共有JSへ戻す。
