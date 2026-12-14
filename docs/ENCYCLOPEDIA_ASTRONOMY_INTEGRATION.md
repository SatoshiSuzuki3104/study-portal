# 地球観測百科事典の天文・宇宙教材統合台帳

対象は35教材。共通契約は `contract_version: 1` の項目JSON・ステータスJSONと、基本解説・原理と数式・数値の評価・実務と資格の4タブ。各教材の概要、章、学習深度、出典、図版、確認問題は教材IDのリンク先にまとまっています。単位が空欄の項目はマスター上の文字列型です。

## 教材一覧

本文列は章数と本文ブロック数。図版は参照数（共用数）、出典は教材内の参照ID。確認問題は解答付きのブロック数です。すべての教材について契約・図版・数式を検査し、T・S は関連する領域の回帰を表します。移植元の編集メモは `assets/world-encyclopedia/notes/<教材ID>/` に残しています。

### 熱構造・鉛直シア（#416）

| 教材ID・本文カード | 単位 | 本文章 / ブロック | 数式 | 図版 | 出典ID | 確認問題 | テスト |
| --- | --- | ---: | ---: | ---: | --- | ---: | --- |
| [UP.31](../assets/world-encyclopedia/items/UP.31.json) 850–500hPa 鉛直風シア | m/s | 20 / 20 | 9 | 6（0） | O, J1, J2, N, S, A | 25 | A / T |
| [UP.32](../assets/world-encyclopedia/items/UP.32.json) 850–500hPa 気温減率 | ℃/km | 20 / 20 | 9 | 6（0） | O, J1, J2, N, G, P | 25 | A / T |
| [UP.33](../assets/world-encyclopedia/items/UP.33.json) 925–850hPa 鉛直風シア | m/s | 20 / 20 | 9 | 6（2） | O, J1, J2, N, S, A | 25 | A / T |
| [UP.34](../assets/world-encyclopedia/items/UP.34.json) 700hPa 温位 | K | 20 / 20 | 9 | 6（0） | O, D, N, R, T, L | 25 | A / T |
| [UP.35](../assets/world-encyclopedia/items/UP.35.json) 500hPa 温位 | K | 20 / 20 | 9 | 6（3） | O, D, N, R, T, L | 25 | A / T |
| [UP.36](../assets/world-encyclopedia/items/UP.36.json) 850hPa 水蒸気混合比（水面基準近似） | g/kg | 20 / 20 | 9 | 6（0） | O, N, C, P, V, U | 25 | A / T |
| [UP.37](../assets/world-encyclopedia/items/UP.37.json) 700hPa 水蒸気混合比（水面基準近似） | g/kg | 20 / 20 | 9 | 6（3） | O, N, C, P, V, U | 25 | A / T |

### 太陽の出入り・南中・可照時間（#416）

| 教材ID・本文カード | 単位 | 本文章 / ブロック | 数式 | 図版 | 出典ID | 確認問題 | テスト |
| --- | --- | ---: | ---: | ---: | --- | ---: | --- |
| [AST.01](../assets/world-encyclopedia/items/AST.01.json) 日の出時刻 | JST | 20 / 20 | 9 | 6（0） | D, J, W, A, E, S, T | 25 | A / T |
| [AST.02](../assets/world-encyclopedia/items/AST.02.json) 日の入り時刻 | JST | 20 / 20 | 9 | 6（3） | D, J, W, A, E, S, T | 25 | A / T |
| [AST.03](../assets/world-encyclopedia/items/AST.03.json) 太陽南中時刻 | JST | 20 / 20 | 9 | 6（1） | D, J, W, A, E, S, T | 25 | A / T |
| [AST.04](../assets/world-encyclopedia/items/AST.04.json) 太陽南中高度 | ° | 20 / 20 | 9 | 6（0） | D, J, W, A, U, R | 25 | A / T |
| [AST.05](../assets/world-encyclopedia/items/AST.05.json) 日の出方位 | ° | 20 / 20 | 9 | 6（1） | D, J, W, A, U, R | 25 | A / T |
| [AST.06](../assets/world-encyclopedia/items/AST.06.json) 日の入り方位 | ° | 20 / 20 | 9 | 6（3） | D, J, W, A, U, R | 25 | A / T |
| [AST.07](../assets/world-encyclopedia/items/AST.07.json) 可照時間 | s | 20 / 20 | 9 | 6（0） | D, J, W, A, S, U, E | 25 | A / T |
| [AST.08](../assets/world-encyclopedia/items/AST.08.json) 可照時間前日差 | s | 20 / 20 | 9 | 6（0） | D, J, W, A, S, U, E | 25 | A / T |

### 薄明・大気光学（#436）

| 教材ID・本文カード | 単位 | 本文章 / ブロック | 数式 | 図版 | 出典ID | 確認問題 | テスト |
| --- | --- | ---: | ---: | ---: | --- | ---: | --- |
| [AST.09](../assets/world-encyclopedia/items/AST.09.json) 市民薄明開始 | JST | 20 / 20 | 9 | 6（0） | D, T, U, A, N, C, W | 25 | A / T / B |
| [AST.10](../assets/world-encyclopedia/items/AST.10.json) 市民薄明終了 | JST | 20 / 20 | 9 | 6（1） | D, T, U, A, N, C, W | 25 | A / T / B |
| [AST.11](../assets/world-encyclopedia/items/AST.11.json) 航海薄明開始 | JST | 20 / 20 | 9 | 6（1） | D, T, U, A, N, C, W | 25 | A / T / B |
| [AST.12](../assets/world-encyclopedia/items/AST.12.json) 航海薄明終了 | JST | 20 / 20 | 9 | 6（1） | D, T, U, A, N, C, W | 25 | A / T / B |
| [AST.13](../assets/world-encyclopedia/items/AST.13.json) 天文薄明開始 | JST | 20 / 20 | 9 | 6（1） | D, T, U, A, N, C, W | 25 | A / T / B |

### 月の地平座標・地心距離（#444）

| 教材ID・本文カード | 単位 | 本文章 / ブロック | 数式 | 図版 | 出典ID | 確認問題 | テスト |
| --- | --- | ---: | ---: | ---: | --- | ---: | --- |
| [AST.19](../assets/world-encyclopedia/items/AST.19.json) 月南中時刻 | JST | 20 / 20 | 9 | 6（0） | D, C, U, A, H | 25 | A / T |
| [AST.20](../assets/world-encyclopedia/items/AST.20.json) 月南中高度 | ° | 20 / 20 | 9 | 6（3） | D, C, U, A, H | 25 | A / T |
| [AST.21](../assets/world-encyclopedia/items/AST.21.json) 月出方位 | ° | 20 / 20 | 9 | 6（0） | D, C, U, A, Z | 25 | A / T |
| [AST.22](../assets/world-encyclopedia/items/AST.22.json) 月入方位 | ° | 20 / 20 | 9 | 6（4） | D, C, U, A, Z | 25 | A / T |
| [AST.23](../assets/world-encyclopedia/items/AST.23.json) 地球月距離 | km | 20 / 20 | 9 | 6（0） | C, A, N, J, G | 25 | A / T |

### 太陽距離・月相・暦（#447）

| 教材ID・本文カード | 単位 | 本文章 / ブロック | 数式 | 図版 | 出典ID | 確認問題 | テスト |
| --- | --- | ---: | ---: | ---: | --- | ---: | --- |
| [AST.24](../assets/world-encyclopedia/items/AST.24.json) 地球太陽距離 | AU | 20 / 20 | 9 | 6（0） | A, N, U, K | 25 | A / T |
| [AST.25](../assets/world-encyclopedia/items/AST.25.json) 次の朔時刻 | JST | 20 / 20 | 9 | 6（0） | A, M, P, W | 25 | A / T |
| [AST.26](../assets/world-encyclopedia/items/AST.26.json) 次の望時刻 | JST | 20 / 20 | 9 | 6（2） | A, M, P, W | 25 | A / T |
| [AST.27](../assets/world-encyclopedia/items/AST.27.json) 二十四節気 | 節気 | 20 / 20 | 9 | 6（0） | A, S, T, E | 25 | A / T |
| [AST.28](../assets/world-encyclopedia/items/AST.28.json) 七十二候 | — | 20 / 20 | 9 | 6（1） | A, S, T, E, H | 25 | A / T |

### 惑星・流星群・宇宙天気（#454）

| 教材ID・本文カード | 単位 | 本文章 / ブロック | 数式 | 図版 | 出典ID | 確認問題 | テスト |
| --- | --- | ---: | ---: | ---: | --- | ---: | --- |
| [AST.29](../assets/world-encyclopedia/items/AST.29.json) 惑星可視情報 | — | 20 / 20 | 9 | 6（0） | P, V, T | 25 | A / T / S |
| [AST.30](../assets/world-encyclopedia/items/AST.30.json) 流星群活動予定 | — | 20 / 20 | 9 | 6（0） | M, G, I, R | 25 | A / T / S |
| [SW.01](../assets/world-encyclopedia/items/SW.01.json) 太陽黒点数 | 個 | 20 / 20 | 9 | 6（0） | D, S, C | 25 | A / T / S |
| [SW.02](../assets/world-encyclopedia/items/SW.02.json) F10.7太陽電波フラックス | sfu | 20 / 20 | 9 | 6（0） | D, C, F, U | 25 | A / T / S |
| [SW.03](../assets/world-encyclopedia/items/SW.03.json) 太陽X線フラックス | W/m² | 20 / 20 | 9 | 6（0） | X, L, B | 25 | A / T / S |
## 統合と重複照合

- 比較元は `main` の `f40bb9001311b21a5f21baad6562cddf18dd0baa`。上の5件のPR headと、調査時点で他に開いていた30 PRの差分を比較。取り込み対象と同じパスおよび別パスへの同一SVGの追加は、現行main・他の30 PRにはありませんでした。カタログにある観測ID・短い基準説明と、既存のAST.14–18、UP.30、UP.38以降、SW.20の教材を参照し、今回の登録には含めていません。#233は天文計算の別PRとして扱いました。
- 対象内の同じSVG 30ファイルは、元の教材IDにある1枚を共用。180ファイルを210箇所から参照します。キャプション、代替文、出典の注記を各教材に保持。内容が似ていても数値・幾何・目盛が異なる図（例：二十四節気と七十二候の目盛）は個別に保全しました。
- 同じ章で繰り返す本文を掲載元への参照に統合し、「関連観測項目」から掲載元を開けます。薄明の自治体設備に関する共通解説はmainのAST.14「P03 公共施設・自治体業務への応用」を参照します。元の各本文文がmainまたは統合教材のいずれかに残ることを機械照合しました。式と確認問題は当該教材での復習と演習に使用するため、教材ごとの出題文脈を保持しています。
- #436のモバイル気象CI修正は世界観測ブラウザ用です。最新main側のテストには後続変更があるため、天文・宇宙教材の統合対象から外しました。元PRの変更と検証メモはそれぞれの履歴で参照できます。

## 科学・原典・図版の照合

| 領域 | 照合した事項 |
| --- | --- |
| 熱構造とシア | 気象庁の潮岬 2026-09-10・09-26 09 JSTの925・850・500 hPaを照合しました。850–500 hPaの風ベクトル差は8.767・18.307 m/s、925–850 hPaでは8.464・2.361 m/s。高度差で割った量の単位は s⁻¹。環境気温減率4.829・4.963 ℃/km、乾燥温位302.47・314.73 K、水面近似の水蒸気混合比8.853・3.276 g/kgを独立再計算しました。前二者のベクトル差と気温減率は公表観測を入力にした計算で、温位と混合比の値は仮想例です。 |
| 太陽の出入り・薄明 | 国立天文台の大阪暦で6月21日・12月21日の出入り、南中、方位、高度と近傍日を照合しました。固定版Astronomy Engineを同じ地点で実行し、12月21日の日没はコードの分表示16:50、国立天文台は16:51でした。時刻差を記録し、モデルと分表示の丸めを同一視しない扱いを維持。薄明は国立天文台・USNOの太陽中心 −6°・−12°・−18°と、朝夕の通過方向を確認。仮想図の時刻は緯度35°と南中12時を固定して再計算しました。 |
| 月の座標・距離 | 国立天文台の通常の月出入りは中心基準、USNOとSearchRiseSetは上辺基準。イベント時の月中心方位と出入りの判定条件を区別します。JPLのau定義とNASAの代表近遠地点距離を確認しました。固定版エンジンで月の時刻・座標・距離を実行し、12月24日の大阪で当日の上方通過がない場合も確認しました。異なる出入り規約で得た値の全日比較は残っています。 |
| 太陽距離・暦 | 太陽距離は光行時間補正を有効にした地心ベクトルのノルム。朔・望までの概算式は現在の黄経差から目標まで順方向に進む残り角で修正しました。日平均角速度の式に時間の分母を明記しました。国立天文台2026年暦要項の朔・望と節気を照合。固定版エンジンで12月8日正午から次の朔12月9日09:52 JST、12月23日正午から次の望12月24日10:28 JSTを再現しました。春分の区分も3月20日正午は啓蟄、3月21日正午は春分となることを確認しました。七十二候は歴史資料とNEXUSの5°区分を参照。 |
| 惑星・流星群・宇宙天気 | 惑星の10°は計算上の候補判定。流星群の一般活動暦と2026年の予想極大、暗空・天頂に換算するZHRを区別。NOAA Daily Solar Dataの12月14日02:25 UT発行版で12月7・8日UTCのSESC 96・86とF10.7 125・121 sfuを再確認しました。SESCは相対指数で、sfuはスペクトル放射照度（10⁻²² W m⁻² Hz⁻¹）。GOESの0.1–0.8 nm帯・1分平均と、取得済み時点から求めるJST日内最大を区別しました。 |

主要原典は教材内の出典欄に掲載しました。公表値・仮想値・模式図を分類し、図版の出典注記と照合。SVGのXML、参照先、SHA-256と外部画像参照の有無を確認し、既存MathJax設定で数式も検査しました。元PRの図版真正性はリポジトリ内の自作図注記と現物の構成に基づく確認です。

### 検査と残件

- **A** — 35件の正式JSONバリデータ、ステータス・カタログ一致、図版参照、元PR本文・数式件数・確認問題の保全照合。ChromiumでSVG 180枚と重複を除いた数式171式を描画。
- **T** — `world_backend/test_astro504.py` の9件と固定版2.1.19を用いた大阪・暦の再計算。
- **B** — `world_backend/test_encyclopedia_contract528.py` で、通常の百科事典画面から共有図を表示。メタデータの遅延読み込み、改訂、オフライン復旧の既存回帰も実行。
- **S** — 宇宙天気の既存監査と、今回のNOAA原表・製品仕様の読み取り照合。
- 統合元の出典URL 63件のうち61件は初回HTTP取得に成功。AMS論文の表示は403で、Crossrefの書誌までを別途確認。カナダ政府F10.7の補正仕様ページは503で、補正系列の詳細は未照合です。12月9日発行のNOAA旧版ファイルは未回収で、同じ観測日を含む12月14日発行版で日次値を照合しました。
- 教材は「作成中」。全記述の独立専門校閲、全日・全地点の公表値比較、本番収集・保存、公開後の検証は未実施です。

[国立天文台用語解説](https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html)・[大阪6月暦](https://eco.mtk.nao.ac.jp/koyomi/dni/2026/s2806.html)・[大阪12月暦](https://eco.mtk.nao.ac.jp/koyomi/dni/2026/s2812.html)・[朔弦望](https://eco.mtk.nao.ac.jp/koyomi/yoko/2026/rekiyou263.html)・[二十四節気](https://eco.mtk.nao.ac.jp/koyomi/yoko/2026/rekiyou262.html)・[USNO](https://aa.usno.navy.mil/faq/RST_defs)・[NOAA日次原表](https://services.swpc.noaa.gov/text/daily-solar-indices.txt)・[GOES仕様](https://www.spaceweather.gov/products/goes-x-ray-flux)
