// EXP-γ EX04: fictional decision exercises; no storage or external calls.
const CASES = [
  {
    "id": "w:ojt-trouble-03",
    "title": "非常用発電機の始動失敗",
    "situation": "架空の庁舎。定期試験で始動失敗警報。商用電源は健全。",
    "equipment": "ディーゼル発電設備・始動用直流電源・自動切替盤",
    "evidence": "監視記録：始動指令あり、回転検出なし。蓄電池点検記録に劣化傾向。",
    "hypothesis": "始動用電源・始動回路等の異常候補。記録だけでは確定不可。",
    "followup": "保守担当に始動系の点検を依頼し、非常電源が必要な負荷への影響と代替措置を責任者に報告する。",
    "alternative": "始動指令系・インターロックの記録照合を先行してもよい。"
  },
  {
    "id": "w:ojt-trouble-04",
    "title": "ポンプ用インバータの過電流停止",
    "situation": "架空の浄水施設。運転中のポンプが過電流停止。",
    "equipment": "インバータ駆動ポンプ・予備機・中央監視",
    "evidence": "停止前に電流上昇。吐出流量も低下。圧力・弁状態・機械点検結果は未確認。",
    "hypothesis": "機械負荷増大、閉塞、駆動系の異常等が候補。電流のみでは原因を確定できない。",
    "followup": "運転責任者と供給影響・予備系の使用可否を確認し、保守担当に調査を依頼する。",
    "alternative": "水位・流量・圧力のトレンドと故障履歴の照合から進めてもよい。"
  },
  {
    "id": "w:ojt-trouble-11",
    "title": "工事中の既設図面との相違",
    "situation": "架空の学校照明改修。現地の回路表示が既設図面と一致しない。",
    "equipment": "分電盤・照明回路・既設図面",
    "evidence": "回路表示と現況資料が相違。停電範囲、非常照明との関係は未確定。",
    "hypothesis": "既往改修の未反映、表示誤り、図面の版違い等が候補。",
    "followup": "該当範囲の施工を保留し、責任者と施工者で現況調査・図面照合・必要な協議を実施する。",
    "alternative": "先に図面の改訂履歴と施工記録を確認して調査範囲を絞ってもよい。"
  },
  {
    "id": "w:ojt-trouble-01",
    "title": "高圧受変電設備の地絡警報",
    "situation": "架空の公共施設。中央監視に地絡警報。停電範囲は未確認。",
    "equipment": "高圧受電盤・保護継電器・中央監視",
    "evidence": "地絡警報の時刻は記録済み。保護動作記録、系統状態、絶縁診断は未確認。",
    "hypothesis": "絶縁劣化等の地絡候補。警報だけで故障箇所は確定不可。",
    "followup": "電気主任技術者等の権限者に連絡し、立入制限と施設影響を確認する。",
    "alternative": "安全な場所から既存の遠方監視記録を確認し、報告資料に追加してもよい。"
  }
];

function findCase(id) {
  const item = CASES.find((entry) => entry.id === id);
  if (!item) throw new Error('Unknown existing OJT reference');
  return item;
}

function restoreAttempt(input, scope) {
  if (
    !input ||
    input.version !== 1 ||
    typeof scope !== 'string' ||
    !scope ||
    input.scope !== scope ||
    !Array.isArray(input.answers) ||
    input.answers.length > 3 ||
    input.answers.some((answer) => !['safe', 'alternative', 'unsafe'].includes(answer)) ||
    typeof input.completed !== 'boolean' ||
    (input.completed && input.answers.length !== 3)
  ) {
    throw new Error('Invalid or unauthorized exercise record');
  }
  findCase(input.id);
  return {
    version: 1,
    scope,
    id: input.id,
    answers: [...input.answers],
    completed: input.completed,
  };
}

function startAttempt(id, scope, existingRows) {
  const item = findCase(id);
  if (!existingRows.some(([key, row]) => key === id && row.name === item.title)) {
    throw new Error('Existing OJT reference unavailable');
  }
  return restoreAttempt({ version: 1, scope, id, answers: [], completed: false }, scope);
}

function nextStage(input, scope) {
  const attempt = restoreAttempt(input, scope);
  const item = findCase(attempt.id);
  const stages = [
    {
      category: '安全',
      material: item.situation + ' 設備：' + item.equipment,
      question: '最初に何を確認し、どのように安全を確保するか。',
      choices: [
        { id: 'safe', text: '立入・操作を制限し、責任者に連絡して影響を確認する。' },
        { id: 'alternative', text: '安全な場所から既存監視情報を確認し、直ちに責任者と共有する。' },
        { id: 'unsafe', text: '権限確認をせず独断で復旧操作する。' },
      ],
    },
    {
      category: '技術',
      material: item.evidence,
      question: '提示された資料からどこまで判断できるか。',
      choices: [
        { id: 'safe', text: item.hypothesis },
        { id: 'alternative', text: '原因未確定として追加資料と点検結果を権限者に求める。' },
        { id: 'unsafe', text: '警報だけで原因を断定し、追加調査を省く。' },
      ],
    },
    {
      category: '報告',
      material: '現状の確認範囲は限定的。復旧判断は権限者が行う。',
      question: '報告と次の行動を選ぶ。',
      choices: [
        { id: 'safe', text: item.followup },
        { id: 'alternative', text: item.alternative + ' 安全措置と未確認事項も報告する。' },
        { id: 'unsafe', text: '確認していない復旧結果を報告し、案件を完了する。' },
      ],
    },
  ];
  const stage = stages[attempt.answers.length];
  return stage ? { fictional: true, ...stage } : null;
}

function answerStage(input, scope, answer) {
  const attempt = restoreAttempt(input, scope);
  if (attempt.completed || !nextStage(attempt, scope)) throw new Error('No pending stage');
  return restoreAttempt({ ...attempt, answers: [...attempt.answers, answer] }, scope);
}

function evaluateAttempt(input, scope) {
  const attempt = restoreAttempt(input, scope);
  if (attempt.answers.length !== 3) throw new Error('Exercise is incomplete');
  const item = findCase(attempt.id);
  const criticalSafetyError = attempt.answers[0] === 'unsafe';
  const scores = attempt.answers.map((answer) => (answer === 'unsafe' ? 0 : 1));
  return {
    fictional: true,
    passed: scores.every(Boolean),
    criticalSafetyError,
    scores: { safety: scores[0], technical: scores[1], reporting: scores[2] },
    report: {
      observed: item.situation + ' ' + item.evidence,
      hypothesis: item.hypothesis,
      nextAction: item.followup,
      alternative: item.alternative,
      safety: '権限者への連絡、安全確保、未確認事項の明示。実設備への操作指示ではない。',
    },
    learningCompleted: attempt.completed,
  };
}

function finishAttempt(input, scope, confirmed) {
  const attempt = restoreAttempt(input, scope);
  if (confirmed !== true || attempt.answers.length !== 3) {
    throw new Error('Explicit completion required');
  }
  return { ...attempt, completed: true };
}

export { startAttempt, restoreAttempt, nextStage, answerStage, evaluateAttempt, finishAttempt };
