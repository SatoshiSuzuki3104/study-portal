# ENV.02 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/ER.LND.PTLD.ZS?format=json
- JPN 2021〜2025年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/ER.LND.PTLD.ZS?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/ER.LND.PTLD.ZS

Protected Planet: The World Database on Protected Areas (WDPA) and World Database on Other Effective Area-based Conservation Measures (WD-OECM), UN Environment Programme World Conservation Monitoring Centre (UNEP-WCMC), uri: https://www.protectedplanet.net/en, publisher: Protected Planet, date accessed: 20240516, date published: 202405;
International Union for Conservation of Nature (IUCN), uri: https://www.protectedplanet.net/en, publisher: Protected Planet, date accessed: 20240516

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2021, Decimal('29.7')), (2022, Decimal('29.7')), (2023, Decimal('29.7')), (2024, Decimal('29.5')), (2025, Decimal('29.7'))]

2025年と2021年の差は0 ポイント。表示用に丸める前の値で計算した。2021〜2025年の区間に欠測年はない。

演習は仮定。対象2区域が各1,500 ha、重なり500 ha、全陸地1万haなら和集合の比は？2,500 haを数えて25%。単純合計では5ポイント高い。　独立した全文校閲、実機、保存値照合は未実施。
