# NEXUS 5.1.5 — 温室効果ガス・太平洋海面水温・人口・農業統計

## 更新範囲
5.1.4の配布版を基準とした差分。旧339項目の台帳JSONは全行一致、追加32項目（計371、取得コードあり295、旧未実装76）。実通信・保存済み件数ではない。新規32項目のうち30項目が保存許可対象、2項目は利用条件確認までprobeのみ。

- GHG.01–04: 全球海洋境界層のCO₂、CH₄、N₂O、SF₆の月平均乾燥空気モル分率。GHG.05–08: 同じ各ガスの季節変動除去後の年増加量。NOAA GML公表値と不確かさを保存。
- SEA.29–36: NOAA CPC OISST v2.1のNiño 1+2、3、4、3.4それぞれ月平均SSTと1991–2020基準の月偏差。大阪湾の海温や公式エルニーニョ判定とは別。
- SOC.16–22、FIN.26: 日本総人口、高齢化率、合計特殊出生率、出生時平均余命、都市人口割合（国内定義）、5歳未満死亡率、ILOモデル失業率、1人当たり名目GDP（米ドル）。WDI年次統計。
- AGR.01–06、RIV.16、PWR.21: 日本森林面積割合、農用地面積割合、耕地面積割合、穀物単収、灌漑農地割合、耕地面積当たり肥料消費、全国淡水取水量、最終エネルギー消費の再エネ割合。WDI年次統計。淀川の実測値、関西の電源構成とは異なる。

## 導入
ZIP内の相対パスのとおり main にアップロード。ルートのworld500.js、world500-catalog.js、world500_catalog.json、world502_ledger.csv/json、sw.jsを上書き。world_backendのextra515.py、test_extra515.py、test_browser515.pyと.github/workflows/world515-extra.ymlを追加。メインHTML、アイコン、既存取得コードは変更しない。並行編集済みの観測JS・SWには差分統合が必要。SQL変更なし。

1. Actions → world515-extra.yml → Run workflow → main / probe / periods 12 / all。今回はdaysではなくperiods。月次は最大12件（指定上限24）、年次は最大5有効年。WDIは直近12年の範囲。11取得元のログを確認する。緑色でも部分欠測を含み得る。
2. 問題なければ Actions variables の WORLD_515_ENABLED=true を追加し、main / collect / periods 12 / all。既存のSupabase変数・secretを再利用。定期実行は日本時間火曜6:25（cron UTC月曜21:25）。
3. SOC.21とPWR.21は個別ライセンス表示を確認しきれなかったためprobe専用。公開DBへの保存はコードで禁止している。個別許諾確認後の改修が必要。

## 期間統計の扱い
対象期間の終了日をlocal_dateの検索キーにし、valid_from/toに原典対象期間のUTC暦日境界を記録する。値は当日値に転記しない。世界観測画面と日記画面に月次・年次統計の独立欄を追加し、選択日以前に終了した期間の最新保存値を12年程度の検索範囲から表示する。原典の発表時刻は不明、表示は現在の改訂値であり過去日時点の公表履歴ではない。日次集計・日記JSON・CSVから除外。日次対象の分母339は維持。期間グラフは終了日を点として扱う。

## 原典
- https://gml.noaa.gov/ccgg/trends/gl_data.html — NOAA GML、各ガスのデータ原典と出典表記。
- https://www.cpc.ncep.noaa.gov/data/indices/index.shtml — NOAA CPC、月次OISST v2.1の4海域。
- https://datahelpdesk.worldbank.org/knowledgebase/articles/889392 — WDI API。
- https://www.worldbank.org/ext/en/legal/terms-conditions/datasets — WDI利用条件（原データ提供者を併記、第三者条件は個別確認）。各指標ページは台帳・レコード参照。

## 検証・制限
新規単体17件、旧拡張含む159件の回帰試験合格（旧天文依存テストはライブラリ不足のため除外）。Chromium模擬DBで日次101・期間30項目の表示と分母分離、日記表示を確認。JS/Python/YAML構文と台帳・ZIP整合性確認。既存339行の台帳保持、全371のID/名称完全重複0、新規取得元・変数・集計定義の完全重複0。物理量・地域・期間の意味を照合したが、科学的同義性の全件完全証明ではない。外部へのローカル実通信はDNS制限により不可。本番取得・保存は未検証。WDIが未公表・欠測の場合は値を補わない。河川ローカル観測など旧未実装76項目は継続課題。
