# SEA.08 改訂2の原典照合

2026-12-14に制作担当が教材内の公的原典とマスターを照合。図と数式に使用した値は明記した仮想例。運用中の保存値、配信後の実機、別担当による専門校閲は未確認。「作成中」を維持。

- 平滑毎時値、観測基準面、潮位偏差の定義。 [気象庁 潮汐観測資料 解説](https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/explanation.html)
- 標高に換算した潮位と潮位偏差の違い。 [気象庁 潮位観測情報 解説](https://www.data.jma.go.jp/kaiyou/db/tide/explanation.html)
- 24点充足時の代表日平均、欠測時の表示、速報。 [NEXUS 大阪の毎時潮位・偏差の取込コード](https://github.com/SatoshiSuzuki3104/study-portal/blob/3bde3ade2b9e6971789bdefeb2ca9b94ea15c00f/world_backend/tide_obs522.py)
- SEA.08の正式名称、単位、系列候補。 [NEXUS 現行観測カタログ](https://github.com/SatoshiSuzuki3104/study-portal/blob/3bde3ade2b9e6971789bdefeb2ca9b94ea15c00f/world500_catalog.json)

## 改訂3の原典再照合（2026-12-14）

速報固定幅3文字・0〜23時JST。2026年12月1日を直接再集計。0時378 cm、12時382 cm、23時351 cm。24点の算術平均は355.833 cm（小数第3位まで）。これは大阪OSの観測基準面に対する高さです。 取得ファイルSHA-256 `4b1a0dd7583c14aa654b5eab1309d912396cfba53586169d41aa9f506495f45e`。NEXUSの保存行や確定版は未照合。
