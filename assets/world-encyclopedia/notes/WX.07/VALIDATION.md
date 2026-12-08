# WX.07 日較差｜Ver.3.1 制作検証記録

## 1. 識別・基準
- 正式ID WX.07、日較差、℃。標準項目。基準commit `3febbd3f1ddc66e522839da1e73ac5796b43b8de`、基準版5.2.7、個別データ契約1、wrapper 5.2.4、予定基盤5.2.8。
- 基準snapshotの旧分類本文 revision 1（作成済み）を読み、互換フィールド・定義・主な知識を保持しつつ拡張。改訂候補revision 2。GitHub公開リポジトリのページにはアクセスできたが、最新の個別本文/statusのraw取得は失敗。最新マスタ・旧本文・個別本文/status・基盤の完全照合は未実施。不存在とはみなさない。
- 基準マスタは気象庁候補、台帳はOpen-Meteo FCST／ANALYSISの日別2m気温の極値差を記載。候補アダプタの接続・保存・表示・運用未検証。現在値・他項目・取得基盤の変更なし。

## 2. 編集メモ
中心命題：日較差は極値間の距離であり、熱収支と輸送の痕跡を持つが、温度水準・時間配列・原因・設備安全を単独では決められない。素朴な誤解は「幅が大きい＝暑い・晴れ」「小さい＝安全」。同じ幅の二つの仮想日、平均が同じなのに幅が異なる大阪の実測2日が導入の核。因果連鎖は放射・熱輸送→気温時系列→測定・日別極値→差→比較と因果仮説→対象設備の追加計測・判断。
読了後：①同一条件で日較差と基準差を計算できる、②熱収支・標本化・気候比較の条件を説明できる、③設備判断に不足する情報を特定できる。
狭い派生指標だが熱収支・データ品質・設備応用が広いため標準目標12,000字を選択。下限8,000字と推奨目標を区別する。

|近接ID|役割|
|---|---|
|WX.01|日最高・熱的上限|
|WX.02|日最低・熱的下限|
|WX.03|時間平均・温度水準|
|WX.04|時系列・順序・継続時間|
|WX.05|最高の基準偏差|
|WX.06|最低の基準偏差|
|WX.07|同一極値の幅・熱収支の非一意な痕跡|
|WX.08|湿度・蒸発|
|WX.10|露点・結露|
|WX.29|雲・放射|

## 3. 編集機械集計
本文text/key非空白文字数 **13,031字**（下限8,000字、標準目標12,000字）。内訳：基本2,851、理論3,568、評価3,426、実務3,186。20章、全25問（各分類5）、数式13ブロック、図24点、意味タグ23個。

タグ：【最重要】3、【原理】6、【実務】4、【注意】5、【発見】5。各章の役割を固定見出しで維持。問い01〜10は順にB01、B02、B03、B04、B05、T02、T03、E01、E04、P03で問いと回答を同章に配置。例01〜05はT05、事例01〜05はP02。P05は独自問題のみ。
計算・問題の自己検算：20.0 K、12 K、0.5 K/0.36 K、−2 K、1.44 mm。Q01=11.7、Q03=7、Q10=0、Q11=+2、Q12=20/12/8、Q13=0.28、Q14=6.0、Q15=0.60 mm。Q02/04/05、06〜09、16〜25は定義・境界条件・反例・現場追加確認と照合。独立審査なし。

## 4. 図版
全24図は自作SVG。静的な図版で実物写真の転載なし。CairoSVGで幅360px/390px相当のPNGを生成してモンタージュ目視確認。数式記号の欠けを修正し再生成、390pxで最終目視確認。細字凡例は小さく、Portal実装上の拡大・閲覧性は未試験。配色は符号・ラベルを併用。

|図ID|種類|章|問い・根拠・仮定|
|---|---|---|---|
|range|時間グラフ|B01|赤・青の上下の端点を比較。ともに幅12 Kだが温度水準は異なる。仮想正弦曲線。 自作図／B01の仮想値（外部図版の転載なし）|
|interval|時間区間図|B02|青い日付区間だけで極値を選択。隣の日の値を混ぜない。曲線・尺度は模式。 自作図／JMA、OM（外部図版の転載なし）|
|cloud|放射断面|B03|左は短波遮へい、右は下向き長波。矢印の長さは熱流の定量値ではない。 自作図／DAI、NASA（外部図版の転載なし）|
|terrain|空間断面|B03|斜面から冷気が低地に流れる場合と海水の混合を示す。地形・高さは縮尺不同。 自作図／DAI、B03（外部図版の転載なし）|
|front|時間グラフ|B04|両曲線の最大15℃、最小5℃。時間順序が違う仮想例。 自作図／B04（外部図版の転載なし）|
|family|体系図|B05|時系列と極値、偏差の概念関係。平均は独立の統計であり、極値中点とは限らない。 自作図／基準マスタ、B05（外部図版の転載なし）|
|budget|物理断面|T01|Rn流入、HとLE上向き、G下向き、S蓄熱増加を正とした概念図。 自作図／NASA、T01（外部図版の転載なし）|
|response|時間グラフ|T02|時定数2、6 hの計算曲線。熱容量が大きい場合の振幅減衰と遅れを比較する。 自作図／T02の導出（外部図版の転載なし）|
|capacity|関数グラフ|T02|他条件一定の一次モデル。時定数が増すと幅は小さくなる。実測ではない。 自作図／T02の式（外部図版の転載なし）|
|sensor|装置断面|T03|放射遮へいと通風の役割を示す。特定機種の寸法・部品構成ではない。 自作図／OBS（公式ページに装置写真あり）（外部図版の転載なし）|
|sampling|時間グラフ|T03|正時標本は連続曲線の極値を必ずしも捕まえない。仮想曲線。 自作図／T03の集合関係（外部図版の転載なし）|
|error|比較グラフ|T04|共通ずれは相殺、昼夜の差のあるずれは1.0 Kの誤差を生む仮想例。 自作図／T04（外部図版の転載なし）|
|calc|比較グラフ|T05|同条件の仮想基準。最高偏差2 K−最低偏差4 K=−2 K。 自作図／T05例04（外部図版の転載なし）|
|quality|表・品質図|E01|仮想入力例。欠測は保留、最大が最小未満なら不整合を調査する。 自作図／E01、JMAQ（外部図版の転載なし）|
|distribution|分布グラフ|E02|仮想13日。中央値と評価対象を確認。気候の異常判定を示すものではない。 自作図／E02（外部図版の転載なし）|
|osaka|実測グラフ|E03|両端の点が実測日別極値、緑の数値は差（K）。7日間平均6.37 K。 自作図／DATA（気象庁、2026-12-08確認）（外部図版の転載なし）|
|trend|傾向グラフ|E04|最高と最低がともに上昇しても、最低の上昇が大きいと幅は小さくなる。仮想例。 自作図／E04（外部図版の転載なし）|
|decision|処理図|E05|データ品質から現象の仮説、設備固有の判断へ。欠測などは途中で保留。 自作図／E05（外部図版の転載なし）|
|load|時間グラフ|P01|青領域は外気が室温より低い時間、赤は高い時間。負荷量そのものではない。 自作図／P01の仮想値（外部図版の転載なし）|
|condensation|装置断面|P02|仮定の露点9℃と内壁7℃を比較。水滴は概念表示で結露量を示さない。 自作図／P02事例02（外部図版の転載なし）|
|expansion|機械模式図|P02|係数12×10⁻⁶/K、長さ8 m、上昇15 K。伸び1.44 mmを誇張表示。 自作図／EXP、T05例05（外部図版の転載なし）|
|cabinet|装置断面|P03|外気と内部損失、日射、放熱を区別。熱流の量・方向は状況で変化する。 自作図／P03（外部図版の転載なし）|
|skills|関数グラフ|P04|特徴深さδ=√(2κ/ω)。深さδで振幅は表面の約0.37倍。均質半無限モデル。 自作図／P04の解析解（外部図版の転載なし）|

公式観測装置の写真はOBSのページを案内する。再配布権限・個別写真ライセンスは確認していないため写真ファイルは同梱せず概念断面で代替。実物寸法・型番を断定しない。

## 5. 原典の対応とデータ
参照日は2026-12-08（ブラウザ検索・公開ページ確認）。各資料の記載範囲内で使用し、本文の計算・図は独自作成。気象庁の統計解説はHTML概要の確認で、全PDF本文の条項照合は未実施。Wikipediaは両言語の概念記事を確認。独自の説明であり逐語引用・翻訳・図版転載はない。

|参照ID|資料・確認箇所と主張|URL|
|---|---|---|
|JMA|気温、湿度（予報用語）：日較差の定義・統計対象時刻の注意|https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html|
|OM|Weather Forecast API：Daily Weather Variables・temperature_2m_max/min・timezone|https://open-meteo.com/en/docs|
|OMH|Historical Weather API：再解析の種類とモデル格子|https://open-meteo.com/en/docs/historical-weather-api|
|JMAQ|気象観測統計の解説 第3章 品質と均質性：品質フラグ、観測変更、極値サンプリング間隔|https://www.jma.go.jp/jma/kishou/know/stats/dounyu_3.html|
|JMAS|気象観測統計の解説 第4章 要素及び現象ごとの統計値：気温の統計値、統計方法の違い|https://www.jma.go.jp/jma/kishou/know/stats/dounyu_4.html|
|JMAn|気象観測統計の解説 第5章 平年値：1991〜2020年平年値、階級区分|https://www.jma.go.jp/jma/kishou/know/stats/dounyu_5.html|
|DATA|大阪 2025年1月（日ごとの値）主な要素：1〜7日の気温の最高、最低、平均、6日の降水・日照|https://ds.data.jma.go.jp/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=1&prec_no=62&view=p1s&year=2025|
|OBS|地上気象観測：地上気象観測装置、露場、温度計（公式写真の参照先）|https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html|
|DAI|Effects of Clouds, Soil Moisture, Precipitation, and Water Vapor on Diurnal Temperature Range (1999)：概要・雲、土壌水分とDTRの関係。個別効果量は引用しない|https://journals.ametsoc.org/view/journals/clim/12/8/1520-0442_1999_012_2451_eocsmp_2.0.co_2.xml|
|NASA|Climate and Earth’s Energy Budget：放射・顕熱・潜熱の概念。局所モデルは本文で導出|https://science.nasa.gov/earth/earth-observatory/climate-and-earths-energy-budget/|
|EXP|University Physics Volume 2 §1.3 Thermal Expansion：線膨張、自由膨張と拘束|https://openstax.org/books/university-physics-volume-2/pages/1-3-thermal-expansion|
|WBGT|当サイトで提供する暑さ指数（WBGT）について：WBGT算出方法・気温単独ではないこと|https://www.wbgt.env.go.jp/wbgt_detail.php|

E03：大阪（47772）2025/01/01〜07、気象官署実測の日最高・日最低を同じ日付行から採取。数値付記のない7組、欠測なし。DATAの列を確認し、差の計算を再現した。差[5.8,8.8,7.2,6.3,8.0,2.8,5.7] K、合計44.6 K、平均6.371428… K、中央値6.3 K。1月5/6日は平均6.4℃、幅の差5.2 K。雨と幅の差は因果推定ではない。欠測時は組を除外し分母を有効日数に変更する。実測とモデルを分離。仮想曲線・計算例・事例はその旨明示。現在値は埋め込まない。

## 6. 構造・編集機械検査（基準snapshot）
実行コマンド：
```sh
python validate.py --snapshot --pack /tmp/wx7/pack
python editorial_validate.py --snapshot --pack /tmp/wx7/pack
```
構造PASS、編集機械PASS。スキーマ、ID、revision、パス、参照、禁止記法、図の存在・重複、字数、章・深度、問題・タグを確認。科学的正しさ・現行互換性・数式実組版の証明ではない。

## 7. 編集自己審査（独立審査なし）
|軸|点|根拠・反証・未検証|
|---|---:|---|
|科学的正確性|19/20|差の定義・一次応答・不確かさ・反例を照合。周期熱伝導の査読論文の仮定・モデルの破綻条件を確認し本文に反映。局地熱収支の詳細な一次文献は不足。旧18点から+1。|
|知的好奇心・文章|18/20|実測の対照と統計・設備を接続。読者による読みやすさの評価未実施。|
|専門性|14/15|熱収支、一次応答、誤差伝播、周期熱伝導。減衰深さと時間遅れの数値例を追加し再計算。局所モデルを定量的な実気候モデルとして使わない。旧13点から+1。|
|視覚表現|13/15|独立24図・複数形式・360/390px静的確認。装置写真の同梱なし、細字凡例とPortalの拡大表示は未検証。|
|実務|9/10|5仮想ケース、発注・監督・維持管理の判断手順。採用規格・自治体個別仕様は未照合。|
|データ|9/10|公式実測14組を再現できる。夏冬各7日の比較を追加。季節全体・複数年の代表性は未検証。|
|問題|5/5|25独自問、結論・根拠・注意・章参照、計算再検算。|
|出典|4/5|14の参照、原典の公開ページを確認。統計章PDF細目、資格公式過去問、個別写真権利は未確認。|
|合計|91/100|自己審査のみ。数値基準90点以上、科学・文章・視覚の個別下限を満たす。表示・統合の未検証があるため総合statusは作成中。|

法令・規格の具体的義務やしきい値は未提示・未照合。実案件は正式図書とメーカー仕様確認が必要。資格★は編集上の関連性評価で出題頻度ではない。過去問年度・番号は未確認のため空欄。

## 8. 実画面・統合
- Wikipediaの位置、4タブ、意味色、MathJax組版、図のアプリ内表示、360/390px端末UI、暗色、キーボード、現在値、学習状態、キャッシュ、オフライン、他機能：いずれもPortalの実画面では未実施。図単体の静的レンダリングのみ実施。
- 基盤5.2.8の適用、最新の個別revision・共有マスタ、旧本文との互換性は未確認。最新の正常な本文が存在する場合に上書きしない。
- 判定：構造PASS／編集機械PASS／編集自己審査91点・数値基準PASS／表示未実施／統合未承認。statusは作成中。条件付き改訂候補であって公開済み旧版の置換・コミットは推奨しない。最新の最大revision+1への改訂と現行repo検査、現行実画面・互換性・残存原典項目を確認後に統合判断する。

## 9. 追加改善と再検証（旧89点版からの差分）
- DATA7：気象庁、大阪2025年7月日ごとの値、1〜7日、最高・最低列を確認。https://ds.data.jma.go.jp/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=7&prec_no=62&view=p1s&year=2025 。2026-12-08確認。差8.3,7.4,7.9,7.1,7.1,6.5,9.8 K、合計54.1 K、平均7.728571 K、中央値7.4 K。欠測なし。1月平均との差1.357143 K、最低気温の比較27.0−2.2=24.8 K。本文E03に再現表を追加。期間全体への一般化を禁止。
- HOLMES：Holmes et al. (2008), Water Resources Research, https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2007WR005994 。2026-12-08、§2 [12]、§4.1 [19]–[22]を確認。P04の周期熱伝導の仮定・地表付近の精度低下を裏付け。仮定κ=5e−7 m²/s、周期86400 s、δ=0.11726 m、位相1 radの遅れ=3.81972 h。原文・図の転載なし。
- season図：E03、実測比較グラフ、DATA/DATA7。同一地点の最高最低の縦線を比較。自作、外部図版転載なし。CairoSVGで360/390pxに変換成功、390pxで目視確認。360pxはレンダリング確認のみ。
- 付属両検証器を再実行：構造PASS（text/key 13,169字、空白込み集計）、編集機械PASS（規定の非空白13,031字）。24図、13式、25問、14出典、23タグ。
- MathJax単体検査：ローカルmathjax-fullのTeX入力→SVG変換を全13式について実行、エラー要素なし。これはPortal上の組版試験ではない。
- Chromiumのローカルプレビュー試験を試みたがfile URLおよびlocalhost URLともERR_BLOCKED_BY_ADMINISTRATOR。実ブラウザでの4タブ・色・スマホ・暗色・キーボード・キャッシュ確認は未実施。GitHubの個別本文/statusのraw URLとblob URL再取得も失敗、git接続はDNS解決不可。リポジトリトップ閲覧のみ成功。基盤最新版・現行revisionの確認はできていない。
- 最終判定：構造PASS／編集機械PASS／編集自己審査91点（数値基準PASS）／MathJax単体PASS／実画面未実施／統合未承認。写真は前記公式リンク＋自作断面による代替方針を維持。契約のstatus規定に従い作成中を維持する。

## 10. 第3回追加検証（2026-12-08 JST）
以下の結果が第8・9節の過去時点の未確認記録を部分的に更新する。本文・status・図版は前回の91点版と同一。

### 公開ソースの照合
- https://github.com/SatoshiSuzuki3104/study-portal/blob/main/CHANGELOG.md の先頭Ver.5.2.8節を確認。個別遅延読込・revision管理・キャッシュ・旧版フォールバックの導入記録がある。
- https://github.com/SatoshiSuzuki3104/study-portal/blob/main/world-encyclopedia.js の個別ファイルローダー、入力検証、status取得・旧版選択処理を閲覧。個別本文とstatusの規格、ID別パス、revision比較方式は本パックの構造と整合する。ソース部分閲覧に基づく確認であり、現行repoに対する検証器実行ではない。
- https://github.com/SatoshiSuzuki3104/study-portal/blob/main/assets/world-encyclopedia/WX.json のWX.07は日較差・℃・旧revision 1・作成済み。公開旧本文の定義、温度差の解釈、熱収支、比較例を確認。 https://github.com/SatoshiSuzuki3104/study-portal/blob/main/assets/world-encyclopedia/manifest.json のWX.07も旧分類WX.jsonを指す。
- 個別items/WX.07.jsonとstatus/WX.07.jsonは引き続き取得不能。不存在と判定しない。現行最大revisionが1だとは確定できない。暫定2を維持。公開マスタ全件・GitHub Pages配信状態は未確認。
- 重要な基盤課題：閲覧したworld-encyclopedia.jsのkey処理は単一のworld526-keyクラスを使用し、5種の先頭タグを分類する処理を確認できない。この公開ソースのままでは意味色5種の表示基準を満たさない。契約05_RENDERER_SPECに沿った共有レンダラーの基盤モード更新が必要。個別パックには共有JS/CSS変更を混入しない。

### ローカルChromiumによる教材プレビュー検査（本番ではない）
ネットワークナビゲーションを避け、契約付属preview CSSを利用した独自HTMLをブラウザへ直接設定し、同梱SVGをdata URL、ローカルMathJaxをスクリプトとして読み込んだ。実Portalのローダー、スタイル、認証、キャッシュとは別の検査である。

|幅(px)|テーマ|4タブ切替|図の読込|数式組版|横溢れ|キーボードで問題展開|意味色（模擬）|
|---:|---|---|---|---|---|---|---|
|360|light|4/4|24/24|13/13|なし|PASS|5種|
|360|dark|4/4|24/24|13/13|なし|PASS|5種|
|390|light|4/4|24/24|13/13|なし|PASS|5種|
|390|dark|4/4|24/24|13/13|なし|PASS|5種|
|1280|light|4/4|24/24|13/13|なし|PASS|5種|
|1280|dark|4/4|24/24|13/13|なし|PASS|5種|

全6条件で25問のdetails要素が存在、数式エラー0、ページ例外0。個別画像の文字の読解性は前回静的目視検査の範囲。ブラウザ内の色5種は計算スタイルの種類の確認であり、実Portalの色分類・コントラスト・全面アクセシビリティの合格ではない。

### 最終判定
構造・編集機械PASS、編集自己審査91点、ローカル模擬画面6条件PASS、公開5.2.8ローダー・旧revision 1確認。現行個別revision、実Portalの5色・実画面・オフライン・現在値・学習状態・統合承認は未確認／未達。既存の完成版を無条件に上書きしない。statusは作成中を維持。

---

# WX.07 日較差 r3 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 ℃、revision 2→3、status 作成中。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 143 | 1 | — | — |
| L2 | 924 | 3 | — | — |
| L3 | 4466 | 7 | 5 | 7 |
| L4 | 16733 | 24 | 25 | 13 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.07.json、status/WX.07.json、notes/WX.07/CHANGELOG.md、notes/WX.07/VALIDATION.mdのみ。

出典：
- 気温、湿度（予報用語）: https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html
- Weather Forecast API: https://open-meteo.com/en/docs
- Historical Weather API: https://open-meteo.com/en/docs/historical-weather-api
- 気象観測統計の解説 第3章 品質と均質性: https://www.jma.go.jp/jma/kishou/know/stats/dounyu_3.html
- 気象観測統計の解説 第4章 要素及び現象ごとの統計値: https://www.jma.go.jp/jma/kishou/know/stats/dounyu_4.html
- 気象観測統計の解説 第5章 平年値: https://www.jma.go.jp/jma/kishou/know/stats/dounyu_5.html
- 大阪 2025年1月（日ごとの値）主な要素: https://ds.data.jma.go.jp/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=1&prec_no=62&view=p1s&year=2025
- 地上気象観測: https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- Effects of Clouds, Soil Moisture, Precipitation, and Water Vapor on Diurnal Temperature Range (1999): https://journals.ametsoc.org/view/journals/clim/12/8/1520-0442_1999_012_2451_eocsmp_2.0.co_2.xml
- Climate and Earth’s Energy Budget: https://science.nasa.gov/earth/earth-observatory/climate-and-earths-energy-budget/
- University Physics Volume 2 §1.3 Thermal Expansion: https://openstax.org/books/university-physics-volume-2/pages/1-3-thermal-expansion
- 当サイトで提供する暑さ指数（WBGT）について: https://www.wbgt.env.go.jp/wbgt_detail.php
- 大阪 2025年7月（日ごとの値）主な要素: https://ds.data.jma.go.jp/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=7&prec_no=62&view=p1s&year=2025
- Holmes et al. (2008), Estimating the soil temperature profile from a single depth observation: A simple empirical heatflow solution: https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2007WR005994
