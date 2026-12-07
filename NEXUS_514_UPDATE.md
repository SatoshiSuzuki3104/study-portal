# NEXUS 5.1.4 — 大気化学・風力・高層気象・水循環

## 更新内容
5.1.3の台帳単位修正と海象単位修正をベースとする差分。既存309項目を保持し、新規30項目を追加（合計339、取得・計算コードあり263、未実装76）。本番取得・保存済みの件数ではない。

- AIR.16–23: PM2.5、PM10、NO2、SO2、CO、O3、AODの日最大（時別モデル値）、PM2.5/PM10の日平均濃度比。
- WND.01–06: 地上80/120/180mの日平均風速と標準密度1.225kg/m³の理論風力密度。発電実績・設備容量・発電量ではない。
- UP.38–45: 925/300hPa相対湿度、925hPa高度、700/500hPa風向円平均、925hPa温位、700–500/850–700hPa気温減率。
- WX.49–52: 大規模系降雨、対流性降雨、日内最大3/6時間降水量。
- SOIL.13–16: 0–81cm厚さ加重水分、0–1cm水分日較差、6/18cm地温日較差。

## 導入
ZIPの相対パスどおり、GitHub main に配置する。ルートのworld500.js・world500-catalog.js・world500_catalog.json・world502_ledger.csv/json・sw.jsを更新する。world_backendには新規extra514.py・test_extra514.py・test_browser514.py、.github/workflowsにはworld514-extra.ymlを追加。メインHTMLとアイコンは含めないため、ページタイトルの版番号は5.1.3のままでも観測機能は利用できる。並行変更があるJS・sw.jsは差分統合が必要。

1. Actions → world514-extra.yml → Run workflow → main / probe / days 7 / all。実際の対象は当日を含む最大3日間。降水積算の入力のみ翌日0時まで必要なので1日多く要求。
2. ログの `missing date/metric` を確認。単位不明、欠測、列不正は関連項目を保存しない。他の有効項目は取得継続。全欠測なら失敗、部分欠測なら警告とpartial（collect時）。緑色でも全項目取得とは限らない。
3. 問題なければ repository variable `WORLD_514_ENABLED=true` を追加し、main / collect / days 7 / all。既存のSupabase URL/secretを利用。SQL変更不要。

## 検証と制限
- 新規単体試験14件。新規込み拡張試験115件、collect 13件、expanded 10件、tide 4件、計142件合格。旧天文ライブラリ依存試験は未実行。
- Chromium模擬DBで101項目を観測画面・日記へ表示、339カタログ維持。JS・YAML構文チェック済み。
- 既存309行のJSON台帳は単位修正版と完全一致。新規ID・名称・変数/集計記述/単位の完全一致重複なし。意味上は日平均と日最大、高度・深さ、計算目的を区別。全既存項目の科学的同義性を完全に証明したものではない。
- 公式仕様: https://open-meteo.com/en/docs/air-quality-api 、 https://open-meteo.com/en/docs/dwd-api 。CAMS GlobalおよびICON Globalの予報値。API実通信とSupabase実保存は未検証。非商用利用前提。供給されない指標は欠測。河川実測など既存の未実装76項目は残る。
