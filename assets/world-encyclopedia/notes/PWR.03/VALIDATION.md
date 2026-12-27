# PWR.03 r1 独立校閲用検証記録

対象：固定 main `bd6a40d57734c4b1eb49c7e38ff7a575b08720b8`、2026-12-26 JST、AI執筆・自己検証。個別本文・statusは未収録で、旧manifestにも有効本文なし。本文・status r1/作成中として差分パックに収録。既存教材への上書きなし。

## 主張単位の証拠

| 主張・式・図 | 原典・版・確認範囲 | 判定 |
|---|---|---|
| でんき予報の当日実績は1時間平均で万kW、時刻ラベルは区間開始 | [関西電力送配電・CSV項目説明](https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html)／[取り扱い](https://www.kansai-td.co.jp/denkiyoho/siteinfo.html)、2026-12-26掲載本文確認 | 定義一致。原典にある形式例の全列・日次実績は未検証。 |
| エリア需給実績の30分値は平均電力を基礎とする | [関西電力送配電・需給実績](https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html)、2026-12-26本文確認 | 一致。実CSV全48区間は未取得。 |
| W=J/s、1 MWh=3.6 GJ、電力積分、平均電力×区間長 | [BIPM SI Brochure 9th ed. v4.01, Table 4](https://www.bipm.org/documents/20126/41483022/SI-Brochure-9-EN.pdf/2d2b50bf-f2b4-9661-f402-5f9d66e4b507?download=true&t=1780410776583&version=7.0#page=51) 原典表確認。積算・換算・誤差上限は原典の次元から独自導出。 | 次元、算術、条件確認。 |
| JST日、24/48区間、DERIVED、万kW×10、欠測と重複、30分側の条件 | [固定main extra508.py](https://github.com/SatoshiSuzuki3104/study-portal/blob/bd6a40d57734c4b1eb49c7e38ff7a575b08720b8/world_backend/extra508.py) ROUTES, rec, demand_points, parse_demand, parse_mix 確認。 | 現行実装と一致。実通信・保存・配信未確認。 |
| 仮想日量336 GWh、日平均14 GW、負荷率77.8%、換算1.2096 PJ、二粒度2時間例26,000 MWh、負荷移行600 kWhなど | すべて自作仮想値。Python Decimal/Fractionで22条件を別計算。 | 22/22合格。実測ではない。 |
| 図版4点 | 独自作成した静的SVG、外部画像・グラフの転載なし。仮想条件を明記。Inkscape各図PNGレンダリング後にラベル・軸・数値・欠測を目視照合。 | 4/4画像化・目視確認。アプリ内表示・スマホ可読性は別途確認が必要。 |
| Wikipedia導入 | 日本語電力量、英語Kilowatt-hour の上位概念説明を確認、独自記述。 | 外部画像・逐語転載なし。 |

## 構造検証（リポジトリ全体ではない）

GitHub APIで固定mainのマスタ、旧manifest、メインHTML、既存validate.py、2 schema、content-validator.jsを取得し、各ファイルのGit blob SHAを照合一致。全checkoutではなく、検証に必要な限定ソースを復元したもの。

- 現行 `validate.py --repo <限定参照> --pack <差分>`：PASS（20章、text/key 4,906字、数式7、図4、確認問題25、出典5）。
- 現行ブラウザ側 `valid528` と `validStatus528` を Node VM で実行：両方PASS。
- 自作数値例の独立算術：22/22。図版のSVG XML安全性とファイル実在は既存validate.pyでPASS。
- ZIPパス・CRCを配布時に確認。

## 未実施・停止条件

- Gitの直接取得は `SSL certificate problem: self-signed certificate in certificate chain` で失敗。TLS検証を無効化せず、完全checkout/preflightを未実施とした。部分検査で代替しない。
- Chromium起動は `/usr/lib/chromium/chromium: not found` で失敗。実アプリの4タブ、学習深度、数式、キャッシュ、PC/iPad/スマホ、Safariの検証未実施。
- 原典日次CSV・保存値との照合、独立学術校閲、法令の個別照合、CI、正式統合、Pages本番確認は未実施。法令数値の主張や過去問出典の断定は行っていない。
- 作成中の状態維持。件数への加算・検証済みへの昇格は実統合・必要な検証に従う。
- FINAL-00受入前に最新mainと対象IDの再競合照合、パック検証、完全preflight、正式CI、中央直列統合、公開本文・図・学習データ保全確認を実施すること。

## 同日追補：完全checkoutでの統合準備

- 提供された信頼済みCAを指定してTLS検証を維持したGit取得に成功。固定mainの全700 IDを正式audit-ledgerで検査し、個別本文398、未収録302、作成済み10、作成中388を確認。
- 上記ZIPのCRCを検証し、完全checkoutに対してPWR.03原稿パックおよびPWR.02・PWR.21との併合パックを現行正式validatorで再検査してPASS。PWR.03本文・図版・statusは原パックのまま。独立学術校閲および実アプリ・原CSV・CI・公開検証が済んだことを意味しない。
