# 第6稿の検証追記｜2026-12-08

本文29,393字・20章・図20点・数式12点・問題25問・出典18件を第5稿から維持。自己審査91点も据え置き。

## 5色対応パックとの適合

NEXUS_Encyclopedia_5Color_Update.zip内の実際の分類関数をNodeで実行し、本文のkey全38件が意図した5クラスへ対応することを確認。JSの構文検査に合格。共有JSから追加CSSと分類関数を取り除き、key呼出を戻すと、取得済み基盤JSと完全一致した。API・保存・取得機構に差分なし。

4テーマの宣言されたpanel色に対してWCAG相対輝度式で計算した文字コントラストは、最小でも5.82:1。これは静的な宣言値での検査であり、ブラウザーの実計算スタイル・重なり・レイアウトの保証ではない。

```json
{
  "article_key_count": 38,
  "mapped_classes": {
    "world526-key world-key-caution": 10,
    "world526-key world-key-discovery": 7,
    "world526-key world-key-important": 5,
    "world526-key world-key-practice": 9,
    "world526-key world-key-principle": 7
  },
  "minimum_contrast_by_theme": {
    "dark": 8.43,
    "light": 6.47,
    "green": 6.1,
    "sepia": 5.82
  },
  "shared_diff_scope": "semantic key classifier, key call site, theme CSS only",
  "renderer_sha256": "45395246d5aaeb76b471ae9b31b7cd0077412f29cec07a0eb4e17b503d5022a5",
  "checks": "PASS: actual classifier executed in Node; JS syntax; exact reverse-diff; WCAG formula against declared panel colors",
  "limitations": "Static/code checks only. Browser layout and computed CSS not verified for WX.02 revision 6."
}
```

## 未完了の検証

本稿でもローカルChromiumはprocess_singleton_posix.ccでsocket() failed: Operation not permittedとなり、画面試験を実行できなかった。別項目WX.04のパックに記載されたブラウザー合格は、WX.02の合格として流用していない。画面未確認につき作成中を維持。公開・本番PWA・同期の試験も未実施。

以下は第5稿の検証記録。そこで「基盤対応が必要」とした残件は、上記の既存別パックと導入手順で対応可能になった。画面確認の残件は継続する。

---

# WX.02 最低気温 Ver.3.1 第5稿

## 現在の判定

構造PASS、編集機械PASS、編集自己審査91/100。20章、本文29,393字、図20、数式12、問題25、参考資料18件。公開rendererの意味色5種は未対応、第5稿のブラウザー再試験は未完了。全体statusは「作成中」。本文の編集審査は完成候補基準を満たす。本番反映・統合承認は未実施。

## 基準と採番

正式ID WX.02、名称「最低気温」、単位℃、重要項目。契約3.1、データ規格1、article 1、wrapper 5.2.4。初期基準commit 3febbd3f1ddc66e522839da1e73ac5796b43b8de。

2026-12-08、公開mainから観測マスタ、ledger、資格マスタを含むHTML、manifest、WX分類JSON、WX.02 item/status、world-encyclopedia.jsを取得した。公開個別版はrevision 2。保存された第4稿revision 4を継承し、今回はrevision 5。全体のコミット固定取得ではないため取得ファイルのSHA-256を末尾に記録した。公開rendererは保存済み5.2.8とバイト一致。適用前に同IDが更新された場合は再照合する。

## 校閲と変更

- T03の欠測を0℃で補完する説明を訂正。0℃は冬日に含まれない。正温度日の極値の低下と、欠測期間の負温度を覆い隠す場合を示した。
- Pt100の平均温度係数αと0℃近傍の局所係数Aを区別。NIのCVD係数を参照し、感度0.39083Ω/K、1mAで0.39083mV/K、線抵抗0.77Ωによる約1.97Kの正の誤差に改訂した。
- E01の最低値が一回だけ発生する表現を訂正。複数の時刻で同じ極値を取る可能性を明記。
- B04の氷点下の定義と0℃時の表記を気象庁用語集に照合。冬日の不等号を明確化。
- T01・P01にFAOの熱収支と防霜ファンの根拠を追加。上層の暖気の混合と葉の境界層での伝熱を説明。
- 実務5事例に仮想の入力、判断、処置、測定結果、限界を追加。配管の温度差、盤の露点余裕、橋面の測定位置、暖房の効果と電力量、蓄電池の条件付き概算を具体化。
- 重複段落6個を整理。数式12点の注記に記号、単位、仮定を明示。
- dayは時間比例軸、inversionは高さを縦の比例軸、normalは0℃基準の棒図、responseは指数応答の連続曲線に変更。全図を-r5.svgで参照し前稿のキャッシュと区別。

## 編集設計と構成

中心命題は、夜の熱収支と地形・混合が冷え込みを左右し、対象量と時間条件を揃えることで設備判断につながるというもの。導入は空気+2℃・屋根−1℃の仮想場面。放射、地表冷却、混合・移流、気温極値、測定・集計、設備判断へ展開する。

読後は気温と表面温度の差を説明でき、日別最低の比較条件を検証でき、必要な現地測定を提案できる。WX.01最高、WX.03平均、WX.04持続・起時、WX.06最低平年差と役割分担する。観測と熱工学・設備管理を扱う広い教材として目標2万〜3万字程度。下限8,000字、推奨は上限ではない。今回29,393字。

問い01 B01、02 B02、03 B03、04 B05、05 T01、06 T02、07 T04、08 E02、09 E05、10 P04。各章に対応する回答がある。T05の5例は日界、放射、一次応答、潜熱、暖房。P02の5事例は配管、制御盤、橋面、学校、蓄電池。25問は5分類各5問の独自作問。実在過去問を装う年度・番号は付していない。

## 数値と解答の確認

Q11は11K、Q12は+3K、Q13は2500W、Q14は66.8kJ、Q15は冬日1日。定性問題は対象量・条件・参照章を校閲した。0℃未満の境界と、同一曲線の部分集合という標本の前提を確認。

再計算値は放射78.5039W/m²、応答60秒後1.8394℃・180秒後0.2489℃、凝固33.4kJ/10W=3340秒、暖房差600W×6h=3.6kWh。Pt100線抵抗誤差0.77/0.39083=1.9702K。地中温度の特性深さ0.1173m、深さ0.20mで振幅比約0.18・位相遅れ約6.5h。

仮想事例は管の測温差2.8K、盤の露点余裕2K、暖房電力量差6kWh、電池200Ah×0.8=160Ah、160Ah/20A=8hを確認。電池の値は機種に適用できる一般係数ではない。T02の熱伝導解は均質・半無限・周期境界の仮定に限定する。

## 原典と実データ

2026-12-08に各URLの該当節を再確認した。資料の一般原理と本文の仮想数値は区別している。特定自治体の契約仕様や法令の数値閾値を認証した教材ではない。日英Wikipediaは上位概念への入口としてリンクを確認した。原典本文・写真の逐語転載は行っていない。

|ID|確認箇所・支持範囲|URL|
|---|---|---|
|OM|Daily Weather Variables: temperature_2m_min|https://open-meteo.com/en/docs|
|JMA|気温の高さ、日界、冬日|https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html|
|FAQ|最高・最低気温の起時、冬日|https://www.jma.go.jp/jma/kishou/know/faq/faq3.html|
|OBS|電気式温度計、観測要素、初霜・初氷の目視終了|https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html|
|DATA|主な要素、1～10日|https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=01&prec_no=62&view=p1s&year=2025|
|NORM|2020年平年値と階級区分|https://www.jma.go.jp/jma/kishou/know/stats/dounyu_5.html|
|FROST|地表と観測高度の温度差、谷の冷気|https://www.weather.gov/arx/why_frost|
|INV|放射冷却と逆転|https://forecast.weather.gov/glossary.php?word=nocturnal+inversion|
|CITY|都市熱環境|https://www.epa.gov/heatislands/frequent-heat-island-questions-and-resources|
|CHILL|風冷指数と実気温|https://www.weather.gov/safety/cold-faqs|
|RUN|予報リードタイム|https://open-meteo.com/en/docs/previous-runs-api|
|WIKI|測定、統計、日変化|https://ja.wikipedia.org/wiki/%E6%B0%97%E6%B8%A9|
|HEAT|熱伝導・対流・放射、四乗則|https://openstax.org/books/university-physics-volume-2/pages/1-6-mechanisms-of-heat-transfer|
|PHASE|相変化と潜熱|https://openstax.org/books/university-physics-volume-2/pages/1-5-phase-changes|
|RTD|白金抵抗体の温度感度・測温|https://www.nist.gov/pml/sensor-science/thermodynamic-metrology/mercury-thermometer-alternatives/mercury-thermometer-1|
|ARCHIVE|日別地上2m最低気温|https://open-meteo.com/en/docs/historical-weather-api|
|NI|TCRの定義、Callendar–Van Dusen係数表、Cabling、Self-Heating|https://www.ni.com/docs/en-US/bundle/ni-dmm/page/resistance-temperature-detector-rtds_6.html|
|FAO|Chapter 3, Energy balance、Sensible heat flux|https://www.fao.org/4/y7223e/y7223e09.htm|

NIはTCRの定義・CVD係数・Cabling・Self-Heatingを確認。NIの規格名一覧を現行法令一覧として扱っていない。FAO Chapter 3は熱収支の符号とSensible heat fluxを確認。OpenStaxは熱伝達式と水の潜熱表を確認。写真は気象庁の観測装置ページで参照先を確認したが、個別写真の転載権利の確認は未完了のため、自作断面図を同梱した。

大阪の原表は地点47772、2025年1月1〜10日、日別最低℃。値は5.3,2.8,4.8,3.6,2.2,5.1,3.9,3.3,1.2,-0.4。最低欄は欠測なし。主な要素の列を日付順に抽出。合計31.8℃、平均3.18℃、中央値3.45℃、冬日1日を再計算。時別値と起時は未取得。10日間から長期の気候傾向を推定していない。Portalの現在値への固定は行わない。

## 図版

全20点をInkscapeで360px幅PNGへ変換し、一覧と改訂4点を目視した。textの描画境界を全点検しviewBox外への文字はみ出し0件。軸の比例、極値位置、符号を校閲。科学模式図、熱流断面、装置・回路構造、時系列、鉛直分布、比較、体系図を含む。全図は独自作成。権利未確認の写真を含まない。

|図ID|本文位置|読み方・仮定|根拠|
|---|---|---|---|
|frost|B01|仮想温度。空気と表面の温度差、長波放射の方向を読む。霜には水分条件も必要。|自作科学模式図・グラフ／FROST|
|day|B02|仮想日。横軸は経過時間に比例する。3時の1℃を下回り、23時50分に−1℃となる。24時ちょうどの値は図に含めていない。|自作科学模式図・グラフ／FAQ|
|valley|B03|地形断面。斜面に沿う冷気流と谷底の冷気層を示す。縮尺不同。風が強い場合等は成立しない。|自作科学模式図・グラフ／INV・FROST|
|inversion|B03|高さ0・2・5・10mを実際の比率で縦軸に配置。青線は上へ行くほど暖かい接地逆転。赤線は上へ行くほど冷たい比較例。両方とも説明用の仮想分布。|自作科学模式図・グラフ／INV|
|cloud|B04|仮想曲線。同じ初期気温で放射条件のみを変えた概念。現実の雲の影響量ではない。|自作科学模式図・グラフ／INV|
|duration|B05|仮想曲線。最低値1℃は同じでも低温の継続時間が異なる。|自作科学模式図・グラフ／本文|
|series|B05|同じ対象系列での統計上の関係。実際のPortal提供元の接続を保証しない。|自作科学模式図・グラフ／シリーズ台帳|
|balance|T01|夜間の仮想熱流方向。赤は上向き長波放射、青は下向き長波放射と顕熱供給、緑は地中熱供給。相変化の熱は本文で補足。縮尺不同。|自作科学模式図・グラフ／本文の熱収支式|
|radiation|T02|灰色体ε=0.95の計算値。正味放射ではない。|自作科学模式図・グラフ／本文のステファン・ボルツマン式|
|sensor|T03|観測装置の概念断面。機種固有の実物構造ではない。公式観測ページ参照。|自作科学模式図・グラフ／OBS|
|rtd|T03|励起電流線と電圧測定線を分ける概念。実装では計測器仕様による。|自作科学模式図・グラフ／本文の抵抗測定原理|
|sample|T04|仮想例。赤点は0分と60分の正時標本のみ（5℃）。赤破線は標本間の補間で実気温ではない。中間の−1℃を見逃す。|自作科学模式図・グラフ／本文|
|response|T05|仮想計算。赤線は0秒以後の空気0℃、青線は5exp(−t/60)℃。時定数60秒の指数応答を連続曲線で描いた。空気の変化前は感温部も5℃。|自作科学模式図・グラフ／例03|
|revision|E01|仮想の同一対象日に対する三つの予報版。実際の時系列変化ではない。|自作科学模式図・グラフ／RUN|
|normal|E02|仮想の2地点を棒で比較。地点Aは−8℃から−3℃へ+5K、地点Bは10℃から2℃へ−8K。0℃基準を共通にして絶対温度と偏差の符号を読む。|自作科学模式図・グラフ／本文・NORM|
|osaka|E03|横軸は1月の日付、縦軸は日最低気温。破線が0℃。10日のみ点が破線を下回る。各点は別々の暦日の極値で、夜間の連続測温ではない。|気象庁「大阪（大阪府）2025年1月（日ごとの値）」より作図。|
|consistency|E04|仮想の異常データ。2日目は最低が最高を超えるため系列結合等を点検。|自作科学模式図・グラフ／本文|
|bridge|P01|熱交換経路の概念断面。橋面の温度が常に低いとは限らない。|自作科学模式図・グラフ／本文|
|pipe|P02|保温材・管壁・水の概念断面。ヒータの実際の施工方法は仕様書による。|自作科学模式図・グラフ／本文|
|panel|P03|盤内空気と冷たい面を別測温する概念。配線施工図ではない。|自作科学模式図・グラフ／本文|

## 編集自己審査

|項目|第4稿→第5稿|改善と限界|
|---|---|---|
|科学|18→19/20|欠測、極値の回数、局所感度、境界用語を訂正。局地場の近似を含む。|
|文章|17→18/20|反復6段落を整理、事例に具体的な判断結果を追加。読者の理解度調査は未実施。|
|専門|13→14/15|係数の違いと12数式の記号・単位・適用条件を補強。乱流の詳細モデルは範囲外。|
|視覚|13→13/15|4図の軸・曲線を訂正し20図の文字境界を確認。改訂後のアプリ画面は未確認。|
|実務|8→9/10|5例に測定・処置・評価・限界を追加。実施設の設計検証は範囲外。|
|データ|9→9/10|原表の小標本を再確認・再計算。長期解析は未収録。|
|問題|5→5/5|25問の条件と答えを照合。独自作問。|
|出典|4→4/5|18件の支持範囲を整理しNI・FAOを追加。写真の転載権利確認は未完了。|
|合計|87→91/100|編集自己審査の完成候補基準を満たす。第三者の独立審査ではない。|

## 表示と統合の残件

第4稿では保存版のブラウザーで4タブ・12数式・20図・25問の開閉を確認していた。今回はローカルChromiumがsocket制限で起動できず、クラウドブラウザーはfile URLを許可しなかったため、第5稿の画面再試験は未完了。前稿の結果を第5稿の合格に転用しない。

取得した公開world-encyclopedia.jsは全keyをworld526-keyの同一クラスで描画し、意味タグ5種類の個別色は未対応。個別記事JSONでは解消できず、基盤側の対応が必要。図版の色と意味タグの色は別機能である。

更新基盤でWikipedia位置、4タブ、意味色、数式、図、360/390px、暗色、キーボード、オフライン、キャッシュ、学習状態、他機能の受入確認を行う。契約の個別制作範囲では共有コードを変更できないため、残件を記録してstatus作成中を維持した。公開反映・統合承認は未実施。

## 機械検査の実行結果

python spec/validate.py --repo live --pack pack はPASS。
python spec/editorial_validate.py --repo live --pack pack の結果は以下。

```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "provided repo",
  "items": [
    {
      "id": "WX.02",
      "tier": "important",
      "result": "PASS",
      "characters": {
        "basic": 7028,
        "theory": 9815,
        "evaluation": 6406,
        "practice": 6144
      },
      "total": 29393,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 5,
        "【原理】": 7,
        "【実務】": 9,
        "【注意】": 10,
        "【発見】": 7
      },
      "quizzes": 25,
      "figures": 20,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```

## 取得ファイルのSHA-256

- assets/world-encyclopedia/WX.json — b78542b63c8e457e74f496d8a551a15e6a72e32249749a44d93d19135cd9c689
- assets/world-encyclopedia/items/WX.02.json — f4333f2e09d34e2f841e0394c07ac117a83cbbc19653f8f3769806714899e8eb
- assets/world-encyclopedia/manifest.json — a27af080070e6e694d6466c009d4e4a62762419298e497061bcbc88b48533445
- assets/world-encyclopedia/status/WX.02.json — 458647c9f4c81b4f5a174015bf651da804929969312807ff2a4c3b8adf9bf5a7
- world-encyclopedia.js — 339aef7f80a65114b90598d2e1b7142c8923f6d759bfb0f69cac1704e9e37979
- world500_catalog.json — 43ee58c70c9254fc7d54d163f5eb27276902988e49ac9210834302ff383b1cc4
- world502_ledger.json — 4507136c6664a1c9de12b27ad456aa87f28f3c93f5c185a3de4ffe37c1ad049c
- 技術資格 Study Portal Ver.2.6.html — 352364a44e42c43c1d7abcc731eb75991adda28ad3f066c5e623257d06f97959


## 第6稿の最終機械検査

```json
{
  "result": "PASS",
  "basis": "provided repository",
  "items": [
    {
      "id": "WX.02",
      "revision": 6,
      "status": "作成中",
      "characters_text_key": 29402,
      "math_blocks": 12,
      "figures": 20,
      "quizzes": 25,
      "references": 18
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```

```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "provided repo",
  "items": [
    {
      "id": "WX.02",
      "tier": "important",
      "result": "PASS",
      "characters": {
        "basic": 7028,
        "theory": 9815,
        "evaluation": 6406,
        "practice": 6144
      },
      "total": 29393,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 5,
        "【原理】": 7,
        "【実務】": 9,
        "【注意】": 10,
        "【発見】": 7
      },
      "quizzes": 25,
      "figures": 20,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```

