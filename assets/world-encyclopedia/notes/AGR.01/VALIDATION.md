# 検証記録

- 基準 main: 0c138f2f02b99ebe18f9149a562f51877020b6c6
- 固定マスタ、旧manifest未作成、extra515.py の JPN・年次・DERIVED・範囲0–100・欠測除外を確認。
- WDI metadata・FRA 2025 HTML本文を確認。農水省・林野庁は検索結果のみ、WDI日本ページ直接取得失敗、実年次API値未取得。日英Wikipediaは取得した目次・関連概要を参照、全本文照合未実施。
- 本文 3657 字、20章、6図、10式、25問、5出典。本文4500字目安との差を記録し、必要なら補強。
- 仮想計算例は実測ではない。資格マスタ未照合につき資格登録なし。
- JS生成時件数確認済み。正式Python validator、独立校閲、正式CI、実機描画、実通信、DB保存、公開は未確認。作成中を維持。

## revision 2

本文 4639 字。仮想計算の独立算術確認：600/960=0.625、30×44/12=110、600−60+40=580、(540+360)/1000=0.9。正式validator・独立レビュー・描画未確認。

## revision 3 — 2026-12-10

- FAO FRA 2025 1a 注2 https://fra-data.fao.org/definitions/fra/2025/en/tad と農林水産省 https://www.maff.go.jp/j/heya/kodomo_sodan/0105/19.html 本文（約2502万ha・67%、参照統計2022-03-31）を確認。WDI実年次API値は未取得。
- 担当06の既存候補を適用。独立構造検査10条件合格。正式validator、最新main合成preflight、今回HEADの正式CI、実機、公開は未確認。作成中維持。
