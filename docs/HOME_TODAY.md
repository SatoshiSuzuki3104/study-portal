# 今日は何の日？ (#840)
- JST日付に従うHOMEカード。2026/2027年の祝日と休日は内閣府の公開一覧に対応。年度範囲外は推測しない。
- 日付別のWikipedia Action APIから歴史・誕生日・記念日を短い整形抜粋として抽出。科学・技術は歴史の語句抽出。個々の原典の校閲を未実施のため明示的に参考情報と表示。出典の当日ページ・取得revision・CC BY-SA 4.0リンクを保持。実際に取得失敗した場合や対象がない場合は捏造せず未取得表示。
- 取得は自動でJST1日1回、同日に成功・失敗を記録。利用者による明示再取得のみ許可。AI、APIキー、Supabase、健康情報は使わない。オフラインは同日の端末キャッシュ。外部APIに送る値は公開の日付だけ。
- 原典：内閣府 https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html ／ MediaWiki https://www.mediawiki.org/wiki/API:Parsing_wikitext
- API形式・キャッシュ・失敗処理は合成fixtureで検証。個別の記述の科学的事実確認や利用者実機の全日は未完。rollback：PR revertとSW更新。
