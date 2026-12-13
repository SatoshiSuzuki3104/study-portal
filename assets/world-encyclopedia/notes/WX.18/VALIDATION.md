# WX.18 初稿検証記録
基準main 792eed2cba5ca476e25bb534f43c8bd6c78789ae。固定A担当ID・名称・単位・既存個別/旧分類/manifest未作成・関連13PR直接パス重複なし（全93PR全差分監査ではない）。
系列：om_extra_surface候補。extra506.pyのdirection()は有効な正風速のペアについてΣv sinθ, Σv cosθを計算しatan2で0〜360°に変換。合成長が重み合計の1e-6未満ならNone。FCST。最頻風向ではない。本番保存未確認。
初稿増補後 {"id":"WX.18","body":4588,"wiki":247,"figures":6,"math":10,"quiz":25,"refs":7,"chapters":20}（本文text/keyのみ）。4深度・20章、図/数式/出典/章参照、関連ID、資格met、item/status一致。現行JSON Schemaの主要キーワードを用いたJS構築時検査と参照照合を実施（正式Python validatorではない）。原典公表表と定義を参照、仮想計算例を明示。基準WX.01との質的全面比較、全主張別出典監査、独立レビュー、SVG/MathJax・アプリ個別実描画、端末・テーマ、正式validate.py、最新CI、実取得・本番保存・マージ・公開は未確認。作成中・Draft。公式指標カード・共通ファイル変更なし。
