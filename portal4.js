/* GENERATED: edit frontend/study sources; run python scripts/build_study.py --write. */
/* Study Portal 4.0: shared registration and practice workspace. */
const sp40Clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const sp40Eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sp40Map = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const sp40Id = () =>
  globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
const sp40Text = (x, n = 500) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
const sp40List = (x, n = 60) =>
  Array.isArray(x) ? [...new Set(x.map((v) => sp40Text(v)).filter(Boolean))].slice(0, n) : [];
function normalizePractice(x) {
  let o = sp40Map(x);
  return {
    ...o,
    items: sp40Map(o.items),
    events: sp40Map(o.events),
    projects: sp40Map(o.projects),
    expCheckpoints: sp40Map(o.expCheckpoints),
  };
}
function workData() {
  return (state.practiceStudy = normalizePractice(state.practiceStudy));
}
/* Fixed municipal training scenarios; not live or official project records. */
const ojt408Cases = [
  {
    key: 'school-hv',
    name: '学校の高圧受変電設備更新',
    department: '公共建築',
    facility: '公共建築・営繕／学校施設',
    base: 'RC造4階・延床6,800㎡・6.6kV受電・変圧器総容量500kVA・設置28年・夏休み停電調整',
    documents: '設備台帳、単線結線図、点検報告書、電力使用実績、参考見積、学校行事表',
    focus: '設備の更新理由と停電調整',
    stages: [
      {
        id: 'w:ojt-school-hv-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-school-hv-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-school-hv-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-school-hv-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-school-hv-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'school-led',
    name: '学校のLED照明改修',
    department: '公共建築',
    facility: '学校施設',
    base: 'RC造3階・延床4,800㎡・教室18室・既設蛍光灯・授業期間外施工を検討',
    documents: '照明器具台帳、平面図、照度測定表、器具見積、工事範囲表',
    focus: '照度・消費電力・施工区分',
    stages: [
      {
        id: 'w:ojt-school-led-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-school-led-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-school-led-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-school-led-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-school-led-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'hall-gen',
    name: '庁舎の非常用発電設備更新',
    department: '公共建築',
    facility: '市役所庁舎・防災関連施設',
    base: 'RC造6階・延床9,000㎡・既設発電機300kVA・非常負荷の優先順位を検討',
    documents: '非常負荷一覧、単線結線図、点検記録、燃料計画、メーカー仕様書',
    focus: '非常負荷・始動条件・関係者調整',
    stages: [
      {
        id: 'w:ojt-hall-gen-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-hall-gen-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-hall-gen-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-hall-gen-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-hall-gen-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'water-vfd',
    name: '浄水場のポンプ用インバータ更新',
    department: '水道',
    facility: '浄水場・水道施設',
    base: '架空の浄水施設・ポンプ3台（運転2・予備1を想定）・電動機75kW級・流量維持が条件',
    documents: 'ポンプ性能曲線、運転ログ、インバータ仕様、制御図、見積',
    focus: '流量維持・予備系統・選定根拠',
    stages: [
      {
        id: 'w:ojt-water-vfd-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-water-vfd-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-water-vfd-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-water-vfd-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-water-vfd-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'water-meter',
    name: '配水施設の流量計更新',
    department: '水道',
    facility: '配水施設',
    base: '架空配水設備・管径300mm級・流量信号4–20mAを想定・測定停止時間の調整',
    documents: '計装系統図、流量トレンド、仕様書、校正記録、工事計画',
    focus: '計測原理・精度・信号整合',
    stages: [
      {
        id: 'w:ojt-water-meter-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-water-meter-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-water-meter-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-water-meter-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-water-meter-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'sewage-scada',
    name: '下水処理場の中央監視設備更新',
    department: '下水道',
    facility: '下水処理場・水再生施設',
    base: '架空処理場・既設PLCと監視端末の更新・段階切替・運転継続が条件',
    documents: '監視画面仕様、I/Oリスト、構成図、試験項目、切替計画',
    focus: '信号照合・警報・段階切替の審査',
    stages: [
      {
        id: 'w:ojt-sewage-scada-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-sewage-scada-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-sewage-scada-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-sewage-scada-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-sewage-scada-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'rain-pump',
    name: '雨水ポンプ場の動力設備改修',
    department: '下水道',
    facility: '雨水ポンプ場',
    base: '架空ポンプ場・ポンプ2台・電動機110kW級・出水期前の工事を検討',
    documents: '運転記録、単線結線図、負荷表、工程表、保守点検報告',
    focus: '排水機能確保・工程リスク',
    stages: [
      {
        id: 'w:ojt-rain-pump-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-rain-pump-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-rain-pump-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-rain-pump-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-rain-pump-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'waste-dcs',
    name: 'ごみ焼却施設のDCS更新',
    department: '廃棄物処理',
    facility: '資源循環エネルギーセンター・ごみ焼却施設',
    base: '架空焼却施設・2炉構成を仮定・定期停止時更新・既存計装との整合',
    documents: 'DCS構成図、計装リスト、警報一覧、試験計画、工程表',
    focus: '監視制御・インターロックの確認',
    stages: [
      {
        id: 'w:ojt-waste-dcs-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-waste-dcs-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-waste-dcs-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-waste-dcs-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-waste-dcs-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'waste-crane',
    name: '選別施設の搬送設備電気改修',
    department: '廃棄物処理',
    facility: '破砕・選別施設',
    base: '架空選別施設・搬送コンベヤ複数台・既設制御盤更新・安全回路を確認',
    documents: '機器表、動力回路図、故障履歴、施工図、試験成績書',
    focus: '搬送設備・安全装置・停止調整',
    stages: [
      {
        id: 'w:ojt-waste-crane-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-waste-crane-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-waste-crane-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-waste-crane-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-waste-crane-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'road-led',
    name: '道路照明の更新工事',
    department: '道路室',
    facility: '道路室・都市インフラ',
    base: '架空市道・照明柱20本・既設灯具更新・通行条件と地中配線を確認',
    documents: '照明台帳、位置図、配線図、道路規制計画、見積',
    focus: '道路管理・施工条件・照明性能',
    stages: [
      {
        id: 'w:ojt-road-led-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-road-led-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-road-led-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-road-led-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-road-led-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'asset-energy',
    name: '公共施設の省エネルギー改修',
    department: '資産経営・公共施設マネジメント',
    facility: '資産経営・公共施設マネジメント',
    base: '架空公共施設・延床3,500㎡・月別電力実績12か月・空調と照明の改修比較',
    documents: '電力使用実績、設備台帳、改修見積、LCC試算、施設利用条件',
    focus: '省エネ効果・LCC・更新優先順位',
    stages: [
      {
        id: 'w:ojt-asset-energy-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-asset-energy-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-asset-energy-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-asset-energy-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-asset-energy-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
  {
    key: 'fire-school',
    name: '学校の自動火災報知設備改修',
    department: '公共建築',
    facility: '学校施設・防災関連施設',
    base: '架空学校・RC造3階・既設受信機と感知器更新・校内利用継続条件',
    documents: '消防設備図、点検報告書、機器仕様書、施工計画、試験成績書',
    focus: '警報機能・既設との整合・届出確認',
    stages: [
      {
        id: 'w:ojt-fire-school-survey',
        stage: '現況調査・予算要求',
        season: '年度前半・予算検討期',
        deliver: '設備台帳と点検記録の整理、更新理由、調査不足一覧、概算条件、上司への報告',
      },
      {
        id: 'w:ojt-fire-school-design',
        stage: '設計・技術計算',
        season: '設計・発注準備期',
        deliver: '設計条件表、計算書、図面・仕様書の照合、選定根拠と未確定事項',
      },
      {
        id: 'w:ojt-fire-school-cost',
        stage: '積算・発注準備',
        season: '積算・契約準備期',
        deliver: '数量拾い、参考見積比較、費用の大中小分類、設計図書の整合、発注前チェック',
      },
      {
        id: 'w:ojt-fire-school-supervision',
        stage: '工事監督・協議',
        season: '施工期',
        deliver: '施工計画書・材料承諾・工程の審査、協議記録、変更要否と報告',
      },
      {
        id: 'w:ojt-fire-school-inspection',
        stage: '試験・完成検査・保全',
        season: '完成・引渡し期',
        deliver: '試験成績書の読解、検査チェック、是正確認、竣工図・台帳更新、保全計画',
      },
    ],
  },
];
const ojt408Seeds = [
  {
    id: 'w:ojt-school-hv-survey',
    name: '学校の高圧受変電設備更新｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-hv',
    scenarioStage: 'survey',
    scenario: 'RC造4階・延床6,800㎡・6.6kV受電・変圧器総容量500kVA・設置28年・夏休み停電調整',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-school-hv-design',
    name: '学校の高圧受変電設備更新｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-hv',
    scenarioStage: 'design',
    scenario: 'RC造4階・延床6,800㎡・6.6kV受電・変圧器総容量500kVA・設置28年・夏休み停電調整',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-school-hv-cost',
    name: '学校の高圧受変電設備更新｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-hv',
    scenarioStage: 'cost',
    scenario: 'RC造4階・延床6,800㎡・6.6kV受電・変圧器総容量500kVA・設置28年・夏休み停電調整',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-school-hv-supervision',
    name: '学校の高圧受変電設備更新｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-hv',
    scenarioStage: 'supervision',
    scenario: 'RC造4階・延床6,800㎡・6.6kV受電・変圧器総容量500kVA・設置28年・夏休み停電調整',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-school-hv-inspection',
    name: '学校の高圧受変電設備更新｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-hv',
    scenarioStage: 'inspection',
    scenario: 'RC造4階・延床6,800㎡・6.6kV受電・変圧器総容量500kVA・設置28年・夏休み停電調整',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-school-led-survey',
    name: '学校のLED照明改修｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-led',
    scenarioStage: 'survey',
    scenario: 'RC造3階・延床4,800㎡・教室18室・既設蛍光灯・授業期間外施工を検討',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-school-led-design',
    name: '学校のLED照明改修｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-led',
    scenarioStage: 'design',
    scenario: 'RC造3階・延床4,800㎡・教室18室・既設蛍光灯・授業期間外施工を検討',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-school-led-cost',
    name: '学校のLED照明改修｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-led',
    scenarioStage: 'cost',
    scenario: 'RC造3階・延床4,800㎡・教室18室・既設蛍光灯・授業期間外施工を検討',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-school-led-supervision',
    name: '学校のLED照明改修｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-led',
    scenarioStage: 'supervision',
    scenario: 'RC造3階・延床4,800㎡・教室18室・既設蛍光灯・授業期間外施工を検討',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-school-led-inspection',
    name: '学校のLED照明改修｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'school-led',
    scenarioStage: 'inspection',
    scenario: 'RC造3階・延床4,800㎡・教室18室・既設蛍光灯・授業期間外施工を検討',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-hall-gen-survey',
    name: '庁舎の非常用発電設備更新｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'hall-gen',
    scenarioStage: 'survey',
    scenario: 'RC造6階・延床9,000㎡・既設発電機300kVA・非常負荷の優先順位を検討',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-hall-gen-design',
    name: '庁舎の非常用発電設備更新｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'hall-gen',
    scenarioStage: 'design',
    scenario: 'RC造6階・延床9,000㎡・既設発電機300kVA・非常負荷の優先順位を検討',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-hall-gen-cost',
    name: '庁舎の非常用発電設備更新｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'hall-gen',
    scenarioStage: 'cost',
    scenario: 'RC造6階・延床9,000㎡・既設発電機300kVA・非常負荷の優先順位を検討',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-hall-gen-supervision',
    name: '庁舎の非常用発電設備更新｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'hall-gen',
    scenarioStage: 'supervision',
    scenario: 'RC造6階・延床9,000㎡・既設発電機300kVA・非常負荷の優先順位を検討',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-hall-gen-inspection',
    name: '庁舎の非常用発電設備更新｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'hall-gen',
    scenarioStage: 'inspection',
    scenario: 'RC造6階・延床9,000㎡・既設発電機300kVA・非常負荷の優先順位を検討',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-vfd-survey',
    name: '浄水場のポンプ用インバータ更新｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-vfd',
    scenarioStage: 'survey',
    scenario: '架空の浄水施設・ポンプ3台（運転2・予備1を想定）・電動機75kW級・流量維持が条件',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-vfd-design',
    name: '浄水場のポンプ用インバータ更新｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-vfd',
    scenarioStage: 'design',
    scenario: '架空の浄水施設・ポンプ3台（運転2・予備1を想定）・電動機75kW級・流量維持が条件',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-vfd-cost',
    name: '浄水場のポンプ用インバータ更新｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-vfd',
    scenarioStage: 'cost',
    scenario: '架空の浄水施設・ポンプ3台（運転2・予備1を想定）・電動機75kW級・流量維持が条件',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-vfd-supervision',
    name: '浄水場のポンプ用インバータ更新｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-vfd',
    scenarioStage: 'supervision',
    scenario: '架空の浄水施設・ポンプ3台（運転2・予備1を想定）・電動機75kW級・流量維持が条件',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-vfd-inspection',
    name: '浄水場のポンプ用インバータ更新｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-vfd',
    scenarioStage: 'inspection',
    scenario: '架空の浄水施設・ポンプ3台（運転2・予備1を想定）・電動機75kW級・流量維持が条件',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-meter-survey',
    name: '配水施設の流量計更新｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-meter',
    scenarioStage: 'survey',
    scenario: '架空配水設備・管径300mm級・流量信号4–20mAを想定・測定停止時間の調整',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-meter-design',
    name: '配水施設の流量計更新｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-meter',
    scenarioStage: 'design',
    scenario: '架空配水設備・管径300mm級・流量信号4–20mAを想定・測定停止時間の調整',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-meter-cost',
    name: '配水施設の流量計更新｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-meter',
    scenarioStage: 'cost',
    scenario: '架空配水設備・管径300mm級・流量信号4–20mAを想定・測定停止時間の調整',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-meter-supervision',
    name: '配水施設の流量計更新｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-meter',
    scenarioStage: 'supervision',
    scenario: '架空配水設備・管径300mm級・流量信号4–20mAを想定・測定停止時間の調整',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-water-meter-inspection',
    name: '配水施設の流量計更新｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['水道部・浄水場'],
    scenarioId: 'water-meter',
    scenarioStage: 'inspection',
    scenario: '架空配水設備・管径300mm級・流量信号4–20mAを想定・測定停止時間の調整',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-sewage-scada-survey',
    name: '下水処理場の中央監視設備更新｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'sewage-scada',
    scenarioStage: 'survey',
    scenario: '架空処理場・既設PLCと監視端末の更新・段階切替・運転継続が条件',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-sewage-scada-design',
    name: '下水処理場の中央監視設備更新｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'sewage-scada',
    scenarioStage: 'design',
    scenario: '架空処理場・既設PLCと監視端末の更新・段階切替・運転継続が条件',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-sewage-scada-cost',
    name: '下水処理場の中央監視設備更新｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'sewage-scada',
    scenarioStage: 'cost',
    scenario: '架空処理場・既設PLCと監視端末の更新・段階切替・運転継続が条件',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-sewage-scada-supervision',
    name: '下水処理場の中央監視設備更新｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'sewage-scada',
    scenarioStage: 'supervision',
    scenario: '架空処理場・既設PLCと監視端末の更新・段階切替・運転継続が条件',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-sewage-scada-inspection',
    name: '下水処理場の中央監視設備更新｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'sewage-scada',
    scenarioStage: 'inspection',
    scenario: '架空処理場・既設PLCと監視端末の更新・段階切替・運転継続が条件',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-rain-pump-survey',
    name: '雨水ポンプ場の動力設備改修｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'rain-pump',
    scenarioStage: 'survey',
    scenario: '架空ポンプ場・ポンプ2台・電動機110kW級・出水期前の工事を検討',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-rain-pump-design',
    name: '雨水ポンプ場の動力設備改修｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'rain-pump',
    scenarioStage: 'design',
    scenario: '架空ポンプ場・ポンプ2台・電動機110kW級・出水期前の工事を検討',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-rain-pump-cost',
    name: '雨水ポンプ場の動力設備改修｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'rain-pump',
    scenarioStage: 'cost',
    scenario: '架空ポンプ場・ポンプ2台・電動機110kW級・出水期前の工事を検討',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-rain-pump-supervision',
    name: '雨水ポンプ場の動力設備改修｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'rain-pump',
    scenarioStage: 'supervision',
    scenario: '架空ポンプ場・ポンプ2台・電動機110kW級・出水期前の工事を検討',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-rain-pump-inspection',
    name: '雨水ポンプ場の動力設備改修｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['下水道・水再生センター・ポンプ場'],
    scenarioId: 'rain-pump',
    scenarioStage: 'inspection',
    scenario: '架空ポンプ場・ポンプ2台・電動機110kW級・出水期前の工事を検討',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-dcs-survey',
    name: 'ごみ焼却施設のDCS更新｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-dcs',
    scenarioStage: 'survey',
    scenario: '架空焼却施設・2炉構成を仮定・定期停止時更新・既存計装との整合',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-dcs-design',
    name: 'ごみ焼却施設のDCS更新｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-dcs',
    scenarioStage: 'design',
    scenario: '架空焼却施設・2炉構成を仮定・定期停止時更新・既存計装との整合',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-dcs-cost',
    name: 'ごみ焼却施設のDCS更新｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-dcs',
    scenarioStage: 'cost',
    scenario: '架空焼却施設・2炉構成を仮定・定期停止時更新・既存計装との整合',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-dcs-supervision',
    name: 'ごみ焼却施設のDCS更新｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-dcs',
    scenarioStage: 'supervision',
    scenario: '架空焼却施設・2炉構成を仮定・定期停止時更新・既存計装との整合',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-dcs-inspection',
    name: 'ごみ焼却施設のDCS更新｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-dcs',
    scenarioStage: 'inspection',
    scenario: '架空焼却施設・2炉構成を仮定・定期停止時更新・既存計装との整合',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-crane-survey',
    name: '選別施設の搬送設備電気改修｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-crane',
    scenarioStage: 'survey',
    scenario: '架空選別施設・搬送コンベヤ複数台・既設制御盤更新・安全回路を確認',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-crane-design',
    name: '選別施設の搬送設備電気改修｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-crane',
    scenarioStage: 'design',
    scenario: '架空選別施設・搬送コンベヤ複数台・既設制御盤更新・安全回路を確認',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-crane-cost',
    name: '選別施設の搬送設備電気改修｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-crane',
    scenarioStage: 'cost',
    scenario: '架空選別施設・搬送コンベヤ複数台・既設制御盤更新・安全回路を確認',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-crane-supervision',
    name: '選別施設の搬送設備電気改修｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-crane',
    scenarioStage: 'supervision',
    scenario: '架空選別施設・搬送コンベヤ複数台・既設制御盤更新・安全回路を確認',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-waste-crane-inspection',
    name: '選別施設の搬送設備電気改修｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    scenarioId: 'waste-crane',
    scenarioStage: 'inspection',
    scenario: '架空選別施設・搬送コンベヤ複数台・既設制御盤更新・安全回路を確認',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-road-led-survey',
    name: '道路照明の更新工事｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['道路・都市インフラ・電気通信'],
    scenarioId: 'road-led',
    scenarioStage: 'survey',
    scenario: '架空市道・照明柱20本・既設灯具更新・通行条件と地中配線を確認',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-road-led-design',
    name: '道路照明の更新工事｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['道路・都市インフラ・電気通信'],
    scenarioId: 'road-led',
    scenarioStage: 'design',
    scenario: '架空市道・照明柱20本・既設灯具更新・通行条件と地中配線を確認',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-road-led-cost',
    name: '道路照明の更新工事｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['道路・都市インフラ・電気通信'],
    scenarioId: 'road-led',
    scenarioStage: 'cost',
    scenario: '架空市道・照明柱20本・既設灯具更新・通行条件と地中配線を確認',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-road-led-supervision',
    name: '道路照明の更新工事｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['道路・都市インフラ・電気通信'],
    scenarioId: 'road-led',
    scenarioStage: 'supervision',
    scenario: '架空市道・照明柱20本・既設灯具更新・通行条件と地中配線を確認',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-road-led-inspection',
    name: '道路照明の更新工事｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['道路・都市インフラ・電気通信'],
    scenarioId: 'road-led',
    scenarioStage: 'inspection',
    scenario: '架空市道・照明柱20本・既設灯具更新・通行条件と地中配線を確認',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-asset-energy-survey',
    name: '公共施設の省エネルギー改修｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資産経営・公共施設マネジメント'],
    scenarioId: 'asset-energy',
    scenarioStage: 'survey',
    scenario: '架空公共施設・延床3,500㎡・月別電力実績12か月・空調と照明の改修比較',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-asset-energy-design',
    name: '公共施設の省エネルギー改修｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資産経営・公共施設マネジメント'],
    scenarioId: 'asset-energy',
    scenarioStage: 'design',
    scenario: '架空公共施設・延床3,500㎡・月別電力実績12か月・空調と照明の改修比較',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-asset-energy-cost',
    name: '公共施設の省エネルギー改修｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資産経営・公共施設マネジメント'],
    scenarioId: 'asset-energy',
    scenarioStage: 'cost',
    scenario: '架空公共施設・延床3,500㎡・月別電力実績12か月・空調と照明の改修比較',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-asset-energy-supervision',
    name: '公共施設の省エネルギー改修｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資産経営・公共施設マネジメント'],
    scenarioId: 'asset-energy',
    scenarioStage: 'supervision',
    scenario: '架空公共施設・延床3,500㎡・月別電力実績12か月・空調と照明の改修比較',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-asset-energy-inspection',
    name: '公共施設の省エネルギー改修｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['資産経営・公共施設マネジメント'],
    scenarioId: 'asset-energy',
    scenarioStage: 'inspection',
    scenario: '架空公共施設・延床3,500㎡・月別電力実績12か月・空調と照明の改修比較',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-fire-school-survey',
    name: '学校の自動火災報知設備改修｜現況調査・予算要求',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'fire-school',
    scenarioStage: 'survey',
    scenario: '架空学校・RC造3階・既設受信機と感知器更新・校内利用継続条件',
    workflow: '現況調査・予算要求',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-fire-school-design',
    name: '学校の自動火災報知設備改修｜設計・技術計算',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'fire-school',
    scenarioStage: 'design',
    scenario: '架空学校・RC造3階・既設受信機と感知器更新・校内利用継続条件',
    workflow: '設計・技術計算',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-fire-school-cost',
    name: '学校の自動火災報知設備改修｜積算・発注準備',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'fire-school',
    scenarioStage: 'cost',
    scenario: '架空学校・RC造3階・既設受信機と感知器更新・校内利用継続条件',
    workflow: '積算・発注準備',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-fire-school-supervision',
    name: '学校の自動火災報知設備改修｜工事監督・協議',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'fire-school',
    scenarioStage: 'supervision',
    scenario: '架空学校・RC造3階・既設受信機と感知器更新・校内利用継続条件',
    workflow: '工事監督・協議',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-fire-school-inspection',
    name: '学校の自動火災報知設備改修｜試験・完成検査・保全',
    category: '新人業務疑似体験',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['公共建築・営繕'],
    scenarioId: 'fire-school',
    scenarioStage: 'inspection',
    scenario: '架空学校・RC造3階・既設受信機と感知器更新・校内利用継続条件',
    workflow: '試験・完成検査・保全',
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-topic-1b314287c771504810',
    name: '高圧受変電設備（キュービクル）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-8f0baa16f447530a62',
    name: '断路器',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-efba35ef9579e9776e',
    name: '高圧交流負荷開閉器（LBS）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-f07fc495c5c8a70dd6',
    name: '真空遮断器（VCB）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-d3937eab5dca4f0716',
    name: 'PAS',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-cafb4e270198562b19',
    name: 'UGS',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-667265a47837655f4f',
    name: '変圧器',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-455cd0b69ca72584fe',
    name: '変流器（CT）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-deb9b5db14e0969258',
    name: '計器用変圧器（VT）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-0fc79b46f95250bd09',
    name: '零相変流器（ZCT）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-c9497186bf7c0a02b9',
    name: '過電流継電器（OCR）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-4918ac659e7ef9d201',
    name: '地絡方向継電器（DGR）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-d0073f69642fb21b46',
    name: '地絡継電器（GR）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-9969d9be23c2a36ec1',
    name: '避雷器',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-4d23d1cee460c9a415',
    name: '進相コンデンサ',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-c5f2b91842558eff1e',
    name: '直列リアクトル',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-62f06b9fe782487012',
    name: '保護継電器',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-d8897dd6c1f2026bef',
    name: '配線用遮断器',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-208bc7191c400f96b5',
    name: '漏電遮断器',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-21e10bbd569cc694a2',
    name: 'サージ保護デバイス（SPD）',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-06cd0a863e15323079',
    name: '低圧分電盤',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-6a505b255b5b1499db',
    name: '高圧ケーブル端末',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-f43615bc13c6df256a',
    name: '接地極',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-0b2d7a3563bfd8f96b',
    name: '三相誘導電動機',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-c58d709adb8522c1e3',
    name: '同期電動機',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-0c6b07029009fc927a',
    name: 'インバータ',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-6c7f5cab2ca0cc0eb0',
    name: '電磁接触器',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-463f5df6b2ed033c45',
    name: 'サーマルリレー',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-738efe0b8d0e406c76',
    name: 'ソフトスタータ',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-7d2984a5332daca489',
    name: '動力制御盤',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-fc3439dbc224456e91',
    name: 'ディーゼル発電機',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-315e44dcd8c5fc7c5a',
    name: 'ガスタービン発電機',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-356479227b434e954c',
    name: 'UPS',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-64929270721f70ed9f',
    name: '蓄電池',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-1e0df6358ed4dd5e07',
    name: '充電装置',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-003fbbd479aea9ab5b',
    name: '自動切替装置',
    category: '電気設備・機器',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-ee34d2fb2af99b6111',
    name: '遠心ポンプ',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-396c7a512f10b5c74c',
    name: '水中ポンプ',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-dad03f9974b74c3f45',
    name: '軸流ポンプ',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-bab6f22028dcc86bdf',
    name: '送風機',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-8711ffb62e0a1ebcb5',
    name: 'メカニカルシール',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-dd32792b0ef8d1aa28',
    name: '軸受',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-0ec7d4240f1e8167e4',
    name: 'フレキシブル継手',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-cef9d43d9f6db01961',
    name: '電動弁',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-1661b518f85cfa5937',
    name: '逆止弁',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-d8cd0908dda6cd2309',
    name: '減速機',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-4853e5d315b55e8d0e',
    name: '曝気装置',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-97ac6c44b1721b064e',
    name: '汚泥脱水機',
    category: '機械設備・構成部品',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['水道部・浄水場', '下水道・水再生センター・ポンプ場'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-b35b1eee41b471418f',
    name: '電磁流量計',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-7daa65aeec77db2fcd',
    name: '超音波流量計',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-f101cf9d206a9806ef',
    name: '圧力伝送器',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-3b8ac5c981fffe1708',
    name: '水位計',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-2d362afdaf87f47fa3',
    name: '濁度計',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-2d5b1e8710f389886c',
    name: '残留塩素計',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-49c47bd389d3ad73ed',
    name: 'pH計',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-37be57aba94c41c6dd',
    name: '溶存酸素計',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-ce1d73449bd71b5404',
    name: 'PLC',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-dc04cd2a26c0e869f3',
    name: 'SCADA',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-fb09c8f399c726c085',
    name: 'DCS',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-61aad4f47dd2624d43',
    name: '4–20mA信号',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-4903f1c5b40fa32cbb',
    name: '入出力モジュール',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-cfa15f6cb9a51f2c48',
    name: '非常停止回路',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-60529a41a4cea7595c',
    name: 'インターロック',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-f989c6977defe99e27',
    name: '工業用ネットワーク',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-74621757ccf209d3f3',
    name: '監視端末',
    category: '計装・監視制御',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: [
      '水道部・浄水場',
      '下水道・水再生センター・ポンプ場',
      '資源循環エネルギーセンター・ごみ焼却施設',
    ],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-f782a9232af61a2bb3',
    name: 'ごみクレーン',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-88af3fb58e890affbd',
    name: '焼却炉',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-d25cb6a370669753fd',
    name: '誘引送風機',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-65d51835af3b8e2c32',
    name: '押込送風機',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-8ad1915eafe82907ba',
    name: '蒸気タービン',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-689c2e03103856b24a',
    name: '発電機',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-83d688f7fad11caa65',
    name: '排ガス分析計',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-47173aa34332767dff',
    name: 'バグフィルタ',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-64eed015abdb3759d7',
    name: '電気集じん装置',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-9d45286c0c0cd87cbb',
    name: '搬送コンベヤ',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-8b6cabeb469ae2180e',
    name: '破砕機',
    category: '廃棄物処理設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['資源循環エネルギーセンター・ごみ焼却施設'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-25343b12859c37b736',
    name: '道路照明',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-e28221b9f02ea963ae',
    name: '照明制御盤',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-391665e008469c154d',
    name: '地中電線管',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-e4fbf5164eab9dc981',
    name: 'ハンドホール',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-482282ca1de8690602',
    name: '冠水監視装置',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-157cbc3d3ddf907409',
    name: '道路情報表示設備',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-8f92af1a0767b26918',
    name: 'LED照明',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-537d4c972c42c0eed6',
    name: '非常照明',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-ed59ae03d6a7825ff6',
    name: '誘導灯',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-2e32d46bcb8d92c765',
    name: '自動火災報知設備',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-0f9036154f37c7f81f',
    name: '放送設備',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-ff2a3d957f68331c62',
    name: '監視カメラ',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-33c4eecfc91e00ce7f',
    name: '入退室管理設備',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-de963c474d58899bff',
    name: 'BEMS',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-db18daaf9f2768d201',
    name: '人感センサー',
    category: '道路・建築設備',
    kind: '設備・機器',
    learningType: '設備・機器',
    departments: ['道路・都市インフラ・電気通信', '公共建築・営繕'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-92f76f7134ce23a797',
    name: '上司への調査結果の報告',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-16cd64b22c7563cd0c',
    name: '工事打合せの事前準備',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-12d1f81d38ef342df3',
    name: '施工業者への質疑整理',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-a3708d408d98edbe33',
    name: '年度内の予算執行と工期調整',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-d9fc73766e93f12681',
    name: '施設利用者との停電調整',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-ffcefc0f0a1992703d',
    name: '設計変更の要否判断',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-fac5eaa5a0ac7c0955',
    name: '現場確認の記録と写真整理',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-45ba57a073135a6fe0',
    name: '点検結果からの修繕優先順位',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-5e345b491ccfedad0c',
    name: '新人の引継ぎ資料の読み方',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-53338be1ac50821995',
    name: '工事費見積の比較審査',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-b92dac39d02b9ad627',
    name: '公共施設の年間保全計画の読み方',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
  {
    id: 'w:ojt-topic-17d0d3485e55fc1d17',
    name: '発注者の権限と専門業者への確認',
    category: '実務判断・業務の進め方',
    kind: '業務疑似体験',
    learningType: '業務疑似体験',
    departments: ['全配属共通（適用は案件別）'],
    verification: '未調査',
  },
];
const ojt408ExtraSeeds = [
  {
    id: 'w:ojt-project-01',
    name: '模擬工事：市立小学校LED照明更新工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-02',
    name: '模擬工事：市役所庁舎高圧受変電設備更新工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-03',
    name: '模擬工事：非常用発電設備更新工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-04',
    name: '模擬工事：浄水場ポンプ用インバータ更新工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-05',
    name: '模擬工事：下水処理場中央監視設備更新工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-06',
    name: '模擬工事：雨水ポンプ場電気設備改修工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-07',
    name: '模擬工事：ごみ焼却施設DCS更新工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-08',
    name: '模擬工事：ごみ焼却施設蒸気タービン発電設備定期整備',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-09',
    name: '模擬工事：道路照明LED化工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-10',
    name: '模擬工事：市立学校自動火災報知設備改修工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-11',
    name: '模擬工事：公共施設太陽光発電・蓄電池導入工事',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-project-12',
    name: '模擬工事：公共施設電気設備保守点検業務委託',
    category: '模擬公共工事',
    kind: '模擬公共工事',
    learningType: '模擬公共工事',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-01',
    name: '判断演習：高圧受変電設備の地絡警報',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-02',
    name: '判断演習：変圧器の異常温度上昇',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-03',
    name: '判断演習：非常用発電機の始動失敗',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-04',
    name: '判断演習：ポンプ用インバータの過電流停止',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-05',
    name: '判断演習：浄水場の遠方監視通信障害',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-06',
    name: '判断演習：下水処理場のPLC入出力異常',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-07',
    name: '判断演習：雨水ポンプ場の停電',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-08',
    name: '判断演習：ごみ焼却施設のDCS警報',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-09',
    name: '判断演習：道路照明の漏電',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-10',
    name: '判断演習：消防用設備の不具合',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-11',
    name: '判断演習：工事中の既設図面との相違',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-12',
    name: '判断演習：施工業者からの設計変更要求',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-13',
    name: '判断演習：メーカーによる機器製造中止',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-14',
    name: '判断演習：工期遅延',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-15',
    name: '判断演習：予定工事費の予算超過',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
  {
    id: 'w:ojt-trouble-16',
    name: '判断演習：完成検査での不適合発見',
    category: '故障・実務判断',
    kind: '故障対応',
    learningType: '故障対応',
    departments: ['全配属共通（適用は案件別）'],
    verification: '架空の演習設定',
  },
];
const workSeedMap = new Map(
  [...PRACTICE_SEEDS, ...ojt408Seeds, ...ojt408ExtraSeeds].map((r) => [r.id, r]),
);
function workRows() {
  let x = workData().items;
  return [...new Set([...workSeedMap.keys(), ...Object.keys(x)])]
    .map((id) => [id, { ...workSeedMap.get(id), ...x[id] }])
    .filter(([, r]) => r.name && !r.deleted);
}
const homePane = $('homePane');
let expansionPortal;
let expansionLoading;
let mode40 = paperMode ? 'paper' : homePane ? 'home' : 'qual',
  workSelected = '',
  workLimit = 30,
  searchLimit40 = 30,
  last40 = null,
  undo40 = null,
  busy40 = false;
const status40 = (t, err = false) => {
  $('status40').textContent = t;
  $('status40').classList.toggle('g40error', err);
};
// During a PWA update the cached pre-HOME document can load this bundle.
if (homePane) {
  $('homeStudy')?.addEventListener('click', () => $('modeQual').click());
  $('homeObservation').onclick = () => $('modeWorld').click();
  $('homeAnalysis').onclick = () => $('modeWorldStats').click();
  $('homeAiInsight').onclick = async () => {
    const assistant = $('world500Assistant');
    if (!assistant) {
      toast('AI観測アシスタントは公開準備中です。');
      return;
    }
    $('homeObservation').click();
    await window.nexusExpansionWorldReady?.();
    if ($('world500LogContent').hidden || !homePane.hidden) return;
    if (!assistant.firstElementChild) {
      await new Promise((resolve) => {
        const observer = new MutationObserver(() => {
          if (assistant.firstElementChild) finish();
        });
        const timeout = setTimeout(finish, 5000);
        function finish() {
          observer.disconnect();
          clearTimeout(timeout);
          resolve();
        }
        observer.observe(assistant, { childList: true });
      });
    }
    if ($('world500LogContent').hidden || !homePane.hidden) return;
    const panel = assistant.querySelector('details');
    if (!panel) {
      toast('AI観測アシスタントを読み込めませんでした。');
      return;
    }
    panel.open = true;
    panel.querySelector('summary').focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  };
  const weatherPanel = $('startupWeather');
  const syncHomeWeather = () => {
    const copy = weatherPanel.cloneNode(true);
    copy.removeAttribute('id');
    $('homeWeather').replaceChildren(copy);
  };
  syncHomeWeather();
  new MutationObserver(syncHomeWeather).observe(weatherPanel, { childList: true, subtree: true });
}

function legacyHomeSnapshotParts(item) {
  const parts = String(item?.label || '').split(' · ');
  if (parts.length < 5 || !/^\d{4}-\d{2}-\d{2} 比$/.test(parts.at(-1))) return null;
  return {
    metricName: parts.slice(0, -4).join(' · '),
    location: parts.at(-4) || '',
    dataType: parts.at(-3) || '',
    currentValue: parts.at(-2) || '',
  };
}

// Offline fallback can pair this bundle with a pre-04:00 diary418.js.
if (typeof diaryDefaultDate !== 'function' && typeof diary418Today === 'function') {
  window.diaryDefaultDate = (now = Date.now()) => diary418Today(new Date(now - 4 * 3600000));
}

let homeMetricTimer, diaryDayTimer;
function scheduleDiaryDay() {
  window.clearTimeout(diaryDayTimer);
  if (!['home', 'diary'].includes(mode40) || typeof diaryDefaultDate !== 'function') return;
  const now = Date.now();
  const today = diaryDefaultDate(now);
  if (mode40 === 'diary') {
    for (const [id, offset] of [
      ['world500Yesterday', -1],
      ['world500Today', 0],
      ['world500Tomorrow', 1],
    ]) {
      const button = $(id);
      let label = button.querySelector('.diary-button-date');
      if (!label) {
        label = el('small', '', 'diary-button-date');
        button.append(label);
      }
      label.textContent = diaryDateLabel(diary418Shift(today, offset));
    }
  }
  const nextReset = Date.parse(today + 'T04:00:00+09:00') + 86400000;
  diaryDayTimer = window.setTimeout(refreshDiaryDay, nextReset - now);
  return today;
}

function refreshDiaryDay() {
  const today = scheduleDiaryDay();
  if (!today) return;
  if (mode40 === 'home') renderHomeTodo();
  else if ($('diary418Date').value !== today) {
    // Reuse the diary's manual date, draft and recording guards.
    window.world527Enter?.('diary');
  }
}

function renderHomeTodo() {
  const root = $('homeTodo');
  if (!root || typeof diaryDefaultDate !== 'function') return;
  const today = diaryDefaultDate();
  renderDiaryVoiceHint(today);
  renderDiaryTodo(root, today, '今日 ' + diaryDateLabel(today));
  const record = state.diaryStudy?.items?.[today];
  if (!record?.deleted && Array.isArray(record?.tomorrow)) {
    const list = el('ul', '');
    for (const task of record.tomorrow) {
      if (typeof task === 'string' && task.trim()) list.append(el('li', task));
    }
    if (list.childElementCount) {
      const tomorrow = diary418Shift(today, 1);
      root.append(el('h3', '明日 ' + diaryDateLabel(tomorrow)), list);
    }
  }
  if (!root.childElementCount)
    root.append(el('p', '人生記録の「明日」に登録された予定はありません。', 'muted'));
}

function renderHomeChanges() {
  const root = $('homeChanges');
  let snapshot;
  try {
    snapshot = JSON.parse(localStorage.getItem('nexus.home.changes'));
  } catch (_) {}
  if (!Array.isArray(snapshot?.items)) return;
  const items = snapshot.items.filter(Boolean).slice(0, 10);
  const wasExpanded = root.querySelector('.home-change-more')?.open;
  root.replaceChildren();
  const legacyCount = items.filter(
    (item) => !item.metricId || !item.currentValue || !item.baselineValue,
  ).length;
  const label = document.createElement('p');
  label.className = 'muted';
  label.textContent =
    snapshot.date +
    ' の保存分 · 読込済みの系列で比較' +
    (legacyCount ? ' · 旧形式の保存値 ' + legacyCount + '件（世界観測で再照合が必要）' : '');
  root.append(label);
  if (!items.length) {
    root.append('比較できた範囲に急変はありません。');
    return;
  }
  const more = document.createElement('details');
  more.className = 'home-change-more';
  more.open = Boolean(wasExpanded);
  const summary = document.createElement('summary');
  summary.textContent = '残りの指標（' + (items.length - 3) + '件）';
  more.append(summary);
  for (const [index, item] of items.entries()) {
    const row = document.createElement('div');
    row.className = 'home-change-item';
    const legacyParts = !item.metricId ? legacyHomeSnapshotParts(item) : null;
    const heading = document.createElement('strong');
    heading.className = 'home-change-name';
    heading.textContent =
      item.metricName || legacyParts?.metricName || item.label || item.metricId || '観測項目';
    const legacyValue = !item.currentValue ? legacyParts?.currentValue || '' : '';
    const currentValue = item.currentValue || legacyValue;
    const current = document.createElement('strong');
    current.className = 'home-current-value';
    current.textContent = currentValue
      ? '現在値：' + currentValue + (legacyValue ? '（旧保存ラベルから復元）' : '')
      : '現在値：未確認';
    const change = document.createElement('strong');
    change.className =
      item.direction === 'up'
        ? 'home-rise'
        : item.direction === 'down'
          ? 'home-fall'
          : 'home-change-neutral';
    change.textContent = item.text || '変化量未確認';
    const meta = document.createElement('small');
    meta.className = 'home-change-meta';
    meta.textContent = [
      item.categoryName || item.category || '',
      item.location || legacyParts?.location || '',
      item.dataType || legacyParts?.dataType || '',
      item.source || '',
    ]
      .filter(Boolean)
      .join(' · ');
    const baseline = document.createElement('small');
    baseline.className = 'home-change-baseline';
    baseline.textContent = item.baselineValue
      ? (item.comparisonDate || '比較日') + ' の基準値：' + item.baselineValue
      : legacyValue
        ? '比較基準値：旧形式には未保存。世界観測で再照合してください'
        : '比較基準値：未確認';
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'home-change-open';
    open.setAttribute(
      'aria-label',
      heading.textContent + 'の観測を開く。' + current.textContent + '。' + change.textContent,
    );
    open.append(heading, current, change);
    open.disabled = !item.metricId && !legacyParts?.metricName;
    open.title = item.metricId
      ? item.metricId
      : '旧形式の場合は項目名から照合します。曖昧な場合は移動しません。';
    open.addEventListener('click', async () => {
      let metricId = item.metricId;
      if (!metricId) {
        try {
          metricId = await window.world500ResolveLegacyMetricName(legacyParts.metricName);
        } catch (_) {
          toast('観測項目の台帳を読み込めませんでした。もう一度お試しください。');
          return;
        }
        if (homePane.hidden || !open.isConnected) return;
        if (!metricId) {
          toast('この保存項目を一意に特定できません。世界観測から項目を検索してください。');
          return;
        }
      }
      let attempts = 0;
      const focusMetric = () => {
        if (typeof window.world500OpenMetric === 'function') {
          const opened = window.world500OpenMetric(metricId, snapshot.date);
          if (!opened)
            toast('この保存項目を一意に特定できません。世界観測から項目を検索してください。');
          return;
        }
        attempts += 1;
        if (attempts >= 100) {
          toast('世界観測の読み込みに時間がかかっています。もう一度お試しください。');
          return;
        }
        homeMetricTimer = window.setTimeout(focusMetric, 50);
      };
      if (typeof window.world500OpenMetric !== 'function') $('homeObservation').click();
      focusMetric();
    });
    row.append(open, meta, baseline);
    (index < 3 ? root : more).append(row);
  }
  if (items.length > 3) root.append(more);
}
// Scroll history is tab-local and never changes the stored learning records.
const modeScroll40 = new Map();
let cancelModeScroll40 = null;
function restoreModeScroll40(mode) {
  const y = modeScroll40.get(mode) || 0;
  let frame = 0;
  let timeout = 0;
  let observer;
  const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  function cancel() {
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    observer?.disconnect();
    for (const event of events) {
      window.removeEventListener(event, cancelOnInput, true);
    }
    cancelModeScroll40 = null;
  }
  function cancelOnInput(event) {
    const activatesModule =
      event.target.closest?.('#studyModes button[data-module]') &&
      (event.type === 'pointerdown' ||
        event.type === 'touchstart' ||
        (event.type === 'keydown' && (event.key === 'Enter' || event.key === ' ')));
    if (!activatesModule) cancel();
  }
  function attempt() {
    if (mode40 !== mode) return cancel();
    window.scrollTo({ top: y, left: 0, behavior: 'instant' });
    if (Math.abs(window.scrollY - y) <= 2) cancel();
  }
  cancelModeScroll40 = cancel;
  for (const event of events) {
    window.addEventListener(event, cancelOnInput, { capture: true, passive: true });
  }
  // World data may enlarge the page after the initial mode switch.
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(attempt);
    observer.observe(document.querySelector('main'));
  }
  timeout = setTimeout(cancel, 2000);
  frame = requestAnimationFrame(attempt);
}
function setMode40(mode) {
  window.clearTimeout(homeMetricTimer);
  if (mode === 'home' && !homePane) mode = 'qual';
  // The shorter loading view may temporarily clamp the previous scroll position.
  if (mode40 !== mode && !cancelModeScroll40) {
    modeScroll40.set(mode40, Math.max(0, window.scrollY));
  }
  cancelModeScroll40?.();
  mode40 = mode;
  expansionPortal?.modeChanged();
  paperSetMode(mode === 'paper');
  document.body.classList.toggle('practice-mode', mode === 'practice');
  document.body.classList.toggle('memory-mode', mode === 'memory');
  $('memoryPane').hidden = mode !== 'memory';
  document.body.classList.toggle('text-mode', mode === 'text');
  $('text417Pane').hidden = mode !== 'text';
  document.body.classList.toggle('diary-mode', mode === 'diary');
  $('diary418Pane').hidden = mode !== 'diary';
  document.body.classList.toggle('world527-log-mode', mode === 'world');
  document.body.classList.toggle('world527-stats-mode', mode === 'worldStats');
  document.body.classList.toggle('intelligence-mode', mode === 'intelligence');
  document.body.classList.toggle('home-mode', mode === 'home');
  if (homePane) homePane.hidden = mode !== 'home';
  else $('worldIntelligenceHome').hidden = mode !== 'qual';
  if (mode === 'home') {
    renderHomeChanges();
    renderHomeTodo();
  }
  $('worldIntelligencePane').hidden = mode !== 'intelligence';
  $('world527LogPane').hidden = mode !== 'world';
  $('world527StatsPane').hidden = mode !== 'worldStats';
  $('practicePane').hidden = mode !== 'practice';
  for (let [id, m] of [
    ['modeHome', 'home'],
    ['modeQual', 'qual'],
    ['modePaper', 'paper'],
    ['modePractice', 'practice'],
    ['modeMemory', 'memory'],
    ['modeText', 'text'],
    ['modeDiary', 'diary'],
    ['modeIntelligence', 'intelligence'],
    ['modeWorld', 'world'],
    ['modeWorldStats', 'worldStats'],
  ]) {
    $(id)?.classList.toggle('primary', m === mode);
    $(id)?.setAttribute('aria-pressed', String(m === mode));
  }
  scheduleDiaryDay();
  if (mode === 'practice') workRender();
  if (mode === 'text') text417Render();
  if (mode === 'diary') {
    window.world527Enter?.('diary');
    diary418Render();
  } else if (mode === 'intelligence') {
    window.nexusIntelligenceEnter?.();
  } else if (mode === 'world') {
    window.world527Enter?.('log');
  } else if (mode === 'worldStats') {
    window.world527Enter?.('stats');
  }
  try {
    sessionStorage.setItem('sp40.mode', mode);
  } catch (_) {}
}
for (let [id, m] of [
  ['modeHome', 'home'],
  ['modeQual', 'qual'],
  ['modePaper', 'paper'],
  ['modePractice', 'practice'],
  ['modeMemory', 'memory'],
  ['modeText', 'text'],
  ['modeDiary', 'diary'],
  ['modeIntelligence', 'intelligence'],
  ['modeWorld', 'world'],
  ['modeWorldStats', 'worldStats'],
]) {
  const button = $(id);
  if (!button) continue;
  button.onclick = () => {
    if (m === mode40) return;
    setMode40(m);
    restoreModeScroll40(m);
  };
}
try {
  workSelected = sessionStorage.getItem('sp40.workSelected') || '';
  $('auto40').checked = localStorage.getItem('sp40.auto') !== 'off';
  mode40 = sessionStorage.getItem('sp40.mode') || mode40;
} catch (_) {}
if (mode40 === 'home') renderHomeChanges();
$('auto40').onchange = () => {
  try {
    localStorage.setItem('sp40.auto', $('auto40').checked ? 'on' : 'off');
  } catch (_) {}
};
/* Study packet parsing and URL normalization, without DOM or storage access. */
function createStudyPacketParser(chatAnswerUrl) {
  // 4.0.7: read a single balanced JSON object and collect conversation URLs only outside rows.
  function sp47Conversation(raw) {
    let valid = chatAnswerUrl(raw);
    if (!valid) return null;
    let u = new URL(valid);
    u.hash = '';
    u.search = '';
    u.pathname = u.pathname.replace(/\/$/, '');
    return u.href;
  }
  function sp47HasCode(t) {
    return /(?:SP(?:26|34|40):|STUDY_PORTAL_(?:(?:PAPER|PRACTICE|TEXT|DIARY)_)?META)/.test(t);
  }
  function sp40Packet(raw, manual = '') {
    let t = String(raw ?? '').trim();
    if (!t) throw Error('登録コードがありません');
    if (t.length > 250000) throw Error('登録コードが長すぎます（25万文字まで）');
    let marker =
        /(SP(?:26|34|40):|STUDY_PORTAL_(?:(PAPER|PRACTICE|TEXT|DIARY)_)?META)\s*[:：]?\s*/g,
      hit = marker.exec(t);
    if (!hit)
      throw Error(
        '登録コードがありません。解説末尾の STUDY_PORTAL_…META からJSON末尾まで貼り付けてください',
      );
    let start = marker.lastIndex;
    let fence = t.slice(start).match(/^```(?:json|text|plaintext)?\s*/i);
    if (fence) start += fence[0].length;
    if (t[start] !== '{')
      throw Error('JSONの解析に失敗しました：登録コードの直後に { がありません');
    let depth = 0,
      quoted = false,
      escaped = false,
      end = -1;
    for (let i = start; i < t.length; i++) {
      let c = t[i];
      if (quoted) {
        if (escaped) escaped = false;
        else if (c === '\\') escaped = true;
        else if (c === '"') quoted = false;
        continue;
      }
      if (c === '"') {
        quoted = true;
        continue;
      }
      if (c === '{') depth++;
      else if (c === '}' && --depth === 0) {
        end = i + 1;
        break;
      }
    }
    if (end < 0)
      throw Error('JSONの解析に失敗しました：閉じ括弧がありません。コード全体をコピーしてください');
    let json;
    try {
      json = JSON.parse(t.slice(start, end));
    } catch (e) {
      throw Error('JSONの解析に失敗しました：' + e.message);
    }
    let outside = t.slice(0, hit.index) + '\n' + t.slice(end);
    if (sp47HasCode(outside)) throw Error('複数の登録コードがあります。1件ずつ登録してください');
    let envelope = hit[1].startsWith('SP'),
      p = envelope ? json : { meta: json },
      m = p?.meta;
    if (!m || typeof m !== 'object' || Array.isArray(m))
      throw Error('JSONの構造が不正です：meta がありません');
    let kind =
      m.type === 'dailyDiary'
        ? 'diary'
        : m.type === 'textbookStudy'
          ? 'text'
          : m.type === 'municipalPractice'
            ? 'practice'
            : m.scope
              ? 'qual'
              : m.mode
                ? 'paper'
                : '';
    let expected = envelope
      ? kind
      : hit[2] === 'DIARY'
        ? 'diary'
        : hit[2] === 'TEXT'
          ? 'text'
          : hit[2] === 'PRACTICE'
            ? 'practice'
            : hit[2] === 'PAPER'
              ? 'paper'
              : 'qual';
    if (!kind || kind !== expected || (m.type === 'municipalPractice' && m.scope))
      throw Error('登録コードの種別が一致しません（資格・論文・自治体実務）');
    if (kind === 'text' && (m.scope || m.mode !== 'explain'))
      throw Error('テキスト登録コードの形式が不正です');
    if (
      kind !== 'qual' &&
      (!((kind === 'text' && m.version === 2) || m.version === 1) ||
        !['discover', 'explain'].includes(m.mode))
    )
      throw Error('登録コードのversionまたはmodeが不正です');
    let max = kind === 'qual' ? 200 : kind === 'paper' ? 20 : 50;
    if (
      !Array.isArray(m.rows) ||
      !m.rows.length ||
      m.rows.length > max ||
      (kind !== 'qual' && m.mode === 'explain' && m.rows.length !== 1)
    )
      throw Error(
        '教材件数が不正です：' +
          (kind !== 'qual' && m.mode === 'explain'
            ? '詳細解説はrowsが1件必要です'
            : `rowsは1～${max}件必要です`),
      );
    if (m.rows.some((r) => !r || typeof r !== 'object' || Array.isArray(r)))
      throw Error('rowsの形式が不正です：各教材はJSONオブジェクトが必要です');
    let urls = new Set();
    function add(raw) {
      if (raw === undefined || raw === null || raw === '') return;
      if (typeof raw !== 'string' || !sp47Conversation(raw))
        throw Error('会話URLが不正です。ChatGPTの個別会話URLを指定してください');
      urls.add(sp47Conversation(raw));
    }
    if (envelope) {
      add(p.url);
      add(p.conversationUrl);
      add(p.chatgptUrl);
    }
    add(m.conversationUrl);
    add(m.chatgptUrl);
    add(m.url);
    add(String(manual ?? '').trim());
    // Official-source URLs inside metadata/rows are deliberately excluded.
    let external = outside.match(/https?:\/\/[^\s<>"'`\]\[(){}、。　]+/gi) || [];
    for (let rawUrl of external) {
      let u = rawUrl.replace(/[.,;:!?*」』）】]+$/, '');
      if (sp47Conversation(u)) add(u);
      else if (/https?:\/\/(?:chatgpt\.com|chat\.openai\.com)(?:[/:?#]|$)/i.test(u))
        throw Error('会話URLが不正です。ChatGPTの個別会話URLを指定してください');
    }
    if (urls.size > 1) throw Error('会話URLが複数あります。登録する会話URLを1つにしてください');
    let url = [...urls][0] || '';
    if (!url && kind !== 'qual' && m.mode === 'explain')
      throw Error(
        '会話URLがありません。上の会話URL欄に貼り付けるか、登録コードの前後に追加してください',
      );
    return { meta: m, url, kind };
  }
  return { sp47Conversation, sp47HasCode, sp40Packet };
}
const { sp47Conversation, sp47HasCode, sp40Packet } = createStudyPacketParser((raw) =>
  chatAnswerUrl(raw),
);
function sp40QualPlan(p) {
  let m = p.meta;
  let parts = String(m.scope || '').split('|');
  if (parts.length !== 3) throw Error('scopeの形式が不正です');
  let [id, subject, year] = parts,
    a = data.find((x) => x.id === id && x.id !== 'gasC'),
    si = a?.subjects.findIndex((x) => x.n === subject) ?? -1;
  if (!a || si < 0) throw Error('未登録の資格・科目：' + m.scope);
  let sel = { id, sub: si, year, q: 1 };
  if (!years(sel).includes(year)) throw Error('年度・回次が不正です：' + year);
  let old = state.sel;
  try {
    state.sel = sel;
    let plan = parseGenrePacket('SP26:' + JSON.stringify({ meta: m, url: p.url }));
    return { ...plan, sel };
  } finally {
    state.sel = old;
  }
}
function sp40QualCommit(p, source) {
  let plan = sp40QualPlan(p),
    old = state.sel,
    now = new Date().toISOString(),
    targets = [],
    added = 0,
    cards = 0,
    classified = 0,
    conflicts = [];
  try {
    state.sel = plan.sel;
    for (let r of plan.rows) {
      let k = recordKey(r.n),
        oldRec = state.records[k] || {};
      if (oldRec.genre && (oldRec.genre.label !== r.genre || oldRec.genre.topic !== r.topic))
        conflicts.push('問' + r.q + '：既存分類を保持');
    }
    if (
      source !== 'extension140' &&
      conflicts.length &&
      !confirm(conflicts.join('\n') + '\n既存分類を保持して登録しますか？')
    )
      throw Error('登録を中止しました');
    for (let r of plan.rows) {
      let k = recordKey(r.n),
        oldRec = state.records[k] || {};
      if (!oldRec.genre && (source !== 'extension140' || !Object.hasOwn(state.records, k))) {
        state.records[k] = {
          ...oldRec,
          genre: {
            label: r.genre,
            topic: r.topic,
            source: 'ChatGPT分類・未独立検証',
            url: plan.url || null,
            updated: now,
          },
        };
        classified++;
      }
      if (plan.url && !answerEntries(k).some((e) => sp47Conversation(e.url) === plan.url)) {
        let arr = answerEntries(k);
        const entry = {
          id: sp40Id(),
          title:
            (source === 'answerUrl' && $('answerTitle').value.trim()) || '解説 ' + (arr.length + 1),
          url: plan.url,
          created: now,
          updated: now,
          sel: { ...plan.sel, q: r.n },
          target: `${qual().n}｜${sub().n}｜${yearText()}｜問${r.q}`,
          ...(source === 'answerUrl' &&
          $('answerKeepPrompt').checked &&
          old.id === plan.sel.id &&
          old.sub === plan.sel.sub &&
          old.year === plan.sel.year &&
          old.q === r.n
            ? { prompt: $('prompt').value }
            : {}),
        };
        state.answers[k] = [...arr, entry];
        if (source === 'extension140') {
          const events = activityStore();
          const id = activityEventId('register', k, entry.id);
          if (!Object.hasOwn(events, id)) events[id] = { kind: 'register', key: k, time: now };
        }
        added++;
      }
      const keepMeta = source === 'extension140' && Object.hasOwn(sp32Read('meta'), k);
      const incoming = keepMeta ? { extra: { cards: r.extra?.cards } } : r;
      cards += sp32Ingest(k, incoming, plan.url, now);
      targets.push({ mode: 'qual', id: k, label: activityDateLabel(k) });
    }
    if (source !== 'extension140') captureDailyActivity();
    return {
      targets,
      message: `URL追加 ${added}件・分類 ${classified}問・暗記カード ${cards}枚${!plan.url ? '（分類のみ）' : ''}`,
    };
  } finally {
    state.sel = old;
  }
}
function sp40PaperCommit(p) {
  let old = paperSelected,
    field = $('paperField').value,
    plan;
  try {
    paperSelected = '';
    $('paperField').value = 'all';
    plan = paperParse('SP26:' + JSON.stringify({ meta: p.meta, url: p.url }), '');
  } finally {
    paperSelected = old;
    $('paperField').value = field;
  }
  if (plan.rejected.length) throw Error(paperPreviewText(plan));
  let x = paperData(),
    known = new Set(paperRows().flatMap(([, r]) => paperKeywords(r)));
  for (let c of plan.changes) {
    x.items[c.id] = c.next;
    if (c.created) paperEvent('register', c.id, { exploration: plan.exploration });
    if (c.detail) paperEvent('explain', c.id);
    if (c.discovery) paperEvent('explore', c.id, { exploration: plan.exploration });
    for (let k of c.keywords) {
      let n = paperNorm(k);
      if (!known.has(n)) {
        known.add(n);
        paperEvent('keyword', c.id, { keyword: k });
      }
    }
  }
  let ids = plan.changes.map((c) => c.id);
  if (!ids.length)
    for (let r of p.meta.rows) {
      let found = paperRows().find(([id, x]) => id === r.id || paperSame(x, r));
      if (found) ids.push(found[0]);
    }
  return {
    targets: ids.map((id) => ({
      mode: 'paper',
      id,
      label: x.items[id].titleJa || x.items[id].title,
      ...(p.meta.knowledgeTerm ? { knowledgeTerm: p.meta.knowledgeTerm } : {}),
    })),
    message: paperPreviewText(plan),
    field: p.meta.field,
  };
}
function workEvent(kind, id) {
  let x = workData();
  x.events[sp40Id()] = { kind, id, time: new Date().toISOString(), date: todayJST() };
}
function workCommit(p) {
  let m = p.meta;
  if (
    m.version !== 1 ||
    m.type !== 'municipalPractice' ||
    !['discover', 'explain'].includes(m.mode)
  )
    throw Error('実務コードの種別が不正です');
  if (
    !Array.isArray(m.rows) ||
    !m.rows.length ||
    m.rows.length > 50 ||
    (m.mode === 'explain' && m.rows.length !== 1)
  )
    throw Error('教材件数が不正です');
  if (m.mode === 'explain' && !p.url) throw Error('会話URLがありません');
  let x = workData(),
    all = new Map(workRows()),
    seen = new Set(),
    plans = [],
    now = new Date().toISOString();
  for (let r of m.rows) {
    let id = sp40Text(r?.id, 200),
      name = sp40Text(r?.name, 250);
    if (!/^w:[\w-]{1,180}$/.test(id) || !name || seen.has(id))
      throw Error('実務書類ID・名称が不正または重複');
    seen.add(id);
    let same = [...all].find(
      ([k, v]) => v.name.normalize('NFKC').trim() === name.normalize('NFKC').trim(),
    );
    if (m.mode === 'discover' && !all.has(id) && same) id = same[0];
    let old = all.get(id);
    if (m.mode === 'explain' && !old)
      throw Error(
        '既存教材IDが見つかりません：' + id + '（教材名が同じでも別IDへの登録は行いません）',
      );
    if (old && old.name.normalize('NFKC').trim() !== name.normalize('NFKC').trim())
      throw Error('教材IDと名称が一致しません：' + name + '（登録済み名称：' + old.name + '）');
    if (old) name = old.name;
    if (seen.has('target:' + id)) throw Error('同じ書類の重複');
    seen.add('target:' + id);
    let next = {
      ...old,
      id,
      name,
      category: old?.category || sp40Text(r.category, 100) || 'その他',
      created: old?.created || now,
      verification: old?.verification || '未確認',
    };
    ojt408MergeInfo(next, old, r);
    ojt409Apply(next, old, r, p.url, m.mode);
    next.explanations = { ...sp40Map(old?.explanations) };
    let detail = false;
    if (
      m.mode === 'explain' &&
      !Object.values(next.explanations).some((e) => sp47Conversation(e.url) === p.url)
    ) {
      next.explanations[sp40Id()] = {
        url: p.url,
        created: now,
        title: sp40Text(r.explanationTitle, 120) || '詳細解説',
      };
      detail = true;
    }
    if (m.mode === 'discover' && p.url && !next.discoveryUrl) next.discoveryUrl = p.url;
    let changed =
      !x.items[id] || !sp40Eq({ ...next, updated: undefined }, { ...old, updated: undefined });
    if (changed) next.updated = now;
    plans.push({ id, next, changed, detail, newItem: !x.items[id] });
    all.set(id, next);
  }
  for (let c of plans) {
    if (!c.changed) continue;
    x.items[c.id] = c.next;
    if (c.newItem) workEvent('register', c.id);
    if (c.detail) workEvent('explain', c.id);
  }
  return {
    targets: plans.map((c) => ({ mode: 'practice', id: c.id, label: c.next.name })),
    message: `実務教材 ${plans.filter((c) => c.changed).length}件更新・解説 ${plans.filter((c) => c.detail).length}件追加`,
  };
}
// Record-level inverse patch. A concurrent change to any affected record refuses undo rather than reverting it.
/* Record-level inverse patch operations, without DOM or persistence. */
function createStudyRecordPatch(sp40Clone, sp40Map, sp40Eq) {
  const sp40Paths = [
    ['records'],
    ['answers'],
    ['dailyActivity'],
    ['v15', 'sp32', 'meta'],
    ['v15', 'sp32', 'cards'],
    ['paperStudy', 'items'],
    ['paperStudy', 'events'],
    ['practiceStudy', 'items'],
    ['practiceStudy', 'events'],
    ['textStudy', 'items'],
    ['textStudy', 'requests'],
    ['diaryStudy', 'items'],
  ];
  function sp40At(o, path) {
    for (let k of path) o = o?.[k];
    return o;
  }
  function sp40Capture(state) {
    return sp40Paths.map((path) => sp40Clone(sp40Map(sp40At(state, path))));
  }
  function sp40Diff(before, after) {
    let out = [];
    for (let i = 0; i < before.length; i++)
      for (let k of new Set([...Object.keys(before[i]), ...Object.keys(after[i])]))
        if (!sp40Eq(before[i][k], after[i][k]))
          out.push({ path: sp40Paths[i], key: k, old: before[i][k], next: after[i][k] });
    return out;
  }
  function sp40Apply(state, diff, reverse) {
    for (let d of diff) {
      let obj = state;
      for (let k of d.path) obj = obj[k] ??= {};
      let v = reverse ? d.old : d.next;
      if (v === undefined) delete obj[d.key];
      else obj[d.key] = sp40Clone(v);
    }
  }
  return { sp40At, sp40Capture, sp40Diff, sp40Apply };
}
const studyRecordPatch = createStudyRecordPatch(sp40Clone, sp40Map, sp40Eq);
const { sp40At, sp40Diff } = studyRecordPatch;
function sp40Capture() {
  return studyRecordPatch.sp40Capture(state);
}
function sp40Apply(diff, reverse) {
  return studyRecordPatch.sp40Apply(state, diff, reverse);
}
function sp40Move(t, field) {
  if (!t) return;
  setMode40(t.mode);
  if (t.mode === 'qual') {
    let m = keyMeta(t.id);
    if (m.sel.sub < 0) return;
    state.sel = m.sel;
    render();
    sp40Highlight($('questions').children[m.sel.q - 1] || $('answerPanel'));
  } else if (t.mode === 'paper') {
    paperFieldOptions();
    let f = field && [...$('paperField').options].some((o) => o.value === field) ? field : 'all';
    $('paperField').value = f;
    $('paperSearch').value = '';
    $('paperStatus').value = 'all';
    $('paperType').value = '';
    $('paperYear').value = '';
    $('paperDifficulty').value = '';
    paperChoose(t.id);
    if (t.knowledgeTerm) {
      paperKnowledgeChoose(paperKnowledgeKey(t.knowledgeTerm));
      return;
    }
    let idx = paperFiltered().findIndex(([id]) => id === t.id);
    if (idx >= paperLimit) {
      paperLimit = idx + 1;
      paperRenderList();
    }
    sp40Highlight($('paperList').querySelector('.selected') || $('paperList'));
  } else if (t.mode === 'text') {
    text417Focus(t.id);
  } else if (t.mode === 'diary') {
    diary418Focus(t.id);
  } else {
    workSelected = t.id;
    ojt408SyncSelection(t.id);
    try {
      sessionStorage.setItem('sp40.workSelected', t.id);
    } catch (_) {}
    let r = new Map(workRows()).get(t.id);
    $('workSearch').value = r?.name || '';
    $('workCat').value = 'all';
    $('workDept').value = 'all';
    $('workFilter').value = 'all';
    $('workKind408').value = 'all';
    workLimit = 30;
    workRender();
    sp40Highlight($('workDetail'));
  }
  last40 = t;
  try {
    sessionStorage.setItem('sp40.last', JSON.stringify(t));
  } catch (_) {}
}
function sp40Highlight(node) {
  if (!node) return;
  node.classList.add('g40highlight');
  node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  setTimeout(() => node.classList.remove('g40highlight'), 2200);
}
// Run against a detached state. Validation and commit routines are shared with manual registration.
function sp140Plan(draft, packets, batch) {
  const live = state;
  state = draft;
  const outcomes = [];
  let firstTarget;
  try {
    for (const raw of packets) {
      let applying = false;
      try {
        const p = sp40Packet(raw);
        if (!p.url || !['qual', 'diary', 'text'].includes(p.kind))
          throw Error('登録できる分類と会話URLを確認してください。');
        let result;
        let skipped = 0;
        if (p.kind === 'qual') {
          const plan = sp40QualPlan(p);
          const supplements = [];
          const rows = p.meta.rows.filter((_, i) => {
            const id = p.meta.scope + '|' + plan.rows[i].n;
            const registered = Object.hasOwn(state.answers, id);
            if (registered && !batch && plan.rows[i].extra?.cards?.length) {
              applying = true;
              const incoming = { extra: { cards: plan.rows[i].extra.cards } };
              if (sp32Ingest(id, incoming, plan.url, new Date().toISOString())) {
                supplements.push({ mode: 'qual', id, label: activityDateLabel(id) });
                return false;
              }
            }
            if (registered) skipped++;
            return !registered;
          });
          if (rows.length) {
            applying = true;
            result = sp40QualCommit({ ...p, meta: { ...p.meta, rows } }, 'extension140');
          }
          if (supplements.length) {
            result ||= { targets: [] };
            result.targets.push(...supplements);
          }
        } else if (p.kind === 'diary') {
          const plan = diary418Plan(p);
          if (Object.hasOwn(state.diaryStudy.items, plan.date)) skipped++;
          else {
            applying = true;
            result = diary418Commit(p);
          }
        } else {
          const { id, old, req, raw: request } = text417Plan(p);
          if (old?.deleted || req?.resultId || Object.keys(old?.links || {}).length) skipped++;
          else if (old) {
            if (batch) {
              // Completing an existing textbook request is an individual registration.
              outcomes.push({ kind: 'outside' });
              continue;
            }
            applying = true;
            old.links ||= {};
            old.links[sp40Id()] = { url: p.url, created: new Date().toISOString() };
            if (req) req.resultId = id;
            result = { targets: [{ mode: 'text', id }] };
          } else {
            applying = true;
            result = text417Commit(p);
            if (req) state.textStudy.requests[request.requestId] = { ...req, resultId: id };
          }
        }
        firstTarget ||= result?.targets[0];
        outcomes.push({ kind: 'checked', added: result?.targets.length || 0, skipped });
      } catch (error) {
        if (applying) throw error;
        outcomes.push({ kind: 'gate' });
      }
    }
    return { outcomes, firstTarget };
  } finally {
    state = live;
  }
}

async function sp40Register(raw, source) {
  if (busy40) return;
  busy40 = true;
  $('import40').disabled = $('clip40').disabled = true;
  let before,
    changes,
    writeStarted = false,
    priorUndo = undo40;
  try {
    let p = sp40Packet(
      raw,
      source === 'packet40'
        ? $('conversation40').value
        : source === 'paperPacket'
          ? $('paperUrl').value
          : '',
    );
    if (answerEdit) throw Error('解説の編集中です。編集を完了してください');
    if (window.sp40DraftConflicts?.(source)?.length)
      throw Error('別の入力欄に未保存の内容があります。先に保存するかキャンセルしてください。');
    if (
      window.portalHasDraft?.() &&
      source !== 'answerUrl' &&
      source !== 'paperPacket' &&
      ($('note') === document.activeElement || $('prompt') === document.activeElement)
    )
      throw Error('学習入力を先に保存してください');
    before = sp40Capture();
    let result =
      p.kind === 'qual'
        ? sp40QualCommit(p, source)
        : p.kind === 'paper'
          ? sp40PaperCommit(p)
          : p.kind === 'text'
            ? text417Commit(p)
            : p.kind === 'diary'
              ? diary418Commit(p)
              : workCommit(p);
    changes = sp40Diff(before, sp40Capture());
    if (changes.length) {
      window.portalStore(state);
      writeStarted = true;
      await window.portalDB?.flush?.();
      undo40 = { changes, targets: result.targets, epoch: state.historyEpoch || '' };
      $('undo40').disabled = false;
    }
    if (source && $(source)) $(source).value = '';
    if (source === 'packet40') $('conversation40').value = '';
    if (source === 'paperPacket') $('paperUrl').value = '';
    if (source === 'answerUrl') resetAnswerForm();
    if ($('auto40').checked) sp40Move(result.targets[0], result.field);
    else render();
    status40(result.message + '｜' + result.targets.map((t) => t.label).join(' ／ '));
    sp40RenderResults();
    return true;
  } catch (e) {
    if (before && changes === undefined) {
      let diff = sp40Diff(before, sp40Capture());
      sp40Apply(diff, true);
    } else if (changes?.length && !writeStarted) {
      sp40Apply(changes, true);
    } else if (changes?.length) {
      status40(
        '登録処理中に保存・表示エラー：' + e.message + '。現在のデータをバックアップしてください。',
        true,
      );
      return false;
    }
    undo40 = priorUndo;
    status40('登録不可：' + e.message, true);
    if (source === 'paperPacket') $('paperImportStatus').textContent = '登録不可：' + e.message;
    if (source === 'answerUrl') $('genreImportStatus').textContent = '登録不可：' + e.message;
    return false;
  } finally {
    busy40 = false;
    $('import40').disabled = $('clip40').disabled = false;
  }
}
$('import40').onclick = () => sp40Register($('packet40').value, 'packet40');
$('clip40').onclick = async () => {
  let t;
  try {
    t = await navigator.clipboard.readText();
  } catch (e) {
    status40(
      'クリップボードを取得できません。登録コードを上の欄に Ctrl+V（スマホは長押し→貼り付け）し、会話URL欄にURLを貼って「自動判別して登録」を押してください。入力済みの内容は保持しています。',
      true,
    );
    $('packet40').focus();
    return;
  }
  t = String(t || '').trim();
  if (!t) {
    status40('クリップボードが空です。登録コードと会話URLを手動で貼り付けてください。', true);
    $('packet40').focus();
    return;
  }
  let u = sp47Conversation(t),
    box = $('packet40'),
    urlBox = $('conversation40');
  if (u) {
    if (urlBox.value.trim() && sp47Conversation(urlBox.value) !== u) {
      status40('会話URL欄に別のURLが入力されています。確認してから登録してください。', true);
      urlBox.focus();
      return;
    }
    urlBox.value = u;
    if (!box.value.trim()) {
      status40(
        '会話URLを取得しました。登録コードを貼り付けて「自動判別して登録」を押してください。',
      );
      box.focus();
      return;
    }
  } else {
    if (
      box.value.trim() &&
      box.value.trim() !== t &&
      !confirm('登録欄に入力済みの内容があります。クリップボードの内容で置き換えますか？')
    )
      return;
    box.value = t;
  }
  await sp40Register(box.value, 'packet40');
};
$('undo40').onclick = async () => {
  if (!undo40 || busy40) return;
  let u = undo40;
  if (
    (state.historyEpoch || '') !== u.epoch ||
    u.changes.some((d) => !sp40Eq(sp40At(state, d.path)?.[d.key], d.next))
  )
    return status40('登録後に対象が変更されたため、安全のため取り消しを停止しました。', true);
  for (let t of u.targets) {
    if (t.mode === 'qual' && u.changes.some((d) => d.path[0] === 'answers' && d.key === t.id)) {
      let d = u.changes.find((d) => d.path[0] === 'answers' && d.key === t.id),
        added = (d.next || []).filter((e) => !(d.old || []).some((o) => o.id === e.id));
      if (added.some((e) => Object.keys(state.answerViews?.[t.id]?.[e.id] || {}).length))
        return status40('登録後の閲覧記録があるため取り消しを停止しました。', true);
    }
    if (t.mode === 'paper' || t.mode === 'practice') {
      let base = t.mode === 'paper' ? 'paperStudy' : 'practiceStudy',
        d = u.changes.find((d) => d.path.join('.') === base + '.items' && d.key === t.id),
        events = sp40Map(state[base]?.events);
      if (
        d &&
        Object.entries(events).some(
          ([id, e]) =>
            e.id === t.id &&
            !u.changes.some((x) => x.path.join('.') === base + '.events' && x.key === id) &&
            e.time >= (d.next?.updated || d.next?.created || ''),
        )
      )
        return status40('登録後の活動があるため取り消しを停止しました。', true);
    }
  }
  if (!confirm('直前の登録で追加・変更された記録だけを取り消しますか？')) return;
  try {
    sp40Apply(u.changes, true);
    window.portalStore(state);
    await window.portalDB?.flush?.();
    undo40 = null;
    $('undo40').disabled = true;
    render();
    status40('直前の登録を取り消しました。');
  } catch (e) {
    status40('取り消しの保存を確認できません。バックアップしてください：' + e.message, true);
  }
};
// Both legacy inputs route codes, while URL-only manual registration keeps previous behaviour.
const preview40 = previewGenrePacket;
previewGenrePacket = function () {
  let raw = $('answerUrl').value;
  if (!sp47HasCode(raw)) return preview40();
  try {
    let p = sp40Packet(raw);
    if (p.kind === 'qual') {
      let x = sp40QualPlan(p),
        a = data.find((a) => a.id === x.sel.id);
      $('genreImportStatus').textContent =
        '自動判別：' +
        a.n +
        '｜' +
        a.subjects[x.sel.sub].n +
        '｜' +
        x.sel.year +
        '｜' +
        x.rows.map((r) => '問' + r.q).join('、') +
        (x.url ? '（URL＋分類）' : '（分類のみ）');
    } else
      $('genreImportStatus').textContent =
        '自動判別：' +
        (p.kind === 'paper' ? '論文探究' : '自治体実務') +
        ' ' +
        p.meta.rows.length +
        '件';
  } catch (e) {
    $('genreImportStatus').textContent = '登録不可：' + e.message;
  }
};
$('answerUrl').addEventListener('input', previewGenrePacket);
const originalPaperPreview40 = $('paperPreview').onclick;
$('paperPreview').onclick = () => {
  try {
    let p = sp40Packet($('paperPacket').value, $('paperUrl').value);
    if (p.kind === 'qual') {
      let x = sp40QualPlan(p);
      $('paperImportStatus').textContent =
        '資格学習：' + p.meta.scope + '｜' + x.rows.length + '問';
    } else if (p.kind === 'paper') {
      let old = paperSelected,
        field = $('paperField').value;
      try {
        paperSelected = '';
        $('paperField').value = 'all';
        let x = paperParse(
          'SP26:' + JSON.stringify({ meta: p.meta, url: p.url || $('paperUrl').value.trim() }),
          '',
        );
        $('paperImportStatus').textContent = paperPreviewText(x);
      } finally {
        paperSelected = old;
        $('paperField').value = field;
      }
    } else
      $('paperImportStatus').textContent =
        '自治体実務：' + p.meta.rows.length + '件（登録時に詳細検証）';
  } catch (e) {
    $('paperImportStatus').textContent = '登録不可：' + e.message;
  }
};
const save40 = $('saveAnswer').onclick;
$('saveAnswer').onclick = () => {
  let t = $('answerUrl').value;
  if (sp47HasCode(t) && !answerEdit) return sp40Register(t, 'answerUrl');
  save40();
};
const paperImport40 = $('paperImport').onclick;
$('paperImport').onclick = () => sp40Register($('paperPacket').value, 'paperPacket');
window.sp40AccountReset = () => {
  undo40 = null;
  last40 = null;
  workSelected = '';
  $('undo40').disabled = true;
  $('packet40').value = '';
  $('conversation40').value = '';
  $('results40').replaceChildren();
  try {
    sessionStorage.removeItem('sp40.last');
    sessionStorage.removeItem('sp40.workSelected');
  } catch (_) {}
  status40('資格・論文・実務を自動判別します。');
};
function workPrompt(t) {
  $('workPrompt').value = t;
  $('workPromptBox').open = true;
  copyGenreText(t);
}
const workSafety =
  '公開資料と架空の学習用資料だけを扱う。吹田市・国交省・大阪府等の原典を実際に検索し、正式名称、版、適用根拠、発行元、公式URL、確認日を照合する。吹田市の正式様式・他自治体の参考様式・一般的な書類・架空様式を区別し、未確認を捏造しない。非公開の内部書類、予定価格、個人情報、設備の機密情報を送信・保存しない。実際の設備操作は現場の保安規程・権限者の指示を優先。';
function workSchema(mode, row) {
  return (
    '末尾に STUDY_PORTAL_PRACTICE_META ' +
    JSON.stringify({ version: 1, type: 'municipalPractice', mode, rows: [row] }) +
    ' の形式で確認済み情報を1行のJSONにして出力。候補探索なら行を追加可。会話URLを推測しない。未確認のURLは空欄。'
  );
}
function workExplore() {
  let context = workRows()
    .filter(
      ([, r]) =>
        ($('workCat').value === 'all' || r.category === $('workCat').value) &&
        ($('workDept').value === 'all' || r.departments?.includes($('workDept').value)),
    )
    .map(([, r]) => r.name);
  workPrompt(
    `【実務教材探索・仮想OJT】${$('workCount').value}件。分野 ${$('workCat').value}、配属 ${$('workDept').value}、検索語 ${$('workSearch').value}。${workSafety}\n既存候補（抜粋）：${context.slice(0, 300).join('／')}。重複・版違いを避け、書類・設備・計算・積算・故障対応・業務疑似体験から、条件に合う実務教材を調査。実際に遭遇する業務場面・用途・正式名称・公式URL・公開状況・電気職への関連性を示す。一般的な候補と吹田市で確認済みの資料を区別。${workSchema('discover', { id: 'w:新規識別子を英数字で作成', name: '確認済み名称', category: '分類', learningType: '書類・設備・機器・設計・計算・積算・工事費・故障対応・業務疑似体験・法令・技術基準から適切な1種', summary: '', scenario: '', departments: [], issuer: '', edition: '', officialUrl: '', exampleUrl: '', checkedDate: '', verification: '未確認', keywords: [], related: [], standards: [] })}`,
  );
}
function workUpdate(id, patch, kind) {
  let r = new Map(workRows()).get(id);
  if (!r) return;
  workData().items[id] = { ...r, ...patch, updated: new Date().toISOString() };
  if (kind) workEvent(kind, id);
  persist();
  workRender();
}
function workChoose(id) {
  workSelected = id;
  ojt408SyncSelection(id);
  try {
    sessionStorage.setItem('sp40.workSelected', id);
  } catch (_) {}
  workRender();
  last40 = { mode: 'practice', id, label: new Map(workRows()).get(id)?.name || id };
  sp40Highlight($('workDetail'));
}
function workOption(id, values, all = true) {
  let e = $(id),
    old = e.value;
  e.replaceChildren(
    ...(all ? [new Option('すべて', 'all')] : []),
    ...values.map((x) => new Option(x, x)),
  );
  if ([...e.options].some((o) => o.value === old)) e.value = old;
}
function workRender() {
  workProjectSteps();
  let rows = workRows(),
    data = workData();
  workOption('workCat', [...new Set(rows.map(([, r]) => r.category))]);
  workOption('workKind408', [...new Set(rows.map(([, r]) => ojt408Kind(r)))]);
  workOption('workDept', [...new Set(rows.flatMap(([, r]) => r.departments || []))]);
  let q = paperNorm($('workSearch').value),
    cat = $('workCat').value,
    dept = $('workDept').value,
    f = $('workFilter').value,
    kind = $('workKind408').value;
  let filtered = rows.filter(
    ([id, r]) =>
      (kind === 'all' || ojt408Kind(r) === kind) &&
      (cat === 'all' || r.category === cat) &&
      (dept === 'all' ||
        r.departments?.includes(dept) ||
        r.departments?.includes('全配属共通（適用は案件別）')) &&
      (!q ||
        paperNorm(
          [
            r.name,
            r.category,
            r.keywords,
            r.equipment,
            r.issuer,
            r.summary,
            r.scenario,
            r.learningType,
          ].join(' '),
        ).includes(q)) &&
      (f === 'all' ||
        (f === 'explained' && Object.keys(r.explanations || {}).length) ||
        (f === 'unexplained' && !Object.keys(r.explanations || {}).length) ||
        (f === 'done' && r.completed) ||
        (f === 'fav' && r.favorite) ||
        (f === 'verified' &&
          ['公式確認済み（登録情報）', '公式掲載ページ確認済み'].includes(r.verification)) ||
        (f === 'unread' &&
          ojt408Links(r).length &&
          !Object.values(data.events).some((e) => e.id === id && e.kind === 'view')) ||
        (f === 'important' && r.importance >= 4) ||
        (f === 'inprogress' && ojt408Links(r).length && !r.completed) ||
        (f === 'weak' &&
          [
            r.understanding,
            r.createLevel,
            r.reviewLevel,
            r.judgmentLevel,
            r.equipmentLevel,
            r.calculationLevel,
            r.readingLevel,
            r.reportLevel,
          ].some((v) => v > 0 && v <= 2))),
  );
  $('workTotal').textContent = `${filtered.length} / ${rows.length} 教材候補`;
  let list = $('workList');
  list.replaceChildren();
  for (let [id, r] of filtered.slice(0, workLimit)) {
    let b = el('button', '', 'g40workitem');
    b.type = 'button';
    b.classList.toggle('selected', id === workSelected);
    b.append(
      el('strong', r.name),
      el(
        'small',
        r.category +
          ' ｜ ' +
          (Object.keys(r.explanations || {}).length ? '解説あり' : r.verification || '未確認'),
      ),
    );
    b.onclick = () => workChoose(id);
    list.append(b);
  }
  $('workMore').hidden = filtered.length <= workLimit;
  let r = new Map(rows).get(workSelected),
    root = $('workSelected');
  root.replaceChildren();
  if (!r) root.append(el('p', '教材を選択すると、解説・公式資料・演習を表示します。', 'muted'));
  else {
    root.append(
      el('h3', r.name),
      el(
        'p',
        [r.category, r.subcategory, r.kind, r.verification].filter(Boolean).join(' ｜ '),
        'muted',
      ),
    );
    let info = el('dl', '', 'g40definition');
    for (let [label, v] of [
      ['発行機関', r.issuer],
      ['版・改定年度', r.edition],
      ['作成者', r.creator],
      ['提出先', r.recipient],
      ['使用時期', r.timing],
      ['根拠', r.basis],
      ['確認日', r.checkedDate],
      ['重要度', r.importance ? '★'.repeat(r.importance) : ''],
      ['難易度', r.difficulty ? '★'.repeat(r.difficulty) : ''],
      [
        '閲覧回数',
        String(Object.values(data.events).filter((e) => e.id === r.id && e.kind === 'view').length),
      ],
      ['配属分野', r.departments?.join('、')],
      ['関連設備', r.equipment?.join('、')],
      ['キーワード', r.keywords?.join('、')],
    ]) {
      info.append(el('dt', label), el('dd', v || '未確認'));
    }
    let admin = document.createElement('details');
    admin.className = 'ojt408admin';
    admin.append(el('summary', '公式資料・詳細管理情報（未確認項目を含む）'), info);
    ojt408Overview(root, r, data);
    let actions = el('div', '', 'g40actions');
    for (let [label, url] of [
      ['公式様式・掲載ページ', r.officialUrl],
      ['公式記入例・掲載ページ', r.exampleUrl],
      ['原典・技術基準', r.sourceUrl],
    ]) {
      if (paperUrl(url)) actions.append(paperLink(label + ' ↗', url));
      else {
        let b = el('button', label + '（未確認）', 'small');
        b.disabled = true;
        actions.append(b);
      }
    }
    admin.append(actions);
    actions = el('div', '', 'g40actions');
    for (let [label, mode] of [
      ['解説プロンプト', '詳細解説'],
      ['書類作成演習', '作成演習'],
      ['書類審査演習', '審査演習'],
      ['関連書類探索', '関連書類探索'],
    ])
      actions.append(
        answerAction(
          label,
          () => {
            if (mode === '関連書類探索') {
              $('workSearch').value = r.name;
              workExplore();
            } else {
              if (mode !== '詳細解説')
                workUpdate(r.id, {}, mode === '作成演習' ? 'createExercise' : 'reviewExercise');
              workExplain(r, mode);
            }
          },
          'small',
        ),
      );
    root.append(ojt408ExplanationCards(r, data), actions);
    ojt408Judgment(root, r);
    let row = el('div', '', 'g40filters');
    for (let [k, label] of [
      ['understanding', '理解度'],
      ['createLevel', '自力作成能力'],
      ['reviewLevel', '自力審査能力'],
      ...ojt408Skills(r),
    ]) {
      let l = el('label', label),
        sel = document.createElement('select');
      sel.append(
        new Option('未評価', '0'),
        ...[1, 2, 3, 4, 5].map(
          (n) => new Option('レベル ' + n + '：' + ojt408LevelLabels[n - 1], String(n)),
        ),
      );
      sel.value = String(r[k] || 0);
      sel.onchange = () => workUpdate(r.id, { [k]: Number(sel.value) }, 'assessment');
      l.append(sel);
      row.append(l);
    }
    root.append(row);
    let buttons = el('div', '', 'g40actions');
    buttons.append(
      answerAction(r.completed ? '学習完了を解除' : '学習完了を記録', () =>
        workUpdate(r.id, { completed: !r.completed }, r.completed ? 'unlearn' : 'learn'),
      ),
      answerAction(r.favorite ? 'お気に入り解除' : 'お気に入り', () =>
        workUpdate(r.id, { favorite: !r.favorite }),
      ),
    );
    root.append(buttons);
    let memo = document.createElement('textarea');
    memo.id = 'workMemo';
    memo.rows = 3;
    memo.placeholder = '個人学習メモ（機密情報は入力しない）';
    memo.value = r.note || '';
    let saveMemo = answerAction('メモを保存', () =>
      workUpdate(r.id, { note: memo.value.slice(0, 5000) }),
    );
    saveMemo.id = 'workMemoSave';
    root.append(memo, saveMemo);
    let edit = document.createElement('details');
    edit.append(el('summary', '教材情報の編集・非表示'));
    let form = el('div', '', 'g40filters'),
      controls = {};
    for (let [k, label] of [
      ['name', '書類名'],
      ['issuer', '発行機関'],
      ['edition', '版'],
      ['officialUrl', '公開資料URL'],
      ['exampleUrl', '公開記入例URL'],
      ['keywords', 'キーワード（読点区切り）'],
      ['related', '関連書類ID・名称（読点区切り）'],
      ['departments', '配属タグ（読点区切り）'],
    ]) {
      let l = el('label', label),
        input = document.createElement('input');
      input.value = Array.isArray(r[k]) ? r[k].join('、') : r[k] || '';
      controls[k] = input;
      l.append(input);
      form.append(l);
    }
    edit.append(
      form,
      answerAction('教材情報を保存', () => {
        let patch = {};
        for (let [k, input] of Object.entries(controls))
          patch[k] = ['keywords', 'related', 'departments'].includes(k)
            ? input.value
                .split(/[、,]/)
                .map((x) => x.trim())
                .filter(Boolean)
            : input.value.trim();
        if (!patch.name) return toast('名称を入力してください');
        if (
          ['officialUrl', 'exampleUrl'].some(
            (k) => patch[k] && (!paperUrl(patch[k]) || !patch[k].startsWith('https:')),
          )
        )
          return toast('公開資料URLを確認してください');
        if (
          workRows().some(([id, v]) => id !== r.id && paperNorm(v.name) === paperNorm(patch.name))
        )
          return toast('同名の教材があります');
        if (
          patch.officialUrl !== r.officialUrl ||
          patch.issuer !== r.issuer ||
          patch.edition !== r.edition
        )
          patch.verification = '未確認';
        workUpdate(r.id, patch);
      }),
      answerAction('この教材を非表示', () => {
        if (confirm('この教材を非表示にしますか？履歴は保全します。')) {
          workSelected = '';
          workUpdate(r.id, { deleted: true });
        }
      }),
    );
    root.append(admin);
    root.append(edit);
    root.append(
      answerAction('作成演習の実施を記録', () => workUpdate(r.id, {}, 'createDone')),
      answerAction('審査演習の実施を記録', () => workUpdate(r.id, {}, 'reviewDone')),
    );
    let related = rows.filter(
      ([id, v]) => id !== r.id && (r.related || []).some((x) => x === id || x === v.name),
    );
    if (related.length) {
      root.append(el('h4', '関連書類'));
      for (let [id, v] of related) root.append(answerAction(v.name, () => workChoose(id)));
    }
    let terms = [r.name, ...(r.keywords || [])].filter((x) => x.length >= 3);
    let keys = Object.keys(state.answers || {})
      .filter((k) =>
        terms.some((t) => [genreFor(k)?.label, genreFor(k)?.topic].join(' ').includes(t)),
      )
      .slice(0, 12);
    if (keys.length) {
      root.append(el('h4', '関連する登録済み過去問'));
      for (let k of keys)
        root.append(answerAction(activityDateLabel(k), () => sp40Move({ mode: 'qual', id: k })));
    }
  }
  workProgress();
  ojt408Render();
}
for (let id of ['workCat', 'workDept', 'workFilter', 'workKind408'])
  $(id).onchange = () => {
    workLimit = 30;
    workRender();
  };
$('workSearch').oninput = () => {
  workLimit = 30;
  workRender();
};
$('workMore').onclick = () => {
  workLimit += 30;
  workRender();
};
$('workExplore').onclick = workExplore;
$('workCopy').onclick = () => copyGenreText($('workPrompt').value);
if ($('workOpen'))
  $('workOpen').onclick = () => {
    if ($('workPrompt').value) {
      copyGenreText($('workPrompt').value);
      window.open('https://chatgpt.com/', '_blank', 'noopener');
    } else toast('先に実務教材を選び、プロンプトを生成してください');
  };
for (let [id, yes] of [
  ['workRandom', false],
  ['workReview', true],
])
  $(id).onclick = () => {
    let a = workRows().filter(([, r]) => !!Object.keys(r.explanations || {}).length === yes);
    if (a.length) workChoose(a[Math.floor(Math.random() * a.length)][0]);
    else toast('該当教材がありません');
  };
workOption('workProject', PRACTICE_PROJECTS, false);
workOption('workTrouble', PRACTICE_TROUBLES, false);
$('workProjectGo').onclick = () =>
  ojt408LegacyExercise('project', PRACTICE_PROJECTS.indexOf($('workProject').value));
$('workTroubleGo').onclick = () =>
  ojt408LegacyExercise('trouble', PRACTICE_TROUBLES.indexOf($('workTrouble').value));
const flow40 = [
  '電気設備台帳',
  '設備劣化診断報告書',
  '設備更新計画書',
  '概算工事費算出書',
  '予算要求書',
  '単線結線図',
  '変圧器容量計算書',
  '短絡電流計算書',
  '電気設備特記仕様書',
  'メーカー見積書',
  '工事費内訳書',
  '工事請負契約書',
  '総合施工計画書',
  '材料承諾書',
  '機器製作図',
  '試験検査計画書',
  '完成検査調書',
  '完成図・竣工図',
  '設備管理台帳',
];
let flow = $('workFlow');
flow.className = 'g40flow';
flow.append(el('h3', '受変電設備更新の参考フロー'));
for (let name of flow40) {
  let r = PRACTICE_SEEDS.find((x) => x.name === name);
  if (r) flow.append(answerAction(name, () => workChoose(r.id)));
}
function sp40ActivitySeries(events, days, cumulative, kinds) {
  const counts = new Map(kinds.map((kind) => [kind, { byDay: new Map(), prior: 0 }]));
  for (const event of events) {
    const series = counts.get(event.kind);
    if (!series) continue;
    const date = event.date;
    if (cumulative && date < days[0]) series.prior++;
    series.byDay.set(date, (series.byDay.get(date) || 0) + 1);
  }
  return new Map(
    [...counts].map(([kind, { byDay, prior }]) => {
      let total = prior;
      const nums = days.map((day) => {
        const count = byDay.get(day) || 0;
        return cumulative ? (total += count) : count;
      });
      return [kind, nums];
    }),
  );
}
function workProgress() {
  let rows = workRows(),
    events = Object.values(workData().events),
    root = $('workMetrics'),
    date = $('workDay');
  date.value ||= todayJST();
  root.replaceChildren();
  for (let [label, n] of [
    ['教材候補', rows.length],
    ['登録・編集済み', Object.keys(workData().items).length],
    [
      '公式確認済み（登録情報）',
      rows.filter(([, r]) =>
        ['公式確認済み（登録情報）', '公式掲載ページ確認済み'].includes(r.verification),
      ).length,
    ],
    ['詳細解説あり', rows.filter(([, r]) => Object.keys(r.explanations || {}).length).length],
    ['学習完了', rows.filter(([, r]) => r.completed).length],
    ['自力作成レベル4以上', rows.filter(([, r]) => r.createLevel >= 4).length],
    ['自力審査レベル4以上', rows.filter(([, r]) => r.reviewLevel >= 4).length],
  ])
    sp40Metric(root, label, n);
  let days = sp40Days(Number($('workPeriod').value)),
    defs = [
      ['書類登録', 'register'],
      ['解説登録', 'explain'],
      ['閲覧', 'view'],
      ['作成演習実施', 'createDone'],
      ['審査演習実施', 'reviewDone'],
    ];
  let cum = $('workCumulative').value === 'cumulative';
  const workSeries = sp40ActivitySeries(
    events,
    days,
    cum,
    defs.map(([, kind]) => kind),
  );
  sp40Draw(
    $('workChart'),
    days,
    defs.map(([label, kind], i) => ({
      label,
      color: sp40Colors[i],
      nums: workSeries.get(kind),
    })),
    (d) => {
      date.value = d;
      workProgress();
    },
  );
  let heatYear = $('workHeatYear'),
    yr = heatYear.value || todayJST().slice(0, 4),
    ys = [...new Set([todayJST().slice(0, 4), ...events.map((e) => e.date.slice(0, 4))])]
      .sort()
      .reverse();
  heatYear.replaceChildren(...ys.map((v) => new Option(v + '年', v)));
  heatYear.value = ys.includes(yr) ? yr : ys[0];
  let hm = new Map();
  for (let e of events) {
    if (!hm.has(e.date)) hm.set(e.date, new Set());
    hm.get(e.date).add(e.id);
  }
  sp40Heat($('workHeat'), heatYear.value, hm, (d) => {
    date.value = d;
    workProgress();
  });
  let detail = $('workHistory');
  detail.replaceChildren(el('h3', date.value + ' の活動'));
  let labels = {
    register: '登録',
    explain: '解説登録',
    view: '閲覧',
    learn: '学習完了',
    unlearn: '完了解除',
    explanationRemove: '解説リンク削除',
    createExercise: '作成演習プロンプト生成',
    reviewExercise: '審査演習プロンプト生成',
    assessment: '自己評価',
    createDone: '作成演習実施',
    reviewDone: '審査演習実施',
  };
  let map = new Map(rows),
    dayEvents = events
      .filter((e) => e.date === date.value)
      .sort((a, b) => b.time.localeCompare(a.time));
  if (!dayEvents.length) detail.append(el('p', 'この日の実務学習記録はありません。', 'muted'));
  for (let e of dayEvents.slice(0, 100))
    detail.append(
      el(
        'p',
        (labels[e.kind] || e.kind) + '｜' + (map.get(e.id)?.name || '削除済み教材'),
        'g40historyline',
      ),
    );
  let stats = $('workStats');
  stats.replaceChildren();
  function addWorkTable(kind, title, groups, match) {
    let heading = el('h3', title);
    let panel = el('div', '', 'sp43registered');
    panel.hidden = true;
    let active = null;
    function close() {
      panel.hidden = true;
      active?.setAttribute('aria-expanded', 'false');
      active = null;
    }
    function open(button, label, items) {
      if (active === button && !panel.hidden) {
        close();
        return;
      }
      close();
      active = button;
      button.setAttribute('aria-expanded', 'true');
      panel.hidden = false;
      panel.replaceChildren();
      let head = el('div', '', 'sp43head');
      head.append(
        el('h3', label + '｜解説あり ' + items.length + '件'),
        answerAction('閉じる', close, 'small'),
      );
      panel.append(head);
      let grid = el('div', '', 'sp43grid');
      for (let [id, r] of items) {
        let card = el('article', '', 'sp43item'),
          links = Object.values(r.explanations || {}).filter((e) => e && chatAnswerUrl(e.url));
        function makeLink(e, label, cls) {
          let l = paperLink(label, e.url);
          l.href = answerLaunchUrl(e.url);
          l.className = cls;
          l.addEventListener('click', () => {
            ojt408RecordView(id, e);
            window.portalDB?.flush?.().catch(() => {});
            try {
              sessionStorage.setItem('sp40.workSelected', id);
            } catch (_) {}
          });
          return l;
        }
        let primary = makeLink(links[0], '', 'sp43link'),
          top = el('div', '', 'sp43cardtop');
        top.append(el('strong', links.length + '件'), el('span', '↗', 'sp43arrow'));
        primary.append(
          top,
          el('div', r.name, 'sp43genre'),
          el(
            'div',
            [r.category, r.subcategory, (r.departments || []).join('／')]
              .filter(Boolean)
              .join(' ｜ '),
            'sp43topic',
          ),
          el('div', 'ChatGPT解説を開く', 'sp43meta'),
        );
        card.append(primary);
        if (links.length > 1) {
          let d = document.createElement('details');
          d.className = 'sp43more';
          d.append(el('summary', '他の解説 ' + (links.length - 1) + '件'));
          links
            .slice(1)
            .forEach((e, i) =>
              d.append(makeLink(e, e.title || '解説 ' + (i + 2), 'sp43otherlink')),
            );
          card.append(d);
        }
        let btn = answerAction('教材詳細へ', () => workChoose(id), 'small sp46detail');
        card.append(btn);
        grid.append(card);
      }
      panel.append(grid);
      panel.scrollIntoView({ block: 'nearest' });
    }
    let table = sp40Table(
      [kind, '候補', '解説あり', '学習完了'],
      groups.map((c) => {
        let a = rows.filter(([, r]) => match(r, c)),
          items = a.filter(([, r]) =>
            Object.values(r.explanations || {}).some((e) => e && chatAnswerUrl(e.url)),
          );
        let n = items.length;
        let button = n ? answerAction(String(n), () => open(button, c, items), 'sp43count') : '0';
        if (n) {
          button.setAttribute('aria-expanded', 'false');
          button.setAttribute('aria-label', c + ' の解説あり ' + n + '件を表示');
        }
        return [c, a.length, button, a.filter(([, r]) => r.completed).length];
      }),
    );
    stats.append(heading, table, panel);
  }
  addWorkTable(
    '分野',
    '実務分野別進捗',
    [...new Set(rows.map(([, r]) => r.category))],
    (r, c) => r.category === c,
  );
  addWorkTable(
    '配属',
    '配属分野別進捗',
    [...new Set(rows.flatMap(([, r]) => r.departments || []))],
    (r, c) => r.departments?.includes(c),
  );
}

function workProjectSteps() {
  let name = $('workProject').value,
    root = $('workProjectSteps'),
    p = workData().projects[name] || {},
    rows = workRows();
  let core = [
    '施設現況調査書',
    '設備更新計画書',
    '概算工事費算出書',
    '電気設備特記仕様書',
    '工事費内訳書',
    '工事請負契約書',
    '総合施工計画書',
    '試験検査計画書',
    '完成検査調書',
    '完成図・竣工図',
    '設備管理台帳',
  ];
  let special = /照明/.test(name)
    ? ['照度計算書', '電灯設備平面図', '照度測定記録']
    : /受変電/.test(name)
      ? ['単線結線図', '変圧器容量計算書', '短絡電流計算書', '保護協調検討書']
      : /発電/.test(name)
        ? ['非常用発電機容量計算書', '発電設備単線結線図', '非常用発電機試験成績書']
        : /ポンプ|インバータ/.test(name)
          ? ['ポンプ設備仕様書', 'インバータ試運転記録', 'PLC入出力チェックシート']
          : /監視|DCS/.test(name)
            ? ['中央監視設備図', 'DCSシステム構成図', 'インターロック試験記録']
            : /火災/.test(name)
              ? ['自動火災報知設備図', '消防用設備等試験結果報告書']
              : /太陽光/.test(name)
                ? ['太陽光発電容量計算書', '蓄電池容量計算書']
                : ['保守点検業務仕様書', '日常点検表', '保守点検業務報告書'];
  let names = [...core.slice(0, 4), ...special, ...core.slice(4)],
    items = names.map((n) => rows.find(([, r]) => r.name === n)).filter(Boolean);
  let d = document.createElement('details');
  d.className = 'details';
  d.open = true;
  d.append(
    el(
      'summary',
      `参考工程チェックリスト：${items.filter(([id]) => p[id]).length} / ${items.length}件`,
    ),
    el(
      'p',
      '架空工事の学習用。実際の必要書類は発注図書・工事条件によって異なります。完了は自己記録。',
      'muted',
    ),
  );
  for (let [id, r] of items) {
    let l = el('div', '', 'g40projectrow'),
      c = document.createElement('input');
    c.type = 'checkbox';
    c.checked = !!p[id];
    c.setAttribute('aria-label', r.name + 'の学習完了');
    c.onchange = () => {
      let x = workData();
      x.projects[name] = { ...sp40Map(x.projects[name]), [id]: c.checked };
      persist();
      workProjectSteps();
    };
    l.append(
      c,
      answerAction(r.name, () => workChoose(id), 'g40textbutton'),
    );
    d.append(l);
  }
  root.replaceChildren(d);
}
$('workProject').onchange = workProjectSteps;

$('workDay').onchange =
  $('workPeriod').onchange =
  $('workCumulative').onchange =
  $('workHeatYear').onchange =
    workProgress;
const sp40Colors = ['#8b69c4', '#299a6d', '#378bc9', '#d18c43', '#b05a7a', '#798b43', '#7286b8'];
const sp40Days = (n) =>
  Array.from({ length: n || 14 }, (_, i) => sp32Shift(todayJST(), i - (n || 14) + 1));
function sp40Metric(root, label, n) {
  let b = el('div', '', 'g40metric');
  b.append(el('small', label), el('strong', String(n)));
  root.append(b);
  return b;
}
function sp40Table(headers, rows) {
  let wrap = el('div', '', 'g40tablewrap'),
    table = el('table', '', 'g40table'),
    thead = el('thead', ''),
    tr = el('tr', '');
  for (let h of headers) tr.append(el('th', h));
  thead.append(tr);
  table.append(thead);
  let body = el('tbody', '');
  for (let row of rows) {
    let tr = el('tr', '');
    for (let cell of row) {
      let td = el('td', '');
      if (cell instanceof Node) td.append(cell);
      else td.textContent = String(cell ?? '—');
      tr.append(td);
    }
    body.append(tr);
  }
  table.append(body);
  wrap.append(table);
  return wrap;
}
const chartHidden40 = new Map();
// 4.0.1: all daily charts share one responsive renderer. No persistence changes.
const sp41Charts = new Map();
let sp41ResizeTimer;
const sp41Observer =
  typeof ResizeObserver === 'function'
    ? new ResizeObserver((entries) => {
        let changed = entries.some((e) => {
          let c = sp41Charts.get(e.target);
          return c && Math.abs(e.contentRect.width - c.width) > 2 && e.contentRect.width > 0;
        });
        if (changed) {
          clearTimeout(sp41ResizeTimer);
          sp41ResizeTimer = setTimeout(() => {
            for (let [root, c] of sp41Charts)
              if (root.clientWidth && Math.abs(root.clientWidth - c.width) > 4)
                sp40Draw(root, c.days, c.series, c.onDay);
          }, 100);
        }
      })
    : null;
function sp40Draw(root, days, series, onDay) {
  if (root.id === 'activityChart') {
    const recorded = days.map((_, i) => i).filter((i) => series.some((v) => v.nums[i] > 0));
    days = recorded.map((i) => days[i]);
    series = series
      .map((v) => ({ ...v, nums: recorded.map((i) => v.nums[i]) }))
      .filter((v) => v.nums.some((n) => n > 0));
  }
  let width = root.clientWidth || 900;
  sp41Charts.set(root, { days, series, onDay, width });
  sp41Observer?.observe(root);
  root.classList.add('sp41chart');
  let hidden = chartHidden40.get(root.id) || new Set();
  chartHidden40.set(root.id, hidden);
  root.replaceChildren();
  if (root.id === 'activityChart' && !days.length) {
    const empty = el('p', 'データなし', 'muted');
    empty.style.padding = '12px 0';
    root.append(empty);
    return;
  }
  let legend = el('div', '', 'g40legend');
  root.append(legend);
  for (let v of series) {
    let l = el('label', ''),
      check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = !hidden.has(v.label);
    check.onchange = () => {
      check.checked ? hidden.delete(v.label) : hidden.add(v.label);
      sp40Draw(root, days, series, onDay);
    };
    let mark = el('span', '', 'g40swatch');
    mark.style.background = v.color;
    l.append(check, mark, el('span', v.label));
    legend.append(l);
  }
  let active = series.filter((v) => !hidden.has(v.label)),
    max = 1;
  if (root.id === 'activityChart' && !active.length) {
    root.append(el('p', '表示する系列を選択してください', 'muted'));
    return;
  }
  for (let v of active) for (let n of v.nums) max = Math.max(max, n);
  let rough = max / 4,
    pow = 10 ** Math.floor(Math.log10(Math.max(rough, 1))),
    step = Math.max(1, [1, 2, 5, 10].map((n) => n * pow).find((n) => n >= rough) || 10 * pow),
    w = Math.max(230, width - 8),
    h = w < 480 ? 242 : Math.min(330, Math.max(255, w * 0.28)),
    left = Math.max(40, String(step * 4).length * 7 + 18),
    right = 22,
    top = 24,
    bottom = h - 35,
    ns = 'http://www.w3.org/2000/svg',
    svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '横軸 日付、縦軸 件数');
  let scroll = el('div', '', 'g40chartscroll');
  scroll.append(svg);
  root.append(scroll);
  let x = (i) =>
      root.id === 'activityChart' && days.length === 1
        ? (left + w - right) / 2
        : left + (i * (w - left - right)) / Math.max(1, days.length - 1),
    y = (v) => bottom - (v * (bottom - top)) / (step * 4);
  function add(tag, a, t) {
    let e = document.createElementNS(ns, tag);
    for (let [k, v] of Object.entries(a)) e.setAttribute(k, v);
    if (t != null) e.textContent = t;
    svg.append(e);
    return e;
  }
  let ink = 'var(--mut)';
  add('text', { x: 8, y: 14, fill: ink, 'font-size': 11 }, '件数');
  for (let i = 0; i <= 4; i++) {
    let v = i * step;
    add('line', {
      x1: left,
      x2: w - right,
      y1: y(v),
      y2: y(v),
      stroke: 'var(--line)',
      'stroke-width': i ? 1 : 1.3,
    });
    add('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end', fill: ink, 'font-size': 11 }, v);
  }
  let slots = Math.max(2, Math.floor((w - left - right) / 66) + 1),
    ticks = new Set(
      Array.from({ length: Math.min(slots, days.length) }, (_, i) =>
        Math.round((i * (days.length - 1)) / Math.max(1, Math.min(slots, days.length) - 1)),
      ),
    );
  for (let i of ticks) {
    let d = days[i];
    if (!d) continue;
    add(
      'text',
      { x: x(i), y: bottom + 20, 'text-anchor': 'middle', fill: ink, 'font-size': 11 },
      d.slice(5).replace('-', '/'),
    );
  }
  let selected =
    root.id === 'paperActivityChart'
      ? $('paperDay')?.value
      : root.id === 'workChart'
        ? $('workDay')?.value
        : $('activityDate')?.value;
  let si = days.indexOf(selected);
  if (si >= 0)
    add('line', {
      x1: x(si),
      x2: x(si),
      y1: top,
      y2: bottom,
      stroke: 'var(--accent)',
      'stroke-opacity': '.5',
      'stroke-dasharray': '4 4',
    });
  const comparable =
    root.id === 'activityChart' ||
    root.id === 'workChart' ||
    (root.id === 'paperActivityChart' && $('paperActivityScope')?.value !== 'combined');
  if (comparable && active.length > 1) {
    globalThis.nexusChartLayers?.(
      add,
      active.map((v) => ({
        color: v.color,
        points: v.nums.map((n, i) => ({ x: x(i), y: y(n), step: i })),
      })),
      { fill: true },
    );
  }
  for (let v of active) {
    let color = v.color;
    add('polyline', {
      points: v.nums.map((n, i) => x(i) + ',' + y(n)).join(' '),
      stroke: color,
      'stroke-width': 2.25,
      fill: 'none',
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
      'stroke-dasharray': v.nums.every((n) => n === 0) ? '3 4' : 'none',
      'stroke-opacity': v.nums.every((n) => n === 0) ? '.5' : '1',
    });
    v.nums.forEach((n, i) => {
      if (days.length > 45 && i !== si) return;
      if (n === 0 && (root.id === 'activityChart' || (active.length > 1 && i !== si))) return;
      let c = add('circle', {
        cx: x(i),
        cy: y(n),
        r: i === si ? 4 : 2.8,
        fill: color,
        class: 'nexus-chart-marker',
      });
      let t = document.createElementNS(ns, 'title');
      t.textContent = days[i] + ' ' + v.label + ' ' + n;
      c.append(t);
    });
  }
  if (!active.length)
    add(
      'text',
      { x: w / 2, y: (top + bottom) / 2, 'text-anchor': 'middle', fill: ink, 'font-size': 12 },
      series.length ? '表示する系列を選択してください' : 'この期間の記録はありません',
    );
  else if (active.every((v) => v.nums.every((n) => !n)))
    add(
      'text',
      { x: w / 2, y: (top + bottom) / 2, 'text-anchor': 'middle', fill: ink, 'font-size': 12 },
      'この期間の記録はありません',
    );
  let foot = el('div', '', 'sp41chartfoot'),
    info = el(
      'small',
      si < 0
        ? '日付を選ぶと内訳を確認できます。'
        : [
            days[si],
            active
              .filter((v) => root.id !== 'activityChart' || v.nums[si] !== 0)
              .map((v) => v.label + ' ' + (v.nums[si] || 0))
              .join(' / '),
          ]
            .filter(Boolean)
            .join('｜'),
    ),
    picker = document.createElement('select');
  picker.setAttribute('aria-label', 'グラフの日付');
  picker.append(
    new Option('日別明細を選択', ''),
    ...days
      .slice()
      .reverse()
      .map((d) => new Option(d, d)),
  );
  if (si >= 0) picker.value = selected;
  picker.onchange = () => picker.value && onDay(picker.value);
  foot.append(info, picker);
  root.append(foot);
  const dayAt = (event) => {
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return -1;
    if (root.id === 'activityChart' && days.length === 1) return 0;
    const px = ((event.clientX - rect.left) * w) / rect.width;
    return Math.round(((px - left) / (w - left - right)) * Math.max(1, days.length - 1));
  };
  svg.addEventListener('click', (event) => {
    const i = dayAt(event);
    if (i >= 0 && i < days.length) onDay(days[i]);
  });
  if (root.id === 'activityChart' && active.length) {
    const tooltip = el('div', '', 'activity-chart-tooltip');
    tooltip.hidden = true;
    tooltip.setAttribute('aria-hidden', 'true');
    scroll.append(tooltip);
    const cursor = add('line', {
      y1: top,
      y2: bottom,
      stroke: 'var(--accent)',
      'stroke-dasharray': '4 3',
      'pointer-events': 'none',
      visibility: 'hidden',
    });
    const hideTooltip = () => {
      tooltip.hidden = true;
      cursor.setAttribute('visibility', 'hidden');
    };
    svg.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const i = dayAt(event);
      const rect = svg.getBoundingClientRect();
      const py = ((event.clientY - rect.top) * h) / rect.height;
      if (i < 0 || i >= days.length || py < top || py > bottom) {
        hideTooltip();
        return;
      }
      const nonzero = active.filter((v) => v.nums[i] !== 0);
      if (!nonzero.length) {
        hideTooltip();
        return;
      }
      cursor.setAttribute('x1', x(i));
      cursor.setAttribute('x2', x(i));
      cursor.setAttribute('visibility', 'visible');
      tooltip.replaceChildren(el('strong', days[i]));
      for (const v of nonzero) {
        const item = el('div', '', 'activity-chart-tooltip-row');
        const mark = el('span', '', 'g40swatch');
        mark.style.background = v.color;
        item.append(mark, el('span', v.label), el('b', String(v.nums[i])));
        tooltip.append(item);
      }
      tooltip.hidden = false;
      const frame = scroll.getBoundingClientRect();
      const point = rect.left - frame.left + (x(i) / w) * rect.width;
      const offset =
        point + tooltip.offsetWidth + 12 <= frame.width
          ? point + 10
          : point - tooltip.offsetWidth - 10;
      tooltip.style.left =
        Math.max(4, Math.min(offset, frame.width - tooltip.offsetWidth - 4)) + 'px';
    });
    svg.addEventListener('pointerleave', hideTooltip);
    svg.addEventListener('pointercancel', hideTooltip);
  }
}
let paperHistoryLimit40 = 10,
  paperSort40 = 'count';
function sp40Heat(root, year, map, cb) {
  root.replaceChildren();
  let first = year + '-01-01',
    end = year + '-12-31',
    today = todayJST(),
    start = sp32Shift(first, -((new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7)),
    total = sp32Diff(end, start) + 1,
    weeks = Math.ceil(total / 7),
    panel = el('div', '', 'sp41heatbox'),
    info = el('div', '', 'sp41heatinfo'),
    heading = el('strong', year + '年の活動'),
    desc = el('small', '日付を選択すると明細を表示');
  let active = 0,
    count = 0;
  for (let [d, ks] of map)
    if (d >= first && d <= end && ks.size) {
      active++;
      count += ks.size;
    }
  heading.textContent = year + '年 ｜ ' + active + '日・延べ' + count + '件';
  info.append(heading, desc);
  panel.append(info);
  let wrap = el('div', '', 'g40heatscroll'),
    inner = el('div', '', 'g40heatinner'),
    months = el('div', '', 'g40months'),
    body = el('div', '', 'g40heatbody'),
    labels = el('div', '', 'g40weekdays'),
    grid = el('div', '', 'g40heatgrid'),
    cols = `repeat(${weeks},minmax(0,1fr))`;
  months.style.gridTemplateColumns = cols;
  grid.style.gridTemplateColumns = cols;
  for (let m = 1; m <= 12; m++) {
    let col = Math.floor(sp32Diff(year + '-' + String(m).padStart(2, '0') + '-01', start) / 7) + 1,
      b = el('span', m + '月');
    b.style.gridColumn = col + ' / span ' + Math.min(3, weeks - col + 1);
    b.style.gridRow = '1';
    months.append(b);
  }
  for (let d of ['月', '火', '水', '木', '金', '土', '日']) labels.append(el('span', d));
  let selection =
    root.id === 'paperHeat'
      ? $('paperDay')?.value
      : root.id === 'workHeat'
        ? $('workDay')?.value
        : $('activityDate')?.value;
  for (let i = 0; i < weeks * 7; i++) {
    let d = sp32Shift(start, i);
    if (d < first || d > end) {
      grid.append(el('span', '', 'g40blank'));
      continue;
    }
    let n = map.get(d)?.size || 0,
      b = el('button', '');
    b.type = 'button';
    b.dataset.intensity = String(n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 10 ? 3 : 4);
    b.dataset.future = String(d > today);
    b.title = `${d}｜${n}件`;
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(d === selection && d <= today));
    b.disabled = d > today;
    b.onclick = () => cb(d, n);
    b.addEventListener('pointerenter', () => {
      desc.textContent = b.title;
    });
    b.addEventListener('focus', () => {
      desc.textContent = b.title;
    });
    b.addEventListener('pointerleave', () => {
      desc.textContent =
        selection && selection.startsWith(year)
          ? selection + '｜' + (map.get(selection)?.size || 0) + '件'
          : '日付を選択すると明細を表示';
    });
    grid.append(b);
  }
  if (selection && selection.startsWith(year))
    desc.textContent = selection + '｜' + (map.get(selection)?.size || 0) + '件';
  body.append(labels, grid);
  inner.append(months, body);
  wrap.append(inner);
  panel.append(wrap);
  let legend = el('div', '', 'g40heatlegend');
  legend.append(el('small', '活動件数'));
  for (let [i, t] of ['0', '1–2', '3–5', '6–10', '11+'].entries()) {
    let b = el('span', '', 'g40heatkey');
    b.dataset.intensity = String(i);
    legend.append(b, el('small', t));
  }
  legend.append(el('span', '', 'g40heatkey sp41futurekey'), el('small', '未来日'));
  panel.append(legend);
  root.append(panel);
}
function paperProgress40() {
  let rows = paperRows(),
    events = Object.values(paperData().events).filter((e) => e && sp32Date(e.date)),
    rmap = new Map(rows),
    today = todayJST(),
    date = $('paperDay');
  date.value ||= today;
  date.max = today;
  let root = $('paperMetrics');
  root.replaceChildren();
  let todayEvents = events.filter((e) => e.date === today),
    uniq = (kind, a = todayEvents) =>
      new Set(a.filter((e) => e.kind === kind).map((e) => e.id)).size;
  let primary = el('div', '', 'g40primarymetrics');
  for (let [l, n] of [
    ['登録論文', rows.length],
    ['詳細解説あり', rows.filter(([, r]) => Object.keys(r.explanations || {}).length).length],
    ['学習完了', rows.filter(([, r]) => r.level >= 3).length],
    ['登録キーワード', new Set(rows.flatMap(([, r]) => paperKeywords(r))).size],
  ])
    sp40Metric(primary, l, n);
  root.append(primary);
  let extra = document.createElement('details');
  extra.className = 'g40metricdetails';
  extra.append(
    el(
      'summary',
      `今日の活動：新規 ${uniq('register')}件・解説 ${uniq('explain')}件・閲覧 ${uniq('view')}件`,
    ),
  );
  let cells = el('div', '', 'g40secondarymetrics');
  for (let [l, n] of [
    ['新規論文', uniq('register')],
    ['詳細解説', uniq('explain')],
    ['閲覧', uniq('view')],
    ['新規キーワード', todayEvents.filter((e) => e.kind === 'keyword').length],
    ['学習完了', uniq('learn')],
    ['復習回数', todayEvents.filter((e) => e.kind === 'review').length],
    ...Object.keys(paperModes).map((k) => [
      k,
      todayEvents.filter((e) => e.kind === 'explore' && e.exploration === k).length,
    ]),
  ])
    sp40Metric(cells, l, n);
  extra.append(cells);
  root.append(extra);
  workOption('paperActivityField', [...new Set(rows.flatMap(([, r]) => r.fields || []))].sort());
  workOption('paperActivityExplore', [
    ...new Set(events.map((e) => e.exploration).filter(Boolean)),
  ]);
  let field = $('paperActivityField').value,
    kind = $('paperActivityKind').value,
    explore = $('paperActivityExplore').value,
    query = paperNorm($('paperActivitySearch').value);
  let selected = events.filter((e) => {
    let r = rmap.get(e.id) || paperData().items[e.id];
    return (
      (field === 'all' || r?.fields?.includes(field)) &&
      (kind === 'all' || e.kind === kind) &&
      (explore === 'all' || e.exploration === explore) &&
      (!query || paperNorm([r?.title, r?.titleJa].join(' ')).includes(query))
    );
  });
  let detail = $('paperDayDetail'),
    groups = new Map();
  for (let e of selected
    .filter((e) => e.date === date.value)
    .sort((a, b) => b.time.localeCompare(a.time))) {
    if (!groups.has(e.id)) groups.set(e.id, []);
    groups.get(e.id).push(e);
  }
  detail.replaceChildren(
    el('h3', date.value + ' の論文活動'),
    el('p', `${groups.size}論文｜${[...groups.values()].flat().length}記録`, 'muted'),
  );
  let kinds = {
    register: '候補登録',
    explain: '詳細解説登録',
    view: '解説閲覧',
    learn: '学習完了',
    review: '復習',
    keyword: '新規キーワード',
    explore: '探索登録',
  };
  for (let [id, es] of [...groups].slice(0, paperHistoryLimit40)) {
    let r = rmap.get(id) || paperData().items[id],
      card = el('article', '', 'g40historycard'),
      heading = el('div', '', 'g40historyhead'),
      txt = el('div', '');
    txt.append(
      el('strong', r?.titleJa || r?.title || '削除済み論文'),
      el('small', (r?.fields || []).slice(0, 3).join(' / ') || '分野未設定'),
    );
    heading.append(txt);
    if (rmap.has(id)) heading.append(answerAction('論文へ', () => sp40Move({ mode: 'paper', id })));
    card.append(heading);
    let tags = el('div', '', 'g40tags');
    for (let k of new Set(es.map((e) => e.kind).filter((k) => k !== 'keyword')))
      tags.append(el('span', `${kinds[k] || k} ${es.filter((e) => e.kind === k).length}件`));
    card.append(tags);
    let kws = [
      ...new Set(
        es
          .filter((e) => e.kind === 'keyword')
          .map((e) => e.keyword)
          .filter(Boolean),
      ),
    ];
    if (kws.length) {
      let d = document.createElement('details');
      d.append(el('summary', `新規キーワード ${kws.length}件`), el('p', kws.join(' ・ ')));
      card.append(d);
    }
    detail.append(card);
  }
  if (groups.size > paperHistoryLimit40)
    detail.append(
      answerAction('さらに10論文', () => {
        paperHistoryLimit40 += 10;
        paperProgress40();
      }),
      answerAction('全件表示', () => {
        paperHistoryLimit40 = groups.size;
        paperProgress40();
      }),
    );
  let combined = $('paperActivityScope').value === 'combined',
    qdays = combined ? activityByDay() : new Map(),
    days = sp40Days(Number($('paperActivityPeriod').value)),
    cum = $('paperCumulative').value === 'cumulative',
    defs = [
      ['論文候補登録', 'register'],
      ['論文詳細解説', 'explain'],
      ['論文解説閲覧', 'view'],
    ];
  let byKind = new Map();
  for (let e of selected) {
    let k = e.date + '|' + e.kind;
    if (!byKind.has(k)) byKind.set(k, new Set());
    byKind.get(k).add(e.id);
  }
  let series = defs.map(([label, k], i) => {
    let nums = days.map((d) => byKind.get(d + '|' + k)?.size || 0);
    if (cum) {
      let base = [...byKind]
        .filter(([key]) => key.slice(0, 10) < days[0] && key.endsWith('|' + k))
        .reduce((s, [, set]) => s + set.size, 0);
      nums = nums.map((n) => (base += n));
    }
    return { label, color: sp40Colors[i], nums };
  });
  if (combined) {
    for (let [i, k, label] of [
      [3, 'registered', '資格新規登録（問）'],
      [4, 'opened', '資格閲覧（問）'],
    ]) {
      let n = 0;
      if (cum) for (let [d, v] of qdays) if (d < days[0]) n += v[k].size;
      series.push({
        label,
        color: sp40Colors[i],
        nums: days.map((d) => {
          let a = qdays.get(d)?.[k]?.size || 0;
          return cum ? (n += a) : a;
        }),
      });
    }
    const workEvents = Object.values(workData().events);
    const workSeries = sp40ActivitySeries(workEvents, days, cum, ['register', 'view']);
    for (let [i, k, label] of [
      [5, 'register', '実務教材登録'],
      [6, 'view', '実務閲覧'],
    ]) {
      series.push({
        label,
        color: sp40Colors[i],
        nums: workSeries.get(k),
      });
    }
    let q = qdays.get(date.value);
    detail.append(
      el(
        'p',
        `同日の資格：新規 ${q?.registered.size || 0}問・閲覧 ${q?.opened.size || 0}問｜実務：${workEvents.filter((e) => e.date === date.value).length}活動`,
        'muted',
      ),
    );
  }
  if ($('paperSeries40').value === 'fields') {
    let fields = [...new Set(rows.flatMap(([, r]) => r.fields || []))]
      .map((f) => [
        f,
        selected.filter((e) => e.kind === 'register' && rmap.get(e.id)?.fields?.includes(f)),
      ])
      .filter(([, es]) => es.length)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 12);
    fields.forEach(([f, es], i) => {
      let n = cum ? new Set(es.filter((e) => e.date < days[0]).map((e) => e.id)).size : 0;
      series.push({
        label: f + '・登録',
        color: sp40Colors[i % sp40Colors.length],
        nums: days.map((d) => {
          let a = new Set(es.filter((e) => e.date === d).map((e) => e.id)).size;
          return cum ? (n += a) : a;
        }),
      });
    });
  }
  sp40Draw($('paperActivityChart'), days, series, (d) => {
    date.value = d;
    paperHistoryLimit40 = 10;
    paperProgress40();
  });
  let y = $('paperHeatYear'),
    yr = y.value || today.slice(0, 4),
    ys = [
      ...new Set([
        today.slice(0, 4),
        ...events.map((e) => e.date.slice(0, 4)),
        ...[...qdays.keys()].map((d) => d.slice(0, 4)),
      ]),
    ]
      .sort()
      .reverse();
  y.replaceChildren(...ys.map((v) => new Option(v + '年', v)));
  y.value = ys.includes(yr) ? yr : ys[0];
  let heatMode = $('heatMode40').value,
    map = new Map();
  if (heatMode === 'qual') map = sp32Annual();
  else {
    let es = heatMode === 'practice' ? Object.values(workData().events) : selected;
    for (let e of es) {
      if (!map.has(e.date)) map.set(e.date, new Set());
      map.get(e.date).add(e.id);
    }
  }
  let heatYears = [...new Set([today.slice(0, 4), ...[...map.keys()].map((d) => d.slice(0, 4))])]
    .sort()
    .reverse();
  y.replaceChildren(...heatYears.map((v) => new Option(v + '年', v)));
  y.value = heatYears.includes(yr) ? yr : heatYears[0];
  sp40Heat($('paperHeat'), y.value, map, (d, n) => {
    if (heatMode === 'qual') {
      setMode40('qual');
      $('activityDate').value = d;
      renderDailyActivity();
      $('dailyActivityHistoryPanel').scrollIntoView({ block: 'start' });
    } else if (heatMode === 'practice') {
      setMode40('practice');
      $('workDay').value = d;
      workProgress();
      $('workHistory').scrollIntoView({ block: 'start' });
    } else {
      date.value = d;
      paperHistoryLimit40 = 10;
      paperProgress40();
    }
  });
  let stats = $('paperFieldStats');
  stats.replaceChildren(el('h3', '学問分野別の登録・学習数'));
  let sort = document.createElement('select');
  sort.append(
    new Option('登録数順', 'count'),
    new Option('学習完了数順', 'learn'),
    new Option('最終学習日順', 'last'),
  );
  sort.value = paperSort40;
  sort.onchange = () => {
    paperSort40 = sort.value;
    paperProgress40();
  };
  stats.append(sort);
  let last = new Map();
  for (let e of events.filter((e) => ['view', 'learn', 'review'].includes(e.kind)))
    if (!last.has(e.id) || e.date > last.get(e.id)) last.set(e.id, e.date);
  let counts = Object.entries(paperFields())
    .map(([id, a]) => {
      let rs = rows.filter(([, r]) => r.fields?.includes(id));
      return {
        id,
        name: a.name,
        count: rs.length,
        ex: rs.filter(([, r]) => Object.keys(r.explanations || {}).length).length,
        learn: rs.filter(([, r]) => r.level >= 3).length,
        last:
          rs
            .map(([id]) => last.get(id) || '')
            .sort()
            .at(-1) || '',
      };
    })
    .filter((a) => a.count)
    .sort((a, b) =>
      paperSort40 === 'last' ? b.last.localeCompare(a.last) : b[paperSort40] - a[paperSort40],
    );
  function bar(a, b) {
    let root = el('div', '', 'g40rate'),
      n = b ? Math.round((a / b) * 100) : 0,
      t = el('span', n + '%'),
      track = el('div', '', 'g40track'),
      fill = el('i', '');
    fill.style.width = n + '%';
    track.append(fill);
    root.append(t, track);
    return root;
  }
  stats.append(
    sp40Table(
      ['分野', '登録', '解説', '完了', '解説率', '完了率', '最終学習'],
      counts.map((a) => [
        answerAction(
          a.name,
          () => {
            $('paperField').value = a.id;
            $('paperSearch').value = '';
            paperLimit = 40;
            paperRender();
            $('paperList').scrollIntoView({ block: 'start' });
          },
          'g40textbutton',
        ),
        a.count,
        a.ex,
        a.learn,
        bar(a.ex, a.count),
        bar(a.learn, a.count),
        a.last || '—',
      ]),
    ),
  );
}
paperRenderProgress = paperProgress40;
for (let id of [
  'paperActivityField',
  'paperActivityKind',
  'paperActivityExplore',
  'paperActivityScope',
  'paperActivityPeriod',
  'paperCumulative',
  'paperSeries40',
  'heatMode40',
  'paperDay',
  'paperHeatYear',
])
  $(id).onchange = () => {
    paperHistoryLimit40 = 10;
    paperProgress40();
  };
$('paperActivitySearch').oninput = () => {
  paperHistoryLimit40 = 10;
  paperProgress40();
};
$('paperActivityPeriod').append(new Option('年間', '365'));
for (let o of $('paperActivityScope').options)
  if (o.value === 'combined') o.textContent = '資格・論文・実務（系列別）';
function sp40SearchRows() {
  let a = [],
    qv = new Map(),
    pv = new Map(),
    wv = new Map();
  for (let e of Object.values(state.dailyActivity || {}))
    if (e.kind === 'open' && !e.cancelled && (!qv.has(e.key) || e.time > qv.get(e.key)))
      qv.set(e.key, e.time);
  for (let [events, map] of [
    [paperData().events, pv],
    [workData().events, wv],
  ])
    for (let e of Object.values(events))
      if (e.kind === 'view' && (!map.has(e.id) || e.time > map.get(e.id))) map.set(e.id, e.time);
  for (let k of new Set([
    ...Object.keys(state.answers || {}),
    ...Object.keys(state.records || {}),
  ])) {
    let entries = answerEntries(k),
      g = genreFor(k),
      v = questionViewStats(k),
      m = keyMeta(k),
      r = learn(k);
    if (!entries.length && !g) continue;
    a.push({
      mode: 'qual',
      id: k,
      label: activityDateLabel(k),
      text: [m.qualification, m.subject, g?.label, g?.topic].join(' '),
      registered:
        entries
          .map((e) => e.created || '')
          .sort()
          .at(-1) || '',
      viewed: qv.get(k) || '',
      has: !!entries.length,
      done: !!r.completed,
      views: v.total,
    });
  }
  for (let [id, r] of paperRows())
    a.push({
      mode: 'paper',
      id,
      label: r.titleJa || r.title,
      text: [r.title, r.titleJa, r.fields, r.keywords, r.genre, r.topic].join(' '),
      registered: r.created || '',
      viewed: pv.get(id) || '',
      has: !!Object.keys(r.explanations || {}).length,
      done: r.level >= 3,
    });
  for (let [id, r] of workRows().filter(([id]) => workData().items[id]))
    a.push({
      mode: 'practice',
      id,
      label: r.name,
      text: [r.name, r.category, r.keywords, r.departments, r.equipment].join(' '),
      registered: r.created || '',
      viewed: wv.get(id) || '',
      has: !!Object.keys(r.explanations || {}).length,
      done: !!r.completed,
    });
  for (let [id, r] of text417Rows())
    a.push({
      mode: 'text',
      id,
      label: text417Label(r),
      text: r.category + ' ' + r.section,
      registered: r.created || '',
      viewed: Object.values(text417Map(r.views)).sort().at(-1) || '',
      has: !!Object.keys(r.links || {}).length,
      done: !!r.completed,
      views: Object.keys(r.views || {}).length,
    });
  return a;
}
async function loadExpansionPortal() {
  if (!expansionLoading) {
    expansionLoading = import('./frontend/expansion/portal-expansion.mjs')
      .then(({ installExpansion }) => {
        expansionPortal = installExpansion({
          document,
          events: window,
          account: window.portalExpansionAccount,
          checkpoints: window.portalExpansionCheckpoint,
          portalDB: () => window.portalDB,
          storage: navigator.storage,
          getMode: () => mode40,
          navigate(mode, control) {
            if (
              mode !== mode40 &&
              window.portalHasDraft?.(control) &&
              !confirm('未保存の入力があります。画面を切り替えますか？')
            )
              return false;
            setMode40(mode);
            return true;
          },
          worldReady: () => window.nexusExpansionWorldReady?.(),
          worldData: () => window.nexusExpansionWorld?.(),
          openNote: paperOpenExpansionDraft,
          openSearch() {
            $('global40').open = true;
            $('search40').closest('details').open = true;
            $('search40').focus();
          },
          study: {
            todayJST,
            sp32ReviewRows,
            sp40SearchRows,
            sp40Move,
            learn,
            activityDateLabel,
            paperRows,
            paperKeywords,
            paperDue,
            workRows,
            text417Rows,
            text417Label,
            hasDraft: () => window.portalHasDraft?.(),
            confirm: (message) => window.confirm(message),
          },
        });
        return expansionPortal;
      })
      .catch((error) => {
        expansionLoading = null;
        throw error;
      });
  }
  return expansionLoading;
}
function attachExpansionEntry(container, id, label, feature) {
  if (!container) return;
  const section = el('section', '', 'card');
  section.style.minWidth = '0';
  section.style.overflowWrap = 'anywhere';
  const root = el('div');
  const notice = el('p', '', 'muted');
  notice.setAttribute('role', 'status');
  const button = el('button', label, 'small');
  button.type = 'button';
  button.id = id;
  button.onclick = async () => {
    if (!window.portalExpansionAccount?.owner()) {
      notice.textContent = 'アカウントと保存状態を確認してください。';
      return;
    }
    const scope = window.portalExpansionAccount.owner();
    const mode = mode40;
    button.disabled = true;
    try {
      const expansion = await loadExpansionPortal();
      if (mode !== mode40 || window.portalExpansionAccount.owner() !== scope) return;
      notice.textContent = (await expansion.open(feature, root, button))
        ? ''
        : '現在は利用できません。';
    } catch (_) {
      notice.textContent = 'EXPを読み込めませんでした。';
    } finally {
      button.disabled = false;
    }
  };
  section.append(button, notice, root);
  if (container.tagName === 'DETAILS') container.append(section);
  else container.prepend(section);
}
attachExpansionEntry($('practicePane'), 'exp-ojt-open', '実務判断訓練', 'EX04');
const researchExpansion = el('details', '', 'card');
researchExpansion.id = 'exp-research';
researchExpansion.append(el('summary', '研究・実務演習（EXP）'));
$('paperPane').prepend(researchExpansion);
attachExpansionEntry(researchExpansion, 'exp-summary-open', '今日の要約', 'EX10');
attachExpansionEntry(researchExpansion, 'exp-knowledge-open', '教材と関連知識', 'EX01');
attachExpansionEntry(researchExpansion, 'exp-recall-open', '横断復習候補', 'EX08');
attachExpansionEntry(researchExpansion, 'exp-monitor-open', '保存容量の診断', 'EX09');
attachExpansionEntry($('world527LogPane'), 'exp-EX02-open', '観測品質と変化', 'EX02');
attachExpansionEntry($('world527StatsPane'), 'exp-EX06-open', '異分野横断研究', 'EX06');
attachExpansionEntry($('diary418Pane'), 'exp-EX05-open', '過去の今日', 'EX05');

function sp40RenderResults() {
  let root = $('results40');
  if (!root.closest('details')?.open) return;
  let q = paperNorm($('search40').value),
    m = $('searchMode40').value,
    f = $('recent40').value,
    rows = sp40SearchRows().filter(
      (r) => (m === 'all' || r.mode === m) && (!q || paperNorm(r.label + ' ' + r.text).includes(q)),
    );
  if (f === 'view')
    rows = rows.filter((r) => r.viewed).sort((a, b) => b.viewed.localeCompare(a.viewed));
  else if (f === 'unread') rows = rows.filter((r) => r.has && !r.viewed && !r.views);
  else if (f === 'stale')
    rows = rows
      .filter((r) => r.has && r.viewed && Date.now() - Date.parse(r.viewed) > 30 * 86400000)
      .sort((a, b) => a.viewed.localeCompare(b.viewed));
  else if (f === 'progress') rows = rows.filter((r) => r.has && r.viewed && !r.done);
  else rows = rows.sort((a, b) => b.registered.localeCompare(a.registered));
  root.replaceChildren(el('p', rows.length + '件（登録済み情報のみ）', 'muted'));
  for (let r of rows.slice(0, searchLimit40)) {
    let b = el('button', '', 'g40result');
    b.append(
      el('strong', r.label),
      el(
        'small',
        { qual: '資格', paper: '論文', practice: '実務', text: 'テキスト' }[r.mode] +
          '｜' +
          (r.has ? '解説あり' : '解説なし'),
      ),
    );
    b.onclick = () => sp40Move(r);
    root.append(b);
  }
  $('more40').hidden = rows.length <= searchLimit40;
}
for (let id of ['search40', 'searchMode40', 'recent40'])
  $(id).addEventListener(id === 'search40' ? 'input' : 'change', () => {
    searchLimit40 = 30;
    sp40RenderResults();
  });
$('global40').querySelector('details').addEventListener('toggle', sp40RenderResults);
$('more40').onclick = () => {
  searchLimit40 += 30;
  sp40RenderResults();
};
$('resume40').onclick = () => {
  let t = last40;
  try {
    t = t || JSON.parse(sessionStorage.getItem('sp40.last') || 'null');
  } catch (_) {}
  if (t) sp40Move(t);
  else if (mode40 === 'qual')
    sp40Highlight($('questions').children[state.sel.q - 1] || $('answerPanel'));
  else toast('移動履歴がありません');
};

sp34Chart = function (days, span, chosen) {
  let root = $('activityChart');
  $('activityLegend').replaceChildren();
  $('activityChartDates').replaceChildren();
  let select = $('activityQual'),
    old = select.value;
  select.replaceChildren(
    new Option('現在の資格：' + qual().n, 'current'),
    new Option('すべて', 'all'),
    ...data.filter((a) => a.id !== 'gasC').map((a) => new Option(a.n, a.id)),
  );
  select.value = [...select.options].some((x) => x.value === old) ? old : 'current';
  let kinds = ['registered', 'opened'],
    index = new Map(),
    ids = new Set(),
    cum = $('activityCumulative').value === 'cumulative';
  for (let [d, v] of days) {
    for (let kind of kinds) {
      let counts = new Map();
      for (let k of v[kind].keys()) {
        let id = k.split('|')[0];
        counts.set(id, (counts.get(id) || 0) + 1);
        if (span.includes(d) || (cum && d < span[0])) ids.add(id);
      }
      index.set(d + '|' + kind, { all: v[kind].size, counts });
    }
  }
  let mode = $('activitySeries').value,
    defs = [
      { label: '全資格・新規登録（問）', id: null, kind: 'registered', color: sp40Colors[1] },
      { label: '全資格・閲覧（問）', id: null, kind: 'opened', color: sp40Colors[2] },
    ];
  let colors = [
    '#8366c9',
    '#b65b43',
    '#267c95',
    '#b28631',
    '#c35c93',
    '#58864c',
    '#785d47',
    '#566dc4',
    '#9a5774',
    '#008b82',
    '#a86a24',
    '#7e83a1',
  ];
  data
    .filter((a) => ids.has(a.id) && a.id !== 'gasC')
    .forEach((a, i) => {
      for (let kind of mode === 'both' ? kinds : [mode])
        defs.push({
          label: a.n + (kind === 'opened' ? '・閲覧' : '・登録'),
          id: a.id,
          kind,
          color: colors[i % colors.length],
        });
    });
  let val = (a, d) => {
    let x = index.get(d + '|' + a.kind);
    return a.id ? x?.counts.get(a.id) || 0 : x?.all || 0;
  };
  let series = defs.map((a) => {
    let n = 0;
    if (cum) for (let d of days.keys()) if (d < span[0]) n += val(a, d);
    return { ...a, nums: span.map((d) => (cum ? (n += val(a, d)) : val(a, d))) };
  });
  // Use actual daily activity, not the cumulative balance, to choose dates.
  const recorded = span
    .map((_, i) => i)
    .filter((i) => kinds.some((kind) => (index.get(span[i] + '|' + kind)?.all || 0) > 0));
  sp40Draw(
    root,
    recorded.map((i) => span[i]),
    series.map((v) => ({ ...v, nums: recorded.map((i) => v.nums[i]) })),
    (d) => {
      $('activityDate').value = d;
      renderDailyActivity();
    },
  );
};
$('activityCumulative').onchange = renderDailyActivity;
$('activitySeriesAll').onclick = () => {
  chartHidden40.get('activityChart')?.clear();
  renderDailyActivity();
};
$('activitySeriesNone').onclick = () => {
  let h = chartHidden40.get('activityChart') || new Set();
  for (let a of data) for (let k of ['・登録', '・閲覧']) h.add(a.n + k);
  chartHidden40.set('activityChart', h);
  renderDailyActivity();
};

function workRelatedFromQual() {
  let target = $('answerPanel');
  let box = $('workRelated40');
  if (!box) {
    box = el('div', '', 'details');
    box.id = 'workRelated40';
    target.append(box);
  }
  box.replaceChildren();
  let k = recordKey(),
    g = genreFor(k),
    terms = [g?.label, g?.topic].filter((x) => x && x.length >= 3);
  if (!terms.length) {
    box.hidden = true;
    return;
  }
  let hits = workRows()
    .filter(
      ([id, r]) =>
        workData().items[id] &&
        terms.some((t) =>
          [r.name, ...(r.keywords || [])].some(
            (v) => v && (v.includes(t) || (t.includes(v) && v.length >= 3)),
          ),
        ),
    )
    .slice(0, 10);
  box.hidden = !hits.length;
  if (hits.length) {
    box.append(el('h3', '関連する登録済み実務教材'));
    for (let [id, r] of hits)
      box.append(answerAction(r.name, () => sp40Move({ mode: 'practice', id, label: r.name })));
  }
}

sp32RenderHeat = function () {
  let days = sp32Annual(),
    sel = $('qualHeat40'),
    old = sel.value || 'all';
  sel.replaceChildren(
    new Option('すべて', 'all'),
    new Option('現在の資格', 'current'),
    ...data.filter((a) => a.id !== 'gasC').map((a) => new Option(a.n, a.id)),
  );
  sel.value = [...sel.options].some((o) => o.value === old) ? old : 'all';
  let id = sel.value === 'current' ? qual().id : sel.value;
  if (id !== 'all')
    days = new Map(
      [...days].map(([d, ks]) => [d, new Set([...ks].filter((k) => k.split('|')[0] === id))]),
    );
  let y = $('sp32HeatYear'),
    yr = y.value || todayJST().slice(0, 4),
    ys = [...new Set([todayJST().slice(0, 4), ...[...days.keys()].map((d) => d.slice(0, 4))])]
      .sort()
      .reverse();
  y.replaceChildren(...ys.map((v) => new Option(v + '年', v)));
  y.value = ys.includes(yr) ? yr : ys[0];
  let a = 0,
    n = 0;
  for (let [d, ks] of days)
    if (d.startsWith(y.value) && ks.size) {
      a++;
      n += ks.size;
    }
  let root = $('sp32HeatMetrics');
  root.replaceChildren();
  sp32Tile(root, '活動日数', a + '日');
  sp32Tile(root, '日別活動問題数の合計', n + '問');
  sp32Tile(root, '1活動日あたり', a ? (n / a).toFixed(1) + '問' : '未測定');
  sp40Heat($('sp32HeatGrid'), y.value, days, (d, n) => {
    $('sp32HeatDetail').textContent = d + '｜活動 ' + n + '問';
    $('activityDate').value = d;
    $('activityQual').value = sel.value;
    renderDailyActivity();
    $('dailyActivityHistoryPanel').scrollIntoView({ block: 'start' });
  });
};
$('qualHeat40').onchange = $('sp32HeatYear').onchange = sp32RenderHeat;

/* 4.0.9 – OJT training: additive item fields; no storage keys or account changes. */
const ojt408LevelLabels = [
  '初めて知った',
  '目的・概要を説明できる',
  '見本を参照して対応できる',
  '架空案件で自力対応できる',
  '不適合を発見し根拠を説明できる',
];
const ojt408TextFields = [
  'issuer',
  'edition',
  'creator',
  'recipient',
  'timing',
  'subcategory',
  'summary',
  'basis',
  'checkedDate',
  'kind',
  'access',
  'effectiveDate',
  'learningType',
  'scenario',
  'workflow',
  'importanceReason',
  'difficultyReason',
  'handover',
];
const ojt408ListFields = [
  'departments',
  'equipment',
  'keywords',
  'related',
  'standards',
  'qualifications',
  'checkpoints',
  'pitfalls',
];
const ojt408FieldLabels = {
  issuer: '発行機関',
  edition: '版・改定年度',
  creator: '作成者',
  recipient: '提出先',
  timing: '使用時期',
  subcategory: '小分類',
  summary: '概要',
  basis: '適用根拠',
  checkedDate: '確認日',
  kind: '教材種類',
  access: '公開状況',
  effectiveDate: '施行日',
  learningType: '学習種別',
  scenario: '業務場面',
  workflow: '業務工程',
  importanceReason: '重要度の理由',
  difficultyReason: '難易度の理由',
  handover: '次工程への引継ぎ（架空）',
  officialUrl: '公式資料URL',
  exampleUrl: '公式記入例URL',
  sourceUrl: '原典URL',
  importance: '重要度',
  difficulty: '難易度',
  verification: '資料の確認状態',
};
const ojt408Statuses = [
  '公式資料に基づく情報',
  '吹田市の公開資料',
  '他自治体の参考資料',
  '一般的な実務知識',
  '学習上の推定',
  '架空の演習設定',
  '未調査',
  '公開資料未発見',
  '該当なし',
];
function ojt408Unknown(v) {
  return (
    typeof v === 'string' &&
    /^(?:未確認|未調査|不明|未記入|未設定|確認できず|公開資料未発見|該当なし|[-—―])$/.test(v.trim())
  );
}
function ojt408Evidence(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  let status = ojt408Statuses.includes(v.status) ? v.status : '未調査',
    url =
      typeof v.url === 'string' && paperUrl(v.url) && v.url.startsWith('https:')
        ? paperUrl(v.url)
        : '',
    note = sp40Text(v.note, 500);
  if (['公式資料に基づく情報', '吹田市の公開資料', '他自治体の参考資料'].includes(status) && !url)
    status = '未調査';
  return { status, url, note };
}
function ojt408SourceList(v) {
  let a = [];
  if (!Array.isArray(v)) return a;
  for (let r of v.slice(0, 20)) {
    if (!r || typeof r !== 'object') continue;
    let evidence = ojt408Evidence(r);
    if (!evidence?.url) continue;
    a.push({
      ...evidence,
      title: sp40Text(r.title, 250),
      issuer: sp40Text(r.issuer, 150),
      edition: sp40Text(r.edition, 100),
      checkedDate: sp40Text(r.checkedDate, 30),
    });
  }
  return a;
}
function ojt408MergeInfo(next, old, r) {
  let fields = { ...sp40Map(old?.fieldEvidence) },
    pending = { ...sp40Map(old?.infoProposals) },
    now = new Date().toISOString();
  function merge(k, v) {
    let ev = ojt408Evidence(r.fieldEvidence?.[k]);
    if (v === undefined || v === null || v === '') {
      if (ev && !fields[k] && !next[k]) fields[k] = ev;
      return;
    }
    if (ojt408Unknown(v)) {
      if (ev && !fields[k] && (!next[k] || ojt408Unknown(next[k]))) fields[k] = ev;
      return;
    }
    let previous = next[k];
    if (
      previous !== undefined &&
      previous !== null &&
      previous !== '' &&
      !ojt408Unknown(previous) &&
      !sp40Eq(previous, v)
    ) {
      // preserve existing values; ask the user before adopting different information
      let proposal = {
        value: v,
        evidence: ev || { status: '未調査', url: '', note: '新しい登録情報（未独立検証）' },
      };
      if (
        !sp40Eq(pending[k] && { value: pending[k].value, evidence: pending[k].evidence }, proposal)
      )
        pending[k] = { ...proposal, received: now };
      return;
    }
    next[k] = v;
    if (ev && (!fields[k] || ['未調査', '公開資料未発見'].includes(fields[k].status)))
      fields[k] = ev;
  }
  for (let k of ojt408TextFields)
    merge(k, sp40Text(r[k], k === 'summary' || k === 'scenario' || k === 'handover' ? 1800 : 1000));
  for (let k of ojt408ListFields) {
    let incoming = sp40List(r[k]).filter((v) => !ojt408Unknown(v));
    if (old?.[k] !== undefined || incoming.length)
      next[k] = [...new Set([...(Array.isArray(old?.[k]) ? old[k] : []), ...incoming])];
    let ev = ojt408Evidence(r.fieldEvidence?.[k]);
    if (ev && !fields[k]) fields[k] = ev;
  }
  for (let k of ['officialUrl', 'exampleUrl', 'sourceUrl'])
    if (r[k] && !ojt408Unknown(r[k])) {
      let u = paperUrl(r[k]);
      if (!u || !u.startsWith('https:')) throw Error('公式資料URLが不正：' + k);
      merge(k, u);
    }
  for (let k of ['importance', 'difficulty'])
    if (Number.isInteger(r[k]) && r[k] >= 1 && r[k] <= 5) merge(k, r[k]);
  // A claimed verification remains explicitly a registration claim, not independent verification by the Portal.
  if (
    r.verification === '公式確認済み' &&
    r.officialUrl &&
    r.issuer &&
    r.checkedDate &&
    paperUrl(r.officialUrl) === next.officialUrl &&
    sp40Text(r.issuer, 1000) === next.issuer &&
    sp40Text(r.checkedDate, 1000) === next.checkedDate
  ) {
    let v = '公式確認済み（登録情報）';
    if (['未確認', '未調査', '公開資料未発見'].includes(next.verification)) next.verification = v;
    else if (next.verification !== v && next.verification !== '公式掲載ページ確認済み')
      merge('verification', v);
  } else if (
    ojt408Statuses.includes(r.verification) &&
    ['未確認', '未調査'].includes(next.verification)
  )
    next.verification = r.verification;
  let sources = ojt408SourceList(r.sources);
  if (sources.length) {
    let map = new Map(
      (Array.isArray(old?.sources) ? old.sources : [])
        .filter((x) => x && x.url)
        .map((x) => [x.url, x]),
    );
    for (let src of sources) if (!map.has(src.url)) map.set(src.url, src);
    next.sources = [...map.values()];
  }
  if (Object.keys(fields).length) next.fieldEvidence = fields;
  if (Object.keys(pending).length) next.infoProposals = pending;
}
function ojt408Links(r) {
  return Object.entries(r?.explanations || {}).filter(([, e]) => e && chatAnswerUrl(e.url));
}
function ojt408RecordView(id, e, explanationId) {
  let x = workData();
  let entry =
    explanationId ||
    Object.entries(new Map(workRows()).get(id)?.explanations || {}).find(
      ([, v]) => v.url === e?.url,
    )?.[0];
  x.events[sp40Id()] = {
    kind: 'view',
    id,
    time: new Date().toISOString(),
    date: todayJST(),
    ...(entry ? { explanationId: entry } : {}),
  };
  persist();
  window.portalDB?.flush?.().catch(() => {});
  try {
    sessionStorage.setItem('sp40.workSelected', id);
  } catch (_) {}
}
function ojt408Link(id, e, key, label) {
  let a = paperLink(label, e.url);
  a.href = answerLaunchUrl(e.url);
  a.addEventListener('click', (ev) => {
    if (!ev.defaultPrevented) ojt408RecordView(id, e, key);
  });
  a.addEventListener('auxclick', (ev) => {
    if (ev.button === 1 && !ev.defaultPrevented) ojt408RecordView(id, e, key);
  });
  return a;
}
function ojt408EvidenceText(ev) {
  if (!ev) return '';
  return (
    ev.status +
    (ev.url &&
    ['公式資料に基づく情報', '吹田市の公開資料', '他自治体の参考資料'].includes(ev.status)
      ? '（登録情報・独立検証なし）'
      : '')
  );
}
function ojt408Overview(root, r, data) {
  let block = el('div', '', 'ojt408overview');
  let c = ojt408Cases.find((c) => c.key === r.scenarioId);
  if (c) block.append(el('p', '架空の継続案件：' + c.name + ' ｜ ' + c.facility, 'ojt408eyebrow'));
  for (let [label, k] of [
    ['教材概要', 'summary'],
    ['実務で遭遇する場面', 'scenario'],
    ['業務工程', 'workflow'],
    ['作成者', 'creator'],
    ['提出先', 'recipient'],
    ['使用時期', 'timing'],
  ]) {
    if (!r[k] || ojt408Unknown(r[k])) continue;
    let part = el('div', '', 'ojt408infoblock');
    part.append(el('strong', label), el('p', r[k]));
    let ev = r.fieldEvidence?.[k];
    if (ev) {
      let meta = el('div', ojt408EvidenceText(ev), 'muted');
      if (ev.url) meta.append(document.createTextNode(' ｜ '), paperLink('根拠資料 ↗', ev.url));
      part.append(meta);
    } else part.append(el('small', '学習用の登録情報（原典未照合）', 'muted'));
    block.append(part);
  }
  if (!block.childElementCount)
    block.append(
      el(
        'p',
        'まだ概要は登録されていません。解説プロンプトから学習すると、確認できた情報を補完できます。',
        'muted',
      ),
    );
  let tags = el('div', '', 'g40tags');
  for (let [label, k] of [
    ['重要度', 'importance'],
    ['難易度', 'difficulty'],
  ])
    if (Number.isInteger(r[k]) && r[k] >= 1 && r[k] <= 5)
      tags.append(el('span', label + ' ' + '★'.repeat(r[k]) + '（学習上の評価）'));
  if (tags.childElementCount) block.append(tags);
  for (let k of ['importanceReason', 'difficultyReason'])
    if (r[k]) block.append(el('small', ojt408FieldLabels[k] + '：' + r[k], 'muted'));
  root.append(block);
}
function ojt408ExplanationCards(r, data) {
  let box = el('section', '', 'ojt408explanations'),
    links = ojt408Links(r),
    head = el('div', '', 'g40historyhead');
  head.append(el('h3', '登録済みChatGPT解説（' + links.length + '件）'));
  box.append(head);
  if (!links.length) {
    box.append(
      el(
        'p',
        '未登録。下の解説・演習プロンプトで学習し、上部の「教材登録・検索」から追加してください。',
        'muted',
      ),
    );
    return box;
  }
  let grid = el('div', '', 'sp43grid');
  let events = Object.values(data.events);
  for (let [id, e] of links) {
    let card = el('article', '', 'sp43item');
    let a = ojt408Link(r.id, e, id, '');
    a.className = 'sp43link';
    let seen = events.filter((x) => x.id === r.id && x.kind === 'view' && x.explanationId === id),
      last = seen
        .map((x) => x.date)
        .sort()
        .at(-1),
      created = (e.created || '').slice(0, 10);
    a.append(
      el('div', e.title || '詳細解説', 'sp43genre'),
      el(
        'small',
        '登録 ' + (created || '日付不明') + ' ｜ 閲覧 ' + seen.length + '回（新版の個別記録）',
        'sp43topic',
      ),
      el('small', '最終閲覧 ' + (last || '未記録'), 'sp43meta'),
      el('strong', 'ChatGPT解説を開く ↗', 'sp43arrow'),
    );
    card.append(a);
    let actions = el('div', '', 'ojt408cardactions');
    actions.append(
      answerAction('情報補完', () => ojt408Supplement(r, e), 'small'),
      answerAction(
        '名称変更',
        () => {
          let t = prompt('解説の名称', e.title || '詳細解説');
          if (t === null || !t.trim()) return;
          workUpdate(r.id, {
            explanations: { ...r.explanations, [id]: { ...e, title: t.trim().slice(0, 120) } },
          });
        },
        'small',
      ),
      answerAction(
        '削除',
        () => {
          if (!confirm('この解説リンクだけを削除しますか？教材・学習履歴・他の解説は保持します。'))
            return;
          let ex = { ...r.explanations };
          delete ex[id];
          workUpdate(r.id, { explanations: ex }, 'explanationRemove');
        },
        'small',
      ),
    );
    card.append(actions);
    grid.append(card);
  }
  box.append(grid);
  let count = events.filter((x) => x.id === r.id && x.kind === 'view' && !x.explanationId).length;
  if (count)
    box.append(
      el(
        'p',
        '旧版の個別リンクを特定できない閲覧：' + count + '回（教材全体の履歴に保持）',
        'muted',
      ),
    );
  return box;
}
function ojt408Judgment(root, r) {
  let box = el('div', '', 'ojt408judgment');
  for (let [label, k] of [
    ['発注者側の確認ポイント', 'checkpoints'],
    ['新人職員の注意事項', 'pitfalls'],
    ['関連設備', 'equipment'],
    ['関連資格', 'qualifications'],
  ])
    if (Array.isArray(r[k]) && r[k].length) {
      box.append(el('h4', label));
      if (k === 'checkpoints' || k === 'pitfalls') {
        let list = el('ul', '');
        for (let text of r[k]) list.append(el('li', text));
        box.append(list);
      } else {
        let tags = el('div', '', 'g40tags');
        for (let text of r[k]) tags.append(el('span', text));
        box.append(tags);
      }
    }
  if (r.handover) box.append(el('h4', '次工程への引継ぎ（登録情報）'), el('p', r.handover));
  if (box.childElementCount) root.append(box);
  let sources = Array.isArray(r.sources) ? r.sources : [];
  if (sources.length || Object.keys(r.fieldEvidence || {}).length) {
    let d = document.createElement('details');
    d.className = 'ojt408admin';
    d.append(el('summary', '調査出典・情報の確認状態（登録情報）'));
    for (let src of sources) {
      let a = el('div', '', 'ojt408source');
      a.append(
        paperLink(src.title || src.url, src.url),
        el(
          'small',
          [src.issuer, src.edition, src.checkedDate, ojt408EvidenceText(src)]
            .filter(Boolean)
            .join(' ｜ '),
          'muted',
        ),
      );
      d.append(a);
    }
    for (let [k, v] of Object.entries(r.fieldEvidence || {})) {
      let row = el('p', (ojt408FieldLabels[k] || k) + '：' + ojt408EvidenceText(v), 'muted');
      if (v.url) row.append(document.createTextNode(' '), paperLink('根拠 ↗', v.url));
      d.append(row);
    }
    root.append(d);
  }
  let proposals = Object.entries(r.infoProposals || {});
  if (proposals.length) {
    let d = document.createElement('details');
    d.className = 'ojt408admin';
    d.append(el('summary', '既存情報と異なる補完候補（' + proposals.length + '件・未反映）'));
    for (let [k, v] of proposals) {
      if (!Object.hasOwn(ojt408FieldLabels, k)) continue;
      let c = el('div', '', 'ojt408source');
      c.append(
        el('strong', ojt408FieldLabels[k]),
        el('p', '現在：' + String(r[k] ?? '未登録')),
        el('p', '候補：' + String(v.value)),
        el('small', ojt408EvidenceText(v.evidence), 'muted'),
      );
      if (v.evidence?.url) c.append(paperLink('根拠資料 ↗', v.evidence.url));
      let row = el('div', '', 'g40actions');
      row.append(
        answerAction(
          '候補を採用',
          () => {
            if (!confirm('現在の情報を新しい候補で更新しますか？原典との整合を確認してください。'))
              return;
            let q = { ...r.infoProposals };
            delete q[k];
            workUpdate(r.id, {
              [k]: v.value,
              infoProposals: q,
              fieldEvidence: { ...r.fieldEvidence, [k]: v.evidence },
            });
          },
          'small',
        ),
        answerAction(
          '現在の値を維持',
          () => {
            let q = { ...r.infoProposals };
            delete q[k];
            workUpdate(r.id, { infoProposals: q });
          },
          'small',
        ),
      );
      c.append(row);
      d.append(c);
    }
    root.append(d);
  }
}
function ojt408Kind(r) {
  if (r.scenarioId) return '業務疑似体験';
  if (r.learningType && !ojt408Unknown(r.learningType)) return r.learningType;
  if (/計算|設計計算/.test(r.category + ' ' + r.name) && !/図面|設計図書/.test(r.name))
    return '設計・計算';
  if (/積算|見積|工事費|数量拾い/.test(r.category + ' ' + r.name)) return '積算・工事費';
  if (/故障|事故|不具合/.test(r.category + ' ' + r.name)) return '故障対応';
  if (/法令|技術基準|基準/.test(r.kind || '')) return '法令・技術基準';
  if (/設備・機器|設備・実務テーマ|部品|計装/.test(r.kind || '')) return '設備・機器';
  return '書類';
}
function ojt408Skills(r) {
  let kind = ojt408Kind(r),
    a = [
      ['readingLevel', '書類・図面読解'],
      ['judgmentLevel', '実務判断'],
      ['reportLevel', '報告・説明'],
    ];
  if (kind === '設備・機器') a.unshift(['equipmentLevel', '設備・機器理解']);
  if (['設計・計算', '積算・工事費', '業務疑似体験'].includes(kind))
    a.unshift(['calculationLevel', '技術計算']);
  return a;
}
function ojt408Schema(r) {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    learningType: ojt408Kind(r),
    summary: '',
    scenario: '',
    workflow: '',
    issuer: '',
    edition: '',
    creator: '',
    recipient: '',
    timing: '',
    basis: '',
    officialUrl: '',
    exampleUrl: '',
    sourceUrl: '',
    checkedDate: '',
    verification: '未調査',
    importance: 0,
    difficulty: 0,
    importanceReason: '',
    difficultyReason: '',
    departments: [],
    equipment: [],
    keywords: [],
    related: [],
    standards: [],
    qualifications: [],
    checkpoints: [],
    pitfalls: [],
    handover: '',
    explanationTitle: '',
    fieldEvidence: {},
    sources: [],
    ...ojt409Schema(r),
  };
}
function ojt408Metadata(r) {
  return `${workSchema('explain', ojt408Schema(r))}\n上の空欄は例示。調査で裏付けられた内容だけを記入し、未知の項目は空欄・空配列・評価0のままにする。id/name/categoryを変更しない。公式情報に限らず一般知識や架空設定の区分も必ず fieldEvidence に記載（例："creator":{"status":"一般的な実務知識","url":"","note":"部署による"}）。許可状態は ${ojt408Statuses.join('／')}。公式・他自治体資料の根拠URLは必須。sources は [{"title":"正式名称","issuer":"発行元","edition":"版","checkedDate":"YYYY-MM-DD","status":"他自治体の参考資料","url":"実際に確認したHTTPS URL","note":"該当ページ・根拠"}]。確認できないURLは入れない。importance/difficulty は学習上の推定1～5。重要度と難易度の理由を明記。既存の事実と異なる場合は根拠を示し、変更提案として扱う。会話URLはJSONに含めずブックマークレットで結合。登録コードは末尾に1個だけ。${ojt409Metadata(r)}`;
}
function ojt408Supplement(r, e) {
  let t = `【既存解説から教材情報を補完・Ver.4.0.9】対象：${JSON.stringify({ id: r.id, name: r.name, category: r.category })}\nこのプロンプトは登録済みの元のChatGPT会話 ${e.url} に貼り付けてください。元の回答本文を実際に参照し、必要な場合のみ原典を再確認する。見られない場合は資料の提示を求め、推測で埋めない。${workSafety}\n本文の再生成は不要。案件台帳がある場合は、元の解説に実際に含まれる条件・成果物を抽出し、最新の前工程と照合する。矛盾や不足を明記し、元の回答にない値を確定しない。${ojt409Prompt(r)}\nすでに確認した事実・一般知識・架空条件を分け、概要、遭遇場面、作成者、提出先、使用時期、根拠、公式URL、関連設備・資格・書類、重要度・難易度、確認ポイントなどを補完。空欄は無理に埋めない。元の会話URLを共通登録欄の別欄またはブックマークレットで指定する。\n${ojt408Metadata(r)}`;
  workPrompt(t);
  toast('補完プロンプトを準備しました。元の解説会話へ貼り付けてください。');
}
function ojt408LegacyExercise(kind, i) {
  let id = 'w:ojt-' + kind + '-' + String(i + 1).padStart(2, '0'),
    r = new Map(workRows()).get(id);
  if (!r) return toast('該当の教材がありません');
  workChoose(id);
  workExplain(r, kind === 'project' ? '工事全体の演習' : '初動判断の演習');
  $('workPromptBox').scrollIntoView({ block: 'nearest' });
}
const ojt408Focus = {
  模擬公共工事:
    '同一の架空施設を現況調査、計画、設計、積算、契約、工事監督、試験、完成検査、引渡し、保全まで一貫させる。各工程の成果物・判断・前後工程を結び、発注者の役割を重視。',
  書類: '実際の公開様式・記載欄ごとの根拠・記入済み例・空欄の演習用様式・不備を含む審査用資料・作成者と提出先を優先。様式が未公開なら架空様式と明示。',
  '設備・機器':
    '外観・内部断面・部品・銘板・カタログ・電気的特性・選定・劣化・保守点検・異常時の報告を優先。',
  '設計・計算':
    '設計条件・式の導出・記号と単位・計算過程・設計基準・容量選定・妥当性照合・計算書の記入例を優先。',
  '積算・工事費':
    '数量根拠と単位、機器・材料・労務・撤去・処分・仮設・共通費の大中小分類、参考見積比較、公開実績と架空値の区別、二重計上を優先。',
  故障対応:
    '異常の把握、安全確保、情報収集、上司・権限者への報告、原因候補の切り分けと再発防止。独断の操作を指示しない。',
  '法令・技術基準': '原典・版・条文・適用範囲・例外・一般論との違いと、案件での確認方法を優先。',
  業務疑似体験:
    '上司からの指示・資料受領・調査・業者との協議・発注者判断・成果物・報告を順に再現し、未確定事項と次工程への引継ぎを明示。',
};
function workExplain(r, mode = '詳細解説') {
  if (!ojt409Guard(r)) {
    $('workPrompt').value = '';
    toast('暫定学習を中止しました。前工程の引継ぎを補完してください');
    return;
  }
  let kind = ojt408Kind(r),
    c = ojt408Cases.find((c) => c.key === r.scenarioId),
    stage = c?.stages.find((x) => x.id === r.id),
    difficulty = $('ojt408Difficulty')?.value || '新人向け',
    duration = $('ojt408Time')?.value || '30分',
    style = $('ojt408Style')?.value || '一括解説・演習（問題→解答）';
  let prior = c
    ? c.stages.slice(0, c.stages.indexOf(stage)).map((x) => {
        let v = new Map(workRows()).get(x.id);
        return {
          工程: x.stage,
          学習完了: !!v?.completed,
          引継ぎ: v?.handover || '未登録：推測で補完せず仮定を明示',
        };
      })
    : [];
  let scenario = c
    ? `【継続案件（架空・固定条件）】${c.name}／${c.facility}\n${c.base}\n資料：${c.documents}\n重点：${c.focus}\n今回の工程：${stage.stage}（${stage.season}）\n成果物：${stage.deliver}\n前工程：${JSON.stringify(prior)}\n条件を勝手に変更しない。不足値は架空の追加条件と明示し、前工程での確定事項と区別。`
    : '【架空案件を設定】施設用途・構造・規模・設備容量・経過年数・工期・工事費・運転や停電条件を必要に応じて明示。実績値ではないと明記。';
  workPrompt(
    `【自治体電気職・仮想OJT Ver.4.0.9／${mode}】対象：${JSON.stringify({ id: r.id, name: r.name, category: r.category, kind, issuer: r.issuer, edition: r.edition, officialUrl: r.officialUrl })}\n目的：吹田市の電気職として入庁後に遭遇する業務・書類・設備・業者説明を先取りし、「以前学んだ業務だ」と判断・応用できるようにする。発注者側新人の視点。\n【事前照合ゲート】添付資料・公式資料と対象名・発行機関・版を照合。不一致・重要な疑義が解消できなければ冒頭で停止、解説・登録コードなし。公式様式未発見だけでは一般的な学習を止めず、その旨を明記。${workSafety}\n${scenario}${ojt409Prompt(r)}\n難易度：${difficulty}／目安：${duration}。${ojt408Focus[kind] || ojt408Focus['業務疑似体験']} ${mode === '作成演習' ? '未記入の学習用書類と作成課題を重点に。' : mode === '審査演習' ? '意図的に不整合のある架空提出書類を提示し、審査・質疑を重点に。' : ''}\n【学習解説・ここから回答】\n01 実際に遭遇する業務場面：配属、上司の具体的指示、期限・成果物・受領資料、業者説明。架空と明示。\n02 概要・目的・必要性（なぜ必要か、見落とすと何が起こるか）。\n03 実務重要度・遭遇可能性・難易度（統計がなければ教育上の推定、理由付き）。\n04 実物写真・構造図・系統図・単線結線図・施工写真・実際の公開書類など必要な視覚資料。画像の各部と出典を説明。\n05 専門原理・工学知識を芋づる式に2〜3段階展開。\n06 数値・単位・式・設計条件・基準と目安・計算例。規定値、メーカー値、設計目安、架空値を区別。\n07 原典を実際にウェブ検索：吹田市、大阪府、国交省、経産省、環境省、消防庁、厚労省、e-Gov、公的機関、学会、メーカー等。正式名称・版・適用範囲・確認日・公式URL・該当ページ。吹田市の規程を推測しない。\n08 書類・図面・銘板・仕様書・点検結果の読み方。何が記載され、誰が何を根拠に確認するのか。\n09 現実的な架空案件の条件設定。公開工事費実績を検索し、参考値の根拠と架空の概算を明確に分ける。\n10 渡される資料を実物に近い表・図で再現。記入済みサンプルと未記入演習用、必要に応じ意図的誤りを含む審査用資料。正式様式でなければ架空と明記。\n11 上司・施工業者・設計者・施設管理者との架空の会話、専門用語、具体的な質問と報告例。\n12 発注者側チェック：数値、仕様、法令、安全、施工性、維持管理性、関係部署、権限と専門家への照会。\n13 新人の失敗5〜10件（見落とし、原因、影響、確認、再発防止）。\n14 自力演習：読解、計算、作成、審査、業者質問、報告、判断。${style.startsWith('対話型') ? '初回は状況・資料・設問のみを提示し、利用者の回答を待つ。答え・登録コードを先に出さない。回答後に講評・模範解答・残りの章・登録コードを出す。' : '設問と模範解答を明確に分離。利用者が自力で解いてから確認できる構成。'}\n15 前後工程、関連書類・設備・部署、引継ぎ条件を整理。\n16 全資格を対等に横断探索。実在する類似過去問を確認できれば3〜6問（資格、年度、科目、問番号、公式問題・正答URL。許される範囲の問題提示、解答を分離）。\n17 実際に遭遇したときの確認チェックリストと上司への短い報告例。\n18 暗記・比較・境界・例外：🔴安全・法令・重大事故防止 🔵基本原理 🟡数値・単位・比較 🟢実務判断 🟣発展。\n19 Study Portal登録コード。\n${ojt408Metadata(r)}`,
  );
}
function ojt408Render() {
  let dept = $('ojt408Dept'),
    sel = $('ojt408Case'),
    stage = $('ojt408Stage');
  if (!dept) return;
  let d = dept.value || 'all',
    prev = sel.value,
    oldstage = stage.value;
  let depNames = [...new Set(ojt408Cases.map((c) => c.department))];
  dept.replaceChildren(new Option('すべて', 'all'), ...depNames.map((v) => new Option(v, v)));
  dept.value = ['all', ...depNames].includes(d) ? d : 'all';
  let cs = ojt408Cases.filter((c) => dept.value === 'all' || c.department === dept.value);
  sel.replaceChildren(...cs.map((c) => new Option(c.name, c.key)));
  if (cs.some((c) => c.key === prev)) sel.value = prev;
  let c = cs.find((x) => x.key === sel.value) || cs[0];
  if (!c) return;
  stage.replaceChildren(...c.stages.map((x) => new Option(x.stage + '（' + x.season + '）', x.id)));
  if (c.stages.some((x) => x.id === oldstage)) stage.value = oldstage;
  let rows = new Map(workRows()),
    info = $('ojt408CaseInfo');
  info.replaceChildren(
    el('strong', c.name + '（架空案件）'),
    el('p', c.base),
    el('p', '受領資料：' + c.documents, 'muted'),
  );
  let completed = c.stages.filter((x) => rows.get(x.id)?.completed).length;
  info.append(
    el('p', `学習完了 ${completed}/${c.stages.length}工程 ｜ 同一の架空条件を継続`, 'muted'),
  );
  let grid = $('ojt408Stages');
  grid.replaceChildren();
  for (let [i, x] of c.stages.entries()) {
    let r = rows.get(x.id),
      b = el('button', '', 'ojt408stage');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(x.id === stage.value));
    b.append(
      el('strong', `${i + 1}. ${x.stage}`),
      el('small', r?.completed ? '学習完了' : ojt408Links(r).length ? '解説登録済み' : '未学習'),
      el('small', x.deliver),
    );
    b.onclick = () => {
      stage.value = x.id;
      ojt408Render();
      if (r) workChoose(x.id);
    };
    grid.append(b);
  }
  ojt409Render(c, stage.value);
  let rec = $('ojt408Recommend'),
    explained = [...rows].filter(([, r]) => ojt408Links(r).length),
    viewed = new Set(
      Object.values(workData().events)
        .filter((e) => e.kind === 'view')
        .map((e) => e.id),
    );
  let candidates = explained.filter(([id, r]) => !viewed.has(id) && !r.completed);
  let pool = candidates.length ? candidates : explained;
  let day = todayJST().replaceAll('-', '');
  let pick = pool.length ? pool[Number(day) % pool.length] : null;
  rec.replaceChildren();
  if (pick) {
    let [id, r] = pick;
    rec.append(
      el('p', '今日のおすすめ（登録済み）：' + r.name),
      ojt408Link(id, ojt408Links(r)[0][1], ojt408Links(r)[0][0], '解説へ直接移動 ↗'),
    );
  } else
    rec.append(
      el(
        'p',
        '登録済み解説がまだありません。上のOJT、または個別教材から学習を始めてください。',
        'muted',
      ),
    );
}
function ojt408ShowFilter(f) {
  $('workSearch').value = '';
  $('workCat').value = 'all';
  $('workDept').value = 'all';
  $('workFilter').value = f;
  $('workKind408').value = 'all';
  workLimit = 30;
  workRender();
  $('workList').scrollIntoView({ block: 'start' });
}
function ojt408SyncSelection(id) {
  let c = ojt408Cases.find((c) => c.stages.some((x) => x.id === id));
  if (!c || !$('ojt408Dept')) return;
  let dept = $('ojt408Dept'),
    sel = $('ojt408Case'),
    stage = $('ojt408Stage');
  if (dept.value !== 'all' && dept.value !== c.department) dept.value = c.department;
  ojt408Render();
  sel.value = c.key;
  ojt408Render();
  stage.value = id;
  ojt408Render();
}
function ojt408Setup() {
  let dept = $('ojt408Dept'),
    sel = $('ojt408Case'),
    stage = $('ojt408Stage');
  dept.onchange = sel.onchange = stage.onchange = ojt408Render;
  $('ojt408Start').onclick = () => {
    let id = stage.value,
      r = new Map(workRows()).get(id);
    if (!r) return toast('この教材は非表示です');
    workChoose(id);
    workExplain(r, '業務疑似体験');
    $('workPromptBox').scrollIntoView({ block: 'nearest' });
  };
  $('ojt408Random').onclick = () => {
    let pool = ojt408Cases.filter((c) => dept.value === 'all' || c.department === dept.value);
    let rows = new Map(workRows());
    pool = pool.filter((c) => c.stages.some((x) => rows.has(x.id)));
    if (!pool.length) return toast('対象案件なし');
    let c = pool[Math.floor(Math.random() * pool.length)];
    sel.value = c.key;
    ojt408Render();
    let st =
      c.stages.find((x) => rows.has(x.id) && !rows.get(x.id).completed) ||
      c.stages.find((x) => rows.has(x.id));
    stage.value = st.id;
    ojt408Render();
  };
  $('ojt408Next').onclick = () => {
    let c = ojt408Cases.find((c) => c.key === sel.value),
      rows = new Map(workRows());
    let x = c?.stages.find((x) => rows.has(x.id) && !rows.get(x.id).completed);
    if (!x) return toast('表示対象の全工程が完了しています');
    stage.value = x.id;
    ojt408Render();
    workChoose(x.id);
  };
  for (let [id, f] of [
    ['ojt408Unread', 'unread'],
    ['ojt408Important', 'important'],
    ['ojt408Weak', 'weak'],
  ])
    $(id).onclick = () => ojt408ShowFilter(f);
  $('ojt408Recent').onclick = () => {
    let rows = new Map(workRows()),
      e = Object.values(workData().events)
        .filter((e) => rows.has(e.id))
        .sort((a, b) => b.time.localeCompare(a.time));
    let last = e[0]?.id;
    if (last) workChoose(last);
    else toast('実務の学習記録はありません');
  };
  $('ojt408Continue').onclick = () => {
    let id = workSelected;
    try {
      id = sessionStorage.getItem('sp40.workSelected') || id;
    } catch (_) {}
    if (id && new Map(workRows()).has(id)) workChoose(id);
    else $('ojt408Recent').click();
  };
  ojt408Render();
  if (workSelected) ojt408SyncSelection(workSelected);
}

/* 4.0.9 — project ledger derived from existing persistent stage records. */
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
function ojt409Canonical(v) {
  if (Array.isArray(v)) return '[' + v.map(ojt409Canonical).join(',') + ']';
  if (v && typeof v === 'object')
    return (
      '{' +
      Object.keys(v)
        .sort()
        .map((k) => JSON.stringify(k) + ':' + ojt409Canonical(v[k]))
        .join(',') +
      '}'
    );
  return JSON.stringify(v) ?? 'null';
}
function ojt409Token(v) {
  let s = ojt409Canonical(v),
    a = 2166136261,
    b = 5381;
  for (let i = 0; i < s.length; i++) {
    let n = s.charCodeAt(i);
    a = Math.imul(a ^ n, 16777619);
    b = Math.imul(b, 33) ^ n;
  }
  return 'r' + (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}
function ojt409Case(r) {
  return ojt408Cases.find((c) => c.stages.some((x) => x.id === r?.id));
}
function ojt409Facts(c) {
  return new Map(
    (ojt409Fixed[c.key] || []).map(([key, label, value, unit]) => [
      key,
      {
        key,
        label,
        value,
        unit,
        status: '固定',
        scope: '案件固定条件',
        basis: '初期の架空設定',
        stage: 0,
      },
    ]),
  );
}
function ojt409Core(l) {
  if (!l || typeof l !== 'object') return null;
  return {
    version: l.version,
    caseId: l.caseId,
    stageId: l.stageId,
    inputRevision: l.inputRevision,
    facts: l.facts,
    documents: l.documents,
    openIssues: l.openIssues,
    deviations: l.deviations,
    provisional: l.provisional,
  };
}
function ojt409Context(c, stop = c.stages.length) {
  let rows = new Map(workRows()),
    facts = ojt409Facts(c),
    steps = [],
    chain = [],
    blocked = false;
  for (let i = 0; i < stop; i++) {
    let st = c.stages[i],
      r = rows.get(st.id),
      l = r?.ojtLedger,
      expected = ojt409Token({ caseId: c.key, base: c.base, chain }),
      valid = !!(
        l &&
        l.version === 1 &&
        l.caseId === c.key &&
        l.stageId === st.id &&
        Array.isArray(l.facts) &&
        Array.isArray(l.documents) &&
        Array.isArray(l.openIssues) &&
        Array.isArray(l.deviations)
      ),
      stale = valid && l.inputRevision !== expected;
    let status = !valid
      ? '未登録'
      : stale
        ? '再照合が必要'
        : blocked || l.provisional
          ? '暫定'
          : '引継ぎ登録済み';
    let usable = valid && !stale;
    if (usable)
      for (let f of l.facts) {
        if (!facts.has(f.key) || facts.get(f.key).status !== '固定')
          facts.set(f.key, { ...f, stage: i + 1 });
      }
    steps.push({
      stage: i + 1,
      id: st.id,
      name: st.stage,
      status,
      usable,
      ledger: valid ? l : null,
      legacy: !valid ? r?.handover || '' : '',
    });
    if (status !== '引継ぎ登録済み') blocked = true;
    chain.push({
      id: st.id,
      record: valid ? ojt409Core(l) : null,
      legacy: !valid ? r?.handover || '' : '',
    });
  }
  return { facts, steps, blocked, revision: ojt409Token({ caseId: c.key, base: c.base, chain }) };
}
function ojt409For(r) {
  let c = ojt409Case(r);
  if (!c) return null;
  let i = c.stages.findIndex((x) => x.id === r.id);
  return { c, i, ctx: ojt409Context(c, i) };
}
function ojt409Text(v, max, label, optional = false) {
  if (v === undefined && optional) return '';
  if (typeof v !== 'string' || v.length > max || (!optional && !v.trim()))
    throw Error('案件台帳：' + label + ' が不正（最大' + max + '文字）');
  return v.trim();
}
function ojt409Array(v, max, label) {
  if (!Array.isArray(v) || v.length > max)
    throw Error('案件台帳：' + label + ' の件数が不正（最大' + max + '件）');
  return v;
}
function ojt409Same(a, b) {
  return a && b && a.value === b.value && a.unit === b.unit && a.scope === b.scope;
}
function ojt409Checks(facts) {
  let out = [];
  function pair(a, b, title) {
    let x = facts.get(a),
      y = facts.get(b);
    if (!x || !y) return;
    let comparable =
      x.status !== '仮定' &&
      y.status !== '仮定' &&
      x.unit === y.unit &&
      x.scope === y.scope &&
      typeof x.value === 'number' &&
      typeof y.value === 'number';
    out.push({
      key: a + '_' + b,
      title,
      level: !comparable ? '未照合' : x.value === y.value ? '一致' : '要確認',
      text: `${x.value} ${x.unit} ／ ${y.value} ${y.unit}${!comparable ? '（単位・対象範囲・確定状態を確認）' : ''}`,
    });
  }
  pair('design_quantity', 'estimate_quantity', '設計数量 ↔ 積算数量');
  pair('design_quantity', 'installed_quantity', '設計数量 ↔ 施工数量');
  pair('installed_quantity', 'inspection_quantity', '施工数量 ↔ 検査数量');
  let ds = facts.get('design_spec'),
    ins = facts.get('installed_spec');
  if (ds && ins) {
    let comparable = ds.scope === ins.scope && ds.status !== '仮定' && ins.status !== '仮定';
    out.push({
      key: 'design_spec_installed_spec',
      title: '設計仕様 ↔ 施工機器仕様',
      level: !comparable ? '未照合' : ds.value === ins.value ? '一致' : '要確認',
      text: `${ds.value} ／ ${ins.value}（文字列の一致のみ）`,
    });
  }
  let x = facts.get('budget_jpy'),
    y = facts.get('estimate_jpy');
  if (x && y) {
    let same = x.scope === y.scope && x.status !== '仮定' && y.status !== '仮定';
    out.push({
      key: 'budget_estimate',
      title: '予算額 ↔ 設計工事費',
      level: !same ? '未照合' : y.value <= x.value ? '範囲内' : '要確認',
      text: `${x.value} 円 ／ ${y.value} 円（同じ範囲・税込条件の比較が必要）`,
    });
  }
  let a = facts.get('contract_jpy'),
    b = facts.get('change_jpy'),
    d = facts.get('final_jpy');
  if (a && b && d) {
    let same =
      a.scope === b.scope && b.scope === d.scope && [a, b, d].every((f) => f.status !== '仮定');
    out.push({
      key: 'contract_final',
      title: '当初契約額＋変更額 ↔ 最終契約額',
      level: !same ? '未照合' : a.value + b.value === d.value ? '一致' : '要確認',
      text: `${a.value} ＋ ${b.value} ＝ ${d.value} 円`,
    });
  }
  return out;
}
function ojt409Apply(next, old, r, url, mode) {
  if (r.ojtLedger === undefined) return;
  let o = ojt409For(next),
    v = r.ojtLedger;
  if (!o || mode !== 'explain') throw Error('案件台帳は既存OJT工程の詳細解説だけに登録できます');
  let { c, i, ctx } = o;
  if (
    !v ||
    typeof v !== 'object' ||
    Array.isArray(v) ||
    v.version !== 1 ||
    v.caseId !== c.key ||
    v.stageId !== next.id
  )
    throw Error('案件台帳：案件ID・工程ID・versionが一致しません');
  if (v.inputRevision !== ctx.revision)
    throw Error(
      '案件台帳：前工程の版が変更されています。最新の引継ぎからプロンプトを作り直してください',
    );
  let facts = [],
    seen = new Set(),
    effective = new Map(ctx.facts);
  for (let f of ojt409Array(v.facts, 60, '条件')) {
    if (!f || typeof f !== 'object' || Array.isArray(f)) throw Error('案件台帳：条件の形式が不正');
    let key = ojt409Text(f.key, 64, '項目ID');
    if (
      !/^[a-z][a-z0-9_]{0,63}$/.test(key) ||
      ['constructor', 'prototype'].includes(key) ||
      seen.has(key)
    )
      throw Error('案件台帳：条件IDが不正・重複：' + key);
    seen.add(key);
    let spec = ojt409Keys[key];
    let label = spec?.[0] || ojt409Text(f.label, 100, '項目名'),
      unit = ojt409Text(f.unit, 30, '単位', true),
      scope = ojt409Text(f.scope, 180, '対象範囲'),
      basis = ojt409Text(f.basis, 500, '根拠'),
      status = f.status;
    if (!['確定', '仮定'].includes(status)) throw Error('案件台帳：状態は確定／仮定：' + key);
    let value = f.value;
    if (typeof value === 'string') value = ojt409Text(value, 500, '値');
    else if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 1e14)
      throw Error('案件台帳：数値または文字列が必要：' + key);
    if (spec && key.endsWith('_spec') && (typeof value !== 'string' || unit))
      throw Error('案件台帳：仕様は文字列・単位なし：' + key);
    if (
      spec &&
      !key.endsWith('_spec') &&
      (typeof value !== 'number' ||
        (spec[1] && unit !== spec[1]) ||
        (!spec[1] && !unit) ||
        (value < 0 && key !== 'change_jpy') ||
        (spec[1] === '円' && !Number.isSafeInteger(value)))
    )
      throw Error('案件台帳：' + key + ' の数値・単位が不正');
    let before = ctx.facts.get(key),
      changeReason = ojt409Text(f.changeReason, 500, '変更理由', true),
      previous = null;
    if (before?.status === '固定') {
      if (value !== before.value || unit !== before.unit)
        throw Error('案件台帳：固定条件を変更できません：' + before.label);
      continue;
    }
    if (before && !ojt409Same(before, { value, unit, scope })) {
      if (unit !== before.unit || scope !== before.scope)
        throw Error('案件台帳：同じ項目IDの単位・対象範囲を変更できません：' + key);
      if (!changeReason || f.previousValue !== before.value || f.previousUnit !== before.unit)
        throw Error(
          '案件台帳：前工程の値と不一致。旧値・旧単位・変更理由を記載してください：' + key,
        );
      previous = { value: before.value, unit: before.unit, stage: before.stage };
    }
    if (before?.status === '確定' && status === '仮定')
      throw Error('案件台帳：確定条件を仮定に戻せません：' + key);
    let item = { key, label, value, unit, scope, status, basis, changeReason, previous };
    facts.push(item);
    effective.set(key, { ...item, stage: i + 1 });
  }
  let documents = ojt409Array(v.documents, 12, '成果物').map((d) => {
    if (!d || typeof d !== 'object' || Array.isArray(d)) throw Error('案件台帳：成果物形式が不正');
    return {
      title: ojt409Text(d.title, 160, '成果物名'),
      content: ojt409Text(d.content, 12000, '成果物本文'),
      status: d.status === '未確定' ? '未確定' : '学習用',
      note: ojt409Text(d.note, 500, '成果物注記', true),
    };
  });
  if (documents.reduce((n, d) => n + d.content.length, 0) > 30000)
    throw Error(
      '案件台帳：成果物本文の合計は1工程30,000文字までです。次工程に必要な表・計算・数値を整理してください',
    );
  if (!facts.length || !documents.length)
    throw Error(
      '案件台帳：条件1件以上、成果物1件以上が必要です。未整理の旧解説は情報補完を使用してください',
    );
  let openIssues = ojt409Array(v.openIssues, 40, '未確定事項').map((s) =>
      ojt409Text(s, 600, '未確定事項'),
    ),
    deviations = ojt409Array(v.deviations ?? [], 20, '不整合説明').map((d) => ({
      key: ojt409Text(d?.key, 100, '照合ID'),
      reason: ojt409Text(d?.reason, 600, '不整合理由'),
    }));
  let checks = ojt409Checks(effective),
    oldChecks = new Map(ojt409Checks(ctx.facts).map((x) => [x.key, x]));
  for (let a of checks.filter((a) => a.level === '要確認'))
    if (
      (!oldChecks.has(a.key) || oldChecks.get(a.key).text !== a.text) &&
      !deviations.some((d) => d.key === a.key)
    )
      throw Error(
        '案件台帳：' +
          a.title +
          ' が不一致です。deviations に照合ID ' +
          a.key +
          ' と理由が必要です',
      );
  let l = {
      version: 1,
      caseId: c.key,
      stageId: next.id,
      inputRevision: ctx.revision,
      facts,
      documents,
      openIssues,
      deviations,
      provisional: ctx.blocked,
    },
    prior = old?.ojtLedger;
  if (prior && ojt409Canonical(ojt409Core(prior)) === ojt409Canonical(l)) return;
  let changes = facts.filter((f) => f.previous),
    mismatches = checks.filter((a) => a.level === '要確認');
  if (
    (prior || changes.length || mismatches.length || ctx.blocked) &&
    !confirm(
      [
        '架空の案件台帳を登録します。',
        prior
          ? 'この工程の旧版を履歴に保全し、新版へ更新します。後続工程は再照合が必要になる場合があります。'
          : '',
        ctx.blocked ? '前工程に不足または再照合があるため暫定版です。' : '',
        ...changes.map(
          (f) => `${f.label}：${f.previous.value} → ${f.value} ${f.unit}（${f.changeReason}）`,
        ),
        ...mismatches.map((a) => a.title + '：' + a.text),
        '採用しますか？',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  )
    throw Error('案件台帳の登録を中止しました');
  next.ojtLedger = {
    ...l,
    sourceUrl: url,
    registered: new Date().toISOString(),
    history: prior
      ? [
          ...(Array.isArray(prior.history) ? prior.history : []),
          { ...ojt409Core(prior), registered: prior.registered, sourceUrl: prior.sourceUrl },
        ]
      : [],
  };
}
function ojt409Schema(r) {
  let o = ojt409For(r);
  if (!o) return {};
  return {
    ojtLedger: {
      version: 1,
      caseId: o.c.key,
      stageId: r.id,
      inputRevision: o.ctx.revision,
      facts: [],
      documents: [],
      openIssues: [],
      deviations: [],
    },
  };
}
function ojt409Prompt(r) {
  let o = ojt409For(r);
  if (!o) return '';
  let { c, i, ctx } = o;
  let data = {
    caseId: c.key,
    stageId: r.id,
    inputRevision: ctx.revision,
    base: c.base,
    conditions: [...ctx.facts.values()],
    priorStages: ctx.steps.map((s) => ({
      stage: s.stage,
      name: s.name,
      status: s.status,
      legacy: s.legacy,
      documents: s.usable ? s.ledger.documents : [],
      openIssues: s.usable ? s.ledger.openIssues : [],
      deviations: s.usable ? s.ledger.deviations : [],
    })),
  };
  return `\n【4.0.9 案件共有台帳／この工程の入力（架空）】\n${JSON.stringify(data)}\nこの台帳を優先し、固定条件は変更禁止。前工程の確定数値・単位・対象範囲・成果物を本文で引用し、今回の設計・積算等と照合する。未登録／再照合／暫定の工程があれば、不足を明示し、確定した体で扱わない。架空の追加値は仮定と表示する。未確定事項を勝手に解決しない。前工程の本文全文は入力されない。\n今回の成果物の目安：${ojt409Requirements[i].join('／')}。この工程の成果物を表や計算式付きで回答本文に示し、登録コードの ojtLedger にも数値・根拠・計算過程・表の必要部分を保存する。\n`;
}
function ojt409Metadata(r) {
  let o = ojt409For(r);
  if (!o) return '';
  return `\n【案件台帳の登録規則】ojtLedger の version/caseId/stageId/inputRevision はひな型と完全一致。facts は今回新規確定または更新する条件（最大60件、少なくとも1件）。例：{"key":"design_quantity","label":"設計数量","value":240,"unit":"台","scope":"照明器具・教室全体","status":"確定","basis":"架空設計の計算根拠","previousValue":null,"previousUnit":"","changeReason":""}。数値は文字列でなく数値。status は「確定」（架空案件内での確定のみ）または「仮定」。値が未確定なら openIssues へ。既存の項目IDを再利用し、同じIDの単位と対象範囲は変更しない。値を変更する場合は previousValue/previousUnit に旧値、changeReason に理由を明示し、正当な設計変更等として扱う。固定条件は変更しない。新しいキーを使って矛盾を隠さない。金額は円、数量は同じ単位・対象範囲。共通キー：${JSON.stringify(ojt409Keys)}。予算・設計額・契約額は対象範囲と税込/税別をscopeに統一して記載。予算超過や数量不一致等に合理的説明が必要な場合は deviations に {"key":"budget_estimate","reason":"根拠・対応方針"} 等を記載。数量比較IDは design_quantity_estimate_quantity、design_quantity_installed_quantity、installed_quantity_inspection_quantity、契約額は contract_final、仕様比較は design_spec_installed_spec。design_spec/installed_spec は同じ対象範囲の仕様文字列、単位は空欄。documents は {"title":"成果物名","content":"実際の記入済み表・計算過程・仕様・判断等（Markdown可、1件12000文字まで）","status":"学習用","note":"架空資料・未確定点等"} を1～12件。1工程の成果物本文は合計30000文字まで（必要部分を優先し、本文全文は元の会話で保全）。文書全体の要約だけで済ませず、次工程で使う数量、単位、条件、根拠を含める。openIssues は未確定事項の文字列配列。deviations は照合IDと理由の配列。全体の登録コードは25万文字未満（ブックマークレットの上限にも従う）。前工程の台帳・成果物が不足する場合は、暫定学習であることを明示。登録コードは1個のみ。`;
}
function ojt409Guard(r) {
  let o = ojt409For(r);
  return (
    !o?.ctx.blocked ||
    confirm(
      '前工程の案件台帳が未登録、暫定、または再照合が必要です。\n推奨：前工程の「引継ぎを補完」から登録してください。\n今回は確定引継ぎではなく、暫定学習として開始しますか？',
    )
  );
}
function ojt409Render(c, selected) {
  let root = $('ojt409Ledger');
  if (!root) return;
  let ctx = ojt409Context(c),
    idx = c.stages.findIndex((x) => x.id === selected),
    prior = ojt409Context(c, Math.max(0, idx)),
    rows = new Map(workRows());
  root.replaceChildren();
  let head = el('div', '', 'g40historyhead');
  head.append(
    el('h3', '案件共有台帳（架空）'),
    answerAction(
      '台帳をコピー',
      () =>
        copyGenreText(
          JSON.stringify(
            {
              caseId: c.key,
              base: c.base,
              facts: [...ctx.facts.values()],
              stages: ctx.steps.map((s) => ({
                stage: s.name,
                status: s.status,
                ledger: s.ledger && ojt409Core(s.ledger),
                legacy: s.legacy,
              })),
            },
            null,
            2,
          ),
        ),
      'small',
    ),
  );
  root.append(
    head,
    el(
      'p',
      '選択工程：' +
        (c.stages[idx]?.stage || '') +
        ' ｜ ' +
        (prior.blocked
          ? '前工程の引継ぎ不足・要再照合（暫定学習のみ）'
          : '前工程の台帳版は整合しています（内容の正しさは別途確認）'),
      prior.blocked ? 'ojt409warn' : 'muted',
    ),
    el('p', '固定条件：' + c.base, 'muted'),
  );
  let tableFor = (facts) =>
    sp40Table(
      ['項目', '値・単位', '対象範囲', '状態・出所'],
      [...facts.values()].map((f) => [
        f.label,
        `${typeof f.value === 'number' ? f.value.toLocaleString('ja-JP') : f.value}${f.unit ? ' ' + f.unit : ''}`,
        f.scope,
        `${f.status}｜${f.stage ? '第' + f.stage + '工程' : '固定条件'}`,
      ]),
    );
  let wrap = document.createElement('details');
  wrap.className = 'ojt409details';
  wrap.open = true;
  wrap.append(
    el('summary', `選択工程の入力条件（${prior.facts.size}項目）`),
    tableFor(prior.facts),
  );
  root.append(wrap);
  let latest = document.createElement('details');
  latest.className = 'ojt409details';
  latest.append(
    el('summary', `案件全体の最新状態（後工程を含む・${ctx.facts.size}項目）`),
    tableFor(ctx.facts),
  );
  root.append(latest);
  let needed = [
      'budget_jpy',
      ...(idx >= 2 ? ['design_quantity', 'design_spec'] : []),
      ...(idx >= 3 ? ['estimate_quantity', 'estimate_jpy'] : []),
      ...(idx >= 4 ? ['installed_quantity', 'installed_spec'] : []),
    ],
    missing =
      idx > 0
        ? needed.filter((k) => !prior.facts.has(k) || prior.facts.get(k).status === '仮定')
        : [];
  if (missing.length)
    root.append(
      el(
        'p',
        '選択工程の入力確認：共通照合用の未確定・未登録項目 ' +
          missing.map((k) => ojt409Keys[k][0]).join('／') +
          '。案件に適用しない場合は理由を整理してください。',
        'ojt409warn',
      ),
    );
  let ck = ojt409Checks(ctx.facts),
    check = document.createElement('details');
  check.className = 'ojt409details';
  check.open = ck.some((x) => x.level === '要確認');
  check.append(el('summary', '工程間の機械照合（' + ck.length + '項目）'));
  if (ck.length)
    check.append(
      sp40Table(
        ['照合項目', '判定', '比較値'],
        ck.map((x) => [x.title, x.level, x.text]),
      ),
    );
  else
    check.append(
      el('p', '比較できる共通キーがまだありません。数量・金額が登録されると照合します。', 'muted'),
    );
  check.append(
    el(
      'p',
      '同じ対象範囲・単位の登録値を機械比較。別名の項目、計算内容、法令適合性、図面の内容は自動検証しません。',
      'muted',
    ),
  );
  root.append(check);
  let stages = el('div', '', 'ojt409stages');
  for (let s of ctx.steps) {
    let d = document.createElement('details');
    d.className = 'ojt409details';
    let r = rows.get(s.id);
    d.append(el('summary', `第${s.stage}工程 ${s.name} ｜ ${s.status}`));
    if (s.status !== '引継ぎ登録済み')
      d.append(
        el(
          'p',
          s.status === '再照合が必要'
            ? '前工程の版が変わりました。既存解説は残っていますが、この成果物を確定入力として継承しません。'
            : '構造化台帳の登録・再照合が必要です。解説登録・学習完了とは別です。',
          'ojt409warn',
        ),
      );
    let l = s.ledger;
    if (l) {
      for (let f of l.facts.filter((f) => f.previous))
        d.append(
          el('p', `${f.label}：${f.previous.value} → ${f.value} ${f.unit} ｜ ${f.changeReason}`),
        );
      for (let f of l.facts)
        d.append(
          el('p', `${f.label}：${f.value} ${f.unit}（${f.status}） 根拠：${f.basis}`, 'muted'),
        );
      for (let doc of l.documents) {
        let a = document.createElement('details');
        a.className = 'ojt409document';
        a.append(el('summary', doc.title + '（' + doc.status + '）'), el('pre', doc.content));
        if (doc.note) a.append(el('p', doc.note, 'muted'));
        a.append(answerAction('成果物をコピー', () => copyGenreText(doc.content), 'small'));
        d.append(a);
      }
      if (l.openIssues.length)
        d.append(el('p', '未確定事項：' + l.openIssues.join('／'), 'ojt409warn'));
      for (let x of l.deviations) d.append(el('p', '照合説明：' + x.key + '｜' + x.reason));
      if (l.history?.length) {
        let h = document.createElement('details');
        h.append(el('summary', `旧版履歴 ${l.history.length}件（保全）`));
        for (let old of l.history) {
          let z = document.createElement('details');
          z.append(
            el('summary', old.registered || '旧版'),
            el('pre', JSON.stringify(old, null, 2)),
          );
          h.append(z);
        }
        d.append(h);
      }
    } else if (s.legacy) d.append(el('p', '旧版の要約：' + s.legacy, 'muted'));
    let links = ojt408Links(r);
    let buttons = el('div', '', 'g40actions');
    if (links.length) {
      for (let [k, e] of links) {
        buttons.append(
          ojt408Link(s.id, e, k, e.title || '元の解説 ↗'),
          answerAction(
            '引継ぎを補完／再照合',
            () => {
              workChoose(s.id);
              ojt408Supplement(r, e);
              $('workPromptBox').scrollIntoView({ block: 'nearest' });
            },
            'small',
          ),
        );
      }
    } else if (r)
      buttons.append(
        answerAction(
          '工程を学習',
          () => {
            workChoose(s.id);
            workExplain(r, '業務疑似体験');
          },
          'small',
        ),
      );
    d.append(buttons);
    stages.append(d);
  }
  root.append(stages);
}

ojt408Setup();
const render40 = render;
render = function () {
  render40();
  if (mode40 === 'practice') workRender();
  else if (mode40 === 'qual') workRelatedFromQual();
  else if (mode40 === 'text') text417Render();
  else if (mode40 === 'diary') diary418Render();
  else if (mode40 === 'home') renderHomeTodo();
  sp40RenderResults();
};
setMode40(
  [
    'home',
    'qual',
    'paper',
    'practice',
    'memory',
    'text',
    'diary',
    'intelligence',
    'world',
    'worldStats',
  ].includes(mode40)
    ? mode40
    : 'qual',
);
window.addEventListener('pageshow', () => {
  if (mode40 === 'practice') workRender();
  else refreshDiaryDay();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshDiaryDay();
});
