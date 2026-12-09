# LAW LAB 原典取得基盤（試作）

電験二種の法規学習専用。原典取得と教材編集は別工程とする。
e-Gov 法令API Version 2（https://laws.e-gov.go.jp/api/2/swagger-ui/）の law_data を使用。
既存 SOC.15 の更新一覧取得は別目的であり変更しない。

## 原典の読み取り（DB・本番書込なし）

    python3 law-lab/fetch_original.py --law-id 339AC0000000170 --output law-evidence

出力は取得時の生JSONと条・別表等の索引。法令ID、履歴ID、施行日（提供値）、取得時刻、原文・構造のハッシュを記録する。
項・号・表・数式等を含む元データは生JSON内に保持する。添付画像の実体は未取得。
同一条番号でも附則と本則を混同しない。構造位置の変更は保守的に変更扱いとなるため、人による照合が必要。
以前の index.json を --previous で指定すると構造上の差分を出力する。版または全文が変われば再レビューが必要。
取得失敗時は新規公開データを生成しない。出力ディレクトリは上書き禁止。取得成功は解説の正確性・全件照合を意味しない。

## 検証

    node --test law-lab/model.test.mjs
    python3 -m unittest discover -s law-lab -p 'test_*.py' -v

専用CIはPRでオフラインの合成フィクスチャを用いる。公式通信は手動実行のみで、成果物はCIアーティファクトとして保存する。
原典のUI連携、履歴版選択、図表表示、全法令マスター、逐条教材照合、ブラウザ回帰は今後の作業。

## 条文単位の静的データ生成

    python3 law-lab/export_original.py --evidence law-evidence --output law-lab/original/339AC0000000170

生JSONと索引を照合した場合だけ分割データを生成。索引と条単位の木を保存し、本則と附則の同番号を区別する。
画面は原典を開いたときのみ索引と対象条文を読み込む。原文未取得・版不一致時は公式リンクへ誘導。
簡易表示では図表・数式の完全な描画は未対応。電気事業法の5条文を部分収録済み。

## 取得済みアーカイブからの一括インポート（ローカル・非破壊）

公式検査のアーカイブID 16276866133、SHA-256 は source-audit.json に記録。
アーカイブを取得し、既存の原典フォルダとは別の新規フォルダへ展開する。

    python3 law-lab/import_archive.py --archive evidence.zip --sha256 9cf5b22c2b1ea1bdc6a09e89e0d24f092e8fb946abfe124f69c76a3b54a11724 --output staged-original

全件検査成功時のみ収録用データを出力する。生成結果は5法令・1591分割データ・5索引。
既存原典のハッシュが一致することを確認し、担当ブランチ内で差分レビュー後に law-lab/original/ へ配置する。
GitHubへの自動pushやDB変更は行わない。原典取得・データ整合性と教材の内容監査を区別する。
