# NEXUS データ真正性管理 / Ver.6.2

初回監査基準 main: 15073255a3fa3e9ea09026b60b78a89389fe52f2
統合確認基準 main: f31baffbe76d1424ab6f849c0314df8a8d012b1d

根拠シンボルの存在をCIで確認するが、計算式の一致や本番データの原典照合を保証するものではない。

既存のシステム設計・コード品質管理に観測パラメータ一元管理と真正性監査を統合。
正本は world500_catalog.json（基準時点700項目・29分類）。
nexus_catalog.py を再利用し、取得元別分類・算出方法を nexus_quality_rules.json に
補足する。名称・単位を別マスターに複製しない。全項目の定義・換算・地点・時刻・
取得元・品質・証跡を順次照合する。

## 分類

OBS は原典の観測・直接公表値又は忠実な集計。FCST は予報、ANALYSIS は再解析、
CALC は理論計算、DERIVED は派生値。推定値と推定由来派生は origin で区別する。
既存DBの型は5種類のため、DERIVED は推定値等の暫定保存型候補にすぎない。
取得元と項目IDの組で判断し、一律の再分類をしない。

## 先行10項目

- SW.11 / noaa_plasma: derived; 1.67262192369e-6 * proton_density * proton_speed**2 (world_backend/extra506.py)
- SW.12 / noaa_kp_series: estimate; latest completed 3-hour estimated Kp (world_backend/extra506.py)
- SW.13 / noaa_swpc: derived_from_estimate; maximum of completed estimated Kp intervals (world_backend/nexus_adapters/noaa_space_weather.py)
- SW.15 / noaa_kp_series: derived_from_estimate; max(0, min(5, floor(max(Kp)) - 4)) (world_backend/extra506.py)
- FIN.07 / ecb_fx: derived; JPY per EUR / USD per EUR (world_backend/extra506.py)
- FIN.10 / ecb_fx: derived; JPY per EUR / GBP per EUR (world_backend/extra506.py)
- FIN.23 / ecb_fx: derived; USDJPY - previous published business-day USDJPY (world_backend/extra506.py)
- FIN.68 / treasury_nom520: derived; BC_10YEAR - BC_2YEAR (world_backend/extra520.py)
- FIN.69 / treasury_nom520: derived; BC_10YEAR - BC_3MONTH (world_backend/extra520.py)
- FIN.70 / treasury_nom520: derived; BC_30YEAR - BC_5YEAR (world_backend/extra520.py)

コード上のOBS分類不整合。保存件数・架空値の有無は未確認。
data_type は record_id にも関わるため単純な変更では旧OBS行が残る恐れがある。
実装修正、旧行の対応表、revision保全、移行後比較とロールバックを別途レビューする。

## 読み取り専用監査

Supabaseの world500_records の必要範囲をSELECTし、安全なローカル環境にJSON配列を出力。
個人学習データや認証情報は対象外。実行: python world_backend/nexus_data_quality.py export.json
行とpayloadのID、単位、型、有限値、欠測、証跡、既知分類違反を報告する。
0は欠測と決めつけない。原典で0か照合する。未登録分類は未監査。
CIは合成fixtureのみ。実データや認証情報は公開GitHub・CIログに置かない。
原典の保存済みハッシュだけでは真正性を証明できない。
原典突合は取得日・対象期間・地点・改訂版・原典値・換算・許容誤差を記録する。

## 完了条件

1. 全項目のメタデータ・全取得経路を棚卸し、根拠付き分類を登録。
2. 全取得経路を共通検査に接続し、型・単位・欠測・証跡違反を隔離。
3. Supabase保存済み行の読み取り専用監査、原典突合、未確認範囲の明示。
4. 分類修正と既存行移行を重複排除・履歴保全・ロールバック付きで検証。
5. UI・統計・百科事典・エクスポートの分類統一、既存機能維持。

今回のPRは先行10項目の規則、共通監査関数、合成fixture CIのみ。
本番DB接続・更新・原典再取得・全700項目の分類認定は未実施。
