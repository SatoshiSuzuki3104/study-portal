# NEXUS Ver.5.1.1 — 行政RSS・流星群暦

5.1.0のローカル配布版を基に3項目追加。全263項目のうち186項目に取得・計算コードあり（70.7%、残77項目）。これは実保存・稼働の件数ではない。

| source_id | 項目 | 内容 |
|---|---|---|
| meteor_calendar511 | AST.30 | 国立天文台の一般的な主要11流星群の活動期間と極大日目安。年をまたぐ期間にも対応。日次・将来7日、年別予報や実測ではない。 |
| osaka_press511 | SOC.12 | 大阪市報道発表RSSの掲載件数・リンク。大阪市RSSはCC BY。全行政発表の完全な件数ではない。 |
| suita_news511 | SOC.13 | 吹田市公式新着RSSの掲載件数・リンクのみ。報道発表だけの件数ではない。本文・見出しの転載なし。 |

- 流星群: https://www.nao.ac.jp/astro/basic/major-meteor-shower.html
- 大阪市RSS仕様: https://www.city.osaka.lg.jp/main/site_policy/0000000148.html / https://www.city.osaka.lg.jp/hodoshiryo/rss.xml
- 吹田市RSS仕様: https://www.city.suita.osaka.jp/about/rss.html / https://www.city.suita.osaka.jp/news.rss

RSS/Atom/RDFを解析し、URLで重複除外。日付・時刻を検証しJSTの日付で集計する。更新日しかない場合は更新日基準であることを明記。最古の日は配信上限で欠落の可能性があるため集計対象外。日付なし、形式不明、外部ドメイン、異常データを拒否。配信なしを0件として保存しない。RSSが正常だが保存可能な日付がなければ0レコードで正常終了する（取得成功と保存成功を区別）。当日は途中の件数であり、全件網羅を保証しない。

## 導入
- ZIPのルートファイルはリポジトリの最上位、world_backendと.github/workflowsは同名フォルダへ。既存SQL・取得バックエンド変更なし。5.1.0からの差分。他チャット等で同じ画面ファイルを変更していた場合は、上書き前にその差分を統合すること。
- Actions > World Log municipal feeds and meteor calendar 5.1.1 > Run workflow / main / probe / 7 / all。validated recordsと日付・値のログを確認。
- 取得確認後にWORLD_511_ENABLED=trueを登録しcollect。毎日18:25 JSTの自動実行（GitHubの実行遅延あり）。

## 検証
新規9件を含むextra系76件、既存expanded系10件合格。Chromiumの24項目模擬表示・日記連携合格。JS・Python・YAML構文、ZIP整合性確認。旧テストの固定実装件数183を下限183に変更し、新版テストで186以上と全263項目・新規IDを照合。実際のRSS取得、本番DB書込・定期実行は未確認。公式ページからRSS URLは確認できたが、RSS本文はこの環境では取得できなかった。

河川の公式実測、潮位実測、感染症統計、株価等は未実装。GloFASモデル値を淀川の観測値として代用しない。
