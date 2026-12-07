# NEXUS 5.1.0 — 平年差・自転・潮回り・再エネ・暗号資産

263項目中183項目に取得・計算コードあり（+9、残り80）。暗号資産2項目は公開DBでの保存・表示条件確認まで書込停止。実運用済み件数ではない。

- era5_climate510: WX.05/06 と BIO.08/09。Open-Meteo Historical API https://open-meteo.com/en/docs/historical-weather-api 。ERA5同一格子1991–2020年の同月同日の平均日最高/最低を計算し、同じモデルの日別再解析値から引く。2/29は閏年のみ。気象庁観測局平年値とは別。取得期間末尾はJST当日−7日。1月1日からの日平均気温の代数和および日平均10℃超過分の積算（℃・日）を算出。日が欠ける場合は積算を保存しない。基準10℃は汎用の例で植物種別閾値ではない。基準期間は10年単位の3リクエスト、現年は年初から対象日まで。外部APIの範囲/レート制約未検証。
- iers_lod510: EQ.15。IERS/USNO Bulletin A finals2000A.daily https://data.iers.org/products/eop/rapid/daily/finals2000A.daily 、LOD_A列80–86、単位ms、UTC日界・観測側のIフラグのみ、速報値。https://maia.usno.navy.mil/products/bulletin-a 。予測は保存しない。
- kansai_renew510: PWR.18。既存の5.0.8eの電源別取得を再利用し、同一最新30分の太陽光・風力・一般水力・バイオマス合計をその4区分＋火力＋原子力の6区分合計で割る。地熱・その他・連系線・揚水・蓄電池を含まない参考比率、公式の全電源再エネ比率ではない。https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html 。
- tide_phase510: SEA.06。Astronomy Engine 2.1.19 による月太陽黄経差、JST 0時、MIRC方式の潮名推算。https://www.mirc.jha.or.jp/online/w/w-tide/knowledge/SN-det.html 。境界資料 https://www.koyomi8.com/moonage_doc.html 。観測された大阪港の潮差ではない。
- gmo_btc510/gmo_eth510: FIN.20/21。GMOコインPublic API https://api.coin.z.com/docs/ 、現物のBTC・ETH/JPY日足終値、取引所日界の開始日のJST日付。確定した足だけ記録、リアルタイム価格ではない。公開DBへの保存・再配布条件は未確認なので、通常collectではスキップ。許諾を確認した場合のみ WORLD_510_MARKET_ALLOWED=true で書込を許可する。取引API、APIキーは使わない。

## 導入
ZIPのルートファイルはGitHubの最上位、world_backendと.github/workflowsは同名フォルダへ。既存ワークフローやSQLの変更なし。Actions > World Log climate rotation and markets 5.1.0 > probe / days=14 / source=all。ログを確認後、WORLD_510_ENABLED=true を追加してcollect。定期実行07:55 JST（遅延あり）。暗号資産は上記別途許可がない限りcollectではスキップ。

## 検証
新規8件・既存86件（天文実ライブラリ試験を除外）を実行。新規を含め単体94件合格。JS/YAML構文、Chromiumの21項目模擬表示と日記表示合格。外部APIの実通信、天文ライブラリ実計算、本番保存・定期収集は未検証。株価指数、河川、全球気温、JEPX、社会統計は未実装。河川有償データ配信を回避しない。旧版バックエンドの取得処理を変更しない。
