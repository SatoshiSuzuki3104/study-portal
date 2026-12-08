# 復旧履歴の集計契約

独立した集計関数 summarize(incidents, as_of) は、重複しない incident_id、タイムゾーン付き detected_at、任意の verified_at を受け取る。復旧済みには verification=saved_value_verified と非空 evidence_id が必要。証跡IDの実在・原典一致は上流の検証責任であり、この関数は証明しない。未復旧は分母に含め、時間平均から除外する。平均は検出から検証までの時間であり、真の障害開始からのMTTRではない。空集合の比率・平均はnull。入力期間・観測網羅性が未確定のため可用率やMTTFを推定しない。永続保存・障害ID発行・証跡取得・UI・定期実行は別工程。既存収集・DB・共通CIを変更しない。

専用テスト: `python -m unittest discover -s world_backend -p test_world_recovery_history_metrics.py -v`
