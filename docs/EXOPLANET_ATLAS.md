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

## 物理量の導出

公式質量由来が Mass であり有限正の質量・半径がある場合に限り、平均密度（5.514 M/R³ g/cm³）、重力比（M/R²）、脱出速度（11.186 √(M/R) km/s）を球形・非回転近似で端末内計算。M、R は地球比。2026-12-10収録版で2,458件が対象、4,018件は保留。半径も推定の場合があり、値の誤差・文献整合・上限下限フラグは未確認。計算値を観測値として扱わない。公式説明 https://exoplanetarchive.ipac.caltech.edu/docs/pscp_calc.html 。全件の専門パネルは共通式による解説であり、個別論文の調査ではない。

## 半径比較模式図

半径が有限正の惑星に地球との同一縮尺の円を表示。各カード内で最大半径を44 SVG単位とし、円の比は公式半径比に一致。カード間で縮尺は異なる。色は模式表現で外観・組成・温度を示さない。半径欠測時は図を表示しない。収録版6,426件の比率を全件検査、50件は欠測。追加画像ファイル・APIなし。

## 惑星カードの直接撮像画像

固定の収録データ6,476天体のうち、原典で対象惑星の信号を照合した4天体に画像を接続する。未収録6,472天体には表示上の未収録を明示し、半径がある場合は既存の同一縮尺模式図を表示する。

| 天体 | ESO原典 | 画像の種別・帰属 |
| --- | --- | --- |
| PDS 70 b | [eso1821a](https://www.eso.org/public/images/eso1821a/) | SPHERE直接撮像。ESO/A. Müller et al. |
| AB Pic b | [eso0515d](https://www.eso.org/public/images/eso0515d/) | NACOコロナグラフ観測。ESO |
| 2MASS J12073346-3932539 b | [eso0515a](https://www.eso.org/public/images/eso0515a/) | 2M1207と惑星伴星の観測。ESO |
| β Pictoris b | [eso1024c](https://www.eso.org/public/images/eso1024c/) | 注記付き合成。中心部は2003・2009年NACOの惑星観測。ESO/A.-M. Lagrange |

確認日 2026-12-14。掲載は [ESOのCC BY 4.0利用条件](https://www.eso.org/public/outreach/copyright/) に従う。β Pictoris b はESOの配信用JPEGを1280×823のままWebPへ変換し、惑星位置と尺度の注記を保持した。既存の想像図 `eso1024b.webp` は履歴資産として保持する。
