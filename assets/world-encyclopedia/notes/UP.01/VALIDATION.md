# UP.01 rev1 構築時確認
固定49番、マスター名称単位一致、main manifest未作成、expanded_model.py対応確認。固定49番 UP.01 925hPa気温、単位℃。マスター候補jma_products。現行world_backend/nexus_adapters/expanded_model.pyに925hPa temperature対応あり。気象庁指定気圧面観測とモデル予報・解析は別系列。本番採用・時刻・保存・地表下処理未確認のためscalar=false。
{"body":4917,"wiki":269,"chapters":20,"figures":6,"math":9,"quiz":25,"refs":6}。本文量・章・図/出典参照・問題数の部分検査。潮岬2026/9/10 9時 925hPa 809m/20.5℃、850hPa 1539m/17.7℃、9/16 21時 925hPa 814m/20.3℃、850hPa 1542m/15.4℃を原典表で確認。層厚は仮想条件、観測端点の勾配と別。正式JSON Schema/Python validator・全主張独立校閲・実機描画・最新CI・本番保存/公開は未確認。全open PR個別パス監査未実施。作成中。
