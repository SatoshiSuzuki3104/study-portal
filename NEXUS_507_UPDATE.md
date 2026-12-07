# NEXUS Ver.5.0.7 — 国債・資源価格・宇宙天気

5.0.6aの参考値表示と5.0.6の修正版を基礎に、11項目・9取得元を追加。263項目の台帳を維持する。145項目に取得経路あり（本番稼働確認済みの件数ではない）。残り118項目は未実装。既存SQL・個人データ・従来ワークフローは変更不要。

## 追加項目
- FIN.11 財務省の日本10年国債主要年限金利（%） https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm
- FIN.12 米国10年国債コンスタントマチュリティ利回り（%）：Board of Governors / FRED DGS10
- FIN.14 WTI現物（USD/bbl）：EIA / FRED DCOILWTICO
- FIN.15 Brent現物（USD/bbl）：EIA / FRED DCOILBRENTEU
- FIN.16 Henry Hub天然ガス現物（USD/MMBtu）：EIA / FRED DHHNGSP
- SW.03 GOES 0.1–0.8nm X線観測最大（W/m²）
- SW.04 GOES掲載フレア最大クラス（該当イベントがない日は空欄）
- SW.16、SW.17 NOAA閾値によるS/R相当レベル（公式警報ではない）
- SW.18、SW.19 GOES積分陽子（>=10MeV）・電子（>=2MeV）フラックスの取得範囲内最大

FREDの元データと利用条件： https://fred.stlouisfed.org/legal/ 、各 series の注記。公開データのみを個人の非商用学習目的で利用し、出典を付与する。財務省の第三者権利等の注意事項も運用時に確認する。相場の日付は提供元の観測日。休日・未公表日はゼロ補完しない。GOESはJST日集計で、当日は部分日、過去も品質・欠測に留意。約7日分のローリング製品で古い日は復元できない。データの値はサンプルで実証しておらず、実HTTPの動作試験が必要。

## 導入
1. 差分ZIPを解凍し、ルートのファイル、world_backend配下のファイル、.github/workflows/world507-extra.ymlを対応する場所に上書き/追加。既存ファイルやワークフローを削除しない。
2. GitHub Actionsで World Log finance and space 5.0.7 を開き、probe / days=14 / source=all。9ジョブのログを確認。probeはDBに書き込まない。
3. 全取得元を確認してから Repository variable WORLD_507_ENABLED=true を作成し、collect / days=14 / source=all。既存のWORLD_SUPABASE_URL・WORLD_SUPABASE_SECRETを利用。定期処理は設定上07:20・19:20 JST（GitHubの遅延あり）。
4. Portalを再読込し、当日値・参考値・取得元・集計期間を確認。SQLの追加実行は不要。

## 検証
合成データ単体テスト：新規11件、既存13+10+14+4件合格。JavaScript構文、YAML構文、ブラウザ模擬表示（既存10項目+新規3項目）、台帳263項目を確認。実API通信・Supabase保存・定期運用は未検証。天文ライブラリ再試験は未実施。金融・宇宙天気以外の未実装項目（関西電力、河川等）は本版で追加していない。国交省水文水質DBの自動取得制約を尊重し、許諾された代替手段を要調査。
