# 太陽系外惑星図鑑：全件取得

NASA PSCompPars の確認済み惑星（候補天体を除く）の公開データを使用する。
初期54件は暫定データで、全項目の厳密な再照合が必要。全件取得後は公式応答で置き換える。

- Node 22: `node scripts/collect-exoplanets.mjs --self-test`
- 全件取得: `node scripts/collect-exoplanets.mjs`
- GitHub Actions は PR で収集と検査を実施し、成功時に JSON と manifest を成果物として保存する。
- 公式件数の取得前後照合、必須列、重複、太陽系8惑星除外、型、欠測を検証する。
- manifest に原典・取得時刻・件数・SHA-256 を残す。件数が変化した場合は失敗扱い。
- 成果物 JSON を図鑑のファイル入力から取り込める。既存のDBには保存しない。
- 外部通信は利用者操作または明示した CI のみ。自動課金APIなし。
- 原典: https://exoplanetarchive.ipac.caltech.edu/docs/API_TD_columns.html
- TAP: https://exoplanetarchive.ipac.caltech.edu/docs/TAP/usingTAP.html

実通信成功は CI ログ・成果物が確認できるまで未確定。画像と惑星別の専門解説は別工程。

## 固定収録スナップショット

2026-12-10 00:03 JST取得済み6,476件を `assets/exoplanets/nasa-20261209.json` に列指向形式で収録。元のJSONを完全復元できることを確認し、ブラウザでSHA-256を検証してから表示する。初期起動時・他のタブでは取得しない。公式取得は引き続き任意。更新時はデータと固定件数・ハッシュを同時に変更する。オフライン永続キャッシュは未実装。

## 探索フィルタ

発見方法、半径6区分、数値9並べ替えと検索の組合せを端末内で実行する。半径区分は組成・居住可能性を推定する分類ではない。数値欠測は並べ替え末尾、距離の光年換算は1 pc = 3.26156光年。追加API・保存なし。既存の24件描画上限を維持。実データによる回帰試験を追加。
