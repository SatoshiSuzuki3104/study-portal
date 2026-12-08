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

## 定期収集の追加（別工程）

地域別アダプターは塚本を除く6地点の29項目を既存のCALCとして出力する。既定の7日（当日含む過去）と未来7日で2,436件。30日を指定した場合は最大6,438件。既存の塚本収集は変更しない。

```sh
python world_backend/astro_regions_collect.py --mode probe --days 7
```

既存の World Log astronomy 5.0.4 workflow の手動実行で regions を選択すると、probe によりDBアクセスなしで検証できる。保存には既存の有効化条件に加え、WORLD_ASTRO_REGIONS_ENABLED=true の設定が必要。定期実行もこの変数が true の場合のみ地域別保存を実施する。デフォルトでは無効。RPCの返却件数は新規/改訂件数であり、送信件数や直接読み戻した件数とは区別する。

DB読み戻し・本番UIの地点選択・年度別流星群情報・独立精度照合は引き続き未完了。

## 保存後の全件読み戻し

collect モードでは、送信したIDを最大50件ずつ正本テーブルから読み戻し、件数・ID・対象日・地点・種別・出典・値・単位・品質・付帯情報を検査する。不一致なら非ゼロ終了。既存RPCの仕様に従って取得時刻と原データハッシュの差だけ許容する。実際の本番実行・全件読み戻し成功が確認されるまで運用検証済みとはしない。

## 運用有効化

ユーザーの地域別収集要件に従い、既存の WORLD_ASTRO_ENABLED=true を前提とし、WORLD_ASTRO_REGIONS_ENABLED が明示的に false の場合を除いて地域収集を実行する。既存の全体停止条件は変更しない。workflow ファイルの main への変更時にも一度実行する。手動 probe は DB に書き込まない。

--include-legacy により塚本の既存29項目（既存アダプターと同じ地点メタデータ）および共通AST.30を併せて保存・全件照合する。標準14日×204レコード=2,856件。6追加地点の各29項目＋既存29項目＋共通1項目。CALCのみ。実際の運用ログと画面照合が完了するまで本番検証済みとはしない。
