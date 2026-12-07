# WX.03 平均気温 Ver.3.1 r4 検証記録

## 判定

- 構造検査 PASS。編集機械検査 PASS。取得した現行リポジトリに対する検査。
- 現行マスタ・本文/status・取得コードを照合済み。公開環境の表示・保存データ・キャッシュの動作は未検証。
- 5色タグの解釈は現行レンダラーに未実装。keyは共通クラスworld526-keyで表示される。色表示の受入条件はFAIL（コード照合）。
- statusは作成中。5色表示と実画面の受入試験が完了するまで完成版としての適用は保留。個別パックのみを納品。

## 基準・版管理

- 取得commit `d6db05dc818063603375bf2e325fae0f1f78678b`。2026-12-08（日本時間）。GitHub HEADをgit ls-remote、cloneで取得。
- 同梱契約の元基準commit 3febbd3f1ddc66e522839da1e73ac5796b43b8de。今回は現行取得ソースを検査基準に使用。
- 現行公開ソースのWX.03はrevision 2。この会話で納品したr3との同一番号競合を防ぐためrevision 4。item/statusを一致させた。
- ID WX.03、正式名称 平均気温、単位 ℃、分類 WXをマスタで照合。関連IDと資格IDもvalidatorで照合。
- wrapper version 5.2.4、contract_version 1、article.version 1を維持。

## 編集メモ

中心命題は平均が時間分布を一つの値に縮約する操作であること。同平均10℃の仮想日を入口に、熱収支、時系列、平均演算、情報消失、設備判断へつなぐ。読後に重み付き平均を計算でき、比較条件を点検でき、目的に応じた追加指標を選べる構成。

最高・最低はWX.01/02、時別はWX.04、平年差はWX.05/06、日較差はWX.07、生育への関連はBIO.09。概念上の関係と実装の系列一致を区別。

全20章（各タブ5章）、本文text/key非空白合計13,249字。基本2,886、理論4,127、評価3,630、実務2,606字。目標12,000字。時間平均と設備判断を中心に扱い、気温一般の広範な解説は兄弟項目に委ねた。8,000字下限と推奨目標の両方を達成。

問い01〜10はB01/B02/B03/B04/T01/T02/T04/T05/E03/E05で提示し同章で回答。T05に5計算例、P02に学校・配管・浄水場電気室・体育館・発電設備の5事例。P05に独自作問25問、5分類各5問。考察5問には判断条件と別の調べ方を追加。実在過去問の照合は未実施。

5色意味タグ23件（最重要3、原理4、実務5、注意6、発見5）。色によらず意味を読めるタグ文字列を保持。

## r4の修正

- 予報WX.03の実装説明を修正。om_extra_surfaceが日本時間0〜23時の有効値を平均。基本予報ではtemperature_2m_meanを除外し、om_archiveの再解析には含める。
- 気象庁の公式年平均（12月平均の平均）と、日数加重による期間平均の用途を区別。
- EIAの度日で使う最高最低中点・65°Fと、本稿の正時平均・仮想20℃基準の度時を区別。
- 温度そのものの積分と温度差の積分の単位・数値の違いを追記。
- 24正時の再計算用数値を本文に収録。符号付き誤差と絶対誤差の違いを明確化。
- 気象庁の通風筒実物写真を無加工で収録。出典・作者・利用規約・変更有無を登録。

## 原典確認と主張対応

確認日は2026-12-08。以下の節を実際に参照。本文中の仮想例・代数計算は独自作成。原典の全記述を転載・採用したものではない。

|参照ID|資料・確認箇所|対応章|URL|
|---|---|---|---|
|JMA|気象庁 気温、湿度／日平均気温の定義|B02, B04, T02, T04, E03, P04|https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html|
|DAY|気象庁 日データの計算方法／日界と国内外の集計|B02, B04, T04|https://www.data.jma.go.jp/cpd/monitor/dailyview/method.html|
|OBS|気象庁 地上気象観測／通風筒と測器|T03|https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html|
|HEIGHT|気象庁 観測機器について／気温観測の標準高度|B02, T03|https://www.jma.go.jp/jma/kishou/know/faq/faq11.html|
|OM|Open-Meteo Weather Forecast API／日別・時別変数|B02, T03, E01|https://open-meteo.com/en/docs|
|ERA|Open-Meteo Historical Weather API／再解析とモデル|T03, E01|https://open-meteo.com/en/docs/historical-weather-api|
|DATA|気象庁 大阪 2024年1月 日ごとの値／1〜7日の気温三列|E03, E04|https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=1&prec_no=62&view=p1s&year=2024|
|EIA|EIA Degree-days／度日の定義と用途、米国の定義例|T05, P01, P04|https://www.eia.gov/energyexplained/units-and-calculators/degree-days.php|
|PHY|OpenStax University Physics Volume 2 Ch.1 Summary／熱伝導と温度差|B03, T01, T05, P01, P02, P04|https://openstax.org/books/university-physics-volume-2/pages/1-summary|
|HOURLY|気象庁 大阪（大阪府）2024年1月1日（1時間ごとの値）／1〜24時の気温列、欠測なし|E03|https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php?block_no=47772&day=1&month=01&prec_no=62&view=p1s&year=2024|
|NORMAL|気象庁 第5章 平年値／平年値の定義・階級区分・応用利用|E02|https://www.jma.go.jp/jma/kishou/know/stats/dounyu_5.html|
|HEAT|気象庁 JRA-55 アトラス 地表面における正味の熱フラックス／放射・顕熱・潜熱フラックスの収支と単位|B03, T01|https://www.data.jma.go.jp/jra/html/JRA-55/atlas/jp/C_NET-HEATFLXsfc.html|
|PORTAL|Study Portal WX.03の予報時別集計／parse_weather、weather、agg。ローカル取得ソース照合|B02, T03, E01|https://github.com/SatoshiSuzuki3104/study-portal/blob/d6db05dc818063603375bf2e325fae0f1f78678b/world_backend/extra506.py|
|PORTAL_DAILY|Study Portal 日別取得変数の選択／FIELDS、ARCHIVE_FIELDS、FORECAST_FIELDS|B02, T03|https://github.com/SatoshiSuzuki3104/study-portal/blob/d6db05dc818063603375bf2e325fae0f1f78678b/world_backend/collect.py|
|LICENSE|気象庁 気象庁ホームページについて／コンテンツの利用・出典記載・加工の明示|T03|https://www.jma.go.jp/jma/kishou/info/coment.html|

Wikipedia日本語「気温」の測定・統計と、英語「Atmospheric temperature」のNear-surface air temperatureを確認。上位概念への導入として独自説明。文章や図版の転載・翻訳なし。

## 実データ・再計算

大阪 2024-01-01〜07。気象庁日別表の平均・最高・最低三列を転記。対象気温列に欠測なし。本文E03の7行相当の数値から和57.2、平均57.2/7=8.171428…℃。日平均と極値中点との差の符号付き平均0.00℃、平均絶対差0.30℃。
1月1日の正時24点はE03に列記。6時間小計53.3/54.9/54.3/38.1、合計200.6、平均8.358333…、小数1位8.4℃。正時最大10.2℃、最小5.2℃、日別公表極値11.2/4.7℃。日別極値と正時極値の採用標本の違いを説明。残る6日間の時別原票は未照合。Portal実保存値の照合は未実施。
気象庁の日値・時別数値に基づく図は独自作図。現在値を本文に固定していない。

計算例と問題の検算をPythonで実施。例01 17.5℃、例02 15.75℃、例03 +0.5℃、例04 12.372881…℃、例05 120/180K·hと96/144kWh熱。Q11 16℃、Q12 −0.5℃、Q13 14℃、Q14 −0.35℃、Q15 60K·h、Q19 360kWh熱。

現行parse_weatherを用いた確認。通常24点の平均の既存テスト、異単位拒否の既存テストがPASS。12点10℃+6点20℃+6欠測で13.333333℃、coverage valid_hours=18/expected=24を確認。24点全欠測ではWX.03レコードを作らないことも確認。フィクスチャ使用のローカル試験。

## 図版・写真

23点。時間グラフ、比較棒グラフ、地表断面、測器断面、モデル格子図、体系図、確認順序図、実物写真を含む。22SVGはr3から継承しInkscape幅360/390pxの描画結果と文字範囲検査を実施済み。新規写真は291×344pxで実物を確認。画面内縮小後の可読性・暗色テーマ適合は未試験。図注は各図の仮定・出典を参照。

|図ID|本文位置|解決する問い・読む内容|根拠・権利|
|---|---|---|
|same_mean|B01|仮想日A・B。各12時間区間の階段表示。Bは氷点下を含む。|自作・仮想条件（本文）|
|same_extremes|B03|Cは12時間ずつ、Dは低温6時間・高温18時間。平均15と17.5℃。|自作・仮想条件（本文）|
|daily_shape|B03|説明用の等間隔6標本（0〜25時間の仮想区間）。標本平均14.83℃。日別実測ではない。|自作・仮想条件（本文）|
|day_boundary|B02|上段0〜23時、下段1〜24時。各24点。|自作／JMA・DAY・同梱基準版|
|family|B05|概念的な関係。実際の系列接続は未確認。|自作／同梱シリーズ台帳|
|heat|T01|地表の概念断面。矢印は代表的方向、定量値・縮尺なし。|自作・仮想条件（本文）|
|integral|T02|横軸は実時間に比例。線形補間の仮定で台形面積24＋102＝126℃·h。8h平均15.75℃。|自作・仮想条件（本文）|
|sensor|T03|二重筒で遮熱し外気を流す。特定製品の実寸・配線ではない。公式実物図はOBS参照。|自作／気象庁 OBS|
|grid|T03|概念的な格子。実際の解像度・地形を表さない。|自作／ERA・OM|
|missing|T04|仮想日。20℃の6hを欠くと平均は13.33℃。|自作・仮想条件（本文）|
|bias|T04|全標本に＋1℃を加えた仮想例。|自作・仮想条件（本文）|
|weighted_month|T05|仮想の月平均。等重み12.5℃ではなく日数重み12.37℃。|自作・仮想条件（本文）|
|degree_hours|T05|基準20℃、後者は各12h。単位K·h。|自作・仮想条件（本文）|
|osaka|E03|気象庁公開日値。線は日別値を結んだもので時別曲線ではない。|気象庁 DATA／数値から自作|
|midpoint|E03|大阪の同期間公開値から算出。丸め誤差を含む。|気象庁 DATA／独自計算|
|baseline|E02|仮想値。同じ日に対応する基準との差を取る。公式平年値ではない。|自作・仮想条件（本文）|
|bounds|E04|同じ標本で平均14℃・最高12℃は成立しない。|自作・仮想条件（本文）|
|load|P01|仮想点。中間温度で負荷が小さい場合の概念形状。実測回帰ではない。|自作・仮想条件（本文）|
|school|P02|温度差10K、係数2kW/K。12hも同じ条件と仮定。|自作・仮想条件（本文）|
|panel|P02|電気室の概念断面。換気経路は施設ごとに異なる。|自作・仮想条件（本文）|
|check|E05|上から順に確認。条件が揃わなければ比較や判断を保留する。|自作・仮想条件（本文）|
|osaka_hourly|E03|左から1〜24時の実測を読む。点が正時値、破線が公表日平均8.4℃。実線は点を結ぶ補助線で、正時の間の極値を表さない。|気象庁 HOURLY・DATAの公開数値から作図|
|sensor_photo|T03|まず筒の外形を見て、次の概念断面図と比べる。温度計は筒の内部にある。内部素子や風の経路はこの写真だけでは見えない。実寸の縮尺は示されていない。|出典：気象庁「観測機器について」https://www.jma.go.jp/jma/kishou/know/faq/faq11.html ／公共データ利用規約 第1.0版。原画像を無加工で収録。|

写真は気象庁FAQ掲載の「通風筒」。掲載ページに第三者権利表記なし。気象庁利用規約と公共データ利用規約第1.0版を確認し、出典を登録。無加工。個人やロゴを主要対象とする写真ではない。SHA-256 38d25831ea950b10a96479be666bbec3687d34ee711479a4b15971cf702ffc04

## 編集自己審査

前回の91点を再評価。独立した人間の校閲なし。数値は編集上の自己評価であり表示・統合の合格を証明しない。

|軸|点数|根拠・残る制約|
|---|---|---|
|科学的正確性|18/20|集計定義を公式資料と照合し修正。全ての背景理論に個別の専門文献は付していない。|
|文章|18/20|問いと計算の対応、仮想と実測を明示。一部の実務説明は簡潔。|
|専門性|14/15|日界差、補間、欠測上下限、非線形積算を説明。個別機種の設計資料は対象外。|
|視覚|13/15|22図と1写真、軸・単位・仮定を明示。ブラウザーの実表示未試験。|
|実務|9/10|5ケースと学校の電力量照合。現地データは未使用。|
|データ|9/10|7日分の日値と1日の正時値を再計算。時別全7日検算は未実施。|
|問題|5/5|25問、計算再確認、考察に判断条件と代替手順。|
|出典|4/5|定義・装置・モデル・度日・熱伝導・平年値・取得実装を追跡可能。全背景主張の独立校閲未実施。|

合計90/100。本文の自己審査基準は到達。実画面と色表示の必須条件が未達のため、完成扱いにしない。

## 表示・統合

|項目|結果|
|---|---|
|現行ID・単位・資格・関連ID・revision|PASS（取得ソース）|
|本文とstatusの一致|PASS|
|現行取得コードの時別平均・欠測|PASS（ローカルフィクスチャ）|
|5色タグ文字列|PASS（データ検査）|
|5色の色分け|FAIL（現行JSにタグ分類処理なし）|
|図単体360/390px|PASS（SVGラスタライズと範囲検査、実機ではない）|
|Wikipedia・4タブの実画面|未実施|
|数式の実画面|未実施（6式の構文規則検査のみPASS）|
|スマホ・暗色・キーボード|未実施|
|現在値・学習状態・オフライン・キャッシュ|未実施|
|公開反映・統合承認|未実施|

ローカルChromium本体がなく、公式Playwright取得もHTTP403で失敗。クラウドブラウザーからローカル試験サーバーへの接続は拒否され、ページ観測もURLポリシーで許可されなかったため停止した。ブラウザーの検証を行ったとは扱わない。

共有表示処理は制作対象外であり今回の個別ZIPに含まれない。5色タグを解釈する基盤更新と実画面の受入試験が残る具体的な作業。公開反映前には現行HEADとの差分とrevision競合も再確認する。

## 機械検査ログ

`python contract/validate.py --repo live-repo --pack work`

```json
{
  "result": "PASS",
  "basis": "provided repository",
  "items": [
    {
      "id": "WX.03",
      "revision": 4,
      "status": "作成中",
      "characters_text_key": 13251,
      "math_blocks": 6,
      "figures": 23,
      "quizzes": 25,
      "references": 15
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```

`python contract/editorial_validate.py --repo live-repo --pack work`

```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "provided repo",
  "items": [
    {
      "id": "WX.03",
      "tier": "important",
      "result": "PASS",
      "characters": {
        "basic": 2886,
        "theory": 4127,
        "evaluation": 3630,
        "practice": 2606
      },
      "total": 13249,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 3,
        "【原理】": 4,
        "【実務】": 5,
        "【注意】": 6,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 23,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```

