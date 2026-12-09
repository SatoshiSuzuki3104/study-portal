// Independent guided routes; no network, storage or automatic navigation.
const routes = [
  {
    "id": "rain",
    "title": "豪雨・河川水位",
    "aliases": [
      "豪雨",
      "降水",
      "大雨",
      "河川水位",
      "浸水"
    ],
    "steps": [
      [
        "world",
        "降水量と河川水位の観測日時・地点・出典を確認"
      ],
      [
        "worldStats",
        "降水と水位の時間差を比較。相関を因果と断定しない"
      ],
      [
        "paper",
        "水蒸気輸送・流出過程の原典を調べる"
      ],
      [
        "qual",
        "気象予報士・電気設備の関連問題を探す"
      ],
      [
        "practice",
        "架空の排水ポンプ設備の点検・非常電源を検討"
      ],
      [
        "diary",
        "根拠・未解決の疑問・次の検証を記録"
      ]
    ]
  },
  {
    "id": "power",
    "title": "電力・非常用電源",
    "aliases": [
      "電力",
      "停電",
      "発電",
      "非常用電源",
      "電気設備"
    ],
    "steps": [
      [
        "world",
        "利用可能な電力・気象指標の出典と対象期間を確認"
      ],
      [
        "worldStats",
        "需要・気温を同じ期間で比較し欠測を確認"
      ],
      [
        "qual",
        "電験・電気工事の関連問題を探す"
      ],
      [
        "paper",
        "負荷特性・供給信頼度・電源技術の原典を調べる"
      ],
      [
        "practice",
        "架空施設で負荷表・電源容量・保守条件を検討"
      ],
      [
        "diary",
        "設計上の仮定と未解決の疑問を記録"
      ]
    ]
  },
  {
    "id": "air",
    "title": "大気汚染・換気",
    "aliases": [
      "PM2.5",
      "大気汚染",
      "換気",
      "粒子状物質",
      "空気質"
    ],
    "steps": [
      [
        "world",
        "観測局実測とモデル値を区別し濃度・単位を確認"
      ],
      [
        "worldStats",
        "風向・降水・濃度の関係を比較する"
      ],
      [
        "paper",
        "粒子輸送・除去過程の原典を調べる"
      ],
      [
        "qual",
        "建築設備・環境工学の関連問題を探す"
      ],
      [
        "practice",
        "架空施設で換気・フィルターの点検条件を検討"
      ],
      [
        "diary",
        "観測根拠と考察の限界を記録"
      ]
    ]
  },
  {
    "id": "space",
    "title": "宇宙天気・通信",
    "aliases": [
      "宇宙天気",
      "太陽風",
      "地磁気",
      "電離層",
      "通信障害"
    ],
    "steps": [
      [
        "world",
        "太陽風・地磁気指標の観測時刻と原典を確認"
      ],
      [
        "worldStats",
        "指標の時間変化を比較し欠測・遅延を確認"
      ],
      [
        "paper",
        "電離層と通信への影響に関する原典を調べる"
      ],
      [
        "qual",
        "無線・電磁気学の関連問題を探す"
      ],
      [
        "text",
        "教科書で電磁波・プラズマの基礎を復習"
      ],
      [
        "diary",
        "観測と通信障害の因果は未検証として記録"
      ]
    ]
  }
];
const nav = {
  "world": [
    "世界観測",
    "modeWorld"
  ],
  "worldStats": [
    "世界解析",
    "modeWorldStats"
  ],
  "paper": [
    "文献探究",
    "modePaper"
  ],
  "qual": [
    "資格学習",
    "modeQual"
  ],
  "practice": [
    "実務学習",
    "modePractice"
  ],
  "text": [
    "テキスト学習",
    "modeText"
  ],
  "diary": [
    "日記",
    "modeDiary"
  ]
};

function normalizeTopic(value) {
  return typeof value === 'string' ? value.normalize('NFKC').trim().toLowerCase().slice(0, 120) : '';
}

function findResearchRoutes(query) {
  const term = normalizeTopic(query);
  if (!term) return [];
  return routes
    .filter((route) => [route.title, ...route.aliases].some((name) => normalizeTopic(name).includes(term)))
    .map((route) => ({
      id: route.id,
      title: route.title,
      steps: route.steps.map(([mode, task]) => ({ mode, title: nav[mode][0], task })),
    }));
}

function openResearchStep(mode, root) {
  if (!Object.hasOwn(nav, mode) || !root || typeof root.getElementById !== 'function') return false;
  const button = root.getElementById(nav[mode][1]);
  if (!button || button.disabled || button.hidden || button.closest?.('[inert], [hidden]')) return false;
  if (typeof button.click !== 'function') return false;
  button.click();
  return true;
}

function mountResearchRoutes(host, root = host?.ownerDocument) {
  if (!host || !root || typeof host.replaceChildren !== 'function') return null;
  const element = (tag, value) => {
    const node = root.createElement(tag);
    if (value) node.textContent = value;
    return node;
  };
  const title = element('h2', '知識連鎖｜研究ルート');
  const help = element('p', 'テーマに沿って既存機能を巡る学習候補です。教材の存在や科学的因果を保証しません。');
  const label = element('label', 'テーマを入力（豪雨・電力・換気・宇宙天気など）');
  const input = element('input');
  input.type = 'search';
  input.maxLength = 120;
  label.append(input);
  const output = element('div');
  output.setAttribute('aria-live', 'polite');
  const status = element('p');
  status.setAttribute('role', 'status');
  const render = () => {
    output.replaceChildren();
    status.textContent = '';
    const matches = findResearchRoutes(input.value);
    if (!matches.length) {
      output.append(element('p', input.value.trim() ? '一致する研究ルートはありません。' : 'テーマを入力してください。'));
      return;
    }
    for (const route of matches) {
      const section = element('section');
      const list = element('ol');
      section.append(element('h3', route.title), list);
      for (const step of route.steps) {
        const item = element('li');
        const button = element('button', step.title + 'を開く');
        button.type = 'button';
        button.addEventListener('click', () => {
          status.textContent = openResearchStep(step.mode, root)
            ? step.title + 'への移動を要求しました。'
            : 'この画面からは移動できません。既存メニューをご利用ください。';
        });
        item.append(element('p', step.task), button);
        list.append(item);
      }
      output.append(section);
    }
  };
  input.addEventListener('input', render);
  host.replaceChildren(title, help, label, output, status);
  render();
  return () => {
    input.removeEventListener('input', render);
    host.replaceChildren();
  };
}

export { findResearchRoutes, openResearchStep, mountResearchRoutes };
