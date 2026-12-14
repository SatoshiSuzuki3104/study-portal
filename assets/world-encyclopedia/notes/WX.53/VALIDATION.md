# WX.53 VALIDATION rev1

## 実施
- 固定マスタ・main個別items未登録・台帳予約 #249 comment 7551439767照合。
- Open-Meteo DWD ICON説明、公開Meteorology.swiftの経験式、BOM用語集、気象庁気温Q&A、環境省WBGT、Open-Meteoライセンス、日英Wikipedia取得確認。Wikipedia出典不足表示を明記。
- extra520.pyを実読し、icon_global、Asia/Tokyo、24時刻、単位検査、欠測時出力なし、最小を照合。公開コードとAPI稼働版は未突合。
- 本文4875字、20章、4深度、図・参照ID、25問、JSON往復、item/status整合を簡易検査。二時刻の式はJS数値計算。仮想値のみ、帰属保持。
## 未実施
- 正式validator、独立校閲・全計算監査、実機・実描画、正式CI、実予報・観測突合、稼働版・個別利用条件、実通信保存公開。正式マージは統合担当。
- 前回CI run48304203970 は3/4合格、書式のみ tests/browser/test_discovery.py のruff format不合格。担当外ファイルを変更せず統合担当へ報告。

## 追加検算
- 公開経験式の水蒸気圧を再計算し、小数第2位表示を統一。本文の近似値を修正。独立校閲ではない。
