# PWR.02 r1 検証記録

2026-12-26 JST、固定main `bd6a40d57734c4b1eb49c7e38ff7a575b08720b8`、AI執筆・自己検証。旧個別本文・statusなし。状態は作成中。

- 関西電力送配電の[CSV項目説明](https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html)・[取り扱い](https://www.kansai-td.co.jp/denkiyoho/siteinfo.html)・[エリア需給実績](https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html)・でんき予報の予想最大需要の解説を確認。1時間平均の観測系列と30分平均の別系列、発表値・予報と観測値、当日公開途中の部分最大と確定日最大を区別。原CSVの日次全区間の検証は未実施。
- 固定main `world_backend/extra508.py` の PWR.02 ルートと parse_demand、demand_points、rec の対象単位・区間・品質区分と照合。取得・保存契約は変更しない。
- SIの電力・エネルギーの次元を確認。仮想例の区間平均、同時最大、日量、負荷率、使用率、予報誤差など20条件を別計算し20/20一致。数値は実測ではない。
- 独自作成の静的SVG4点をInkscapeで画像化し、軸、単位、凡例、数値、欠測の非数値表現を確認。PWR.03の日曲線1点を関連教材として同一原稿から再利用。外部図の転載なし。
- 現行 validator の差分検査で20章、本文4,508字、数式10、確認問題25、参照6、図5（新規4＋再利用1）を検査。独立学術校閲ではない。
- 実際の観測CSV・保存値、実機UI、公式CI、正式統合、本番反映の検証は未完。ブラウザ実行環境のChromium実体がなくローカル起動未実施。外部図版、法令数値及び過去問の転載・断定は行っていない。
