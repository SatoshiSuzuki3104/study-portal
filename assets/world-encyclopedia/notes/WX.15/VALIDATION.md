# WX.15 平均風速　制作・検証記録
2026-12-08 JST。標準項目。単位 m/s。基準コミット 3febbd3f1ddc66e522839da1e73ac5796b43b8de。制作契約3.1、データ契約1、wrapper 5.2.4、基盤想定5.2.8。snapshotではmanifest未作成・file nullのため初稿revision 1。改訂時はGitHub HEAD da2e62b5936f8abbb8b7da6970e5fdbfbe8e81f0 と照合。正式マスタ・台帳・旧manifest・個別本文とstatusを点検。現行にWX.15の本文はなく、納品済み初稿1に続く改訂2とした。

## 編集メモ
中心命題は「平均風速の意味は、どこで測った速さを、どの時間と順番でまとめたかで決まる」。読者が抱きやすい誤解は、日平均が弱い日に強風はない、というもの。大阪の日平均5.0と最大瞬間47.4から入り、速度の記録→平均窓→日表→動圧・エネルギー→設備判断を結ぶ。WX.16は最大化、WX.17は短時間ピークを受け持つ。読後は①時間窓と地点を特定、②大阪の一時間を再集計、③設備判断に欠けた資料を指摘できる。観測・統計・公共設備を横断するため標準目標12,000字を選択。合格下限8,000字と区別する。

## 集計
非空白text/keyのみ 12115 字。基本 2472、理論 3593、評価 3096、実務 2954 字。P05は問題専用。各タブ5章。5分類各5問で計25問。全問独自作問。5数式、T05の5例、P02の5事例。タグ {'【最重要】': 3, '【原理】': 4, '【実務】': 5, '【注意】': 4, '【発見】': 4}。問い01〜10は順にB01・B02・B03・B05・T01・T03・E01・E02・E05・P03で提示し同章で回答した。

## 照合した出典と根拠
- DAY　気象庁「大阪 2018年9月・日ごとの値」　3〜5日の平均・最大・最大瞬間と起時。2026-12-08確認。https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=9&prec_no=62&view=a4&year=2018
- TEN　気象庁「大阪 2018年9月4日・10分ごとの値」　13時50分〜14時40分の平均・最大瞬間。2026-12-08確認。https://www.data.jma.go.jp/stats/etrn/view/10min_s1.php?block_no=47772&day=04&month=09&prec_no=62&view=&year=2018
- FAQ　気象庁「風について」　時刻に対応する風速・表示単位。2026-12-08確認。https://www.jma.go.jp/jma/kishou/know/faq/faq2.html
- MAX　気象庁「最新の気象データ・風の資料の見方」　日最大風速の定義と統計期間。2026-12-08確認。https://www.data.jma.go.jp/stats/data/mdrr/wind_rct/legend.html
- HIST　気象庁「気象庁における瞬間風速の観測方法の変更について」　2007年10月26日発表、3秒平均への変更。2026-12-08確認。https://www.jma.go.jp/jma/press/0710/26a/syunkan1026.html
- SENSOR　気象庁「風向風速計」　風車型の構造・観測点の写真。2026-12-08確認。https://www.data.jma.go.jp/okinawa/kansyo/kansoku/ground/wind.html
- FCST　Open-Meteo「Weather Forecast API」　Hourly variables・wind_speed_10m、単位指定。2026-12-08確認。https://open-meteo.com/en/docs
- ARCH　Open-Meteo「Historical Weather API」　Reanalysis datasets・地上10 m風。2026-12-08確認。https://open-meteo.com/en/docs/historical-weather-api
- DOE　米国エネルギー省「Small Wind Guidebook」　Power equation、年間発電量、立地条件。2026-12-08確認。https://www.energy.gov/cmei/systems/windexchange/small-wind-guidebook
- TERM　気象庁「風」　風向と強さに関する予報用語。2026-12-08確認。https://www.jma.go.jp/jma/kishou/know/yougo_hp/kaze.html

台帳・カタログは契約同梱snapshotのWX.15を参照。風速計の写真はSENSORで確認できる。個々の写真の再配布条件は確定していないため、実物は原典で参照し、同梱は説明用の自作側面図とした。物理式は仮定を添えて原稿内で導出。仮想事例は個別施設の運用規程・法的基準を示さない。

## 図版点検
- osaka／B01　大阪の一日を三通りに読む。上から日平均、日最大、日最大瞬間。横棒の長さはすべて同一のm/s尺度。2018年9月4日の実測。 根拠：気象庁・日別表［DAY］を基に作図。
- clock／B02　15時の値が見ている区間。横方向は時刻。薄灰の一時間のうち緑色の最後の十分だけを集計する。毎正時の値の例。 根拠：気象庁［FAQ］に基づく概念図。
- wake／B03　塔屋と風速計の位置関係。左から風が当たる屋上断面。塔屋直後の渦と、風上側の計器位置に注目。流線・寸法は定性的な模式。 根拠：著者作図・障害物後流の概念。
- windows／B04　一分ずらした二つの窓。各棒の幅は十分。重なりは九分。下の棒だけが右端の一分を取り込むため平均が変わり得る。 根拠：気象庁［MAX］から作成。
- reverse／B05　向きが逆でも風は吹く。上・下はそれぞれ同時間。矢印の長さは5 m/s。合成ゼロでも速さの平均は5 m/s。 根拠：著者計算・仮想例。
- area／T01　面積が同じ長方形を探す。横軸は分、縦軸はm/s。1分間12、9分間2の仮想波形。橙線までの長方形も面積は同じ。 根拠：著者計算・T01。
- triangle／T02　折れ線と直線を測り比べる。東に3、北に4の成分ベクトルの和。折れ線は7、直線は5。等時間平均はそれぞれ二で割る。 根拠：著者作図・直角三角形の仮想例。
- sensor／T03　風車型計器の二つの動き。左が風上。回転するプロペラと胴体の向きを決める尾翼を追う。寸法・機構は簡略化した側面図。 根拠：沖縄気象台［SENSOR］を基に独自作図。
- gap／T04　最後の一分だけ不明なら。左から各一分。九区間が2 m/sで最後だけ不明。仮定する最後の上限が全体平均の上限を左右する。 根拠：著者計算・T04。
- power／T05　風速が同じ平均でも変わる量。一定4 m/sと等時間2・6 m/sを比較。棒は三乗平均（m³/s³）。変動側が1.75倍。仮想比較。 根拠：著者計算・T05、DOE。
- peakclock／E01　ピークが所属する十分間。横軸は14:00からの経過分。区間終端より七分早い所に日最大瞬間の起時がある。 根拠：気象庁［DAY・TEN］から作図。
- contrast／E02　倍率と差は違う順位を返す。上段が大阪の9月3日と4日の観測。下段は微風の仮想例。倍率が大きい方で絶対差は小さい。 根拠：気象庁［DAY］と著者計算。
- hour／E03　大阪・強風の一時間を分解する。左から各十分区間の終端（日本時間）。二列は同区間の異なる統計。観測波形を点間で補間していない。 根拠：気象庁［TEN］2018年9月4日から作図。
- nonlinear／P01　平均風速から消える発電の差。仮想的に密度一定、損失なし。風が運ぶ単位面積当たりのエネルギー流束を4 m/s時＝1で規格化した。 根拠：DOEの関係式に基づく著者計算。
- cascade／P03　二重に平均すると重みが変わる。等間隔三標本を二個ずつ移動平均し、その二平均を再び平均。元の真ん中の標本に両端の二倍の重みが付く。 根拠：著者導出・線形平均の模式。
15点とも自作。時系列・区間図、棒グラフ、風場の断面、計器の構造、ベクトル幾何、処理模式を区別。全SVGを360pxと390pxでラスタライズし、文字の幅を検査、縮小一覧でも全図を確認した。これは図単体の確認。

## 数値の照合
大阪47772、2018-09-04 JST。E03の元表6行を終端13:50から14:40で抽出。平均列合計114.4÷6＝19.066…、最大瞬間列の最大47.4。日表は5.0／27.3／47.4で、後二者の起時は14:11／14:03。採用範囲の風速に欠測なし。欠けた場合は同じ1時間として再集計しない。モデル系列の値は混入させていない。
T05の再計算：2対8分の平均4.0、18 km/h＝5.0 m/s、窓更新4.6 m/s、動圧平均12.0 Pa対9.6 Pa、三乗平均112対64。計算問題Q11〜15を独立に算術照合。順に10.0、3.0、4.0と＋2.0、19.1、3.6（m/s）。Q24は3.2〜5.2 m/s。その他の正答は問題ごとに参照章を表示。欠測の仮定、丸め、測定高さ、風向規約を区別。

## 審査記録
執筆者の自己審査。科学19/20（速度の非線形平均を再計算、個別局の露出条件は未評価）、文章18/20（大阪の問いを時間別表で回収、理論は密度が高い）、専門14/15（計器・重み・不確かさ、機種固有誤差は扱わない）、視覚13/15（実測図と仮想図の分離、測器は簡略図）、実務9/10（調査書・監視受入れ、施設固有の基準は未照合）、データ10/10（同一局二表と手計算）、問題5/5（25問の根拠と参照章）、出典5/5（公式表・技術資料と章の対応）。合計93/100。改善・再点検では窓終端と生起時刻、表示丸めからの再構成、三乗平均と実機出力の違いを明示。独立の人間による査読は未実施。

## 技術検査・判定
python spec/validate.py --snapshot --pack pack：PASS。python spec/editorial_validate.py --snapshot --pack pack：PASS。ZIP展開後も同じ2検査を実行。JSON、図参照、重複、パス、対象外ファイル、数式字句を検査。数学的意味は原稿と再計算で確認。
## 改訂2の現行実装試験
対象リポジトリの構造検査・編集検査に合格。展開後に --repo live --pack verify2 で両検証器を再実行。原稿12,115字。状態は個別記事「作成済み」。原稿と図・問題は初稿と同一。

現行ソースの世界観測画面と百科事典をChromium 158で実行。公式テストの観測記録・ユーザー保存先を隔離した環境で世界観測の検索欄からWX.15解説ボタンを押下。現行の共有JS単体では5タグすべて同色。以前の5色更新ZIPの元JSのSHA-256は現行JSと一致（339aef7f80a65114b90598d2e1b7142c8923f6d759bfb0f69cac1704e9e37979）。その既存更新JS（45395246d5aaeb76b471ae9b31b7cd0077412f29cec07a0eb4e17b503d5022a5）を試験環境に組み合わせた。個別ZIPに共通JSは同梱しない。

実装画面試験結果：Wikipedia導入の表示順、4タブ各5章、全15図の読み込み・デコード、5数式のMathJax SVG描画、全25問の展開・解答、5種の意味色を確認。360／390／1280 px × 標準・暗色・薄緑・セピアの12条件で試験し、ダイアログの横はみ出しなし。色は各タグのCSS計算済み文字色を取得した。PC幅とスマホ幅の検証はブラウザ上のビューポート変更。実機タッチ・公開サイトへの配備は対象外。
キーボードのHomeで基本タブに移動。実測なしでは「未取得」。テストユーザーで学習中を設定し、他記録の番兵値は保持。個別記事の確認済みキャッシュへの格納と記事通信を遮断して再度開く試験を実施。実DB・クラウド同期、本番PWAを丸ごとオフライン起動する試験は含まない。独立した人間による統合承認は未実施。
判定：構造・編集機械・編集自己審査・対応基盤での画面試験は合格。5色基盤の適用が公開先での色表示の前提。現行HEADそのままでは5色の受入条件を満たさない。

## 格納パス
- assets/world-encyclopedia/figures/WX.15/area.svg
- assets/world-encyclopedia/figures/WX.15/cascade.svg
- assets/world-encyclopedia/figures/WX.15/clock.svg
- assets/world-encyclopedia/figures/WX.15/contrast.svg
- assets/world-encyclopedia/figures/WX.15/gap.svg
- assets/world-encyclopedia/figures/WX.15/hour.svg
- assets/world-encyclopedia/figures/WX.15/nonlinear.svg
- assets/world-encyclopedia/figures/WX.15/osaka.svg
- assets/world-encyclopedia/figures/WX.15/peakclock.svg
- assets/world-encyclopedia/figures/WX.15/power.svg
- assets/world-encyclopedia/figures/WX.15/reverse.svg
- assets/world-encyclopedia/figures/WX.15/sensor.svg
- assets/world-encyclopedia/figures/WX.15/triangle.svg
- assets/world-encyclopedia/figures/WX.15/wake.svg
- assets/world-encyclopedia/figures/WX.15/windows.svg
- assets/world-encyclopedia/items/WX.15.json
- assets/world-encyclopedia/notes/WX.15/CHANGELOG.md
- assets/world-encyclopedia/notes/WX.15/INSTALL.md
- assets/world-encyclopedia/notes/WX.15/VALIDATION.md
- assets/world-encyclopedia/status/WX.15.json

---

# WX.15 平均風速 r3 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 m/s、revision 2→3、status 作成済み。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 171 | 1 | — | — |
| L2 | 855 | 3 | — | — |
| L3 | 3890 | 5 | 5 | 3 |
| L4 | 15603 | 15 | 25 | 5 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.15.json、status/WX.15.json、notes/WX.15/CHANGELOG.md、notes/WX.15/VALIDATION.mdのみ。

出典：
- 大阪 2018年9月・日ごとの値: https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=9&prec_no=62&view=a4&year=2018
- 大阪 2018年9月4日・10分ごとの値: https://www.data.jma.go.jp/stats/etrn/view/10min_s1.php?block_no=47772&day=04&month=09&prec_no=62&view=&year=2018
- 風について: https://www.jma.go.jp/jma/kishou/know/faq/faq2.html
- 最新の気象データ・風の資料の見方: https://www.data.jma.go.jp/stats/data/mdrr/wind_rct/legend.html
- 気象庁における瞬間風速の観測方法の変更について: https://www.jma.go.jp/jma/press/0710/26a/syunkan1026.html
- 風向風速計: https://www.data.jma.go.jp/okinawa/kansyo/kansoku/ground/wind.html
- Weather Forecast API: https://open-meteo.com/en/docs
- Historical Weather API: https://open-meteo.com/en/docs/historical-weather-api
- Small Wind Guidebook: https://www.energy.gov/cmei/systems/windexchange/small-wind-guidebook
- 風: https://www.jma.go.jp/jma/kishou/know/yougo_hp/kaze.html
