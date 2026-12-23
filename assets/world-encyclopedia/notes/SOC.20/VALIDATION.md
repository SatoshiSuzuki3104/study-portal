# 検証記録
- 基準main 8b59f70aacf48f843cba43aed9e5116742a7f7f4、固定マスタ、main個別教材パス、関連PR差分照合。
- WDI国別ページ・メタデータ・CC BY 4.0表示、総務省DID定義、2020国勢調査DID概要PDF第1ページ画像、日英Wikipediaの概説確認。2020年DID数値は別系列の固定例。WDI実数未取得。
- JS生成時の出典・図参照検査、12算術検査合格。集計 {"chars":4569,"chapters":20,"math":9,"quiz":25,"figures":4,"refs":4}。公式値独自作図1・模式図3。
- 正式Python validator、独立校閲、数式・図実描画、正式CI、通信保存、本番公開未確認。過去問直接照合なし。状態は作成中。
- 配水網・施設集約の供給継続条件を補強。制作途中のmain更新後にもSOC.20個別教材の重複がないことを確認。同期は未実施。

## Revision 2
- 現本文に一致しない強調語句5件を削除（面積加重、人口の収支、別系列、配電網、同一母集団）。本文・図・数式・確認問題を維持。
- main 0abdc5162c7629d71e1e2ce541a18879f3ff8a1f に当該IDの個別パスなし。個別8パスのみを重ねた非force同期。前版のJSによるSchema照合合格、正式Python validator・新HEAD CI・独立校閲は未確認。

## 技術校閲の反映（2026-12-13 UTC）

- 既存の原典校閲を反映。https://github.com/SatoshiSuzuki3104/study-portal/pull/500#issuecomment-7606347872
- 現行制作契約の構造validatorに合格。追加の教育用算術 4/4。20章・4図・25問と本文・statusの版同期を確認。
- 対象は教材の記述と版情報。本番API・DB保存・実機は未確認。
