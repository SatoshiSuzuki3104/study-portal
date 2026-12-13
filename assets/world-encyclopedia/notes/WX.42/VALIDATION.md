# WX.42 湿球温度 日最大 / ℃ / revision 1

基準: e49017746d677eb7f83d01d40e21fa4539bdd295

対象マスター、旧manifest（未作成）、個別item/statusディレクトリ、取得コードを照合。本文とstatusを新規追加。L1/L2/L3は既存共通契約に沿う。L4はarticleを利用。

字数（text/quizベース）：L1 141、L2 587、L3 2346、L4 3520。L4 20章、図3点、設問5問。L3は同一原本参照、5問。計算例は仮想入力で計算、実測例なし。図は自作、第三者図版なし。原典確認はprovider、実装コード、科学資料と英語版Wikipediaの関連概念、2026-12-08。本文の既存個別版なし。

参照：https://open-meteo.com/en/docs/dwd-api
https://github.com/SatoshiSuzuki3104/study-portal/blob/e49017746d677eb7f83d01d40e21fa4539bdd295/world_backend/extra513.py
https://www.weather.gov/source/zhu/ZHU_Training_Page/definitions/dry_wet_bulb_definition/dry_wet_bulb.html

未実施：実通信・保存値照合、実測例、正式validator・ブラウザ/実機検証、CI確認、品質90点評価。図15〜20点・25問・実務5例などの完成目標未達。日本語Wikipedia記事未確認。仮想図の描画目視未実施。L1/L2/L3字数も上記実測値を基に追加調整が必要な場合あり。マージ/Pages配信未実施。作成中のまま。

## revision 2 — 2026-12-10

担当03の既存校閲・RFC6902差分 https://github.com/SatoshiSuzuki3104/study-portal/pull/54#issuecomment-7585114763 を再利用。元item/status blob一致を確認し、35 item操作とrevision更新を適用。独立構造12条件合格。追加例は仮想条件。正式validator、最新main合成preflight、新HEAD CI、実機・公開は未確認。
