# PWR.01 r1 原典・構造・算術自己検証

2026-12-26 JST、AI執筆/自己検証、固定main c687723993240e948bc363c1a0afd24592b0a56b。旧個別本文・statusなし。

- [関西電力送配電 CSV項目定義](https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html) のDATE/TIME、当日実績・予測・供給力欄の定義、[取扱い](https://www.kansai-td.co.jp/denkiyoho/siteinfo.html) の1時間平均の時刻境界、実績表示の遅延、[需給実績](https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html) の30分平均・公表集計境界に関する注記を照合。CSV全区間実測の再取得とは異なる。原典の文章・表・図版は転載しない。
- 固定mainの extra508.py: demand_points/parse_demand の正時、完了区間、正値・重複、万kW×10、各日の最新有効時刻とOBSを確認。parse_mix の発電種別によるvalid区間判定と当該最新区間の需要正値採用、coverageの意味を確認。需要の完全性や直近値を保証しない。日内範囲、取得時刻の違いは本文に明記。原典や保存データは変更しない。
- SI第9版（2026年更新）案内およびWikipediaの電力/Electric power概念を参照、独自記述。図は時間境界と仮想値を明示した静的SVG（Inkscape PNG化・目視確認）。PWR.02の既存仮想図2点を再利用。外部図版・過去問・法令数値転載なし。
- 仮想の100 kWh/2 h、1,200 kW×0.25 h、万kW→MW→GW、平均・積算、需要増加率、同時負荷、電力収支、力率換算を別計算。全バッチ35条件の算術合格。個別本文4,628字、20章、数式9、確認問題25、参照6、図3（新規1、再利用2）。正式差分検証器合格。
- 原典実日CSV、全期間の値・データ保存、学術的独立校閲、法令の個別適用判断、実機表示は未検証。作成中維持。正式CI、正式統合、公開資産の検査はPR/台帳で追跡する。
