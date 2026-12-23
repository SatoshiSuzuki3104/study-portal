# 検証記録
- 基準main 0c138f2f02b99ebe18f9149a562f51877020b6c6。固定マスタ・既存個別パス・旧manifest照合、前回関連31PRおよび追加6PRの変更パスに当該IDの個別教材重複なし。
- WDI指標ページとメタデータの年次・年央・CC BY 4.0、内閣府令和8年版高齢社会白書2025年10月1日表、Wikipedia日英の導入部分を確認。日英全文・全参考文献は未照合。
- 自作図は仮想値。JS生成時参照検査・8計算検査合格。集計 {"chars":4455,"math":8,"quiz":15,"figures":4,"chapters":20,"refs":3}。
- 正式Python validator、CI、独立校閲、実機表示・MathJax、WDI実数の年次比較、実通信・保存・公開は未実施。WDIの代替として国内値を保存しない。状態は作成中。

## Revision 2 追加確認
- 総務省2026年11月報第1ページのPDF画像・HTML原文を再照合。2025年国勢調査基準変更と比較制約を補強。本文4646字。強調語句不一致削除0件。
- 最新main f446beea28e2f437da2443d21076f1eee27e19ba の対象IDパスが未登録であることを確認、当該IDのblobのみ重ねる同期。JSによるSchema・マスタ・深度参照検査は前版に合格。正式Python validatorと独立校閲・新HEAD CI・実機は未確認。

## 技術校閲の反映（2026-12-13 UTC）

- 既存の原典校閲を反映。https://github.com/SatoshiSuzuki3104/study-portal/pull/487#issuecomment-7606392034
- 現行制作契約の構造validatorに合格。追加の教育用算術 11/11。20章・4図・25問と本文・statusの版同期を確認。
- 対象は教材の記述と版情報。本番API・DB保存・実機は未確認。
