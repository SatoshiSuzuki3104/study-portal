# WX.04 検証記録
- 基準：5.2.7、commit 3febbd3f1ddc66e522839da1e73ac5796b43b8de、実装契約5.2.8、旧revision 1。暫定revision 2。
- GitHubリポジトリの公開ページは閲覧できたが、最新個別JSONの直接取得はDNS解決失敗。最新マスタ、個別本文/status、基盤適用・競合未照合。未取得は不存在を意味しない。
- 公式資料5件およびWikipedia日英記事を2026-12-07に閲覧。実測CSV、現行保存値、法令・規格、具体的過去問は未照合。
- 本文7734字で標準15000字未達。科学史、装置断面図、実データ統計等の拡充が必要なため作成中。
- 構造検証PASS。SVGは安全性・XML構造を検査。図の目視検査、実アプリでのMathJax組版・端末・オフライン・回帰試験未実施。
- 暫定編集自己評価（100点）：正確性15/20、原理10/15、数式7/10、図解9/15、親切さ8/10、数値評価6/10、実務資格7/10、出典3/5、魅力3/5、計68。根拠：基準定義と単位・時刻、計算例、図と演習を収録したが、実データ・独立科学査読・描画検証・分量・出典の拡充が未達。検証済みとはしない。
- 適用前に最新リポジトリで再検証し競合を解消すること。

## 構造検査結果
```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.04",
      "revision": 2,
      "status": "作成中",
      "characters_text_key": 7734,
      "math_blocks": 21,
      "figures": 10,
      "quizzes": 15,
      "references": 5
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```
