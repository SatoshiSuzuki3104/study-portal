# SOC.36 r1　2026-12-27 取得資料の照合（FINAL-02、AI）

- sourceNote・sourceOrganization https://api.worldbank.org/v2/indicator/SH.IMM.IDPT?format=json
- JPN 2020〜2024年、更新 2026-12-16 https://api.worldbank.org/v2/country/JPN/indicator/SH.IMM.IDPT?format=json
- License CC BY 4.0 https://data.worldbank.org/indicator/SH.IMM.IDPT

World Health Organization (WHO), uri: http://www.who.int/immunization/monitoring_surveillance/en/;
UN Children's Fund (UNICEF)

World Bank WDI、CC BY 4.0。日本の公表年次値を抽出し独自に計算・作図。

[(2020, Decimal('96')), (2021, Decimal('99')), (2022, Decimal('99')), (2023, Decimal('98')), (2024, Decimal('99'))]

2024年と2020年の差は3 ポイント。表示用に丸める前の値で計算した。2025年は欠測。ゼロで補わず図から除外した。

演習は仮定。対象100人のうち3回完了90人、2回10人なら？90%。延べ接種数で割らない。　独立した全文校閲、実機、保存値照合は未実施。
