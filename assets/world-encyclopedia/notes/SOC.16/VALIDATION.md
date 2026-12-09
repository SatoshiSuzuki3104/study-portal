# 検査記録
- 基準main 0c138f2f02b99ebe18f9149a562f51877020b6c6。固定700マスタ、旧manifest、main個別パス、関連31 open PRの変更パス照合。
- WDI日本指標ページのCC BY 4.0表示・WDIメタデータ、統計局人口推計・用語・2026年11月20日発表、Wikipedia日英の本文を確認（全文・全引用先照合ではない）。国内月次値の公表例はWDI系列と明示的に分離。
- JS生成時の構造・件数集計 {"chars":4567,"math":7,"quiz":15,"figures":3,"chapters":20,"references":5}。正式Python validator、独立校閲、MathJax描画、テーマ・端末実機、正式CI、API通信・DB保存、本番公開は未実施。
- 資格IDはWX.01掲載の既存IDを参照。直接の過去問照合なし。状態は作成中を維持。WDI実数による年次計算例は未追加。

## Revision 2 追加確認
- 総務省2026年11月報第1ページのPDF画像・HTML原文を再照合。2025年国勢調査基準変更と比較制約を補強。本文4687字。強調語句不一致削除0件。
- 最新main f446beea28e2f437da2443d21076f1eee27e19ba の対象IDパスが未登録であることを確認、当該IDのblobのみ重ねる同期。JSによるSchema・マスタ・深度参照検査は前版に合格。正式Python validatorと独立校閲・新HEAD CI・実機は未確認。
