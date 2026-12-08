# 天文・暦：地域別計算プローブ

Issue #13 の天文分野の第一段階。DB書き込みなし、既存定期収集・UI・保存形式は変更しない。

- 対応：既存塚本、大阪、京都、神戸、奈良、大津、和歌山。
- 国立天文台の暦象年表「各地の日出入」表3に掲載された世界測地系の経緯度を使用。
- 座標出典: https://eco.mtk.nao.ac.jp/koyomi/topics/html/topics2011_1.html
- 標高0m・標準地平線・JST。地域代表計算点であり観測所でも地域平均でもない。
- AST.01–29をCALCとして出力。AST.30は地域非依存の一般活動暦なので対象外。
- 地心量・節気等は同日の地域間で同じ。地域別IDを明示し、塚本のIDは維持する。
- AST.29は高度条件による候補であり、光害・雲・明るさを含む実視認性の保証なし。

```sh
python -m pip install --require-hashes -r world_backend/requirements-astro504.txt
python world_backend/astro_regions_probe.py --region kyoto --date 2026-12-07
python -m unittest discover -s world_backend -p test_astro504.py -v
```

未完了：国立天文台との数値照合、年度別流星群予報、実際の惑星可視性評価、DB保存とブラウザ地域選択。別PRで段階的に検証する。
