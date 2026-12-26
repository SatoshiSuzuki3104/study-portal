# COSMOS 画像と原典の確認記録（2026-12-26）

#534 の基準 c2c7451 で画像原典が未登録だった31教材を対象にした。画像本体は2件から7件に増え、原典リンクのみ4件、画像原典未登録26件。37教材の本文原典と画像の利用条件は別に管理する。

## 収録した5件

[NASAの教材利用条件](https://www.nasa.gov/nasa-brand-center/images-and-media/)に沿って、教育用に提供元を明記し、NASA配信の幅640px版をそのまま保存。各図の被写体と配信ページのキャプションを目視照合した。画像はリンク先の教材原典と同じページに掲載されている。第三者の権利を含む包括的な法務審査は未実施。

|教材と掲載元|照合結果|配信ファイルと保存したJPEGのSHA-256|
|---|---|---|
|[太陽系（海王星軌道まで）](https://science.nasa.gov/resource/oort-cloud-and-scale-of-the-solar-system-infographic/)|太陽から1 AU以遠は十倍刻み。約60 AUは海王星軌道の代表直径。図の外縁と混同しない。|[JPEG](https://assets.science.nasa.gov/dynamicimage/assets/science/psd/solar/2023/09/p/i/a/2/PIA22921_1280.jpg?w=640) `3396c799b24ff07307831113de270bd1745b0b21de3595d37eaf623d8e633634`|
|[金星](https://science.nasa.gov/venus/facts/)|自転約243地球日。太陽日とは異なる。雲を撮影。|[JPEG](https://assets.science.nasa.gov/dynamicimage/assets/science/cds/general/images/2024/03/venus-mariner-10-pia23791-fig2.jpg?w=640) `f261bc99f147c4306c8067a8effde66cd7a121de8858b57d8825ca6d2bd7bc1d`|
|[天王星](https://science.nasa.gov/uranus/facts/)|自転軸の傾き97.77度を約98度と表示。|[JPEG](https://assets.science.nasa.gov/dynamicimage/assets/science/cds/general/images/2024/03/uranus-pia18182-16x9-1.jpg?w=640) `84b8da8667d0815fbb3c4ad32329765b55028206cb49d9ab333e97bb45fa7a05`|
|[海王星](https://science.nasa.gov/neptune/facts/)|公転約165地球年。1989年の合成画像から肉眼での色を推定しない。|[JPEG](https://science.nasa.gov/wp-content/uploads/2024/03/pia01492-neptune-full-disk-16x9-1.jpg?w=640) `89d279e42329e50a1f2c75bad5f415366f43e5a5f27b4c6c7367029de24699eb`|
|[白色矮星](https://science.nasa.gov/universe/stars/types/)|白色矮星は次第に冷える。塵の環は個別の例で、図は想像図。|[JPEG](https://assets.science.nasa.gov/dynamicimage/assets/science/astro/universe/internal_resources/406/White_Dwarf-1.jpeg?w=640) `c24603d2f11fb8d5cf22c16700d6a35208f3a301c8ed26ffd99a7021ce1cabee`|

## 教材原典の照合

既存の本文原典・画像原典・利用条件の重複を除く43 URLをGETし、41件はHTTP 200。Natureの nature13674 と s41550-024-02370-0 は503で本文確認を保留。応答成功だけでは校閲済みに数えない。

[NASA惑星表](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)の8惑星と冥王星について直径（km）、質量（10²⁴ kg）、軌道長半径（10⁶ km）の表示値を照合。月の距離は地球基準なのでこの比較から除外した。全37件の全文校閲は継続する。

## 残る26件で次に確認すること

以下は選定条件であり、図版の取得や掲載許可の確認は未完了。

|教材ID|教材|選定時の確認点|
|---|---|---|
|COS-09-001|グレート・アトラクター|速度場と銀河密度の再構成を区別。論文の図の転載条件を確認|
|COS-07-001|局所銀河群|M31単体を局所銀河群全体と誤認させない位置図|
|COS-07-002|おとめ座銀河団|M87と銀河団全体の視野の違いを明示|
|COS-09-002|スローン・グレートウォール|赤方偏移地図の投影と選択範囲を原著に照合|
|COS-09-003|宇宙の網目構造|数値計算と観測分布の別を明示|
|COS-09-004|宇宙ボイド|低密度域と観測欠損を区別する凡例|
|COS-01-003|月|月面からの地球像と月全景を区別。撮影ミッションを確認|
|COS-01-004|火星|ジェゼロクレーターの着色と観測機器を確認|
|COS-01-005|木星|PIA22946はKevin M. Gillの強調処理。CC BY版と帰属条件を確認|
|COS-01-006|土星|PIA21345のSpace Science Instituteの利用条件を確認|
|COS-01-007|水星|PIA15160のJHUAPLとCarnegieの条件を確認|
|COS-01-011|小惑星|ベンヌの撮影機器と画像班の帰属を確認|
|COS-01-012|彗星|PIA13570のハートレー第2彗星の核とコマを区別|
|COS-01-013|冥王星|PIA20291のJHUAPLとSwRIの条件を確認|
|COS-03-001|太陽|可視光と極端紫外線の別、撮影日時を確認|
|COS-04-001|中性子星|特定のパルサーを全中性子星の特徴として見せない|
|COS-04-002|パルサー|VelaのChandra画像のX線色割当と共同著作者の条件を確認|
|COS-07-003|かみのけ座銀河団|NASAの大規模構造ページのペルセウス座銀河団像は対象外|
|COS-08-002|シャプレー超銀河団|質量集中と流域境界を区別し図版の許諾を確認|
|COS-10-001|宇宙マイクロ波背景放射|全天図の温度偏差と単位、前景処理を明記|
|COS-10-002|暗黒物質|重力レンズからの質量推定を直接撮影と区別|
|COS-08-003|おとめ座超銀河団|超銀河団とおとめ座銀河団の領域を区別|
|COS-10-003|観測可能な宇宙|粒子地平線と最終散乱面の違いを説明できる模式図|
|COS-06-002|銀河の形態|M101の多機関帰属と画像の利用条件を確認|
|COS-10-004|重力波|波形の実測とテンプレートを凡例で区別|
|COS-10-005|暗黒エネルギー|膨張史の推定図にモデルと観測量を併記|
