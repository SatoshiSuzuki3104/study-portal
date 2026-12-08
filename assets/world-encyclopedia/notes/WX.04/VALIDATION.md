# WX.04 気温（時別）｜編集・受入記録
2026-12-08（日本時間）。単位 ℃、重要区分。制作契約 Ver.3.1、基盤5.2.8。契約の基準commitは3febbd3f1ddc66e522839da1e73ac5796b43b8de。現行リポジトリHEAD d6db05dc818063603375bf2e325fae0f1f78678bを取得し、マスタ、分類本文、個別本文、status、実レンダラーを照合した。現行リポジトリの個別本文・statusはrevision 2。前回納品3から4へ更新。旧分類の1を上書きする共有ファイルは含まない。

## 読む目的
「日最高・日最低を毎正時の記録から再現できるか」を、同日の二枚の大阪の表で検証する。熱交換・移流→感温部の応答→正時標本→日集約→施設判断の順に追う。読後には、有効時刻の照合、標本から言える温度幅の計算、盤内温度上昇に必要な追加記録の特定ができる。B05でWX.01/02の極値、03の平均、05/06の平年差と役割を区別。

## 構成と計算
固定20章・4タブ。モデルの定義、実測、標本化、比較、自治体の設備利用を扱うため、標準目標12,000字を選択。必須下限8,000字。図注・問題を除く機械実測は下表。
|区分|非空白字数|
|---|---:|
|basic|2327|
|theory|4119|
|evaluation|3433|
|practice|2895|
|合計|12774|
意味タグは最重要4、原理4、実務4、注意5、発見4。問い01～10の回答位置は順にB01、B01、B02、B03、B05、T02、T04、E01、E04、P01。T05は変化率・欠測・応答・積算・移流の5例、P02は図書館・浄水場・受変電盤・学校・屋外作業の5事例。P05は基礎、原理、計算・読解、実務、考察各5問。Q11～15は3 K/h、16℃、26.32℃、4 K·h、−3.6 K/h。Q19は400 W。Q21は公表最高11.2℃で超過が判明し、時間は不明。大阪24値の和200.6、平均8.3583…、最大・最小10.2/5.2、公表最高・最低11.2/4.7。元データと再現手順はE03。欠測なし、補間なし、時系列図の線だけが視覚補助。

## 図の審査
登録・参照・実体は21点。教育用の自作SVG。仮定・出典・代替テキストは本文JSONにも格納。視点は時間曲線、空間断面、測定回路、体系図、熱流断面、区間積算、実測比較。写真はSENSORの公式説明に誘導し、再配布条件の個別確認を要する画像は転載せず、自作通風筒断面を使用。
- hidden-peak／B01／時間・比較グラフ：仮想例。正時29℃でも中間で31℃。直線は説明用。
- direction／B01／時間・比較グラフ：仮想比較。同じ相対時刻の温度と傾きを比較する。
- height／B02／空間断面：地上2mを例示した概念断面。縮尺不同。
- diurnal／B03／時間・比較グラフ：仮想規格化曲線。日射ピーク12時、気温15時。
- front／B03／時間・比較グラフ：仮想の前線・冷気流の候補。原因は気温のみで特定不能。
- gap／B04／時間・比較グラフ：仮想例。2時欠測を0℃や補間値として記録しない。
- same-summary／B05／時間・比較グラフ：仮想4標本。両系列とも平均16℃、最小12℃、最大20℃。
- family／B05／体系図：概念上の集約と平年差。実際の系列一致は要照合。
- advection／T01／空間断面：温度勾配が右向きで風も右向き。固定点に低温側の空気が入る模式図。
- response／T02／時間・比較グラフ：仮想一次モデル、τ=60秒。
- shield／T03／装置断面：特定製品ではない概念断面。遮蔽と通風により放射の影響を低減。
- rtd／T03／回路図：理想化回路。リード抵抗・自己発熱・入力誤差は別途検討。
- alias／T04／時間・比較グラフ：周期2h・位相0の仮想例。正時値はすべて20℃。
- biased／T04／時間・比較グラフ：仮想例。昼の高温が欠けると有効平均が低下する。
- degree-hour／T05／時間・比較グラフ：各標本を1hの区間代表値と仮定し、超過は4 K・h。
- day-boundary／E01／時間軸比較：同日ラベルの標本集合は端点が異なる。JST24時＝翌日0時。
- osaka／E03／時間・比較グラフ：気象庁の1〜24時の実測気温を再作図。点間は直線補間。欠測なし。
- inversion／E04／時間・比較グラフ：仮想鉛直分布。逆転時には高度と気温の関係が逆になる。
- load／P01／時間・比較グラフ：仮想規格化値。起動や利用スケジュールで負荷ピークが異なる。
- wall／P03／建築断面：仮想の定常熱貫流。日射・換気・蓄熱・潜熱は含めない。
- range-osaka／E03／同一温度軸での範囲比較。上下の線の長さの差は、正時標本から見えなかった温度幅。OSAKA・DAYによる。

## 主張と一次資料
各URL・節・参照日は本文JSONのreferences。参照日は2026-12-08。
|主張・箇所|原典|対象範囲|
|---|---|---|
|B02・T03 地上2mの時刻別モデル値|OM・OMH|Hourly Parameter Definition・再解析モデル。大阪の実測、予報の初期時刻とは区別|
|B04・T03 地上観測と通風筒|JMA・SENSOR|気象官署の地上観測／白金抵抗型の構造。個別の現場機種に一般化しない|
|B02・E01 時刻と日平均|TERM・STATS|気温の用語・統計種別。異なる日界に適用しない|
|E03 大阪の正時値と日統計|OSAKA・DAY・CSV|大阪、2024年1月1日、1～24時と同日の日別表。年や全国の代表値ではない|
|施設の負荷と測温|T02、P01・P03の工学モデル|仮想の定常条件、顕熱、局所熱収支。実施設の設計値・法令・機器定格には用いない|

## 表示と判定
現行のworld-encyclopedia.jsと同梱MathJaxをChromiumで起動。入力はマスタ対応の1件・データなしの試験用アダプター。HTTP応答には現行ファイルと本パックを使用。本番個人データは使用していない。
- 360、390、1024 pxで各4タブ5章、日英Wikipediaリンク2件、全図decode、問題25件と最初の解答展開を確認。理論13、評価3、実務4の数式SVG（インライン含む）。ダイアログの横方向のはみ出し0。図中文字の境界をSVG viewBoxと照合。
- 同時納品の基盤更新を適用した試験環境で、ダーク・標準・緑・セピア各テーマを360/390/1024 pxで試験。全21図、全4タブ、数式、25問、キーボード操作、5色と文字コントラスト4.5対1以上、横はみ出し0を確認。390 pxの明暗スクリーンショットも目視確認。実機タッチ、本番の個人学習同期、公開サイトのPWA更新は未実施。
- 構造＝PASS、編集機械＝PASS。実行は契約同梱の python validate.py --repo <現行checkout> --pack <展開先> と python editorial_validate.py --repo <現行checkout> --pack <展開先>。ZIP展開後にも両方を再実行。snapshotでも照合。本文ZIPはID別ファイルのみ。共通描画処理は別の基盤更新ZIPに収録。

## 編集自己審査
|項目|得点|改訂の根拠と残る制約|
|---|---:|---|
|科学|19/20|大阪の二表で極値を照合。時定数・移流を再計算。気象過程の寄与分離には観測追加が必要|
|文章|18/20|冒頭の問いをE03の公表値とQ21で回収。理論章は数式の前提知識を要する|
|専門|14/15|周期応答・再解析・予報リードタイムを復元。非線形な熱応答の同定は対象外|
|視覚|13/15|積算図を段階値・面積に修正し実測比較図を追加。小画面で細部の拡大が必要な図あり|
|実務|9/10|設備引継ぎ・測定位置・外気顕熱を具体化。実案件の定格や法規は扱わない|
|データ|9/10|24点と独立の日統計を再集計。単日で季節統計は扱えない|
|問題|5/5|5分類25問、計算と反証条件を照合。独自作問|
|出典|4/5|9原典。温度計の構造と日別極値を追加照合。装置写真のライセンス個別審査は未実施|
自己評価91/100。独立審査・公開サイトでの検証は未実施。本文・構造・編集機械・対象表示の確認を終え、同時納品の基盤更新との組合せを前提にstatusを作成済みへ更新。検証済みという状態は使用しない。公開リポジトリへのコミット・デプロイは行っていない。

## revision 4 の追加検証
意味タグの許可リスト、未知タグ・旧key・複数タグの先頭判定、通常text、数式付きkey、HTML文字列の安全表示を確認。旧記事の回帰試験ではWX.03/04の個別ファイルを404にして旧分類本文を明示的に検査した。キャッシュ試験はWX.01を固定fixtureにして現在の編集状態に依存しない条件にし、改訂・同一revisionの競合・不正JSON・別ID分離・オフライン復元を検査。Cache Storageと個人保存はモック。元の回帰試験をそのまま実行した際の旧記事件数・状態の前提不一致は、上記fixture設定で解消。

dark 360 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
dark 390 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
dark 1024 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
light 360 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
light 390 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
light 1024 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
green 360 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
green 390 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
green 1024 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
sepia 360 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
sepia 390 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
sepia 1024 PASS: colors/contrast/tabs/math/21 figures/25 quizzes/keyboard/no overflow
PASS: legacy/unknown/multiple tags/ordinary text/inline math/HTML escape

PASS: two independently added IDs, metadata-only index, revision isolation, stale/equal-conflict/invalid JSON rejection, mocked Cache Storage across fresh loader/offline, subdirectory routing

PASS: audit icon
PASS: dashboard icon, narrow card
PASS: missing icon remains blank
PASS: local MathJax equations, matrix, 2 working simulations
PASS: three new entries, figures, actual sample array, gap handling, zero value, partial aggregate exclusion
PASS: missing nested manifest/category/SVG fallback, subdirectory URL, card and detail icon
PASS: 700 IDs, 6 drafts + 4 authored entries, lazy files, all tabs, MathML/SVG, no fake current, source links, navigation, mock personal store, strict history, missing/partial/revision, 30-day stats, no extra tab queries, mobile and index

---

# WX.04 気温（時別） r5 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 ℃、revision 4→5、status 作成済み。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 154 | 1 | — | — |
| L2 | 801 | 3 | — | — |
| L3 | 4868 | 6 | 5 | 8 |
| L4 | 16262 | 21 | 25 | 18 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.04.json、status/WX.04.json、notes/WX.04/CHANGELOG.md、notes/WX.04/VALIDATION.mdのみ。

出典：
- Weather Forecast API: https://open-meteo.com/en/docs
- Historical Weather API: https://open-meteo.com/en/docs/historical-weather-api
- 地上気象観測: https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- 気温、湿度: https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html
- 気象観測統計の解説 第4章: https://www.jma.go.jp/jma/kishou/know/stats/dounyu_4.html
- 過去の気象データ・ダウンロードの使い方: https://www.data.jma.go.jp/risk/obsdl/top/help1.html
- 大阪 2024年1月1日 1時間ごとの値: https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php?block_no=47772&day=1&month=01&prec_no=62&view=p1s&year=2024
- 大阪 2024年1月 日ごとの値（主な要素）: https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?prec_no=62&block_no=47772&year=2024&month=1&day=&view=p1
- 地上気象観測の概要: https://www.data.jma.go.jp/kousou/obs_second_div/surface/index.html
