/* Fixed training ledger definitions. */
const ojt409Fixed = {
  'school-hv': [
    ['floors', '階数', 4, '階'],
    ['floor_area', '延床面積', 6800, 'm²'],
    ['supply_voltage', '受電電圧', 6.6, 'kV'],
    ['existing_transformer_capacity', '既設変圧器総容量', 500, 'kVA'],
    ['existing_age', '既設経過年数', 28, '年'],
  ],
  'school-led': [
    ['floors', '階数', 3, '階'],
    ['floor_area', '延床面積', 4800, 'm²'],
    ['classroom_count', '教室数', 18, '室'],
    ['existing_lighting_type', '既設照明種別', '蛍光灯', ''],
  ],
  'hall-gen': [
    ['floors', '階数', 6, '階'],
    ['floor_area', '延床面積', 9000, 'm²'],
    ['existing_generator_capacity', '既設発電機容量', 300, 'kVA'],
  ],
  'water-vfd': [['pump_count', '既設ポンプ台数', 3, '台']],
  'water-meter': [['signal_range', '想定流量信号', '4–20', 'mA']],
  'rain-pump': [['pump_count', '既設ポンプ台数', 2, '台']],
  'waste-dcs': [['furnace_count', '想定炉数', 2, '炉']],
  'road-led': [['existing_pole_count', '既設照明柱数', 20, '本']],
  'asset-energy': [['floor_area', '延床面積', 3500, 'm²']],
  'fire-school': [['floors', '階数', 3, '階']],
};
const ojt409Keys = {
  budget_jpy: ['予算額', '円'],
  estimate_jpy: ['設計工事費', '円'],
  contract_jpy: ['当初契約額', '円'],
  change_jpy: ['契約変更額合計（増減符号付き）', '円'],
  final_jpy: ['最終契約額', '円'],
  design_quantity: ['設計数量', ''],
  estimate_quantity: ['積算数量', ''],
  installed_quantity: ['施工数量', ''],
  inspection_quantity: ['検査数量', ''],
  design_spec: ['設計仕様', ''],
  installed_spec: ['施工機器仕様', ''],
};
const ojt409Requirements = [
  ['現況・数量・劣化', '概算条件・予算', '調査不足・報告'],
  ['設計条件・計算', '図面・機器仕様・数量', '選定根拠'],
  ['数量調書・見積', '工事費内訳', '発注条件・契約前の未確定事項'],
  ['施工計画・材料審査', '協議・変更記録', '工事進捗・報告'],
  ['試験・検査結果', '是正・引渡し', '竣工図・設備台帳・保全'],
];
