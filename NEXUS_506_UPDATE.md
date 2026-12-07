# NEXUS 5.0.6 — 一括拡張（2026-12-07）

## 基準
ユーザー提供 `study-portal-main.zip` (commit b8c40999a91ed4b14f22099cccb85e60e7169f15) を使用。5.0.5の画面修正を統合し、潮位取得の既存修正版を保持。SQL・既存の学習データ・日記・認証・接続設定を変更しない。263項目の定義は全て維持。

## 実装状況
- ZIP時点の93項目 + 潮位6項目表示修正 = 99項目。
- 11取得元、36項目の追加経路（平均気温は既存項目に新規取得経路を追加、35項目は純増）。
- 合計134/263項目に取得・計算コードあり。保存値のある項目数、本番の取得成功率ではない。
- 残り129項目は未実装。候補提供元・確認事項を全件台帳およびGUIに保持。

## 配置・起動
1. 差分ZIPのルート10ファイルをリポジトリ最上位に上書き。`NEXUS_506_UPDATE.md` は説明書（任意）。
2. `world_backend/extra506.py`, `test_extra506.py`, `test_expanded.py`, `test_browser506.py` を `world_backend/` に配置。
3. `.github/workflows/world506-extra.yml` を `.github/workflows/` に配置。既存の4ワークフローは削除しない。
4. Actions `World Log extended 5.0.6` → Run workflow → main / probe / 7 / all。probeは書き込みなし。11ジョブの結果を個別確認する。
5. 提供元利用条件の確認・実通信結果の検証後、`WORLD_EXTRA_ENABLED=true` をRepository variableに設定。collectを実行。日次運用はJST 07:35と18:35。GitHub Actionsのscheduleは遅延しうる。部分失敗は他ジョブと分離する。未対応ソースを成功扱いしない。
6. Pagesデプロイ成功後、Portalを開いてバージョン5.0.6と潮位を確認。「保存済みデータを再読込」。

## 新規経路
|取得元|項目ID|
|---|---|
|om_extra_surface|WX.03,09,11,14,16,18,20; UP.27|
|om_extra_upper|UP.06,07,16,20,23|
|om_extra_conv|UP.26,30|
|om_extra_air|AIR.14|
|om_extra_marine|SEA.12,18,19|
|noaa_solar_daily|SW.01,02,05|
|noaa_kp_series|SW.12,15|
|noaa_plasma|SW.06,07,08,11|
|noaa_mag|SW.09,10|
|ecb_fx|FIN.07,08,09,10,23|
|usgs_japan_box|EQ.02|

予報・推算・速報を区別。前日差はモデル予報内の前日平均と当日平均の差。卓越風向は風速重み付きベクトル方向。LCLは地表空気塊の近似高度（地上高）。CINは抑制エネルギーの絶対値の最大。水蒸気量の1 kg/m²は1 mm換算。AQIはUS方式のモデル時別値の日最大。太陽風は最新有効1分値で日平均ではない。太陽日次データはUTC暦日、為替はECB欧州営業日基準、休場日は記録しない。日本周辺地震は固定矩形のUSGSカタログ件数であり、国内有感地震数ではない。

## 検証と制約
ローカルの既存気象・地震等13件、拡張既存10件、潮位4件、新規14件（合計41件）合格。YAML、JS構文チェック合格。ブラウザ模擬試験で潮位6項目と新規4項目の表示確認、全263項目台帳・日記連携を維持。天文ライブラリはこの環境にないため、天文実計算テスト再実行なし。ユーザーによる5.0.4本番表示は既に確認されている。外部API実通信はこの環境のDNS制約により未検証。新規ソースの通信・実DB書込はGitHub側でprobe/collectが必要。

関西電力の公式ページは確認したが、現行CSVの実ファイルと列を取得できず未実装。河川は観測所IDを確認したが現行時系列データ・再利用条件未確認。全球気温は全格子または観測網の対象定義が必要で、主要13都市の値では代替しない。株価等は再配布条件の確認が必要。社会/生物は週次・随時・季節・本人観察など、日次自動取得できないものをゼロとしない。

## 参照
- https://open-meteo.com/en/docs
- https://open-meteo.com/en/docs/air-quality-api
- https://open-meteo.com/en/docs/marine-weather-api
- https://services.swpc.noaa.gov/text/daily-solar-indices.txt
- https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json
- https://www.spaceweather.gov/products/solar-wind
- https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html
- https://earthquake.usgs.gov/fdsnws/event/1/
- https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html
- https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=306041286606130
