# NEXUS 5.1.6 水道・衛生・エネルギー・産業・環境統計拡張

## 導入
- 5.1.5適用済み環境への差分（11ファイル）。SQL・メインHTML・アイコンは変更しない。観測JS・SWを別途編集済みなら差分統合する。
- GitHubへ階層を保持してアップロードする。初回は world516-extra.yml を main / probe / periods=5 / source=all で実行。
- 全6グループのログで項目別件数、対象年、欠測・警告を確認。保存を許可する場合のみ WORLD_516_ENABLED=true として collect を実行。
- 自動実行は木曜06:37 JST（UTC水曜21:37）週1回。6グループを最大2並列。WDI年次データのみ。
- 直近15年の範囲から最大5有効年を取得。公表日不明・改訂あり。当日値に転記しない。
- WDI公開ページのCC BY 4.0表示と追加条項に従い原典帰属を保存。6項目は原典利用条件追加確認までprobeのみ。
- 外部API実通信・実DB保存・端末実表示は未確認。ローカルでDNS解決ができなかった。

## 台帳
旧371行のJSON・CSV・画面カタログの内容は一致。新規50 ID・名称・WDI指標コードは重複なし。旧台帳の変数コードとの完全一致なし。科学的な意味上の完全な重複排除を保証するものではない。
総421、取得・計算コード345、従来未実装76。実装数には保存保留を含む。期間統計82、日次対象339。

| ID | 項目 | 単位 | WDIコード | 保存 |
|---|---|---|---|---|
| WAT.01 | 日本 基礎的飲料水サービス利用人口割合（年次） | % | [SH.H2O.BASW.ZS](https://data.worldbank.org/indicator/SH.H2O.BASW.ZS) | 有効化後可 |
| WAT.02 | 日本 安全に管理された飲料水サービス利用人口割合（年次） | % | [SH.H2O.SMDW.ZS](https://data.worldbank.org/indicator/SH.H2O.SMDW.ZS) | 有効化後可 |
| WAT.03 | 日本 基礎的衛生設備サービス利用人口割合（年次） | % | [SH.STA.BASS.ZS](https://data.worldbank.org/indicator/SH.STA.BASS.ZS) | 有効化後可 |
| WAT.04 | 日本 安全に管理された衛生設備サービス利用人口割合（年次） | % | [SH.STA.SMSS.ZS](https://data.worldbank.org/indicator/SH.STA.SMSS.ZS) | 有効化後可 |
| WAT.05 | 日本 農業用淡水取水割合（年次） | % | [ER.H2O.FWAG.ZS](https://data.worldbank.org/indicator/ER.H2O.FWAG.ZS) | 有効化後可 |
| WAT.06 | 日本 生活用淡水取水割合（年次） | % | [ER.H2O.FWDM.ZS](https://data.worldbank.org/indicator/ER.H2O.FWDM.ZS) | 有効化後可 |
| WAT.07 | 日本 工業用淡水取水割合（年次） | % | [ER.H2O.FWIN.ZS](https://data.worldbank.org/indicator/ER.H2O.FWIN.ZS) | 有効化後可 |
| WAT.08 | 日本 水ストレス（利用可能淡水資源に対する取水）（年次） | % | [ER.H2O.FWST.ZS](https://data.worldbank.org/indicator/ER.H2O.FWST.ZS) | 有効化後可 |
| WAT.09 | 日本 淡水取水量当たり実質GDP（2015年米ドル）（年次） | 2015 USD/m³ | [ER.GDP.FWTL.M3.KD](https://data.worldbank.org/indicator/ER.GDP.FWTL.M3.KD) | 有効化後可 |
| WAT.10 | 日本 人口1人当たり国内再生可能淡水資源量（年次） | m³/人 | [ER.H2O.INTR.PC](https://data.worldbank.org/indicator/ER.H2O.INTR.PC) | 有効化後可 |
| PWR.22 | 日本 電力アクセス人口割合（年次） | % | [EG.ELC.ACCS.ZS](https://data.worldbank.org/indicator/EG.ELC.ACCS.ZS) | 有効化後可 |
| PWR.23 | 日本 石炭火力発電電力量割合（年次） | % | [EG.ELC.COAL.ZS](https://data.worldbank.org/indicator/EG.ELC.COAL.ZS) | 有効化後可 |
| PWR.24 | 日本 天然ガス火力発電電力量割合（年次） | % | [EG.ELC.NGAS.ZS](https://data.worldbank.org/indicator/EG.ELC.NGAS.ZS) | 有効化後可 |
| PWR.25 | 日本 原子力発電電力量割合（年次） | % | [EG.ELC.NUCL.ZS](https://data.worldbank.org/indicator/EG.ELC.NUCL.ZS) | 有効化後可 |
| PWR.26 | 日本 水力発電電力量割合（年次） | % | [EG.ELC.HYRO.ZS](https://data.worldbank.org/indicator/EG.ELC.HYRO.ZS) | 有効化後可 |
| PWR.27 | 日本 水力を除く再エネ発電電力量割合（年次） | % | [EG.ELC.RNWX.ZS](https://data.worldbank.org/indicator/EG.ELC.RNWX.ZS) | 有効化後可 |
| PWR.28 | 日本 送配電損失率（発電電力量比）（年次） | % | [EG.ELC.LOSS.ZS](https://data.worldbank.org/indicator/EG.ELC.LOSS.ZS) | 有効化後可 |
| PWR.29 | 日本 人口1人当たり電力消費量（年次） | kWh/人 | [EG.USE.ELEC.KH.PC](https://data.worldbank.org/indicator/EG.USE.ELEC.KH.PC) | 有効化後可 |
| PWR.30 | 日本 一次エネルギー原単位（2021年PPP GDP）（年次） | MJ/2021 PPP USD | [EG.EGY.PRIM.PP.KD](https://data.worldbank.org/indicator/EG.EGY.PRIM.PP.KD) | 保留 |
| PWR.31 | 日本 化石燃料エネルギー消費割合（年次） | % | [EG.USE.COMM.FO.ZS](https://data.worldbank.org/indicator/EG.USE.COMM.FO.ZS) | 有効化後可 |
| PWR.32 | 日本 エネルギー純輸入依存率（年次） | % | [EG.IMP.CONS.ZS](https://data.worldbank.org/indicator/EG.IMP.CONS.ZS) | 有効化後可 |
| PWR.33 | 日本 クリーンな調理用燃料・技術へのアクセス人口割合（年次） | % | [EG.CFT.ACCS.ZS](https://data.worldbank.org/indicator/EG.CFT.ACCS.ZS) | 保留 |
| FIN.27 | 日本 実質GDP成長率（年次） | % | [NY.GDP.MKTP.KD.ZG](https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG) | 有効化後可 |
| FIN.28 | 日本 消費者物価上昇率（年次） | % | [FP.CPI.TOTL.ZG](https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG) | 有効化後可 |
| FIN.29 | 日本 GDPデフレーター上昇率（年次） | % | [NY.GDP.DEFL.KD.ZG](https://data.worldbank.org/indicator/NY.GDP.DEFL.KD.ZG) | 有効化後可 |
| FIN.30 | 日本 総固定資本形成の対GDP比（年次） | % | [NE.GDI.FTOT.ZS](https://data.worldbank.org/indicator/NE.GDI.FTOT.ZS) | 有効化後可 |
| FIN.31 | 日本 国内総貯蓄の対GDP比（年次） | % | [NY.GDS.TOTL.ZS](https://data.worldbank.org/indicator/NY.GDS.TOTL.ZS) | 有効化後可 |
| FIN.32 | 日本 財・サービス輸出の対GDP比（年次） | % | [NE.EXP.GNFS.ZS](https://data.worldbank.org/indicator/NE.EXP.GNFS.ZS) | 有効化後可 |
| FIN.33 | 日本 財・サービス輸入の対GDP比（年次） | % | [NE.IMP.GNFS.ZS](https://data.worldbank.org/indicator/NE.IMP.GNFS.ZS) | 有効化後可 |
| FIN.34 | 日本 経常収支の対GDP比（年次） | % | [BN.CAB.XOKA.GD.ZS](https://data.worldbank.org/indicator/BN.CAB.XOKA.GD.ZS) | 有効化後可 |
| FIN.35 | 日本 対内直接投資純流入の対GDP比（年次） | % | [BX.KLT.DINV.WD.GD.ZS](https://data.worldbank.org/indicator/BX.KLT.DINV.WD.GD.ZS) | 有効化後可 |
| FIN.36 | 日本 研究開発支出の対GDP比（年次） | % | [GB.XPD.RSDV.GD.ZS](https://data.worldbank.org/indicator/GB.XPD.RSDV.GD.ZS) | 有効化後可 |
| IND.01 | 日本 製造業付加価値の対GDP比（年次） | % | [NV.IND.MANF.ZS](https://data.worldbank.org/indicator/NV.IND.MANF.ZS) | 有効化後可 |
| IND.02 | 日本 鉱工業・建設業等付加価値の対GDP比（年次） | % | [NV.IND.TOTL.ZS](https://data.worldbank.org/indicator/NV.IND.TOTL.ZS) | 有効化後可 |
| IND.03 | 日本 サービス業付加価値の対GDP比（年次） | % | [NV.SRV.TOTL.ZS](https://data.worldbank.org/indicator/NV.SRV.TOTL.ZS) | 有効化後可 |
| IND.04 | 日本 農林水産業付加価値の対GDP比（年次） | % | [NV.AGR.TOTL.ZS](https://data.worldbank.org/indicator/NV.AGR.TOTL.ZS) | 有効化後可 |
| IND.05 | 日本 製造品輸出に占めるハイテク製品割合（年次） | % | [TX.VAL.TECH.MF.ZS](https://data.worldbank.org/indicator/TX.VAL.TECH.MF.ZS) | 有効化後可 |
| IND.06 | 日本 登録航空会社の航空旅客輸送人数（年次） | 人 | [IS.AIR.PSGR](https://data.worldbank.org/indicator/IS.AIR.PSGR) | 有効化後可 |
| IND.07 | 日本 登録航空会社の航空貨物輸送量（年次） | 百万t·km | [IS.AIR.GOOD.MT.K1](https://data.worldbank.org/indicator/IS.AIR.GOOD.MT.K1) | 有効化後可 |
| IND.08 | 日本 港湾コンテナ取扱量（年次） | TEU | [IS.SHP.GOOD.TU](https://data.worldbank.org/indicator/IS.SHP.GOOD.TU) | 有効化後可 |
| ENV.01 | 日本 人口加重PM2.5年平均曝露濃度（年次） | μg/m³ | [EN.ATM.PM25.MC.M3](https://data.worldbank.org/indicator/EN.ATM.PM25.MC.M3) | 保留 |
| ENV.02 | 日本 陸域保護地域割合（年次） | % | [ER.LND.PTLD.ZS](https://data.worldbank.org/indicator/ER.LND.PTLD.ZS) | 保留 |
| ENV.03 | 日本 領海に占める海洋保護地域割合（年次） | % | [ER.MRN.PTMR.ZS](https://data.worldbank.org/indicator/ER.MRN.PTMR.ZS) | 保留 |
| ENV.04 | 日本 人口1人当たりCO₂排出量（土地利用・林業除外）（年次） | t CO₂e/人 | [EN.GHG.CO2.PC.CE.AR5](https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5) | 有効化後可 |
| ENV.05 | 日本 CH₄排出量（土地利用・林業除外）（年次） | Mt CO₂e | [EN.GHG.CH4.MT.CE.AR5](https://data.worldbank.org/indicator/EN.GHG.CH4.MT.CE.AR5) | 保留 |
| ENV.06 | 日本 N₂O排出量（土地利用・林業除外）（年次） | Mt CO₂e | [EN.GHG.N2O.MT.CE.AR5](https://data.worldbank.org/indicator/EN.GHG.N2O.MT.CE.AR5) | 有効化後可 |
| SOC.23 | 日本 人口千人当たり医師数（年次） | 人/千人 | [SH.MED.PHYS.ZS](https://data.worldbank.org/indicator/SH.MED.PHYS.ZS) | 有効化後可 |
| SOC.24 | 日本 人口千人当たり病床数（年次） | 床/千人 | [SH.MED.BEDS.ZS](https://data.worldbank.org/indicator/SH.MED.BEDS.ZS) | 有効化後可 |
| SOC.25 | 日本 経常医療支出の対GDP比（年次） | % | [SH.XPD.CHEX.GD.ZS](https://data.worldbank.org/indicator/SH.XPD.CHEX.GD.ZS) | 有効化後可 |
| SOC.26 | 日本 インターネット利用人口割合（年次） | % | [IT.NET.USER.ZS](https://data.worldbank.org/indicator/IT.NET.USER.ZS) | 有効化後可 |

## 検証
- 新規15件を含むextra系回帰147件、collect 13件、expanded 10件、tide 4件、計174件合格。
- Chromium模擬DBで日次101＋期間統計74項目を表示。日次0件でも期間統計表示を維持。
- JSON/CSV/JSカタログ照合、Python/JS/YAML構文検証。
- 旧天文ライブラリ依存試験は未実行（astronomy未導入）。旧実行済み環境のファイルを維持。
- 年次統計の有効年や欠測は提供元次第。6項目の保存停止は他項目の保存を妨げない。

## 出典・条件
- https://data.worldbank.org/summary-terms-of-use
- https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
- 指標の原典と個別条件は上記WDIリンクおよびコード・管理台帳を参照。
