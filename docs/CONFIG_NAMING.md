# NEXUS Repository Variables 命名・移行仕様

旧バージョン番号を設定名から分離し、収集対象・用途が分かる英語の
UPPER_SNAKE_CASE（NEXUS_ 接頭辞）へ移行する。
正本は既存の world_backend/collector_registry.json の setting_aliases。
既存の機能グループを維持するため、複数分野にまたがるフラグを勝手に分割しない。

## 第1段階：18個の旧式フラグ

| 旧名 | 新名 | 用途 |
|---|---|---|
| WORLD502_BACKFILL_ENABLED | NEXUS_BACKFILL_ENABLED | 過去の気象・地震データの補完 |
| WORLD_EXTRA_ENABLED | NEXUS_COLLECT_EXTENDED_OBSERVATIONS_ENABLED | 気象・大気・海洋・宇宙天気・為替・地震の追加系列 |
| WORLD_507_ENABLED | NEXUS_COLLECT_FINANCE_SPACE_ENABLED | 国債・商品価格・GOES宇宙天気 |
| WORLD_508_ENABLED | NEXUS_COLLECT_POWER_GEOMAGNETIC_ENABLED | 関西電力需給・電源構成・Dst指数 |
| WORLD_509_ENABLED | NEXUS_COLLECT_GEOPHYSICS_CALENDAR_ENABLED | 地震・火山・生物季節・暦 |
| WORLD_510_ENABLED | NEXUS_COLLECT_CLIMATE_ROTATION_MARKET_ENABLED | ERA5・地球自転・暗号資産・再エネ・潮回り |
| WORLD_510_MARKET_ALLOWED | NEXUS_MARKET_DATA_ALLOWED | 暗号資産市場データの保存許可（利用条件確認） |
| WORLD_511_ENABLED | NEXUS_COLLECT_MUNICIPAL_METEOR_ENABLED | 流星群暦・大阪市・吹田市公表情報 |
| WORLD_512_ENABLED | NEXUS_COLLECT_SOIL_ATMOSPHERIC_ENABLED | 土壌・地表・鉛直風シア・渦度 |
| WORLD_513_ENABLED | NEXUS_COLLECT_SOLAR_MARINE_THERMO_ENABLED | 日射・熱力学・波浪・熱収支 |
| WORLD_514_ENABLED | NEXUS_COLLECT_AIR_WIND_WATER_ENABLED | 大気・風・安定度・水・土壌 |
| WORLD_515_ENABLED | NEXUS_COLLECT_CLIMATE_SOCIAL_ENABLED | 温室効果ガス・ENSO・社会・資源統計 |
| WORLD_516_ENABLED | NEXUS_COLLECT_INFRASTRUCTURE_INDUSTRY_ENABLED | 年次水・エネルギー・経済・産業・環境・健康統計 |
| WORLD_518_ENABLED | NEXUS_COLLECT_POPULATION_SCIENCE_ENABLED | 年次農業・デジタル・教育・人口・科学等統計 |
| WORLD_519_ENABLED | NEXUS_COLLECT_TRADE_RESOURCES_ENABLED | 年次貿易・資源・都市・交通・健康等統計 |
| WORLD_520_ENABLED | NEXUS_COLLECT_RIVERS_RATES_WEATHER_ENABLED | 気象・河川・地震・米国債利回り |
| WORLD_521_ENABLED | NEXUS_COLLECT_MARINE_SPACE_FOREX_ENABLED | 海洋・宇宙天気・為替・地震・金利・気候指数 |
| WORLD_522_ENABLED | NEXUS_COLLECT_TIDE_OBSERVATIONS_ENABLED | 気象庁潮位観測（潮汐計算とは別） |

23本の既存ワークフローに互換参照と衝突時停止を導入。
cron、concurrency group、matrix、inputs、Pythonの引数、内部環境変数名、
Secret参照、DB・ソースID、YAMLのファイル名は維持する。
Actionsの表示名を意味のある名称に変更する。

## 互換動作

| 旧値 | 新値 | 動作 |
|---|---|---|
| true | 未設定 | 従来どおり有効 |
| 未設定 | true | 有効 |
| true | true | 有効 |
| false | 未設定 | 無効 |
| 未設定 | false | 無効 |
| false | false | 無効 |
| 未設定 | 未設定 | 従来の未設定扱い |
| true | false | 衝突エラー・収集停止 |
| false | true | 衝突エラー・収集停止 |

未設定時の手動probe許可等は既存ワークフローの条件を維持。
GitHub Actionsの文字列比較は大文字小文字を区別しないが、
値は Python側の既存判定と整合する小文字 true / false を使用する。
衝突時は該当ワークフロー全体を止め、値はログに出さない。
市場データ許可フラグは独立のまま維持し、自動有効化しない。

## 移行手順

1. PRのCI全合格と最新mainの競合確認を行い、互換コードを統合。
2. Repository Variables の旧値を確認。新変数を同じ値で作成する。
   旧変数を直接Rename・削除しない。未設定値は勝手にtrueにしない。
3. 取得・保存結果、手動復旧、設定衝突がないことを確認する。
4. 旧名を撤去する別PR・設定作業を、全参照の再監査と復元計画の下で実施。
   新名の値が正しいことを確認してから旧設定を削除する。
5. ロールバック時は旧名を元の値に復元し、必要なら互換コードをrevert。

設定値は本PRで変更しない。接続URL、Secret名、WORLD_ENABLED_SOURCES、
既に意味が明確なフラグは後続工程で監査する。
Pythonファイル名・内部変数名・workflowファイル名は参照先と履歴の互換性を
確保して別工程で移行する。

## 検査

python scripts/check_config_aliases.py --json

CIは登録重複、未知の番号名、新規収集名、直接旧変数参照、
互換式・衝突保護の欠落を検査する。対象は静的な dot 形式の vars 参照。
GitHubの設定値やSecretを取得せず、実収集や本番書き込みは実施しない。
実際のActions式評価・本番設定移行は別途確認する。
