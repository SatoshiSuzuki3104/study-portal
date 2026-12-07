# NEXUS 5.0.8 電力・地磁気拡張

5.0.7の和暦修正を維持。263項目中163項目に取得コードあり（18項目追加、100項目未実装）。今回の18項目は合成データ試験のみで、現行公開ファイルとの実通信は未検証。従来のDB・個人データ・既存ワークフローは削除しない。

## 取得元
- kansai_demand: 関西電力送配電でんき予報CSV。公開列定義 https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html 。候補URL https://www.kansai-td.co.jp/yamasou/juyo1_kansai.csv は過去の公開資料から特定。現行アクセス・利用条件の確認が必要。
- kansai_mix: 関西エリア月別需給実績CSV。公式案内 https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html 。候補URLパターン https://www.kansai-td.co.jp/interchange/denkiyoho/area-performance/eria_jukyu_YYYYMM_06.csv は過去の公開資料から特定。現行ファイルの列・単位・URLの実証はprobeで行う。不明な単位は推測しない。
- kyoto_dst: 京都大学 WDC Kyoto HAPI https://wdc.kugi.kyoto-u.ac.jp/hapi/ 、hour_dst/dstValue。非商用学習・出典表示、提供元の利用規則に従う。速報・暫定値を含む。

## 定義
PWR.01 最新実績、02 日最大（当日は取得範囲のみ）、03 日電力量（全24時間/48区間のみ）、04 当日ピーク予測、05 同時刻の供給力想定、06 使用率、07 算定予備率（公式広域予備率ではない）、08–17 電源別最新30分平均・正味蓄電池/連系線、SW.14 日内最低Dst。供給力は発電実績合計とは区別する。PWR.18–20、河川等は今回未実装。過去日・未公表・欠測にゼロを挿入しない。

## 導入
差分ZIPのルート、world_backend、.github/workflowsを対応する場所に上書き。world507-extra.ymlなど既存ワークフローは残す。Actions > World Log power and Dst 5.0.8 > probe / days=7 / source=all。3ジョブの取得結果・欠測・利用条件を確認してから WORLD_508_ENABLED=true を設定し collect を実行。定期実行は07:45・19:45 JSTを設定（GitHub側の遅延あり）。SQL追加不要。probeは書き込みなし。現行CSVへのアクセスに失敗した場合はURL・列を再調査する。

## 試験
新規合成単体試験6件、既存55件、JS構文、YAML構文、模擬ブラウザ表示合格。天文ライブラリ試験、外部通信、本番保存・表示・定期実行は未検証。
