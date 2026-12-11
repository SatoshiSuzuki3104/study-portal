# WX.35 rev1 構築時確認
固定35番、旧WX分類なし、manifest未作成、collect.pyに対応あり。固定35番、マスター候補jma_obs。現行world_backend/collect.pyのFIELDSにdaily weather_code→WX.35 (WMO) がありFORECAST_FIELDSとARCHIVE_FIELDSに対応。Open-Meteo日別は最も厳しい現象、時別定義とは別。0は晴天。実際の採用・保存・符号表の版は未確認。カテゴリーにつきscalar=false、平均・差・一般的数値回帰を行わない。
{"body":4880,"wiki":256,"chapters":20,"figures":6,"math":7,"quiz":25,"refs":7}。本文量・章・図/出典参照・問題数の部分検査。気象庁の国際式符号表・天気用語・過去データ記号、Open-Meteo docs、日英Wikipediaを参照。数値例は仮想。正式JSON Schema/Python validator・全主張独立校閲・実機描画・最新CI・本番保存/公開は未確認。全open PR個別パス監査未実施。作成中。
