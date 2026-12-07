# NEXUS 5.0.9 地震・季節観測・暦拡張

263項目のうち174項目に取得または計算コードあり（11項目増、89項目未実装）。5.0.8e電力修正版を前提とし、既存のバックエンドを上書きしない差分。5.0.8の実保存は別途確認すること。

- jma_quake509: 気象庁のPULL型長期Atomフィード https://www.data.jma.go.jp/developer/xml/feed/eqvol_l.xml と VXSE53（https://xml.kishou.go.jp/xmlpull.html）。EQ.03/04/06/07。震度1以上の国内観測に関する掲載電文のみを地震IDで重複排除し、最新報・訂正・取消を処理。近畿は滋賀・京都・大阪・兵庫・奈良・和歌山の観測有無による。震源域で分類しない。フィード最古日を除外。完全な日別地震カタログではない。掲載なしの日はゼロとしない。フィード外に出た電文・取消後の既保存レコードの完全な訂正追跡は未実装。防災判断は公式情報を利用。
- jma_season509: 大阪管区気象台 https://www.data.jma.go.jp/osaka/kansoku/seibutsukisetsu.html 。BIO.01–05。公開表の全掲載年を、観測日付に保存（指定daysに限定しない）。落葉はイチョウとカエデの別系列。季節外の空欄はゼロにしない。
- astro_calendar509: AST.28 七十二候（略本暦名、正午JSTの太陽黄経5度区分、立春315度起点）、AST.29 惑星可視候補（朝夕の市民薄明時に高度10度以上の水星・金星・火星・木星・土星、天候・明るさ・地形を考慮しない）。Astronomy Engine 2.1.19。https://eco.mtk.nao.ac.jp/koyomi/ 。過去days日と未来7日。実際の可視性ではない。
- 既存の過去日参考値パネルでFIN.11/12/14–16・SW.14の取得元フィルターを修正。選択日当日の集計や日記JSONには加えない。

## 導入
ZIP内のルートファイルはリポジトリ最上位、world_backendと.github/workflowsは同名フォルダへ。既存のextra508.py/test_extra508.pyは変更しない。既存ワークフローを削除しない。Actions > World Log quake season and calendar 5.0.9 > probe / days=7 / source=all。ログを確認し、WORLD_509_ENABLED=true の設定後にcollect。定期実行07:50/19:50 JST（GitHub側の遅延あり）。SQL追加なし。

## 検証・限界
合成単体試験11件、既存75件、Chromium模擬表示、JS/YAML構文を確認。環境のDNS制約により外部実通信不可、astronomy-engine未導入のため実ライブラリ計算試験未実施。GitHubのprobeで検証する。河川・株価指数・全球気温は未実装。河川の数値配信については https://www.mlit.go.jp/river/event/main/datahaishin/index.html を確認。有償配信や取得制約を回避しない。
