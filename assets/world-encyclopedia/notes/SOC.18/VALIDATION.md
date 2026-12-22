# 検証記録
- 基準main 0c138f2f02b99ebe18f9149a562f51877020b6c6、固定マスタと既存本文・関連PR変更パス照合。
- WDI国別ページ・メタデータの定義/利用条件、日英Wikipedia定義・期間/コーホート部分、厚労省2026年11月27日PDF第1・7表を本文およびページ画像で確認。WDI実数は取得せず、国内値は別系列として明示。
- JSによる13算術検査と出典・図参照検査合格。集計 {"chars":4502,"chapters":20,"math":9,"quiz":25,"figures":4,"refs":4}。模式図3、公式数値からの独自作図1。
- 正式Python validator、独立校閲、MathJaxと端末描画、正式CI、通信保存、本番公開未確認。過去問直接照合なし。状態作成中。

## Revision 2
- 現本文に一致しない強調語句1件を削除（同一母集団）。本文・図・数式・確認問題を維持。
- main 0abdc5162c7629d71e1e2ce541a18879f3ff8a1f に当該IDの個別パスなし。個別8パスのみを重ねた非force同期。前版のJSによるSchema照合合格、正式Python validator・新HEAD CI・独立校閲は未確認。

## 技術校閲の反映（2026-12-13 UTC）

- 既存の原典校閲を反映。https://github.com/SatoshiSuzuki3104/study-portal/pull/492#issuecomment-7606220306
- 現行制作契約の構造validatorに合格。追加の教育用算術 6/6。20章・4図・25問と本文・statusの版同期を確認。
- 対象は教材の記述と版情報。本番API・DB保存・実機は未確認。
