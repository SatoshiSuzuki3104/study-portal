# 未接続の観測項目を手元で照合する

対象は #668 の FIN 13・BIO 8・SOC 12・GLB 5。カタログの未設定単位は維持する。手元の正規化済み資料と JIHS 速報の検証結果を読み込んで、項目、地域、定義、単位、適用期間を分けた候補点を出す。配信元からの取得、本番保存、表示の有効化は行わない。実行可能な取得経路として数えない。

## 入力と実行

レビュー対象ファイルの SHA-256 を受け取ってから、隔離環境で以下を実行する。利用許諾のないデータ、個人の位置や観察記録、秘密情報を含む URL を入力しない。出力にも資料由来の内容が残るため外部公開しない。

```sh
python world_backend/unrouted_preview.py /path/to/extract.json --sha256 "$EXPECTED_SHA256"
python -m unittest discover -s world_backend -p test_unrouted_preview.py
```

JSON の最上位は extracts と weekly の2配列。どちらも空配列にできる。合成例は test_unrouted_preview.py の extract と weekly を参照。weekly は [JIHS 速報検査](JIHS_WEEKLY_PROBE.md) の結果を既存の週別処理へ渡す。全国と大阪、報告件数と定点当たり報告数を独立に保持し、欠測週や訂正を勝手につながない。

extracts の各行に次を指定する。

- id、area、definition、unit で系列を特定。definition には市場と終値区分、商品規格、観察対象種・測定方法、行政区域と公表単位、格子製品と版などを明記する。単位候補は UNITS を参照。FIN.25 は統計ごとの単位を必要とする。
- date は期間開始の現地日。from、to は開始と終了、issued、fetched は公表時刻と取得時刻。いずれの時刻にも UTC オフセットが必要。quality は provisional または final。開催予定 FIN.24 の将来日は結果の値として扱わない。
- source はカタログ候補と同じホストの HTTPS 資料、terms は利用条件の根拠、attribution は出典表記。ホストや文字列の一致だけでは資料の真正性も許可も確認できない。原資料の照合と転載可否の審査は別途必要。
- value は公表数値かイベント本文。数値は点、イベントは記録として扱い、空白をゼロにしない。FIN.22 には previous_market_day、previous_close、close も必要。日付順と差を検算する。休日と実際の直前営業日は別途市場暦で照合する。

GLB は value の代わりに samples を渡す。UTC 一日の hours_utc は 0〜23 の整数列、単位は摂氏。GLB.01・02 は network が GHCNh、inventory は局IDから緯度・経度の組、stations は同じ局IDから24時点の気温列への辞書。13都市だけの代用を避け、4象限と全局全時刻の存在を検査する。これらの条件では全球網の網羅性は保証できない。各局の標高・観測時刻・品質処理と正式な対象局一覧を照合する。時別標本の極値は瞬間の最高・最低とは限らない。

GLB.03〜05 は北から南の latitude、西から東の longitude と、緯度×経度×24時刻の grid を使う。両軸とも等角度で全球を区切ったセル中心を指定する。GLB.05 は各緯度の余弦で面積加重した24時点の平均。極値と平均は同じ時空間範囲で検査する。海陸範囲や再解析の確定版は入力前に確認する。

## 判定範囲

同じ系列と開始時点で競合する内容はエラー。無変更の重複は1件として扱う。without_evidence は資料のない ID を表す。週報に欠測が含まれる場合は各点の missing_token を確認する。出力は preview_only で、原典・権利・鮮度は未確認。自動収集に接続するには公式仕様、再配布条件、単位・種別・保存キーの変更計画、読戻しと描画の独立検証が必要。

テスト用合成データだけを既存の build_record へ渡し、メモリ上の SQLite と verify_saved_rows で照合する。対象38項目から47系列を得る。実運用の source_id や保存データは作らない。取り消す場合はこの独立したプレビュー、テスト、文書の3ファイルを追加したコミットを revert する。
