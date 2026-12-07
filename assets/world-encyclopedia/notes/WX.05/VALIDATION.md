# 検証記録
基準：制作契約v2、実装想定5.2.8、基準コミット3febbd3f1ddc66e522839da1e73ac5796b43b8de。基準manifestでは未作成。最新GitHub取得は名前解決失敗、最新照合なし。revision 1は暫定。適用前に競合・基盤確認必須。

## 品質・不足
本文4688字、数式14、図4、確認問題12、参照3。標準文字数・図数の目標未達のため作成中。実観測データ、過去問原典、詳細な装置・規格、追加図、より深い展開は未収録。仮定例のみを使用。Open-Meteo、気象庁、Wikipediaの参照ページは2026-12-07に閲覧。図は自作模式図で外部図版なし。実際の描画・スマホ・オフライン・本番取得と保存は未試験。
暫定自己評価（独立検証ではない）：正確性16/20（定義照合、実装未照合）、原理9/15（統計・熱収支の基礎）、数式8/10（導出と例、描画未試験）、図解5/15（4模式図）、親切さ7/10（段階的説明）、数値評価7/10（仮定例、実データなし）、実務資格6/10（具体例、規格未照合）、出典3/5（3参照）、魅力3/5（導入例）。合計64/100。完成判定なし。

## 自動検証
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.05",
      "revision": 1,
      "status": "作成中",
      "characters_text_key": 4688,
      "math_blocks": 14,
      "figures": 4,
      "quizzes": 12,
      "references": 3
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
