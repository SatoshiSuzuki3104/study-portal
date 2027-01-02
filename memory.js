const nexusMemoryJstDate = (() => {
  let formatter;
  return (date = new Date()) => {
    formatter ??= new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date);
  };
})();

/* Shared microphone controller: standard recognition for user-facing controls, explicit consent before any external processing. */
const nexusVoicePractice = (() => {
  let active = null,
    oralActive = false;
  let probe = null;
  let practiceConsent = false;
  let lastVoiceError = '未検出';
  async function diagnostics() {
    const nav = window.navigator;
    let permission = '取得不可';
    try {
      const result = await nav?.permissions?.query({ name: 'microphone' });
      permission =
        { granted: '許可済み', denied: '拒否', prompt: '未許可・確認待ち' }[result?.state] ||
        '取得不可';
    } catch (_) {}
    return [
      '音声認識API：' + (speechClass() ? '対応' : '非対応'),
      '安全な接続：' + (window.isSecureContext ? 'はい' : 'いいえ'),
      'マイク権限：' + permission,
      '入力レベル測定API：' +
        (nav?.mediaDevices?.getUserMedia && (window.AudioContext || window.webkitAudioContext)
          ? '対応'
          : '非対応'),
      'ネット接続：' +
        (nav?.onLine === false ? 'オフライン' : 'オンライン表示（認識サービスへの接続は未確認）'),
      '直近の認識エラー：' + lastVoiceError,
      '次の確認：入力レベル測定で音声が検出されるか確認。Windowsは入力欄でWin＋Hも利用できます。',
    ].join('\n');
  }
  function authorizePractice() {
    if (!speechClass()) return false;
    if (!practiceConsent)
      practiceConsent =
        window.confirm?.(
          'このページでの架空の認知練習では、課題開始後に自動でマイクを起動します。音声は外部認識サービスへ送信される場合があります。練習内容のみ話してください。このページを閉じるまで許可しますか？',
        ) === true;
    return practiceConsent;
  }
  const isAppleMobile = () =>
    /iPhone|iPad|iPod/.test(window.navigator?.userAgent || '') ||
    (window.navigator?.platform === 'MacIntel' && window.navigator?.maxTouchPoints > 1);
  const speechClass = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  function cancel(message = 'マイクを中止しました。再試行できます。') {
    if (typeof message !== 'string') message = 'マイクを中止しました。再試行できます。';
    if (probe) probe.stop(message);
    const r = active;
    active = null;
    if (r) {
      r.nexusClearTimer?.();
      try {
        r.abort();
      } catch (_) {}
      r.nexusStatus?.(message);
      r.nexusEnded?.(false);
    }
  }
  function owns(owner) {
    return active?.nexusOwner === owner || probe?.owner === owner;
  }
  function cancelOwner(owner) {
    if (owns(owner)) cancel();
  }
  async function prepare(status) {
    const S = speechClass();
    if (!S || typeof S.available !== 'function') {
      status('端末内音声認識非対応。文字入力を使用してください。');
      return;
    }
    try {
      const state = await S.available({ langs: ['ja-JP'], processLocally: true });
      if (state === 'available') {
        status('端末内日本語音声認識を利用できます。');
        return;
      }
      if (
        (state === 'downloadable' || state === 'downloading') &&
        typeof S.install === 'function'
      ) {
        status(
          (await S.install({ langs: ['ja-JP'], processLocally: true }))
            ? '日本語音声認識を準備しました。'
            : '準備できませんでした。',
        );
        return;
      }
      status('端末内音声認識は利用できません。');
    } catch (_) {
      status('音声認識の準備に失敗しました。');
    }
  }
  function start(target, status, options = {}) {
    if (active || oralActive || probe || document.hidden || options.allowed?.() === false) {
      status('別の音声入力中、または現在は開始できません。');
      return false;
    }
    const S = speechClass();
    if (!S) {
      status(
        'この環境では音声入力を利用できません。WindowsはWin＋H、スマートフォンはキーボードの音声入力も利用できます。',
      );
      return false;
    }
    let r;
    try {
      r = new S();
      if (!options.remote && !('processLocally' in r)) {
        status('端末内音声認識非対応。模擬問題ではブラウザ標準認識を選択できます。');
        return false;
      }
      if (
        options.remote &&
        (options.allowRemote !== true ||
          (options.practiceSession === true && !options.sensitive
            ? !practiceConsent
            : !window.confirm?.(
                options.sensitive
                  ? '音声が外部の認識サービスへ送信される場合があります。日記や個人情報の入力は慎重に判断し、機密情報は話さないでください。今回の音声入力を許可しますか？（拒否した場合は文字入力できます）'
                  : '音声が外部の認識サービスへ送信される場合があります。練習内容のみを話してください。今回の音声入力を許可しますか？',
              )))
      ) {
        status('外部音声認識を開始しませんでした。');
        return false;
      }
      if (nexusSpeechOutput.busy()) {
        status('読み上げ終了後にマイクを開始してください。');
        return false;
      }
      if ('processLocally' in r) r.processLocally = !options.remote;
      r.lang = 'ja-JP';
      const shortMode = options.remote && isAppleMobile();
      r.continuous = !shortMode;
      r.interimResults = true;
      const initial = target.value;
      let transcript = '',
        confirmed = '',
        provisional = '';
      active = r;
      r.nexusEnded = options.ended;
      r.nexusStatus = (message) =>
        status(
          message +
            (provisional ? ' 認識途中の文章も回答欄に残しています。確認・訂正してください。' : ''),
        );
      r.nexusOwner = options.owner || target;
      r.nexusStopping = false;
      r.nexusStarted = false;
      let watchdog = null;
      const clearWatchdog = () => {
        if (watchdog !== null) window.clearTimeout?.(watchdog);
        watchdog = null;
      };
      const manualEdit = () => cancel('手入力を検出したためマイクを終了しました。');
      target.addEventListener?.('input', manualEdit);
      r.nexusEnded = (ok) => {
        target.removeEventListener?.('input', manualEdit);
        options.ended?.(ok, { natural: r.nexusNatural === true, shortMode });
      };
      r.nexusClearTimer = clearWatchdog;
      const arm = (ms, message) => {
        clearWatchdog();
        watchdog =
          window.setTimeout?.(() => {
            if (active !== r) return;
            cancel(message);
          }, ms) ?? null;
      };
      const idle = () => {
        if (r.nexusStopping) return;
        arm(
          options.maxDuration ? options.maxDuration + 10000 : 30000,
          '音声認識から応答がありません。マイクを解放しました。再試行するかキーボード音声入力を使ってください。',
        );
      };
      const valid = () => active === r && options.allowed?.() !== false;
      let captureStarted = false;
      const notifyCapture = () => {
        if (!captureStarted) {
          captureStarted = true;
          options.captureStarted?.();
        }
      };
      r.onstart = () => {
        if (valid() && !r.nexusStopping) {
          r.nexusStarted = true;
          idle();
          status(
            shortMode
              ? 'iPhone互換モード：短い一文を話してください。自動終了後、続けて開始できます。'
              : '認識開始。話してください。',
          );
        }
      };
      r.onaudiostart = () => {
        if (valid() && !r.nexusStopping) {
          r.nexusStarted = true;
          idle();
          notifyCapture();
          status('マイク接続済み。話してください。');
        }
      };
      r.onspeechstart = () => {
        if (valid() && !r.nexusStopping) {
          r.nexusStarted = true;
          idle();
          status('音声を検出しました。文字起こし中…');
        }
      };
      r.onresult = (e) => {
        if (!valid()) return;
        r.nexusStarted = true;
        if (!r.nexusStopping) notifyCapture();
        idle();
        const final = [],
          interim = [];
        for (let i = 0; i < e.results.length; i++) {
          const result = e.results[i];
          (result.isFinal ? final : interim).push(result[0].transcript);
        }
        const nextConfirmed = final.join(' ').trim();
        const nextProvisional = interim.join(' ').trim();
        // A final-only event may merely retract the pending tail. Keep the last
        // visible words until the recognizer supplies a replacement or the user edits them.
        if (nextConfirmed || nextProvisional) {
          if (nextConfirmed !== confirmed || nextProvisional) {
            confirmed = nextConfirmed;
            provisional = nextProvisional;
          }
        }
        const next = [confirmed, provisional].filter(Boolean).join(' ');
        if (next !== transcript) {
          transcript = next;
          target.value = (initial + (initial && transcript ? ' ' : '') + transcript).slice(
            0,
            options.maxLength || 2000,
          );
          options.changed?.();
        }
        if (r.nexusStopping) return;
        status(
          provisional
            ? '認識中（未確定の文字も回答欄に反映済み）'
            : '文字起こし反映済み。終了後に確認してください。',
        );
      };
      r.onerror = (e) => {
        if (active !== r) return;
        active = null;
        clearWatchdog();
        try {
          r.abort();
        } catch (_) {}
        const messages = {
          'not-allowed':
            'マイク権限が拒否されました。アドレスバーのサイト設定とOSのマイク権限を確認してください。',
          'service-not-allowed':
            '音声認識を利用できません。サイトと端末のマイク権限を確認してください。WindowsではWin＋Hで回答欄に入力できます。',
          'language-not-supported':
            '端末内日本語言語パックが未導入または非対応です。日本語音声認識を準備してください。',
          'audio-capture': 'マイクが見つかりません。OSの入力デバイスを確認してください。',
          'no-speech':
            '音声を検出できませんでした。入力レベルと既定のマイクを確認してください。Windowsでは回答欄にWin＋H、スマートフォンではキーボードのマイクも利用できます。',
          network: '音声認識サービスの通信に失敗しました。',
          aborted: '音声入力を中止しました。',
        };
        lastVoiceError = Object.prototype.hasOwnProperty.call(messages, e?.error)
          ? e.error
          : 'unknown';
        status(
          (messages[e?.error] || '音声認識に失敗しました。') +
            ' [' +
            (e?.error || 'unknown') +
            ']' +
            (provisional ? ' 認識途中の文章は回答欄に残しています。確認・訂正してください。' : ''),
        );
        r.nexusEnded?.(false);
      };
      r.onend = () => {
        if (active !== r) return;
        active = null;
        clearWatchdog();
        status(
          provisional
            ? '音声終了。認識途中の文章も残しました。確認・訂正してから採点してください。'
            : transcript
              ? shortMode
                ? '一文の認識終了。続きはもう一度開始してください。'
                : '音声終了。誤認識があれば訂正してから採点してください。'
              : '文字起こしがありません。マイク設定・言語パックを確認してください。',
        );
        r.nexusNatural = !r.nexusStopping;
        r.nexusEnded?.(Boolean(transcript));
      };
      status('マイク開始要求中。許可を確認してください。');
      arm(
        25000,
        'マイク許可後も認識開始の応答がありません。セッションを解除しました。Safariで直接開くか、キーボード音声入力を試してください。',
      );
      r.start();
      return true;
    } catch (e) {
      if (active === r) cancel();
      lastVoiceError = [
        'NotAllowedError',
        'InvalidStateError',
        'NotSupportedError',
        'SecurityError',
        'AbortError',
      ].includes(e?.name)
        ? e.name
        : 'start-failed';
      status('マイクを開始できません。' + (e?.name ? ' [' + e.name + ']' : ''));
      return false;
    }
  }
  function finish(status, owner) {
    if (owner && !owns(owner)) {
      status?.('この欄のマイクは停止しています。');
      return false;
    }
    if (probe) {
      probe.stop('マイク入力確認を終了しました。');
      status?.('マイク入力確認を終了しました。');
      return true;
    }
    const r = active;
    if (!r) {
      status?.('マイクは停止しています。');
      return false;
    }
    if (r.nexusStopping || !r.nexusStarted) {
      cancel('マイクを中止しました。再試行できます。');
      status?.('マイクを中止しました。再試行できます。');
      return true;
    }
    r.nexusStopping = true;
    r.nexusClearTimer?.();
    r.nexusStatus?.('マイク終了中（再度押すと強制終了）。');
    if (status && status !== r.nexusStatus) status('マイク終了中（再度押すと強制終了）。');
    try {
      r.stop();
      if (active === r) {
        const timer = window.setTimeout?.(() => {
          if (active === r) cancel('終了応答がないためマイクを解放しました。再試行できます。');
        }, 1500);
        r.nexusClearTimer = () => window.clearTimeout?.(timer);
      }
    } catch (_) {
      cancel('マイクを中止しました。再試行できます。');
    }
    return true;
  }
  async function checkLevel(status, owner) {
    if (active || oralActive || probe || document.hidden || nexusSpeechOutput.busy()) {
      status('先に音声入力を終了してください。');
      return;
    }
    const media = window.navigator?.mediaDevices;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!media?.getUserMedia || !Audio) {
      status('このブラウザでは入力レベル確認が利用できません。');
      return;
    }
    let stream = null,
      context = null,
      timer = null,
      interval = null,
      closed = false;
    let peak = 0;
    const stop = (message) => {
      if (closed) return;
      closed = true;
      window.clearTimeout(timer);
      window.clearInterval(interval);
      for (const track of stream?.getTracks() || []) {
        try {
          track.stop();
        } catch (_) {}
      }
      if (context) {
        try {
          context.close().catch(() => {});
        } catch (_) {}
      }
      probe = null;
      status(message);
    };
    probe = { stop, owner };
    try {
      context = new Audio();
      const resume = context.resume();
      resume.catch(() => {});
      status('マイクの許可を確認してください。入力レベルのみを端末内で測定します。');
      timer = window.setTimeout(
        () => stop('マイク許可・入力開始の応答がありません。再試行できます。'),
        25000,
      );
      const input = await media.getUserMedia({ audio: true, video: false });
      if (closed) {
        input.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = input;
      await resume;
      if (closed) return;
      if (context.state && context.state !== 'running') {
        stop('音声処理が開始できませんでした。再試行してください。');
        return;
      }
      window.clearTimeout(timer);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      status('5秒間、普通の声で話してください。録音・送信はしません。');
      interval = window.setInterval(() => {
        try {
          analyser.getFloatTimeDomainData(samples);
        } catch (_) {
          stop('入力レベルの測定に失敗しました。再試行してください。');
          return;
        }
        const rms = Math.sqrt(
          samples.reduce((sum, value) => sum + value * value, 0) / samples.length,
        );
        peak = Math.max(peak, rms);
        status('入力レベル：' + Math.round(Math.min(1, rms * 5) * 100) + '%（目安）');
      }, 150);
      timer = window.setTimeout(
        () =>
          stop(
            peak >= 0.008
              ? 'マイク入力を検出しました。認識できない場合は音声認識サービス側の問題が考えられます。'
              : '入力信号が弱い、または未検出です。マイク・Bluetooth・サイト権限を確認してください。',
          ),
        5000,
      );
    } catch (e) {
      stop('マイク入力確認に失敗しました。 [' + (e?.name || 'unknown') + ']');
    }
  }
  window.addEventListener('pagehide', cancel);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel();
  });
  return {
    prepare,
    authorizePractice,
    diagnostics,
    start,
    finish,
    cancel,
    busy: () => !!active || !!probe,
    checkLevel,
    owns,
    cancelOwner,
    setOralActive: (value) => {
      oralActive = value;
    },
  };
})();
/* One output session at a time; never cancel an idle synthesis engine. */
const nexusSpeechOutput = (() => {
  let current = null;
  const engine = () => window.speechSynthesis;
  const localVoice = () =>
    engine()
      ?.getVoices()
      ?.find((v) => /^ja(?:-|$)/i.test(v.lang) && v.localService);
  const warm = () => {
    try {
      engine()?.getVoices();
    } catch (_) {}
  };
  function cancel(owner) {
    if (!current || (owner && current.owner !== owner)) return;
    const session = current;
    current = null;
    clearTimeout(session.timer);
    if (session.utterance) {
      session.utterance.onstart = null;
      session.utterance.onend = null;
      session.utterance.onerror = null;
      try {
        engine()?.cancel();
      } catch (_) {}
    }
  }
  function speak(owner, text, rate, status, ended, failed) {
    if (nexusVoicePractice.busy() || (current && current.owner !== owner)) {
      failed('別の音声処理中です。先に終了してください。');
      return;
    }
    cancel(owner);
    const synth = engine(),
      U = window.SpeechSynthesisUtterance;
    if (!synth || !U) {
      failed('音声非対応です。文字表示で練習できます。');
      return;
    }
    const session = { owner, timer: null, utterance: null, retries: 0 };
    current = session;
    const valid = () => current === session;
    const fail = (message) => {
      if (!valid()) return;
      cancel(owner);
      failed(message);
    };
    const play = (voice) => {
      if (!valid()) return;
      clearTimeout(session.timer);
      const u = new U(text);
      session.utterance = u;
      u.lang = 'ja-JP';
      u.rate = rate;
      u.voice = voice;
      let started = false;
      const live = () => valid() && session.utterance === u;
      const recover = () => {
        if (!live()) return;
        if (session.retries++ >= 1) {
          fail('読み上げが開始しませんでした。もう一度課題を開始するか文字表示を選んでください。');
          return;
        }
        u.onstart = u.onend = u.onerror = null;
        session.utterance = null;
        clearTimeout(session.timer);
        try {
          synth.cancel();
        } catch (_) {}
        status('読み上げを再試行しています…');
        session.timer = setTimeout(() => play(voice), 150);
      };
      u.onstart = () => {
        if (!live()) return;
        started = true;
        clearTimeout(session.timer);
        status('読み上げ中。聞き終えてから回答してください。');
        session.timer = setTimeout(
          () => fail('読み上げが完了しませんでした。文字表示でも練習できます。'),
          45000,
        );
      };
      u.onend = () => {
        if (!live()) return;
        clearTimeout(session.timer);
        current = null;
        ended();
      };
      u.onerror = () => {
        if (!live()) return;
        if (!started) recover();
        else fail('読み上げに失敗しました。文字表示でも練習できます。');
      };
      status('読み上げ開始待ち…');
      session.timer = setTimeout(recover, 5000);
      try {
        if (synth.paused) synth.resume();
        synth.speak(u);
      } catch (_) {
        recover();
      }
    };
    const deadline = Date.now() + 2500;
    const waitVoice = () => {
      if (!valid()) return;
      let voice;
      try {
        voice = localVoice();
      } catch (_) {}
      if (voice) {
        play(voice);
        return;
      }
      if (Date.now() >= deadline) {
        fail(
          '端末内の日本語音声が見つかりません。もう一度課題を開始するか文字表示を選んでください。',
        );
        return;
      }
      status('日本語音声を準備中…');
      session.timer = setTimeout(waitVoice, 100);
    };
    waitVoice();
  }
  warm();
  return { speak, cancel, warm, busy: () => !!current, owns: (owner) => current?.owner === owner };
})();
function nexusVoiceButton(node) {
  node.classList.add('primary');
  node.style.backgroundColor = '#087f5b';
  node.style.borderColor = '#087f5b';
  node.style.color = '#ffffff';
  node.style.fontWeight = '700';
  return node;
}
function nexusVoiceDigits(value) {
  const text = value.normalize('NFKC').replace(/[\s、。,.・\-]/g, '');
  const pairs = [
    ['ゼロ', '0'],
    ['れい', '0'],
    ['零', '0'],
    ['いち', '1'],
    ['一', '1'],
    ['に', '2'],
    ['二', '2'],
    ['さん', '3'],
    ['三', '3'],
    ['よん', '4'],
    ['し', '4'],
    ['四', '4'],
    ['ご', '5'],
    ['五', '5'],
    ['ろく', '6'],
    ['六', '6'],
    ['なな', '7'],
    ['しち', '7'],
    ['七', '7'],
    ['はち', '8'],
    ['八', '8'],
    ['きゅう', '9'],
    ['く', '9'],
    ['九', '9'],
  ];
  let out = '',
    i = 0;
  const ordered = pairs.sort((a, b) => b[0].length - a[0].length);
  while (i < text.length) {
    if (/[0-9]/.test(text[i])) {
      out += text[i++];
      continue;
    }
    const hit = ordered.find(([word]) => text.startsWith(word, i));
    if (!hit) return null;
    out += hit[1];
    i += hit[0].length;
  }
  return out || null;
}
function nexusVoiceNormalize(value) {
  return value.normalize('NFKC').replace(/[\s、。,.！？!?・]/g, '');
}
async function nexusVoiceGrade(question, criteria, answer, signal) {
  const model = document.getElementById('nexusVoiceModel')?.value.trim() || '';
  const token = document.getElementById('nexusVoiceToken')?.value.trim() || '';
  if (
    !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,100}$/.test(model) ||
    /cloud/i.test(model) ||
    !/^[a-f0-9]{64}$/.test(token)
  )
    throw Error('AI音声実務テストのモデル名とトークンを設定してください。');
  const res = await fetch('http://127.0.0.1:8765/v1/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    signal,
    body: JSON.stringify({ model, question, criteria, answer }),
  });
  if (!res.ok) throw Error('ローカルAI接続エラー');
  const data = await res.json();
  if (
    data.model !== model ||
    data.version !== '1.0.0' ||
    data.uncertain !== false ||
    !Array.isArray(data.items) ||
    data.items.length !== criteria.length
  )
    throw Error('採点不確実または形式不正。記録しません。');
  const seen = new Set(),
    normalized = nexusVoiceNormalize(answer);
  const items = data.items
    .map((x) => {
      if (
        !Number.isInteger(x?.id) ||
        x.id < 1 ||
        x.id > criteria.length ||
        seen.has(x.id) ||
        ![0, 1, 2].includes(x.score) ||
        typeof x.evidence !== 'string' ||
        typeof x.feedback !== 'string' ||
        (x.score > 0 &&
          (!nexusVoiceNormalize(x.evidence) ||
            !normalized.includes(nexusVoiceNormalize(x.evidence))))
      )
        throw Error('採点根拠が不正。記録しません。');
      seen.add(x.id);
      return { id: x.id, score: x.score, feedback: x.feedback.slice(0, 500) };
    })
    .sort((a, b) => a.id - b.id);
  return { items, model };
}

/* Study Portal: private, non-diagnostic recall practice; explicit local microphone/AI. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id),
    p = $('memoryPane'),
    key = 'sp410.memory.local.v1';
  if (!p) return;
  const types = {
    forward: '数字の順唱',
    backward: '数字の逆唱',
    sentence: '短文の復唱',
    instruction: '業務指示の再現',
    story: '説明の要点・Teach-back',
    review: '間隔を空けた想起',
  };
  const words = [
    'りんご',
    '時計',
    '傘',
    '机',
    '電車',
    '手袋',
    '窓',
    '鉛筆',
    '山',
    '封筒',
    '花',
    '鍵',
    '靴',
    '橋',
    '本',
    '皿',
    '鳥',
    '帽子',
    '雲',
    '箱',
    '鏡',
    '船',
    '椅子',
    '茶碗',
    '石',
    '犬',
    '財布',
    '新聞',
  ];
  const things = [
    '照明器具',
    '点検記録',
    '設備台帳',
    '図面',
    'ポンプの仕様書',
    '工事写真',
    '参考見積',
    '検査記録',
    '分電盤の資料',
    '工程表',
    '照度測定表',
    '空調設備の資料',
  ];
  const actions = [
    '確認してください',
    '一覧にまとめてください',
    '担当者に提出してください',
    '記載漏れを確認してください',
  ];
  const times = [
    '今日の午後３時まで',
    '明日の午前１０時まで',
    '金曜日の正午まで',
    '今日の終業まで',
  ];
  const people = ['係長', '担当者', '先輩職員', 'チーム'];
  const stories = [
    [
      'ポンプは水を移動させる装置です。流量は単位時間に流れる水の量です。揚程は水に与えるエネルギーを高さで表したものです。',
      ['水を移動', '流量＝単位時間の水量', '揚程＝エネルギーを高さで表す'],
    ],
    [
      '断熱材は熱の移動を抑えます。換気は室内の汚染物質を排出します。どちらも室内環境に関係します。',
      ['断熱＝熱移動を抑える', '換気＝汚染物質を排出', '室内環境に関係'],
    ],
    [
      '変圧器は交流電圧を変換します。電磁誘導を利用します。周波数は基本的に変わりません。',
      ['交流電圧を変換', '電磁誘導', '周波数は基本的に不変'],
    ],
    [
      '気温が露点まで下がると水蒸気が凝結しやすくなります。雲や霧は小さな水滴などでできています。霧は地表近くに生じます。',
      ['露点まで低下すると凝結', '雲や霧＝小さな水滴など', '霧＝地表近く'],
    ],
    [
      '点検記録は設備の状態を把握する資料です。異常があれば内容と時刻を記録します。必要に応じて責任者に報告します。',
      ['設備の状態把握', '異常の内容と時刻', '必要に応じ責任者へ報告'],
    ],
    [
      '工事写真は施工状況を確認する資料です。完成後に見えなくなる部分も記録します。写真と図面を照合すると位置が分かります。',
      ['施工状況の確認', '隠れる部分を記録', '図面と照合して位置を確認'],
    ],
  ];
  const pick = (a) => a[Math.floor(Math.random() * a.length)],
    shuffle = (a) => {
      a = [...a];
      for (let i = a.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
  const day = nexusMemoryJstDate;
  const plus = (d, n) => {
    let t = new Date(d + 'T12:00:00Z');
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  };
  let data = { records: [], levels: {}, cards: [] },
    q = null,
    stage = 'idle',
    timer = null,
    token = 0,
    storeOK = true;
  let voiceUsed = false,
    voiceGradeAbort = null,
    autoVoiceArmed = false;
  let series = null,
    nextTimer = null,
    revealPending = false,
    micElapsedTimer = null,
    micStartedAt = null;
  let reconnectTimer = null,
    reconnectCount = 0;
  function clearReconnect() {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
      setMicState('off');
    }
  }
  function setMicState(state) {
    const label = $('memVoiceState');
    const startButton = $('memVoiceStartButton');
    if (micElapsedTimer !== null) clearInterval(micElapsedTimer);
    micElapsedTimer = null;
    if (state === 'on') micStartedAt = Date.now();
    else if (state === 'off') micStartedAt = null;
    const update = () => {
      if (label)
        label.textContent =
          state === 'on'
            ? '● マイクON｜' + Math.floor((Date.now() - micStartedAt) / 1000) + '秒'
            : state === 'pending'
              ? 'マイク開始待ち'
              : state === 'stopping'
                ? 'マイク終了中'
                : 'マイクOFF';
    };
    if (label) label.style.color = state === 'on' ? 'var(--accent, #087f5b)' : 'inherit';
    if (startButton) {
      startButton.disabled = state !== 'off';
      startButton.textContent = state === 'on' ? 'マイク入力中' : 'マイク入力';
    }
    update();
    if (state === 'on') micElapsedTimer = setInterval(update, 1000);
  }
  function endSeries(message = '') {
    clearTimeout(nextTimer);
    nextTimer = null;
    series = null;
    if ($('memSeriesStatus')) $('memSeriesStatus').textContent = message;
  }
  function showSeries() {
    if (series && $('memSeriesStatus'))
      $('memSeriesStatus').textContent = '連続練習：' + (series.done + 1) + ' / 5問';
  }
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null');
    if (raw && Array.isArray(raw.records) && Array.isArray(raw.cards) && raw.levels) data = raw;
  } catch (e) {
    storeOK = false;
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      $('memStorage').textContent = 'このブラウザ内に保存済み（クラウド同期なし）';
    } catch (e) {
      $('memStorage').textContent = '保存できませんでした。JSONを書き出してください。';
    }
  }
  function node(tag, text, cl) {
    let n = document.createElement(tag);
    n.textContent = text;
    if (cl) n.className = cl;
    return n;
  }
  function btn(text, fn) {
    let b = node('button', text, 'small');
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function setStatus(t) {
    $('memStatus').textContent = t;
  }
  function currentLevel(type) {
    return Math.min(
      type === 'forward' || type === 'backward' ? 8 : type === 'sentence' ? 4 : 3,
      Math.max(
        type === 'forward' || type === 'backward' ? 2 : 1,
        Number(data.levels[type]?.level) || (type === 'forward' ? 3 : type === 'backward' ? 2 : 1),
      ),
    );
  }
  function due() {
    return data.cards.filter((c) => c.due <= day());
  }
  function make(type, l) {
    if (type === 'forward' || type === 'backward') {
      let a = Array.from({ length: l }, () => String(1 + Math.floor(Math.random() * 9)));
      return {
        type,
        l,
        text: a.join('、'),
        answer: (type === 'backward' ? [...a].reverse() : a).join(''),
        parts: [],
      };
    }
    if (type === 'sentence') {
      let a = pick(things),
        b = pick(actions),
        c = pick(times),
        d = pick(people);
      let parts = [a, b];
      if (l >= 2) parts.unshift(c);
      if (l >= 3) parts.splice(parts.length - 1, 0, d + 'と一緒に');
      if (l >= 4) parts.splice(parts.length - 1, 0, '最新版を');
      let text = `${l >= 2 ? c + 'に間に合うよう、' : ''}${l >= 3 ? d + 'と一緒に、' : ''}${a}${l >= 4 ? 'の最新版を' : 'を'}${b}。`;
      return { type, l, text, answer: text, parts: [] };
    }
    if (type === 'instruction') {
      let a = pick(things),
        b = pick(actions),
        c = pick(times),
        d = pick(people),
        parts = [a, b];
      if (l >= 2) parts.unshift(c);
      if (l >= 3) parts.push(d + 'への報告');
      return {
        type,
        l,
        text: `${l >= 2 ? c + 'に間に合うよう、' : ''}${a}を${b}。${l >= 3 ? d + 'に結果を報告してください。' : ''}`,
        parts,
      };
    }
    if (type === 'story') {
      let [text, parts] = pick(stories);
      return { type, l: 1, text, parts };
    }
    let card = due().sort((a, b) => a.due.localeCompare(b.due))[0];
    if (card)
      return {
        type,
        l: 1,
        text: '前に覚えた単語を思い出してください。手がかり：' + card.cue,
        parts: card.words,
        card,
        recall: true,
      };
    let list = shuffle(words).slice(0, 3),
      cue = '単語セット ' + (data.cards.length + 1) + '（' + day() + '）';
    return {
      type,
      l: 1,
      text: list.join('、'),
      parts: list,
      card: {
        id: Date.now() + '-' + Math.random(),
        cue,
        words: list,
        step: 0,
        due: plus(day(), 1),
      },
    };
  }
  function stop() {
    clearReconnect();
    reconnectCount = 0;
    revealPending = false;
    nexusVoicePractice.cancelOwner($('memResponse'));
    setMicState('off');
    if (voiceGradeAbort) voiceGradeAbort.abort();
    voiceGradeAbort = null;
    token++;
    clearTimeout(timer);
    nexusSpeechOutput.cancel(p);
  }
  function reset(keepSeries = false) {
    if (keepSeries !== true) endSeries();
    else {
      clearTimeout(nextTimer);
      nextTimer = null;
    }
    autoVoiceArmed = false;
    stop();
    q = null;
    voiceUsed = false;
    stage = 'idle';
    $('memStimulus').textContent = '';
    $('memResponse').value = '';
    $('memResult').replaceChildren();
    $('memResponseBox').hidden = true;
    $('memReveal').hidden = true;
    $('memStart').disabled = false;
    setStatus('課題を選択して開始してください。');
    renderBench413();
  }
  function answerPhase(t) {
    if (!q) return;
    stage = 'answer';
    $('memStimulus').textContent = '';
    $('memResponseBox').hidden = false;
    $('memReveal').hidden = false;
    $('memReveal').disabled = false;
    setStatus(
      t || '画面を見ずに声に出して復唱し、回答を入力するか、口頭回答後に答え合わせしてください。',
    );
    if (autoVoiceArmed) {
      autoVoiceArmed = false;
      if (!p.hidden && !document.hidden && $('memAutoVoice')?.checked) {
        if (!startLegacyVoice(true))
          setStatus('自動マイクを開始できません。緑のマイク入力を押すか、文字で回答してください。');
      }
    }
  }
  function present(visual) {
    if (!q) return;
    const id = token;
    stage = 'present';
    $('memResponseBox').hidden = true;
    $('memReveal').hidden = true;
    $('memResult').replaceChildren();
    $('memStimulus').textContent = '';
    if (q.recall) {
      $('memStimulus').textContent = q.text;
      answerPhase();
      $('memStimulus').textContent = q.text;
      return;
    }
    q.modality = visual ? 'visual' : 'audio';
    if (visual) {
      $('memStimulus').textContent = q.text;
      setStatus('表示中。消えたら復唱してください。');
      timer = setTimeout(
        () => {
          if (id === token) answerPhase();
        },
        q.type === 'forward' || q.type === 'backward'
          ? q.l * 1000
          : Math.max(3500, q.text.length * 150),
      );
      return;
    }
    nexusSpeechOutput.speak(
      p,
      q.text,
      q.type === 'forward' || q.type === 'backward' ? 0.72 : 0.9,
      setStatus,
      () => {
        if (id === token && stage === 'present') answerPhase();
      },
      (message) => {
        if (id !== token || stage !== 'present') return;
        stage = 'ready';
        $('memStart').disabled = false;
        endSeries('音声の問題により連続練習を停止しました。');
        setStatus(message);
      },
    );
  }
  function start(continueSeries = false) {
    if (
      (nexusVoicePractice.busy() && !nexusVoicePractice.owns($('memResponse'))) ||
      (nexusSpeechOutput.busy() && !nexusSpeechOutput.owns(p))
    ) {
      setStatus('別の音声処理中です。先に終了してください。');
      endSeries('連続練習を終了しました。');
      return;
    }
    reset(continueSeries === true);
    showSeries();
    autoVoiceArmed =
      !p.hidden &&
      !document.hidden &&
      !!$('memAutoVoice')?.checked &&
      nexusVoicePractice.authorizePractice();
    let type = $('memType').value;
    const fixed = $('memFixed413').value;
    q = make(
      type,
      fixed !== 'auto' && ['forward', 'backward', 'sentence', 'instruction'].includes(type)
        ? Number(fixed)
        : currentLevel(type),
    );
    q.fixed = fixed !== 'auto' && ['forward', 'backward', 'sentence', 'instruction'].includes(type);
    $('memStart').disabled = true;
    if (q.recall) {
      q.modality = 'delayed';
      present(false);
    } else present($('memModality').value === 'visual');
  }
  function reveal() {
    if (stage !== 'answer' || !q) return;
    clearReconnect();
    if (voiceGradeAbort) {
      setStatus('採点中です。');
      return;
    }
    if (nexusVoicePractice.owns($('memResponse'))) {
      revealPending = true;
      $('memReveal').disabled = true;
      setMicState('stopping');
      nexusVoicePractice.finish(setStatus, $('memResponse'));
      return;
    }
    if (nexusVoicePractice.busy()) {
      setStatus('別の音声入力を終了してください。');
      return;
    }
    revealPending = false;
    stage = 'grading';
    $('memReveal').disabled = true;
    let out = $('memResult');
    out.replaceChildren();
    out.append(node('h3', '答え合わせ'));
    if (q.answer) out.append(node('p', q.answer, 'mem-answer'));
    if (q.parts.length) out.append(node('p', '確認する要素：' + q.parts.join(' ／ ')));
    if (q.type === 'forward' || q.type === 'backward') {
      let v = nexusVoiceDigits($('memResponse').value);
      if (v) {
        let good = v === q.answer;
        out.append(node('p', good ? '一致しました。' : '一致しませんでした。'));
        record(good ? 1 : 0, 1, voiceUsed ? 'speech-exact' : 'typed');
        return;
      }
      out.append(node('p', '口頭回答を自分で判定してください。'));
      out.append(
        btn('一致した', () => record(1, 1, 'self')),
        btn('一致しなかった', () => record(0, 1, 'self')),
      );
      return;
    }
    if (q.type === 'sentence' && $('memResponse').value.trim()) {
      const good = nexusVoiceNormalize($('memResponse').value) === nexusVoiceNormalize(q.answer);
      out.append(
        node(
          'p',
          good
            ? '文が一致しました。'
            : '文字列が一致しません。漢字・読みの違いは誤判定の可能性があります。',
        ),
      );
      if (good) {
        record(1, 1, voiceUsed ? 'speech-exact' : 'typed');
        return;
      }
    }
    out.append(
      node(
        'p',
        q.type === 'sentence'
          ? '文全体を正確に復唱できたかを自己採点してください。'
          : '答えを見る前に思い出せた要素だけを選択してください。',
      ),
    );
    if (q.type === 'sentence') {
      out.append(
        btn('正確に復唱', () => record(1, 1, 'self')),
        btn('一部違った／忘れた', () => record(0, 1, 'self')),
      );
      return;
    }
    let checks = q.parts.map((s, i) => {
      let lab = node('label', '');
      lab.className = 'mem-check';
      let cb = document.createElement('input');
      cb.type = 'checkbox';
      lab.append(cb, document.createTextNode(s));
      out.append(lab);
      return cb;
    });
    out.append(
      btn('採点して記録', () =>
        record(checks.filter((c) => c.checked).length, checks.length, 'self'),
      ),
    );
  }
  function methodLabel(method) {
    return (
      {
        self: '自己採点',
        typed: '入力一致',
        'speech-exact': '音声・照合',
        'local-ai': 'ローカルAI',
      }[method] || method
    );
  }
  function record(score, max, method, model) {
    if (stage !== 'grading' || !q) return;
    stage = 'done';
    let t = q.type,
      full = score === max;
    let extra =
      t === 'review'
        ? {
            recall: !!q.recall,
            ...(q.recall && q.card.lastStudyDay
              ? {
                  intervalDays: Math.round(
                    (Date.parse(day()) - Date.parse(q.card.lastStudyDay)) / 86400000,
                  ),
                }
              : {}),
          }
        : {};
    data.records.push({
      day: day(),
      type: t,
      level: q.l,
      score,
      max,
      method,
      ...(model ? { model, rubricVersion: 1 } : {}),
      modality: q.modality || 'unknown',
      ...extra,
    });
    if (!q.fixed && ['forward', 'backward', 'sentence', 'instruction'].includes(t)) {
      let l = q.l,
        old = data.levels[t] || {},
        streak = full ? (old.streak || 0) + 1 : 0,
        fail = full ? 0 : (old.fail || 0) + 1;
      if (streak >= 2) {
        l++;
        streak = 0;
      }
      if (fail >= 2) {
        l--;
        fail = 0;
      }
      data.levels[t] = {
        level: Math.max(
          t === 'forward' || t === 'backward' ? 2 : 1,
          Math.min(t === 'forward' || t === 'backward' ? 8 : t === 'sentence' ? 4 : 3, l),
        ),
        streak,
        fail,
      };
    }
    if (t === 'review') {
      q.card.lastStudyDay = day();
      if (q.recall) {
        q.card.step = full ? Math.min(3, q.card.step + 1) : 0;
        q.card.due = plus(day(), [1, 3, 7, 14][q.card.step]);
      } else {
        data.cards.push(q.card);
      }
    }
    save();
    $('memResult').append(
      node(
        'p',
        `記録：${score}/${max}　${methodLabel(method)}。${t === 'review' ? ' 次回想起：' + q.card.due : ''}`,
      ),
    );
    $('memResult')
      .querySelectorAll('button,input')
      .forEach((n) => (n.disabled = true));
    $('memStart').disabled = false;
    $('memReveal').hidden = true;
    setStatus('終了。疲れていればここで休んでください。');
    render();
    if (series) {
      series.done++;
      if (series.done >= 5) endSeries('連続練習：5 / 5問 完了');
      else {
        const currentToken = token;
        $('memSeriesStatus').textContent =
          '連続練習：' + series.done + ' / 5問 完了。7秒後に次の課題（中止で停止）。';
        nextTimer = setTimeout(() => {
          if (series && token === currentToken && stage === 'done' && !p.hidden && !document.hidden)
            start(true);
          else endSeries('連続練習を停止しました。');
        }, 7000);
      }
    }
  }
  function render() {
    let today = data.records.filter((r) => r.day === day());
    $('memToday').textContent = today.length + '回';
    $('memDue').textContent = due().length + 'セット';
    $('memDays').textContent = new Set(data.records.map((r) => r.day)).size + '日';
    let root = $('memHistory');
    root.replaceChildren();
    for (let t of Object.keys(types)) {
      let r = data.records.filter((x) => x.type === t),
        a = r.slice(-10),
        s = a.reduce((n, x) => n + x.score, 0),
        m = a.reduce((n, x) => n + x.max, 0);
      let row = node('div', '', 'mem-history-row');
      row.append(
        node('strong', types[t]),
        node(
          'span',
          r.length ? `${r.length}回｜直近${a.length}回 ${s}/${m}（難度・方式が混在）` : '未記録',
          'muted',
        ),
      );
      root.append(row);
    }
    let h = $('memRecent');
    h.replaceChildren();
    for (let r of data.records.slice(-20).reverse())
      h.append(
        node(
          'div',
          `${r.day}　${types[r.type]}　難度${r.level}　${r.score}/${r.max}　${r.modality === 'audio' ? '音声' : r.modality === 'visual' ? '文字' : '遅延想起'}・${methodLabel(r.method)}`,
          'muted',
        ),
      );
    renderBench413();
  }
  /* 4.1.3: reference values and practice-only benchmarks. Existing records are read without migration. */
  const benchmark413 = {
    forward: {
      levels: [2, 3, 4, 5, 6, 7, 8],
      goal: '6桁で安定 → 7桁 → 8桁',
      desc: ['入門', '基礎', '基礎練習', '中間目標', '次の目標', '発展目標', '現行上限'],
      ref: '31〜40歳：平均6.38桁、SD 1.09',
      source: 'https://pubmed.ncbi.nlm.nih.gov/22689311/',
    },
    backward: {
      levels: [2, 3, 4, 5, 6, 7, 8],
      goal: '5桁で安定 → 6桁 → 7〜8桁',
      desc: ['入門', '基礎', '中間目標', '次の目標', '発展目標', '発展', '現行上限'],
      ref: '31〜40歳：平均5.16桁、SD 1.04',
      source: 'https://pubmed.ncbi.nlm.nih.gov/22689311/',
    },
    sentence: {
      levels: [1, 2, 3, 4],
      goal: 'Lv.4で直近10問中8問以上を正確に復唱',
      desc: ['対象・作業', '期限を追加', '共同作業者を追加', '最新版という条件を追加'],
      ref: '同一課題の成人標準値は未確認。文の復唱には意味・音韻処理が関与する。',
      source: 'https://pubmed.ncbi.nlm.nih.gov/26374330/',
    },
    instruction: {
      levels: [1, 2, 3],
      goal: 'Lv.3で10問中8問以上を全要素再現。重要な実務指示はメモと照合。',
      desc: ['2要素：対象・作業', '3要素：期限を追加', '4要素：報告先を追加'],
      ref: '同一課題の成人標準値は未確認。Teach-backは理解を確かめる方法で、職務適性の検査ではない。',
      source: 'https://www.ahrq.gov/health-literacy/improve/precautions/tool5.html',
    },
    story: {
      levels: [1],
      goal: '3要点すべてを再現できる問題を直近10問中8問以上。要点再現率90%以上も目安。',
      desc: ['3要点：説明を自分の言葉で再現'],
      ref: '同一課題の成人標準値は未確認。AHRQのTeach-backは理解確認手法。',
      source: 'https://www.ahrq.gov/health-literacy/improve/precautions/tool5.html',
    },
    review: {
      levels: [1, 3, 7, 14],
      goal: '実際に14日以上空けた想起で、10回中8回以上3語すべてを再現',
      desc: ['翌日', '3日以上', '7日以上', '14日以上（現行の最大予定間隔）'],
      ref: '分散学習と想起練習の有効性は研究で支持されるが、日数や達成率は独自設定。',
      source: 'https://doi.org/10.1038/s44159-022-00089-1',
    },
  };
  function benchLevelName413(t, l) {
    return t === 'forward' || t === 'backward'
      ? l + '桁'
      : t === 'review'
        ? l + '日以上'
        : 'Lv.' + l;
  }
  function benchStats413(rs) {
    let a = rs.slice(-10),
      full = a.filter((r) => r.score === r.max).length,
      days = new Set(a.map((r) => r.day)).size,
      stable = a.length === 10 && full >= 8;
    return {
      n: a.length,
      full,
      days,
      stable,
      status: !a.length
        ? '未記録'
        : a.length < 10
          ? '測定中（' + a.length + '/10回）'
          : stable
            ? days >= 2
              ? '安定習得・複数日'
              : '安定習得・同一日'
            : full >= 6
              ? '習得中'
              : '練習継続',
    };
  }
  function renderBench413() {
    let root = $('memBench413'),
      sel = $('memFixed413');
    if (!root || !sel) return;
    let t = $('memType').value,
      b = benchmark413[t],
      digit = t === 'forward' || t === 'backward',
      adaptive = ['forward', 'backward', 'sentence', 'instruction'].includes(t);
    if (sel.dataset.type !== t) {
      sel.dataset.type = t;
      sel.replaceChildren(new Option('自動調整（従来どおり）', 'auto'));
      if (adaptive)
        for (let l of b.levels)
          sel.append(new Option(benchLevelName413(t, l) + ' 固定練習', String(l)));
    }
    $('memFixedBox413').hidden = !adaptive;
    root.replaceChildren();
    root.append(
      node('h3', '達成基準・現在の成績'),
      node(
        'p',
        types[t] +
          '｜現行上限：' +
          (t === 'review' ? '予定間隔14日・3語' : benchLevelName413(t, b.levels.at(-1))),
      ),
    );
    let ref = node('div', '', 'mem-bench-ref413');
    ref.append(
      node(
        'strong',
        digit ? '研究参考値（イタリア成人・標準検査）' : '研究・公的資料から分かること',
      ),
      node('p', b.ref),
    );
    let link = node('a', digit ? 'Monaco et al. (2013)・原典' : '参考資料・原典');
    link.href = b.source;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    ref.append(link);
    if (digit) {
      ref.append(
        node(
          'p',
          '20〜90歳の健常成人362人全体。31〜40歳の平均と標準偏差（Table 3）。提示速度・言語・採点がPortalと異なるため、直接比較・偏差値・診断には使えません。',
          'muted',
        ),
      );
      let details = node('details', '');
      details.append(node('summary', '全年齢層の研究参考値'));
      let table = node('table', '', 'mem-bench-table413');
      let head = node('tr', '');
      for (let v of ['年齢', '順唱平均', '逆唱平均']) head.append(node('th', v));
      table.append(head);
      for (let vals of [
        ['20〜30', '6.47', '5.07'],
        ['31〜40', '6.38', '5.16'],
        ['41〜50', '6.12', '4.68'],
        ['51〜60', '5.80', '4.66'],
        ['61〜70', '5.70', '4.15'],
        ['71〜80', '5.39', '3.92'],
        ['81〜90', '4.92', '3.60'],
      ]) {
        let tr = node('tr', '');
        for (let v of vals) tr.append(node('td', v));
        table.append(tr);
      }
      details.append(table);
      ref.append(details);
    }
    root.append(ref);
    root.append(
      node('h4', 'Portal独自の練習目標（医学的基準ではありません）'),
      node('p', b.goal),
      node(
        'p',
        '安定習得＝同一難度・提示方式・採点方式の直近10回で8回以上全問正解。複数日とは直近10回が2日以上にまたがる場合。2回連続正解の難度上昇とは別の指標です。',
        'muted',
      ),
    );
    let rs = data.records.filter(
        (r) => r.type === t && Number.isFinite(r.score) && Number.isFinite(r.max) && r.max > 0,
      ),
      groups =
        t === 'review'
          ? [['遅延想起', 'delayed', 'self']]
          : digit
            ? [
                ['音声・入力一致', 'audio', 'typed'],
                ['音声・自己採点', 'audio', 'self'],
                ['文字・入力一致', 'visual', 'typed'],
                ['文字・自己採点', 'visual', 'self'],
              ]
            : [
                ['音声・自己採点', 'audio', 'self'],
                ['文字・自己採点', 'visual', 'self'],
              ];
    if (t === 'review')
      root.append(
        node(
          'p',
          '実経過日数を記録できた復習のみ集計。1〜2日、3〜6日、7〜13日、14日以上に分類。初回学習と旧版の経過日数不明の記録は除外（履歴は保持）。',
          'muted',
        ),
      );
    else if (adaptive)
      root.append(
        node(
          'p',
          '現在の自動難度：' +
            benchLevelName413(t, currentLevel(t)) +
            '。固定練習では自動難度と連続正誤を変更しません。',
        ),
      );
    for (const modality of t === 'review' ? ['delayed'] : ['audio', 'visual']) {
      groups.push([modality + '・音声照合', modality, 'speech-exact']);
      if (!digit && t !== 'review') {
        for (const model of new Set(
          rs.filter((r) => r.modality === modality && r.method === 'local-ai').map((r) => r.model),
        )) {
          groups.push([modality + '・AI ' + model, modality, 'local-ai', model]);
        }
      }
    }
    for (let [label, modality, method, model] of groups) {
      let sub = rs.filter(
          (r) =>
            r.modality === modality &&
            r.method === method &&
            (method !== 'local-ai' || r.model === model),
        ),
        rows = b.levels.map((l, i) => {
          let v = sub.filter((r) =>
            t === 'review'
              ? r.recall === true &&
                Number.isFinite(r.intervalDays) &&
                r.intervalDays >= l &&
                (i === b.levels.length - 1 || r.intervalDays < b.levels[i + 1])
              : r.level === l,
          );
          return { l, v, ...benchStats413(v) };
        });
      let best = rows.filter((r) => r.v.some((x) => x.score === x.max)).at(-1),
        stable = rows.filter((r) => r.stable).at(-1);
      let detail = node('details', '', 'mem-bench-group413');
      detail.open = t === 'review' || modality === $('memModality').value;
      detail.append(
        node(
          'summary',
          label +
            '｜最高正解：' +
            (best ? benchLevelName413(t, best.l) : '未記録') +
            '｜安定：' +
            (stable ? benchLevelName413(t, stable.l) : '未達成'),
        ),
      );
      let wrap = node('div', '', 'mem-bench-scroll413'),
        table = node('table', '', 'mem-bench-table413'),
        head = node('tr', '');
      for (let v of ['難度', '内容・目標', '全正解（直近10回）', '達成状況'])
        head.append(node('th', v));
      table.append(head);
      for (let [i, r] of rows.entries()) {
        let tr = node('tr', '');
        let detail = r.n ? `${r.full}/${r.n}（${Math.round((r.full / r.n) * 100)}%）` : '—';
        if (t === 'story' || t === 'instruction' || t === 'review') {
          let a = r.v.slice(-10),
            n = a.reduce((v, x) => v + x.score, 0),
            m = a.reduce((v, x) => v + x.max, 0);
          if (m) detail += '／要点 ' + Math.round((n / m) * 100) + '%';
        }
        for (let v of [benchLevelName413(t, r.l), b.desc[i], detail, r.status])
          tr.append(node('td', v));
        table.append(tr);
      }
      wrap.append(table);
      detail.append(wrap);
      root.append(detail);
    }
    root.append(
      node(
        'p',
        '集計はこの端末の練習記録に限ります。実務での適性・認知年齢・IQの判定には使用できません。',
        'muted',
      ),
    );
  }
  function startLegacyVoice(automatic = false, reconnect = false) {
    clearReconnect();
    if (!reconnect) reconnectCount = 0;
    if (stage !== 'answer' || voiceGradeAbort || p.hidden || document.hidden) {
      setStatus('問題の提示・採点が終わってから開始してください。');
      return false;
    }
    if (nexusVoicePractice.busy() || nexusSpeechOutput.busy()) {
      setStatus('別の音声処理中です。');
      return false;
    }
    const id = token;
    setMicState('pending');
    const started = nexusVoicePractice.start($('memResponse'), setStatus, {
      practiceSession: automatic === true,
      remote: true,
      allowRemote: true,
      allowed: () => stage === 'answer',
      changed: () => {
        voiceUsed = true;
      },
      captureStarted: () => setMicState('on'),
      ended: (ok, detail) => {
        setMicState('off');
        if (revealPending) {
          revealPending = false;
          setTimeout(() => {
            if (token !== id || stage !== 'answer' || p.hidden || document.hidden) return;
            $('memReveal').disabled = false;
            if ($('memResponse').value.trim()) reveal();
            else
              setStatus(
                '文字起こしがありません。回答を入力するか、もう一度マイク入力してください。',
              );
          }, 0);
        } else if (
          automatic === true &&
          ok &&
          detail?.natural &&
          detail.shortMode &&
          reconnectCount < 3 &&
          $('memAutoVoice')?.checked &&
          $('memVoiceContinue')?.checked &&
          token === id &&
          stage === 'answer' &&
          !p.hidden &&
          !document.hidden
        ) {
          reconnectCount++;
          setMicState('pending');
          setStatus('続けて話せます。マイク再接続中（' + reconnectCount + '/3）…');
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            setMicState('off');
            if (
              token === id &&
              stage === 'answer' &&
              !p.hidden &&
              !document.hidden &&
              $('memAutoVoice')?.checked &&
              $('memVoiceContinue')?.checked
            )
              startLegacyVoice(true, true);
            else setMicState('off');
          }, 350);
        }
      },
    });
    if (!started) setMicState('off');
    return started;
  }
  const voiceTools = node('div', '');
  const quickRemote = $('memVoiceQuickRemote');
  const quickStop = $('memVoiceQuickStop');
  const quickLevel = $('memVoiceQuickLevel');
  const quickDiagnostic = $('memVoiceDiagnostic');
  if (quickDiagnostic)
    quickDiagnostic.onclick = async () => {
      const output = $('memVoiceDiagnosticResult');
      output.textContent = '確認中…';
      output.textContent = await nexusVoicePractice.diagnostics();
    };
  const quickText = $('memVoiceQuickText');
  const quickStatus = $('memVoiceQuickStatus');
  if (quickRemote && quickStop && quickText && quickStatus) {
    const showQuickStatus = (message) => {
      quickStatus.textContent = message;
    };
    const startQuick = () => {
      if (stage === 'present' || voiceGradeAbort) {
        showQuickStatus('問題提示中・採点中はマイク確認できません。');
        return;
      }
      nexusVoicePractice.start(quickText, showQuickStatus, {
        remote: true,
        allowRemote: true,
        allowed: () => !p.hidden,
      });
    };
    quickRemote.disabled = false;
    quickStop.disabled = false;
    quickRemote.onclick = startQuick;
    nexusVoiceButton(quickRemote);
    quickStop.onclick = () => nexusVoicePractice.finish(showQuickStatus, quickText);
    if (quickLevel) {
      quickLevel.disabled = false;
      quickLevel.onclick = () => {
        if (stage === 'present' || voiceGradeAbort) {
          showQuickStatus('問題提示中・採点中は確認できません。');
          return;
        }
        nexusVoicePractice.checkLevel(showQuickStatus, quickText);
      };
    }
    showQuickStatus(
      'マイク入力を押して話してください。反応しない場合は入力レベルを確認してください。',
    );
  }
  voiceTools.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0';
  const legacyMicStart = nexusVoiceButton(btn('マイク入力', () => startLegacyVoice()));
  legacyMicStart.id = 'memVoiceStartButton';
  const micState = node('span', 'マイクOFF', 'muted');
  micState.id = 'memVoiceState';
  micState.setAttribute('role', 'status');
  voiceTools.append(
    legacyMicStart,
    micState,
    btn('マイク終了', () => {
      autoVoiceArmed = false;
      clearReconnect();
      if (nexusVoicePractice.owns($('memResponse'))) setMicState('stopping');
      nexusVoicePractice.finish(setStatus, $('memResponse'));
    }),
    btn('回答を自動採点', async () => {
      if (stage !== 'answer' || !q || voiceGradeAbort || nexusVoicePractice.busy()) return;
      clearReconnect();
      const answer = $('memResponse').value.trim();
      if (!answer) {
        setStatus('回答を入力してください。');
        return;
      }
      if (['forward', 'backward'].includes(q.type)) {
        if (!nexusVoiceDigits(answer)) {
          setStatus('数字の文字起こしを確認してください。');
          return;
        }
        reveal();
        return;
      }
      if (q.type === 'sentence' && nexusVoiceNormalize(answer) === nexusVoiceNormalize(q.answer)) {
        reveal();
        return;
      }
      if (q.type === 'review') {
        const words = answer
          .normalize('NFKC')
          .split(/[\s、,。・]+/)
          .filter(Boolean)
          .map(nexusVoiceNormalize);
        if (!words.length) return;
        const score = q.parts.filter((w) => words.includes(nexusVoiceNormalize(w))).length;
        stage = 'grading';
        $('memResult').replaceChildren(
          node('p', '正答：' + q.parts.join('、')),
          node(
            'p',
            '単語一致 ' +
              score +
              '/' +
              q.parts.length +
              '。表記や分割が違う場合は採点前に訂正してください。',
          ),
        );
        record(score, q.parts.length, voiceUsed ? 'speech-exact' : 'typed');
        return;
      }
      if (
        voiceGradeAbort ||
        !confirm('模擬回答をPC内AIへ送信します。クラウド機能を無効化済みですか？')
      )
        return;
      const current = q,
        id = token,
        criteria =
          q.type === 'sentence'
            ? ['文を語順・内容とも正確に復唱する：' + q.answer]
            : q.parts.slice();
      const ctrl = new AbortController();
      voiceGradeAbort = ctrl;
      const timeout = setTimeout(() => ctrl.abort(), 120000);
      $('memReveal').disabled = true;
      setStatus('AI採点中。');
      try {
        const result = await nexusVoiceGrade(
          '先に提示した文・指示の再現を採点してください。',
          criteria,
          answer,
          ctrl.signal,
        );
        if (
          ctrl.signal.aborted ||
          token !== id ||
          q !== current ||
          stage !== 'answer' ||
          $('memResponse').value.trim() !== answer
        )
          return;
        const score = result.items.filter((x) => x.score === 2).length;
        stage = 'grading';
        $('memResult').replaceChildren(node('h3', 'AI採点（参考）'));
        result.items.forEach((x) =>
          $('memResult').append(
            node('p', criteria[x.id - 1] + '：' + x.score + '/2　' + x.feedback),
          ),
        );
        record(score, criteria.length, 'local-ai', result.model);
      } catch (e) {
        if (token === id) setStatus(e.message || 'AI採点失敗。記録しません。');
      } finally {
        clearTimeout(timeout);
        if (voiceGradeAbort === ctrl) {
          voiceGradeAbort = null;
          if (stage === 'answer') $('memReveal').disabled = false;
        }
      }
    }),
  );
  voiceTools.id = 'memPracticeVoiceTools';
  $('memResponseBox').before(voiceTools);
  $('memResponseBox').append(
    node(
      'p',
      '緑のマイク入力ボタンで回答します。反応しない場合はWindowsのWin＋Hやスマートフォンのキーボード音声入力も利用できます。音声は外部で処理される場合があるため、開始前に確認します。',
      'muted',
    ),
  );
  $('memFixed413').onchange = reset;
  $('memStart').onclick = () => start(!!series && stage === 'done');
  $('memSeriesStart').onclick = () => {
    if (stage !== 'idle' && stage !== 'done' && stage !== 'ready') return;
    endSeries();
    series = { done: 0 };
    start(true);
  };
  $('memSeriesStop').onclick = () => {
    endSeries('連続練習を停止しました。');
    if (stage === 'present' || stage === 'ready') {
      reset();
      endSeries('連続練習を停止しました。');
    } else if (stage === 'answer') {
      autoVoiceArmed = false;
      clearReconnect();
      revealPending = false;
      nexusVoicePractice.cancelOwner($('memResponse'));
      $('memReveal').disabled = false;
      setStatus('連続練習を停止しました。現在の回答は残しています。');
    }
  };
  $('memAutoVoice')?.addEventListener('change', () => {
    if (!$('memAutoVoice').checked) {
      autoVoiceArmed = false;
      clearReconnect();
    }
  });
  $('memVoiceContinue')?.addEventListener('change', () => {
    if (!$('memVoiceContinue').checked) clearReconnect();
  });
  $('memResponse').addEventListener('input', clearReconnect);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearReconnect();
      endSeries('連続練習を停止しました。');
      autoVoiceArmed = false;
      if (stage === 'present') reset();
    }
  });
  $('memReveal').onclick = reveal;
  $('memCancel').onclick = reset;
  $('memVisual').onclick = () => {
    if (q && stage === 'ready') {
      $('memStart').disabled = true;
      present(true);
    } else setStatus('文字で開始するには提示方法を「文字」に変更して開始してください。');
  };
  $('memType').onchange = reset;
  $('memModality').onchange = reset;
  $('memExport').onclick = () => {
    let url = URL.createObjectURL(
      new Blob([JSON.stringify({ format: 'sp410-memory-v1', ...data }, null, 2)], {
        type: 'application/json',
      }),
    );
    let a = document.createElement('a');
    a.href = url;
    a.download = 'StudyPortal_memory_' + day() + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $('memDelete').onclick = () => {
    if (confirm('この端末の認知・記憶トレーニングの記録だけを削除しますか？')) {
      reset();
      data = { records: [], levels: {}, cards: [] };
      save();
      render();
    }
  };
  $('memCopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('memVoicePrompt').value);
      setStatus('音声モード用プロンプトをコピーしました。');
    } catch (e) {
      $('memVoicePrompt').select();
      setStatus('手動でコピーしてください。');
    }
  };
  if ($('memOpen'))
    $('memOpen').onclick = async () => {
      try {
        await navigator.clipboard.writeText($('memVoicePrompt').value);
      } catch (e) {
        $('memVoicePrompt').select();
        setStatus('手動でコピーしてからChatGPTを開いてください。');
        return;
      }
      window.open('https://chatgpt.com/', '_blank', 'noopener');
      setStatus('コピーしてChatGPTを開きました。');
    };
  window.addEventListener('pagehide', () => {
    endSeries();
    autoVoiceArmed = false;
    stop();
  });
  new MutationObserver(() => {
    if (p.hidden) reset();
  }).observe(p, { attributes: true, attributeFilter: ['hidden'] });
  if (!storeOK) $('memStorage').textContent = '既存の記録の読み込みに失敗しました。';
  render();
  reset();
})();

/* 4.1.1: evidence panel; no changes to practice scoring or storage. */
(() => {
  const select = document.getElementById('memType');
  const box = document.getElementById('memEvidenceBox');
  if (!select || !box) return;
  const update = () => {
    for (const item of box.querySelectorAll('[data-mem-evidence]'))
      item.hidden = item.dataset.memEvidence !== select.value;
  };
  select.addEventListener('change', update);
  update();
})();

/* Cognitive Lab: local-only daily recall, personal retrieval practice and symptom context.
   Independent storage; does not change legacy practice records or clinical scores. */
(() => {
  'use strict';
  const pane = document.getElementById('memoryPane');
  if (!pane || document.getElementById('cognitiveLab')) return;
  const KEY = 'nexus.cognitiveLab.v1',
    LEGACY = 'sp410.memory.local.v1';
  const today = nexusMemoryJstDate;
  const plus = (d, n) => {
    const t = new Date(d + 'T12:00:00Z');
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  };
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  const empty = () => ({ version: 1, daily: {}, cards: [], reviews: [] });
  const el = (tag, text) => {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const button = (text, fn) => {
    const n = el('button', text);
    n.type = 'button';
    n.className = 'small';
    n.addEventListener('click', fn);
    return n;
  };
  const field = (parent, label, tag = 'input', type = 'text') => {
    const l = el('label', label),
      n = el(tag);
    if (tag === 'input') n.type = type;
    if (tag === 'textarea') {
      n.rows = 3;
      n.maxLength = 2000;
    }
    l.style.display = 'block';
    n.style.display = 'block';
    n.style.width = '100%';
    n.style.boxSizing = 'border-box';
    l.append(n);
    parent.append(l);
    return n;
  };
  const note = (parent, s) => {
    const n = el('p', s);
    n.className = 'muted';
    parent.append(n);
    return n;
  };
  const section = (parent, title) => {
    const n = el('section');
    n.style.cssText =
      'border:1px solid var(--border,#64748b55);border-radius:10px;padding:12px;margin:12px 0;min-width:0';
    n.append(el('h3', title));
    parent.append(n);
    return n;
  };
  const actions = (parent, ...nodes) => {
    const n = el('div');
    n.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:10px 0';
    n.append(...nodes);
    parent.append(n);
    return n;
  };
  const root = el('section');
  root.id = 'cognitiveLab';
  root.style.cssText = 'margin:18px 0;min-width:0';
  root.append(el('h2', 'Cognitive Lab｜認知・記憶の研究室'));
  note(
    root,
    '日常生活で使える記憶・説明・予定管理を練習します。診断、IQ、認知年齢、治療効果の判定には使えません。記録はこのブラウザのみ。共有端末では個人情報や職場の機密を入力しないでください。',
  );
  const status = note(root, '');
  status.setAttribute('role', 'status');
  const say = (s) => {
    status.textContent = s;
  };
  function read() {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const v = JSON.parse(raw);
    if (
      v?.version !== 1 ||
      !v.daily ||
      typeof v.daily !== 'object' ||
      Array.isArray(v.daily) ||
      !Array.isArray(v.cards) ||
      !Array.isArray(v.reviews)
    )
      throw Error('保存データの形式が不正です');
    return v;
  }
  function load() {
    try {
      return read();
    } catch (e) {
      say('読み込みできません。既存データを保護するため保存を停止します。');
      return null;
    }
  }
  function change(fn) {
    try {
      const v = read();
      fn(v);
      localStorage.setItem(KEY, JSON.stringify(v));
      say('このブラウザに保存しました。');
      return true;
    } catch (e) {
      say('保存できませんでした：' + e.message);
      return false;
    }
  }
  const optional = (n, min, max) => {
    if (n.value.trim() === '') return null;
    const v = Number(n.value);
    if (!Number.isFinite(v) || v < min || v > max) throw Error('数値の範囲を確認してください');
    return v;
  };
  const setNumber = (n, min, max, step = 1) => {
    n.min = min;
    n.max = max;
    n.step = step;
    n.placeholder = '未入力可';
  };
  const daily = section(root, '1｜日常の記憶・体調');
  note(
    daily,
    '昨日の出来事を何も見ずに思い出してから、昨日残した記録と照合します。思い出せない日は空欄で構いません。',
  );
  const date = field(daily, '記録日', 'input', 'date');
  date.value = today();
  date.max = today();
  const sleep = field(daily, '睡眠時間（時間）', 'input', 'number');
  setNumber(sleep, 0, 24, 0.25);
  const fatigue = field(daily, '疲労感（0＝なし、10＝非常に強い）', 'input', 'number');
  setNumber(fatigue, 0, 10);
  const focus = field(daily, '集中の実感（0＝困難、10＝良好）', 'input', 'number');
  setNumber(focus, 0, 10);
  const loadMinutes = field(daily, '本日の認知練習時間（分・任意）', 'input', 'number');
  setNumber(loadMinutes, 0, 1440);
  const worsening = field(daily, '前日・前々日の活動後に症状が悪化したか', 'select');
  for (const [v, t] of [
    ['', '未回答'],
    ['no', 'いいえ'],
    ['yes', 'はい'],
    ['unsure', '分からない'],
  ]) {
    const o = el('option', t);
    o.value = v;
    worsening.append(o);
  }
  const recall = field(daily, '昨日の出来事：先に思い出したこと', 'textarea');
  const prior = el('pre');
  prior.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
  prior.hidden = true;
  daily.append(prior);
  const match = field(daily, '昨日の記録と照合した自己評価（0〜3件）', 'input', 'number');
  setNumber(match, 0, 3);
  const event = field(daily, '今日の出来事（最大3件を目安に、場所・行動・印象）', 'textarea');
  const teach = field(daily, '今日学んだことを資料なしで自分の言葉で説明', 'textarea');
  const plan = field(daily, '明日行うこと・外部メモで確認すること', 'textarea');
  let dailyGradeAbort = null;
  const dailyVoiceResult = note(daily, '');
  const dailyMicStatus = note(
    daily,
    'マイク入力は外部処理への同意が必要です。機密情報は入力しないでください。',
  );
  dailyMicStatus.setAttribute('role', 'status');
  for (const [target, label] of [
    [recall, '昨日の想起'],
    [event, '今日の出来事'],
    [teach, '技術説明'],
    [plan, '予定'],
  ]) {
    actions(
      daily,
      nexusVoiceButton(
        button(label + '：マイク入力', () => {
          if (oralBusy || dailyGradeAbort) {
            dailyMicStatus.textContent = '採点・照合中です。';
            return;
          }
          nexusVoicePractice.start(target, (s) => (dailyMicStatus.textContent = s), {
            owner: daily,
            remote: true,
            allowRemote: true,
            sensitive: true,
            allowed: () => !pane.hidden,
          });
        }),
      ),
      button('マイク終了', () =>
        nexusVoicePractice.finish((s) => (dailyMicStatus.textContent = s), daily),
      ),
    );
  }
  actions(
    daily,
    button('過去の記録とAI照合（任意）', async () => {
      if (nexusVoicePractice.busy() || oralBusy || dailyGradeAbort) return;
      const day = date.value,
        answer = recall.value.trim();
      if (!day || day > today()) {
        dailyVoiceResult.textContent = '記録日を確認してください。';
        return;
      }
      const reference = load()?.daily[plus(day, -1)]?.event;
      if (!answer || typeof reference !== 'string' || !reference.trim()) {
        dailyVoiceResult.textContent = '回答と前日の記録が必要です。';
        return;
      }
      const criteria = reference
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (criteria.length > 3 || criteria.some((s) => s.length > 450)) {
        dailyVoiceResult.textContent = '前日の記録を最大3行・各450文字以内で整理してください。';
        return;
      }
      if (
        !confirm(
          '個人的な記録と回答をこのPCのローカルAIに送ります。機密情報を含まず、クラウド機能が無効であることを確認してください。',
        )
      )
        return;
      const ctrl = new AbortController();
      dailyGradeAbort = ctrl;
      const timeout = setTimeout(() => ctrl.abort(), 120000);
      dailyVoiceResult.textContent = '照合中…';
      try {
        const result = await nexusVoiceGrade(
          '記録済みの出来事と回答の内容一致だけを評価する。記録外の出来事の真偽は判定しない。',
          criteria,
          answer,
          ctrl.signal,
        );
        if (ctrl.signal.aborted || date.value !== day || recall.value.trim() !== answer) return;
        const full = result.items.filter((x) => x.score === 2).length;
        dailyVoiceResult.textContent =
          '記録との一致：' +
          full +
          '/' +
          criteria.length +
          '（AI参考値・真偽の判定ではない）。自己評価欄には自動上書きしません。';
        change((v) => {
          if (!Array.isArray(v.dailyVoiceReviews)) v.dailyVoiceReviews = [];
          v.dailyVoiceReviews.push({
            day,
            points: full,
            max: criteria.length,
            model: result.model,
            method: 'local-ai',
            rubricVersion: 1,
          });
        });
      } catch (e) {
        if (!ctrl.signal.aborted) dailyVoiceResult.textContent = e.message || '照合できません。';
      } finally {
        clearTimeout(timeout);
        if (dailyGradeAbort === ctrl) dailyGradeAbort = null;
      }
    }),
  );
  function fillDaily() {
    nexusVoicePractice.cancelOwner(daily);
    if (dailyGradeAbort) dailyGradeAbort.abort();
    dailyGradeAbort = null;
    dailyVoiceResult.textContent = '';
    const d = load()?.daily[date.value] || {};
    for (const [n, k] of [
      [sleep, 'sleep'],
      [fatigue, 'fatigue'],
      [focus, 'focus'],
      [loadMinutes, 'minutes'],
      [worsening, 'worsening'],
      [recall, 'recall'],
      [match, 'match'],
      [event, 'event'],
      [teach, 'teach'],
      [plan, 'plan'],
    ])
      n.value = d[k] ?? '';
    prior.hidden = true;
    prior.textContent = '';
  }
  date.addEventListener('change', fillDaily);
  actions(
    daily,
    button('昨日の記録を照合', () => {
      if (!date.value || date.value > today()) {
        say('日付を確認してください。');
        return;
      }
      const v = load();
      if (!v) return;
      prior.textContent = v.daily[plus(date.value, -1)]?.event || '昨日の記録はありません。';
      prior.hidden = false;
    }),
    button('日常記録を保存', () => {
      if (nexusVoicePractice.busy() || dailyGradeAbort) {
        say('音声入力・照合を終了してから保存してください。');
        return;
      }
      try {
        if (!date.value || date.value > today()) throw Error('日付を確認してください');
        const d = {
          sleep: optional(sleep, 0, 24),
          fatigue: optional(fatigue, 0, 10),
          focus: optional(focus, 0, 10),
          minutes: optional(loadMinutes, 0, 1440),
          worsening: worsening.value,
          recall: recall.value,
          match: optional(match, 0, 3),
          event: event.value,
          teach: teach.value,
          plan: plan.value,
        };
        if (d.match !== null && !Number.isInteger(d.match))
          throw Error('照合件数は整数で入力してください');
        if (
          change((v) => {
            v.daily[date.value] = d;
          })
        ) {
          renderStats();
          refreshDelayed();
          renderDailyMenu();
        }
      } catch (e) {
        say(e.message);
      }
    }),
  );
  note(
    daily,
    '疲労や活動後の症状悪化がある日は、課題を減らすか休止してください。未実施は失敗として扱いません。持続する強い疲労や記憶の問題は医療機関に相談してください。',
  );
  const dailyMenu = section(root, '1-B｜今日の練習メニュー');
  dailyMenu.id = 'cognitiveDailyMenu';
  note(
    dailyMenu,
    '保存済みの今日の体調を参考にした任意の練習案です。医学的な判定ではありません。疲れや症状悪化を感じたらいつでも休止してください。',
  );
  const menuBody = el('div');
  dailyMenu.append(menuBody);
  const practiceTypes = [
    ['recall', '過去の出来事の想起'],
    ['cards', '期限が来た暗記カード'],
    ['oral', '業務指示・説明・報告'],
    ['transfer', '応用課題'],
    ['other', 'その他の認知練習'],
  ];
  const timeType = field(dailyMenu, '計測する練習', 'select');
  for (const [value, label] of practiceTypes) {
    const option = el('option', label);
    option.value = value;
    timeType.append(option);
  }
  const timeDisplay = note(dailyMenu, '');
  timeDisplay.id = 'cognitivePracticeTime';
  const timeHistory = note(dailyMenu, '');
  let timeRun = null,
    timeAccumulated = 0,
    timeDay = null,
    timeTicker = null;
  const elapsedPractice = () =>
    timeAccumulated + (timeRun === null ? 0 : performance.now() - timeRun);
  function renderPracticeTimer() {
    const seconds = Math.floor(elapsedPractice() / 1000);
    timeDisplay.textContent =
      (timeRun === null ? '停止中' : '計測中') +
      '｜' +
      Math.floor(seconds / 60) +
      '分' +
      (seconds % 60) +
      '秒';
    timeType.disabled = timeRun !== null || timeAccumulated > 0;
    timeStart.disabled = timeRun !== null;
    timePause.disabled = timeRun === null;
    timeSave.disabled = timeRun !== null || seconds < 1;
    timeReset.disabled = timeRun === null && timeAccumulated === 0;
  }
  function pausePracticeTimer() {
    if (timeRun !== null) timeAccumulated = elapsedPractice();
    timeRun = null;
    if (timeTicker !== null) clearInterval(timeTicker);
    timeTicker = null;
    renderPracticeTimer();
  }
  function resetPracticeTimer() {
    pausePracticeTimer();
    timeAccumulated = 0;
    timeDay = null;
    renderPracticeTimer();
  }
  const timeStart = button('計測開始・再開', () => {
    if (timeRun !== null || document.hidden || pane.hidden) return;
    if (timeDay !== null && timeDay !== today()) {
      say('日付が変わりました。前の計測を保存またはリセットしてください。');
      return;
    }
    timeDay = today();
    timeRun = performance.now();
    timeTicker = setInterval(() => {
      if (today() !== timeDay) pausePracticeTimer();
      else renderPracticeTimer();
    }, 1000);
    renderPracticeTimer();
  });
  const timePause = button('計測を一時停止', pausePracticeTimer);
  const timeSave = button('練習時間を保存', () => {
    const seconds = Math.floor(timeAccumulated / 1000);
    if (timeRun !== null || seconds < 1 || !timeDay) return;
    if (
      change((v) => {
        if (!Array.isArray(v.practiceTimeReviews)) v.practiceTimeReviews = [];
        v.practiceTimeReviews.push({ day: timeDay, type: timeType.value, seconds });
      })
    ) {
      resetPracticeTimer();
      renderDailyMenu();
    }
  });
  const timeReset = button('計測をリセット', () => {
    if (confirm('未保存の計測時間を破棄しますか？')) resetPracticeTimer();
  });
  actions(dailyMenu, timeStart, timePause, timeSave, timeReset);
  note(
    dailyMenu,
    '計測は任意です。別の画面やタブに移動すると停止します。手入力した練習時間とは合算しません。',
  );
  function renderDailyMenu() {
    menuBody.replaceChildren();
    const v = load();
    if (!v) return;
    const d = v.daily[today()];
    const dueCount = v.cards.filter((c) => c.due <= today()).length;
    const hasFatigue = Number.isFinite(d?.fatigue) && d.fatigue >= 0 && d.fatigue <= 10;
    if (d?.worsening === 'yes' || (hasFatigue && d.fatigue >= 7)) {
      note(menuBody, '休止を優先：無理に課題を進めず、必要なら外部メモで予定を確認してください。');
    } else if (!hasFatigue || d?.worsening !== 'no') {
      note(menuBody, '体調未確認：今日の体調を確認し、無理のない範囲で練習してください。');
    } else {
      note(menuBody, d.fatigue >= 4 ? '軽めの練習案（任意）' : '今日の練習案（任意）');
      note(menuBody, '過去の出来事を1件思い出す');
      if (dueCount) note(menuBody, '期限が来たカードを1枚復習（残り ' + dueCount + '枚）');
      if (d.fatigue < 4) note(menuBody, '業務指示・説明の練習を1題');
    }
    const rows = Array.isArray(v.practiceTimeReviews) ? v.practiceTimeReviews : [];
    const current = rows.filter((row) => row.day === today() && Number.isFinite(row.seconds));
    const total = current.reduce((sum, row) => sum + Math.max(0, row.seconds), 0);
    timeHistory.textContent =
      '今日の計測記録：' +
      current.length +
      '件・' +
      Math.floor(total / 60) +
      '分' +
      (total % 60) +
      '秒';
  }
  renderPracticeTimer();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pausePracticeTimer();
  });
  window.addEventListener('pagehide', pausePracticeTimer);
  new MutationObserver(() => {
    if (pane.hidden) pausePracticeTimer();
  }).observe(pane, { attributes: true, attributeFilter: ['hidden'] });

  const delayed = section(root, '1-A｜過去の出来事を思い出す');
  delayed.id = 'cognitiveDelayedRecall';
  note(
    delayed,
    '過去に自分で記録した出来事を、日付だけを手がかりに思い出します。思い出せない場合も練習として記録できます。記録のない日は出題しません。',
  );
  const recallDate = field(delayed, '思い出す日付', 'select');
  const delayedAnswer = field(delayed, '思い出したこと（空欄でも照合できます）', 'textarea');
  const delayedStatus = note(delayed, '');
  delayedStatus.setAttribute('role', 'status');
  const delayedReference = el('pre');
  delayedReference.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
  delayedReference.hidden = true;
  delayed.append(delayedReference);
  const delayedHistory = el('div');
  let delayedSession = null;
  const delayedSay = (s) => (delayedStatus.textContent = s);
  const beginDelayed = button('想起を開始', () => {
    if (delayedSession || nexusVoicePractice.busy()) return;
    const v = load(),
      sourceDate = recallDate.value,
      reference = v?.daily[sourceDate]?.event;
    if (!v || typeof reference !== 'string' || !reference.trim() || sourceDate >= today()) {
      delayedSay('過去の記録がある日付を選択してください。');
      return;
    }
    const reviews = Array.isArray(v.eventRecallReviews) ? v.eventRecallReviews : [];
    if (reviews.some((x) => x.sourceDate === sourceDate && x.day === today())) {
      delayedSay('この日付は本日すでに照合済みです。別の日付を選択してください。');
      return;
    }
    delayedSession = { sourceDate, reference, day: today(), revealed: false };
    delayedAnswer.value = '';
    recallDate.disabled = true;
    beginDelayed.disabled = true;
    delayedAnswer.disabled = false;
    delayedMic.disabled = false;
    delayedReveal.disabled = false;
    delayedSay('記録を見ずに思い出してください。分からない部分を推測する必要はありません。');
  });
  const delayedMic = nexusVoiceButton(
    button('マイク入力', () => {
      if (!delayedSession || delayedSession.revealed) return;
      nexusVoicePractice.start(delayedAnswer, delayedSay, {
        owner: delayed,
        remote: true,
        allowRemote: true,
        sensitive: true,
        allowed: () => !pane.hidden && !!delayedSession && !delayedSession.revealed,
      });
    }),
  );
  const delayedReveal = button('記録を表示して照合', () => {
    if (!delayedSession || delayedSession.revealed) return;
    if (nexusVoicePractice.busy()) {
      delayedSay('マイクを終了してから照合してください。');
      return;
    }
    delayedSession.revealed = true;
    delayedAnswer.readOnly = true;
    delayedMic.disabled = true;
    delayedReveal.disabled = true;
    delayedReference.textContent = delayedSession.reference;
    delayedReference.hidden = false;
    for (const b of delayedScores) b.disabled = false;
    delayedSay('当時の記録と比べて自己評価してください。記録外の出来事の真偽は判定しません。');
  });
  const delayedScores = [
    [0, '思い出せなかった'],
    [0.5, '一部思い出せた'],
    [1, 'ほぼすべて思い出せた'],
  ].map(([score, label]) =>
    button(label, () => {
      const session = delayedSession;
      if (!session?.revealed) return;
      if (session.day !== today()) {
        delayedSay('日付が変わりました。中止して新たに練習してください。');
        return;
      }
      const ok = change((v) => {
        if (v.daily[session.sourceDate]?.event !== session.reference)
          throw Error('元の記録が更新されました。練習をやり直してください');
        if (!Array.isArray(v.eventRecallReviews)) v.eventRecallReviews = [];
        const alreadyReviewed = v.eventRecallReviews.some(
          (x) => x.sourceDate === session.sourceDate && x.day === session.day,
        );
        if (alreadyReviewed) throw Error('本日の照合は保存済みです');
        v.eventRecallReviews.push({
          sourceDate: session.sourceDate,
          day: session.day,
          interval: days(session.sourceDate, session.day),
          score,
          method: 'self',
        });
      });
      if (ok) {
        resetDelayed();
        refreshDelayed();
        delayedSay('自己評価を保存しました。回答文は新たに保存していません。');
      }
    }),
  );
  function resetDelayed() {
    nexusVoicePractice.cancelOwner(delayed);
    delayedSession = null;
    recallDate.disabled = false;
    beginDelayed.disabled = false;
    delayedAnswer.value = '';
    delayedAnswer.readOnly = false;
    delayedAnswer.disabled = true;
    delayedMic.disabled = true;
    delayedReveal.disabled = true;
    delayedReference.hidden = true;
    delayedReference.textContent = '';
    for (const b of delayedScores) b.disabled = true;
  }
  function refreshDelayed() {
    const v = load();
    if (!v) {
      resetDelayed();
      beginDelayed.disabled = true;
      delayedSay('記録を読み込めません。');
      return;
    }
    const reviews = Array.isArray(v.eventRecallReviews) ? v.eventRecallReviews : [];
    if (delayedSession && v.daily[delayedSession.sourceDate]?.event !== delayedSession.reference) {
      resetDelayed();
      delayedSay('元の記録が変更されたため練習を中止しました。');
    }
    if (!delayedSession) {
      const previous = recallDate.value;
      const available = Object.keys(v.daily)
        .filter(
          (d) =>
            /^\d{4}-\d{2}-\d{2}$/.test(d) &&
            d < today() &&
            Number.isFinite(days(d, today())) &&
            typeof v.daily[d]?.event === 'string' &&
            v.daily[d].event.trim() &&
            !reviews.some((x) => x.sourceDate === d && x.day === today()),
        )
        .sort()
        .reverse();
      recallDate.replaceChildren();
      for (const d of available) {
        const option = el('option', d + '（' + days(d, today()) + '日前）');
        option.value = d;
        recallDate.append(option);
      }
      recallDate.value = available.includes(previous)
        ? previous
        : available.find((d) => days(d, today()) >= 7) || available[0] || '';
      beginDelayed.disabled = !available.length;
      if (!available.length) delayedSay('出題できる未照合の過去記録はありません。');
    }
    delayedHistory.replaceChildren();
    delayedHistory.append(el('h4', '日数別の想起練習（自己評価）'));
    for (const [min, max, label] of [
      [1, 6, '1〜6日'],
      [7, 13, '7〜13日'],
      [14, 29, '14〜29日'],
      [30, Infinity, '30日以上'],
    ]) {
      const group = reviews.filter(
        (x) => x.interval >= min && x.interval <= max && [0, 0.5, 1].includes(x.score),
      );
      note(
        delayedHistory,
        label +
          '：' +
          (group.length
            ? Math.round((100 * group.reduce((sum, x) => sum + x.score, 0)) / group.length) +
              '%（' +
              group.length +
              '回）'
            : '未記録'),
      );
    }
    note(delayedHistory, '自己評価の平均であり、記憶能力の診断値ではありません。');
  }
  actions(
    delayed,
    beginDelayed,
    delayedMic,
    button('マイク終了', () => nexusVoicePractice.finish(delayedSay, delayed)),
    delayedReveal,
    button('中止（記録しない）', () => {
      resetDelayed();
      refreshDelayed();
      delayedSay('練習を中止しました。');
    }),
  );
  actions(delayed, ...delayedScores);
  delayed.append(delayedHistory);
  resetDelayed();
  refreshDelayed();
  new MutationObserver(() => {
    if (pane.hidden) {
      nexusVoicePractice.cancelOwner(delayed);
    } else {
      refreshDelayed();
    }
  }).observe(pane, { attributes: true, attributeFilter: ['hidden'] });
  const cards = section(root, '2｜自分の知識を間隔反復');
  note(
    cards,
    '資格学習や業務知識から、問題と正答を自分で登録します。回答を見る前に思い出し、照合して採点します。',
  );
  const front = field(cards, '問題・手がかり', 'textarea'),
    back = field(cards, '正答・要点', 'textarea');
  const explanation = field(cards, '元のChatGPT解説URL（任意）', 'input', 'url');
  explanation.placeholder = 'https://chatgpt.com/c/…';
  function chatUrl(value) {
    if (!value || !value.trim()) return '';
    try {
      const u = new URL(value.trim());
      if (
        u.protocol !== 'https:' ||
        !['chatgpt.com', 'chat.openai.com'].includes(u.hostname) ||
        u.username ||
        u.password ||
        u.port ||
        !/^\/(?:c\/[^/]+|share\/[^/]+|g\/[^/]+\/c\/[^/]+)\/?$/.test(u.pathname)
      )
        throw Error();
      return u.origin + u.pathname;
    } catch (_) {
      throw Error('ChatGPTの会話URL（/c/ または /share/）を入力してください。');
    }
  }
  note(
    cards,
    '元の会話URLを登録すると、間違えた際にその解説へ戻れます。共有リンクの作成は不要です。会話の閲覧権限はChatGPT側に従います。',
  );
  actions(
    cards,
    button('復習カードを登録', () => {
      const f = front.value.trim(),
        b = back.value.trim();
      if (!f || !b) {
        say('問題と正答を入力してください。');
        return;
      }
      let explanationUrl;
      try {
        explanationUrl = chatUrl(explanation.value);
      } catch (e) {
        say(e.message);
        return;
      }
      if (
        change((v) =>
          v.cards.push({
            id: globalThis.crypto?.randomUUID?.() || String(Date.now()) + '-' + Math.random(),
            front: f,
            back: b,
            explanationUrl,
            step: 0,
            due: plus(today(), 1),
            lastStudy: today(),
          }),
        )
      ) {
        front.value = '';
        back.value = '';
        explanation.value = '';
        renderCards();
        renderStats();
      }
    }),
  );

  const starterCatalog = [
    [
      'si-atm',
      '共通・物理',
      '重要数値',
      '標準大気圧 1 atm は何 hPa？',
      '1013.25 hPa（101325 Pa、定義値）。実際の海面気圧とは異なる。',
      'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors',
    ],
    [
      'si-c',
      '共通・物理',
      '重要数値',
      '真空中の光速 c は？',
      '299792458 m/s（厳密値）。概算は 3.00×10⁸ m/s。',
      'https://www.nist.gov/pml/special-publication-330/sp-330-section-2',
    ],
    [
      'si-k',
      '共通・物理',
      '重要数値',
      'ボルツマン定数 k は？',
      '1.380649×10⁻²³ J/K（厳密値）。',
      'https://www.nist.gov/pml/special-publication-330/sp-330-section-2',
    ],
    [
      'si-g',
      '共通・物理',
      '重要数値',
      '標準重力加速度 gₙ は？',
      '9.80665 m/s²（定義値）。概算9.81 m/s²。',
      'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8',
    ],
    ['si-kwh', '共通・物理', '単位換算', '1 kWh は何 MJ？', '3.6 MJ。1 kW×3600 s = 3.6×10⁶ J。'],
    [
      'si-temp',
      '共通・物理',
      '単位換算',
      '摂氏温度 t から絶対温度 T への換算は？',
      'T[K] = t[℃] + 273.15。温度差は 1 K = 1 ℃。',
    ],
    [
      'el-ohm',
      '電験・電気',
      '公式',
      'オームの法則（抵抗が一定）は？',
      'V = RI。V[V]、R[Ω]、I[A]。',
    ],
    ['el-dc', '電験・電気', '公式', '直流抵抗の消費電力は？', 'P = VI = I²R = V²/R [W]。純抵抗。'],
    [
      'el-3p',
      '電験・電気',
      '公式',
      '平衡三相交流の有効電力（線間電圧・線電流）は？',
      'P = √3 V_L I_L cosφ [W]。正弦波・平衡三相、実効値。',
    ],
    [
      'el-q',
      '電験・電気',
      '公式',
      '正弦波単相交流の無効電力は？',
      'Q = VI sinφ [var]。実効値、φ＝電圧位相−電流位相。',
    ],
    [
      'el-xl',
      '電験・電気',
      '公式',
      '理想インダクタのリアクタンスは？',
      'X_L = 2πfL [Ω]。f[Hz]、L[H]。',
    ],
    [
      'el-xc',
      '電験・電気',
      '公式',
      '理想コンデンサの容量性リアクタンスの大きさは？',
      'X_C = 1/(2πfC) [Ω]。f[Hz]、C[F]。',
    ],
    ['el-res', '電験・電気', '公式', '理想直列LC共振周波数は？', 'f₀ = 1/(2π√LC) [Hz]。理想素子。'],
    [
      'el-sync',
      '電験・電気',
      '公式',
      '交流回転機の同期速度は？',
      'n_s = 120f/p [min⁻¹]。pは極数（極対数ではない）。',
    ],
    [
      'el-slip',
      '電験・電気',
      '公式',
      '誘導電動機の滑り s は？',
      's = (n_s − n)/n_s。同期速度基準、無次元。',
    ],
    [
      'el-trans',
      '電験・電気',
      '公式',
      '理想変圧器の電圧比と巻数比は？',
      'V₁/V₂ = N₁/N₂。損失・漏れを無視。',
    ],
    [
      'met-rh',
      '気象予報士',
      '公式',
      '相対湿度を水蒸気圧 e と飽和水蒸気圧 e_s で表すと？',
      'RH = 100e/e_s [%]。同じ気温・同じ基準相（水または氷）。',
      'https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html',
    ],
    [
      'met-dew',
      '気象予報士',
      '定義',
      '露点温度とは？',
      '水蒸気圧一定のもと、水面に対して飽和する温度。',
      'https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html',
    ],
    [
      'met-hydro',
      '気象予報士',
      '公式',
      '静力学平衡の式は？',
      'dp/dz = −ρg。zは鉛直上向き、ρは密度。鉛直加速度を無視。',
    ],
    [
      'met-gas',
      '気象予報士',
      '公式',
      '乾燥空気の状態方程式は？',
      'p = ρR_d T。p[Pa]、ρ[kg/m³]、T[K]、R_d≈287 J/(kg·K)。理想気体近似。',
    ],
    [
      'met-lapse',
      '気象予報士',
      '公式',
      '乾燥断熱減率 Γ_d を g と c_p で表すと？',
      'Γ_d = g/c_p ≈ 9.8 K/km。不飽和の空気塊・静力学近似。',
    ],
    [
      'met-coriolis',
      '気象予報士',
      '公式',
      'コリオリパラメータ f は？',
      'f = 2Ω sinφ。φは緯度、Ωは地球の自転角速度。単位 s⁻¹。',
    ],
    [
      'water-flow',
      '上下水道・環境',
      '公式',
      '流速と断面積から体積流量を求める式は？',
      'Q = Av [m³/s]。vは断面平均流速[m/s]。',
    ],
    [
      'water-pump',
      '上下水道・環境',
      '公式',
      'ポンプの水動力と軸動力は？',
      'P_w = ρgQH、P_shaft = P_w/η [W]。Hは全揚程、ηはポンプ効率。',
    ],
    [
      'water-head',
      '上下水道・環境',
      '公式',
      '圧力 p を圧力水頭に変換する式は？',
      'h = p/(ρg) [m]。同じ基準圧力、一定密度。',
    ],
    [
      'water-removal',
      '上下水道・環境',
      '公式',
      '流入・流出濃度から除去率を求める式は？',
      '(C_in − C_out)/C_in ×100 [%]。C_in>0、流量が同等の場合の濃度ベース。',
    ],
    [
      'water-mass',
      '上下水道・環境',
      '単位換算',
      '1 mg/L は何 g/m³？',
      '1 g/m³。濃度 C[mg/L]×流量 Q[m³/day]/1000 = 負荷[kg/day]。',
    ],
    [
      'heat-q',
      '建築設備・エネ管',
      '公式',
      '顕熱の熱量は？',
      'Q = mcΔT [J]。比熱一定、相変化なし。',
    ],
    [
      'heat-u',
      '建築設備・エネ管',
      '公式',
      '定常状態で壁を通る熱流率は？',
      'Φ = UAΔT [W]。U[W/(m²·K)]、A[m²]。',
    ],
    [
      'heat-cop',
      '建築設備・エネ管',
      '公式',
      '冷房機の冷房COPは？',
      'COP = 冷房能力[W] / 消費電力[W]。同じ評価境界・条件。',
    ],
    [
      'heat-vent',
      '建築設備・エネ管',
      '公式',
      '換気回数 n と換気量 Q の関係は？',
      'n = Q/V [h⁻¹]。Q[m³/h]、室容積V[m³]。',
    ],
    [
      'heat-eff',
      '建築設備・エネ管',
      '公式',
      'エネルギー変換効率 η は？',
      'η = 有用出力 / 入力（無次元）。同じ時間・評価境界で比較。',
    ],
  ];
  const library = el('details');
  library.open = true;
  library.append(el('summary', '重要数値・公式の暗記カード（分野別ライブラリ）'));
  cards.append(library);
  note(
    library,
    'まずは5枚ずつ。公式は変数・単位・成立条件まで思い出せれば全正解。重要数値は単位も確認します。法令値は改正・適用条件の確認が必要なため初期セットには含めません。',
  );
  const category = field(library, '分野', 'select'),
    kind = field(library, '種類', 'select');
  for (const [select, values] of [
    [category, ['すべて', ...new Set(starterCatalog.map((x) => x[1]))]],
    [kind, ['すべて', ...new Set(starterCatalog.map((x) => x[2]))]],
  ])
    for (const v of values) {
      const o = el('option', v);
      o.value = v;
      select.append(o);
    }
  const preview = el('div');
  library.append(preview);
  const matches = () =>
    starterCatalog.filter(
      (x) =>
        (category.value === 'すべて' || category.value === '' || x[1] === category.value) &&
        (kind.value === 'すべて' || kind.value === '' || x[2] === kind.value),
    );
  const unused = (v) =>
    matches().filter((x) => !v.cards.some((c) => c.id === 'starter:' + x[0] || c.front === x[3]));
  function refreshLibrary() {
    const v = load();
    if (!v) return;
    preview.replaceChildren();
    const available = unused(v);
    note(preview, '該当 ' + matches().length + '枚／未登録 ' + available.length + '枚');
    for (const x of available.slice(0, 8)) {
      const row = el('p', x[2] + '｜' + x[3]);
      row.style.overflowWrap = 'anywhere';
      preview.append(row);
    }
    if (available.length > 8) note(preview, 'ほか ' + (available.length - 8) + '枚');
  }
  function importStarter(limit) {
    const v = load();
    if (!v) return;
    if (!unused(v).length) {
      say('未登録のカードはありません。');
      return;
    }
    let n = 0;
    if (
      change((data) => {
        for (const x of unused(data).slice(0, limit)) {
          data.cards.push({
            id: 'starter:' + x[0],
            category: x[1],
            kind: x[2],
            front: x[3],
            back: x[4],
            source: x[5] || null,
            step: -1,
            due: today(),
            lastStudy: today(),
          });
          n++;
        }
      })
    ) {
      renderCards();
      renderStats();
      say(n + '枚を登録しました。今日から練習できます。');
    }
  }
  category.addEventListener('change', refreshLibrary);
  kind.addEventListener('change', refreshLibrary);
  actions(
    library,
    button('未登録から5枚追加', () => importStarter(5)),
    button('選択範囲をすべて追加', () => {
      if (confirm('選択範囲の未登録カードをすべて追加しますか？')) importStarter(Infinity);
    }),
  );

  const cardInfo = note(cards, ''),
    practice = el('div'),
    feedback = el('div');
  feedback.setAttribute('aria-live', 'polite');
  cards.append(practice, feedback);
  function supportLinks(parent, c) {
    let url = '';
    try {
      url = chatUrl(c.explanationUrl);
    } catch (_) {}
    if (url) {
      const a = el('a', '元のChatGPT解説を開く');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      parent.append(a);
    } else note(parent, '元の解説URLは未登録です。新規チャットで解説を依頼できます。');
    const promptText = () =>
      [
        '以下の暗記カードを再学習したいです。正答の妥当性も確認し、意味・成立条件・覚え方・混同しやすい点・実務例を説明して、最後に確認問題を1問出してください。',
        '問題：' + c.front,
        '登録した正答：' + c.back,
      ].join('\n');
    const copy = button('再解説用の質問をコピー', async () => {
      const p = promptText();
      try {
        await navigator.clipboard.writeText(p);
        say('質問をコピーしました。ChatGPTのチャットに貼り付けてください。');
      } catch (_) {
        const area = field(parent, 'コピーできない場合は手動でコピー', 'textarea');
        area.value = p;
        area.readOnly = true;
        area.select?.();
        copy.disabled = true;
      }
    });
    const link = el('a', 'ChatGPTの新規チャットを開く');
    link.href = 'https://chatgpt.com/';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    actions(parent, copy, link);
    note(parent, '質問の自動送信はしません。個人情報や職場の機密は貼り付けないでください。');
  }
  function showFeedback(c, score) {
    feedback.replaceChildren();
    if (score === 1) return;
    const box = section(feedback, '復習サポート｜' + (score === 0 ? '不正解' : '一部正解'));
    box.append(el('p', c.front));
    note(box, '次回の復習は翌日です。今のうちに理解を補強できます。');
    supportLinks(box, c);
  }

  const list = el('details');
  list.append(el('summary', '登録カード・復習予定'));
  const listBody = el('div');
  list.append(listBody);
  cards.append(list);
  let active = null,
    shown = false;
  const intervals = [1, 3, 7, 14, 30, 60];
  function renderCards() {
    const v = load();
    if (!v) return;
    refreshLibrary();
    const due = v.cards.filter((c) => c.due <= today()).sort((a, b) => a.due.localeCompare(b.due));
    cardInfo.textContent = '登録 ' + v.cards.length + '枚 ／ 本日の復習 ' + due.length + '枚';
    listBody.replaceChildren();
    for (const c of [...v.cards].sort((a, b) => a.due.localeCompare(b.due))) {
      const row = el('div');
      row.style.cssText = 'border-bottom:1px solid #64748b55;padding:6px 0;overflow-wrap:anywhere';
      row.append(
        el(
          'span',
          c.due + ' ｜ ' + (c.category ? c.category + '・' + c.kind + ' ｜ ' : '') + c.front,
        ),
        button('削除', () => {
          if (!confirm('このカードを削除しますか？ 過去の復習結果は残ります。')) return;
          if (
            change((x) => {
              x.cards = x.cards.filter((y) => y.id !== c.id);
            })
          ) {
            if (active?.id === c.id) {
              active = null;
              shown = false;
            }
            renderCards();
            renderStats();
          }
        }),
      );
      const linkEditor = el('details');
      linkEditor.append(el('summary', c.explanationUrl ? '解説URLを編集' : '解説URLを登録'));
      const u = field(linkEditor, '元のChatGPT解説URL', 'input', 'url');
      u.value = c.explanationUrl || '';
      linkEditor.append(
        button('URLを保存', () => {
          try {
            const value = chatUrl(u.value);
            if (
              change((v) => {
                const item = v.cards.find((x) => x.id === c.id);
                if (!item) throw Error('カードがありません');
                item.explanationUrl = value;
              })
            ) {
              if (active?.id === c.id) active.explanationUrl = value;
              renderCards();
            }
          } catch (e) {
            say(e.message);
          }
        }),
      );
      row.append(linkEditor);
      listBody.append(row);
    }
    if (active && !v.cards.some((c) => c.id === active.id)) {
      active = null;
      shown = false;
    }
    if (active) return;
    practice.replaceChildren();
    practice.append(
      button('期限が来たカードを復習', () => {
        const next = load()
          ?.cards.filter((c) => c.due <= today())
          .sort((a, b) => a.due.localeCompare(b.due))[0];
        if (!next) {
          say('期限が来たカードはありません。');
          return;
        }
        active = next;
        shown = false;
        feedback.replaceChildren();
        renderPractice();
      }),
    );
  }
  function renderPractice() {
    practice.replaceChildren();
    if (!active) {
      renderCards();
      return;
    }
    const c = active;
    if (c.category) note(practice, c.category + '｜' + c.kind);
    practice.append(el('h4', c.front));
    const answer = field(practice, '思い出した内容（書かずに口頭でも可）', 'textarea');
    const confidence = field(practice, '答えを見る前の自信', 'select');
    for (const [v, t] of [
      ['', '未回答'],
      ['0', '自信なし'],
      ['50', '半分程度'],
      ['100', '自信あり'],
    ]) {
      const o = el('option', t);
      o.value = v;
      confidence.append(o);
    }
    const reveal = button('正答を表示', () => {
      if (shown) return;
      shown = true;
      answer.readOnly = true;
      confidence.disabled = true;
      reveal.disabled = true;
      const correct = el('pre', c.back);
      correct.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
      practice.append(correct);
      if (c.source) {
        const a = el('a', '数値・定義の参考資料');
        a.href = c.source;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        practice.append(a);
      }
      const help = el('details');
      help.append(el('summary', '解説を読み直す・質問する'));
      supportLinks(help, c);
      practice.append(help);
      actions(
        practice,
        ...[
          [0, '思い出せなかった'],
          [0.5, '一部思い出せた'],
          [1, 'すべて思い出せた'],
        ].map(([score, label]) =>
          button(label, () => {
            if (active?.id !== c.id || !shown) return;
            const ok = change((v) => {
              const item = v.cards.find((x) => x.id === c.id);
              if (!item || item.due > today()) throw Error('カードは別画面で更新されています');
              const t = today();
              v.reviews.push({
                id: item.id,
                day: t,
                interval: days(item.lastStudy, t),
                score,
                confidence: confidence.value === '' ? null : Number(confidence.value),
                method: 'self',
                category: item.category || '自作',
                kind: item.kind || '自作',
                initial: item.step === -1,
              });
              item.step = score === 1 ? Math.min(intervals.length - 1, item.step + 1) : 0;
              item.lastStudy = t;
              item.due = plus(t, intervals[item.step]);
            });
            if (ok) {
              active = null;
              shown = false;
              renderCards();
              renderStats();
              showFeedback(c, score);
            }
          }),
        ),
      );
    });
    actions(
      practice,
      reveal,
      button('中止（記録しない）', () => {
        active = null;
        shown = false;
        renderCards();
      }),
    );
  }
  const stats = section(root, '3｜長期推移・実測値');
  const statsBody = el('div');
  stats.append(statsBody);
  function chart(parent, label, dates, values, max) {
    parent.append(el('h4', label));
    const ns = 'http://www.w3.org/2000/svg',
      s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 340 110');
    s.classList.add('nexus-chart-surface');
    s.setAttribute('width', '100%');
    s.setAttribute('role', 'img');
    s.setAttribute(
      'aria-label',
      label + '：' + dates.map((d, i) => d + ' ' + (values[i] ?? '未記録')).join('、'),
    );
    s.style.maxWidth = '700px';
    const shape = (tag, attrs) => {
      const n = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      s.append(n);
      return n;
    };
    for (const f of [0, 0.5, 1]) {
      const y = 88 - 72 * f;
      shape('line', {
        x1: 30,
        x2: 328,
        y1: y,
        y2: y,
        stroke: 'currentColor',
        'stroke-opacity': '.2',
      });
      const t = shape('text', {
        x: 25,
        y: y + 3,
        'text-anchor': 'end',
        'font-size': 9,
        fill: 'currentColor',
      });
      t.textContent = String(max * f);
    }
    const plotX = (i) => 30 + (298 * i) / Math.max(1, dates.length - 1);
    const plotY = (v) => 88 - (72 * Math.max(0, Math.min(max, v))) / max;
    const hasGap = globalThis.nexusChartLayers?.(shape, [
      {
        points: values.flatMap((v, i) =>
          Number.isFinite(v) ? [{ x: plotX(i), y: plotY(v), step: i }] : [],
        ),
        canBridge: () => true,
      },
    ]);
    let last = null;
    for (let i = 0; i < dates.length; i++) {
      const x = plotX(i),
        v = values[i];
      if (Number.isFinite(v)) {
        const y = plotY(v);
        if (last)
          shape('line', {
            x1: last.x,
            y1: last.y,
            x2: x,
            y2: y,
            stroke: '#368eaa',
            'stroke-width': 2,
          });
        shape('circle', { cx: x, cy: y, r: 2.5, fill: '#368eaa', class: 'nexus-chart-marker' });
        last = { x, y };
      } else last = null;
      if (i === 0 || i === dates.length - 1) {
        const t = shape('text', {
          x,
          y: 103,
          'text-anchor': i === 0 ? 'start' : 'end',
          'font-size': 9,
          fill: 'currentColor',
        });
        t.textContent = dates[i].slice(5);
      }
    }
    parent.append(s);
    if (hasGap) note(parent, '灰色の破線：欠測（補間なし）');
  }
  function renderStats() {
    const v = load();
    if (!v) return;
    statsBody.replaceChildren();
    const d = today(),
      dates = Array.from({ length: 30 }, (_, i) => plus(d, i - 29));
    note(statsBody, '直近30日・固定軸。欠測は補間しません。各指標は別の尺度です。');
    for (const [label, k, max] of [
      ['睡眠時間（時間）', 'sleep', 24],
      ['疲労感（自己評価）', 'fatigue', 10],
      ['集中の実感（自己評価）', 'focus', 10],
      ['昨日の出来事の照合件数（自己評価）', 'match', 3],
    ])
      chart(
        statsBody,
        label,
        dates,
        dates.map((x) => v.daily[x]?.[k] ?? null),
        max,
      );
    let legacy = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(LEGACY) || 'null');
      if (Array.isArray(parsed?.records)) legacy = parsed.records;
    } catch (_) {}
    const reviews = [
      ...v.reviews
        .filter((r) => !r.initial && Number.isFinite(r.interval) && r.interval >= 1)
        .map((r) => ({ ...r, source: 'personal' })),
      ...legacy
        .filter(
          (r) =>
            r.type === 'review' &&
            r.recall === true &&
            Number.isFinite(r.intervalDays) &&
            r.intervalDays >= 1 &&
            r.max > 0,
        )
        .map((r) => ({ interval: r.intervalDays, score: r.score / r.max, source: 'legacy' })),
    ];
    statsBody.append(el('h4', '経過日数別の想起率（自己採点）'));
    for (const source of ['personal', 'legacy']) {
      statsBody.append(
        el('strong', source === 'personal' ? '自分の知識カード' : '既存の単語セット'),
      );
      for (const [a, b] of [
        [1, 2],
        [3, 6],
        [7, 13],
        [14, 29],
        [30, Infinity],
      ]) {
        const r = reviews.filter((x) => x.source === source && x.interval >= a && x.interval <= b);
        note(
          statsBody,
          a +
            '〜' +
            (b === Infinity ? '（以上）' : b) +
            '日：' +
            (r.length
              ? Math.round((100 * r.reduce((n, x) => n + x.score, 0)) / r.length) +
                '%（n=' +
                r.length +
                '）'
              : '未記録'),
        );
      }
    }
    note(
      statsBody,
      '異なる課題は別集計。反復・難度・体調・自己採点の影響を受けるため、結果は一般的な記憶能力や因果関係を示しません。',
    );
  }

  /* Experimental oral transfer assessment. Local speech and explicitly configured local Ollama.
   No audio retention, no cloud fallback; only validated rubric scores are saved. */
  const oral = section(root, '4｜AI音声実務テスト（試験版）');
  note(
    oral,
    '模擬実務の回答を音声または文字で入力し、固定の採点基準をローカルAIで評価します。診断や職務適性の判定ではありません。実際の職場情報・個人情報は入力しないでください。',
  );
  const oralCases = [
    {
      id: 'instruction-v1',
      title: '業務指示の理解',
      question:
        '午前中に学校の照明更新に必要な資料を整理してください。まず既設の器具台帳と平面図を照合し、不一致は別の一覧にしてください。15時までに係長へ報告します。不明点は決めつけず担当者へ確認してください。あなたは何を、いつまでに、どのように進めますか？',
      criteria: [
        '午前中に照明更新の資料を整理する',
        '器具台帳と平面図を照合する',
        '不一致を別の一覧にする',
        '15時までに係長へ報告する',
        '不明点は担当者に確認する',
      ],
    },
    {
      id: 'pump-v1',
      title: '設備の異常調査',
      question:
        'ポンプ電動機の電流が45Aから58Aに上がり、流量が120から105m³/hに下がりました。電圧は400Vで変化なし。原因調査の手順と報告内容を説明してください。現場操作は求められていません。',
      criteria: [
        '電流と流量だけで原因を断定しない',
        '運転条件や弁の状態、ポンプ性能曲線などを確認する',
        '電流の三相バランスや振動、温度など追加の状態を確認する',
        '担当者と調査範囲を確認し、安全手順に従い無断操作をしない',
        '事実・原因候補・未確認事項を区別して報告する',
      ],
    },
    {
      id: 'work-school-led-v1',
      title: '学校LED改修｜指示の聞き取り',
      question:
        '今日の15時までに、学校の照明器具台帳と平面図を照合してください。器具数が異なる教室は別表にまとめ、授業中は現地確認を行わないでください。未確認の箇所は未確認と明記し、係長へ報告してください。',
      criteria: [
        '今日の15時までという期限を把握する',
        '器具台帳と平面図を照合する',
        '器具数が異なる教室を別表にする',
        '授業中の現地確認を避ける',
        '未確認箇所を明記して係長へ報告する',
      ],
    },
    {
      id: 'work-generator-v1',
      title: '非常用発電設備更新｜資料整理',
      question:
        '明日の午前中までに、庁舎の非常用発電設備の既存図面、点検記録、負荷一覧を整理してください。資料間で容量が一致しない場合は推定で修正せず、相違点を記録してください。現場操作はせず、担当者に確認してから係長へ報告してください。',
      criteria: [
        '明日の午前中までという期限を把握する',
        '既存図面・点検記録・負荷一覧を整理する',
        '容量の相違点を記録し推定で修正しない',
        '現場操作をしない',
        '担当者に確認してから係長へ報告する',
      ],
    },
    {
      id: 'work-pump-report-v1',
      title: '浄水施設｜異常連絡と優先判断',
      question:
        'ポンプの振動が増えたとの連絡がありました。測定値と発生時刻は未確認です。まず運転担当者に状況を確認し、設備の操作は行わず、施設の安全手順に従って責任者に連絡してください。確認できた事実と未確認事項を分けて記録してください。',
      criteria: [
        '振動増加は連絡情報で測定値・発生時刻は未確認と区別する',
        '運転担当者に状況を確認する',
        '設備の無断操作をしない',
        '施設の安全手順に従い責任者に連絡する',
        '確認済みの事実と未確認事項を区別して記録する',
      ],
    },
    {
      id: 'power-v1',
      title: '三相交流の技術説明',
      question:
        '平衡三相交流の有効電力の計算方法を説明してください。使用する電圧と電流の種類、力率、単位、成立条件も説明してください。',
      criteria: [
        'P＝√3×線間電圧×線電流×力率を示す',
        '線間電圧と線電流の実効値を使用する',
        '力率は正弦波条件でcosφと説明する',
        '有効電力の単位はW（またはkW）',
        '平衡三相かつ正弦波という前提を示す',
      ],
    },
  ];
  oralCases.push(
    {
      id: 'explain-breaker-v1',
      title: '専門用語を一般の人に説明',
      question:
        '電気を専門としない施設職員に、漏電遮断器がなぜ必要なのかを説明してください。難しい用語を使う場合は意味も説明してください。',
      criteria: [
        '電流が本来の経路から外へ漏れる異常を説明する',
        '漏電を検出すると電路を遮断することを説明する',
        '感電などの危険を低減する目的を説明する',
        'すべての感電事故を防げるとは断定しない',
      ],
    },
    {
      id: 'summary-lighting-v1',
      title: '情報の要約・優先順位',
      question:
        '学校の照明を調査した結果、120台中12台が不点灯でした。うち3台は避難経路付近です。交換部品の在庫は未確認で、授業中は作業できません。この内容を係長へ短く報告してください。',
      criteria: [
        '120台中12台が不点灯という事実を報告する',
        '避難経路付近の3台を優先確認事項とする',
        '交換部品の在庫は未確認と伝える',
        '授業時間を避ける作業条件を伝える',
        '次の確認や対応案と確認済みの事実を区別する',
      ],
    },
    {
      id: 'explain-transformer-v1',
      title: '原理・理由・具体例の説明',
      question:
        '変圧器はなぜ交流の電圧を変えられるのか、原理と巻数比の関係を説明し、用途の具体例を一つ挙げてください。',
      criteria: [
        '交流電流による変化する磁束を説明する',
        '電磁誘導により二次巻線に起電力が生じることを説明する',
        '理想変圧器では電圧比が巻数比に等しいことを示す',
        '電圧を変換する用途の具体例を挙げる',
      ],
    },
    {
      id: 'report-unknown-v1',
      title: '事実・推測・次の行動を区別',
      question:
        '施設の分電盤付近で異音がするとの連絡を受けました。発生時刻と原因は不明です。自分はまだ現場を見ていません。上司への報告と、これから確認することを説明してください。',
      criteria: [
        '異音は連絡を受けた情報であり自分の確認ではないと区別する',
        '発生時刻・原因は未確認と伝える',
        '安全確保と担当者への連絡を優先する',
        '無断操作や原因の断定を避ける',
        '発生条件や場所などの確認事項を挙げる',
      ],
    },
  );
  oral.id = 'cognitiveOralPractice';
  const oralSource = field(oral, '出題元', 'select');
  for (const [value, label] of [
    ['practice', '仮想実務・技術説明'],
    ['portal', '既存の資格一問一答'],
    ['personal', 'Cognitive Labの暗記カード'],
  ]) {
    const option = el('option', label);
    option.value = value;
    oralSource.append(option);
  }
  oralSource.value = 'practice';
  const oralCount = note(oral, '');
  let linkedTasks = [];
  function cardTasks(source) {
    let entries = [];
    if (source === 'portal') {
      try {
        if (typeof sp32Read === 'function')
          entries = Object.entries(sp32Read('cards'))
            .filter(([id, c]) => !c?.retired)
            .map(([id, c]) => ({
              id,
              q: c?.q,
              a: c?.a,
              url: c?.url,
              key: c?.key,
              source: '資格一問一答',
            }));
      } catch (_) {}
    } else if (source === 'personal') {
      entries = (load()?.cards || []).map((c) => ({
        id: c.id,
        q: c.front,
        a: c.back,
        url: c.explanationUrl,
        source: 'Cognitive Lab',
      }));
    }
    return entries
      .filter(
        (c) =>
          typeof c.id === 'string' &&
          typeof c.q === 'string' &&
          c.q.trim() &&
          c.q.length <= 2000 &&
          typeof c.a === 'string' &&
          c.a.trim() &&
          c.a.length <= 440,
      )
      .map((c) => ({
        id: 'card:' + source + ':' + c.id,
        title: c.q,
        question: c.q,
        criteria: ['登録正答の内容を意味が同じ形で回答する：' + c.a],
        source: c.source,
        url: c.url,
        key: c.key,
        rubricVersion: 1,
        card: true,
      }));
  }
  const oralChoice = field(oral, '課題', 'select');
  for (const t of oralCases) {
    const o = el('option', t.title);
    o.value = t.id;
    oralChoice.append(o);
  }
  oralChoice.value = oralCases[0].id;
  const oralQuestion = el('p');
  oralQuestion.style.whiteSpace = 'pre-wrap';
  oral.append(oralQuestion);
  const instructionVisibility = button('課題文を隠す', () => {
    if (!currentOral()) return;
    oralQuestion.hidden = !oralQuestion.hidden;
    instructionVisibility.textContent = oralQuestion.hidden ? '課題文を再表示' : '課題文を隠す';
    oralSay(
      oralQuestion.hidden
        ? '課題文を隠しました。問題を読み上げるボタンで聞き取り練習ができます。'
        : '課題文を再表示しました。',
    );
  });
  instructionVisibility.id = 'cognitiveInstructionVisibility';
  actions(oral, instructionVisibility);
  note(oral, '聞き取り練習では課題文を隠してください。必要ならいつでも再表示できます。');
  const oralModel = field(oral, 'Ollamaでインストール済みのローカルモデル名', 'input', 'text');
  oralModel.id = 'nexusVoiceModel';
  oralModel.placeholder = '例：qwen3:8b（導入済みの場合）';
  const oralToken = field(oral, 'NEXUS AI起動時のセッショントークン', 'input', 'password');
  oralToken.id = 'nexusVoiceToken';
  oralToken.autocomplete = 'off';
  oralToken.maxLength = 64;
  note(
    oral,
    'PCでNEXUS AIゲートウェイとOllamaを起動し、クラウド機能を無効化してください。接続先は127.0.0.1:8765のみ。トークンとモデル名は保存しません。ブラウザのローカルネットワーク権限が必要な場合があります。',
  );
  const oralText = field(oral, '音声認識結果／回答（認識誤りを訂正可）', 'textarea');
  oralText.maxLength = 2000;
  const oralStatus = note(oral, '');
  oralStatus.setAttribute('role', 'status');
  const oralOut = el('div');
  oral.append(oralOut);
  let oralBusy = false,
    oralAbort = null,
    oralVersion = 0,
    oralReadVersion = 0,
    oralResult = null,
    oralStarted = null,
    oralSeconds = null,
    oralInput = 'typed';
  const oralSay = (s) => (oralStatus.textContent = s);
  const currentOral = () =>
    linkedTasks.find((t) => t.id === oralChoice.value) ||
    oralCases.find((t) => t.id === oralChoice.value) ||
    null;
  function reloadOralTasks() {
    const previous = oralChoice.value;
    linkedTasks = oralSource.value === 'practice' ? [] : cardTasks(oralSource.value);
    const choices = oralSource.value === 'practice' ? oralCases : linkedTasks;
    oralChoice.replaceChildren();
    for (const t of choices) {
      const option = el('option', t.title.slice(0, 140));
      option.value = t.id;
      oralChoice.append(option);
    }
    oralChoice.value = choices.some((t) => t.id === previous) ? previous : choices[0]?.id || '';
    oralCount.textContent =
      oralSource.value === 'practice'
        ? '仮想課題 ' + choices.length + '件'
        : '音声試験に利用できるカード ' + choices.length + '枚（非表示・長文カードを除外）';
    resetOral();
  }
  function stopMic() {
    nexusVoicePractice.cancelOwner(oralText);
  }
  function cancelOral() {
    oralVersion++;
    oralReadVersion++;
    stopMic();
    nexusSpeechOutput.cancel(oralText);
    if (oralAbort) oralAbort.abort();
    oralAbort = null;
    oralBusy = false;
    gradeButton.disabled = false;
    oralStarted = null;
    oralSeconds = null;
  }
  function resetOral() {
    cancelOral();
    oralQuestion.textContent =
      currentOral()?.question ||
      '出題できるカードがありません。出題元を変更するかカードを登録してください。';
    oralQuestion.hidden = false;
    instructionVisibility.textContent = '課題文を隠す';
    instructionVisibility.disabled = !currentOral();
    oralText.value = '';
    selfRecorded = false;
    oralInput = 'typed';
    oralResult = null;
    oralOut.replaceChildren();
    clearSelfReview();
    oralSay('回答を入力してください。採点前に正答基準は表示しません。');
  }
  function beginSpeech(automatic = false) {
    oralReadVersion++;
    if (
      pane.hidden ||
      document.hidden ||
      oralBusy ||
      nexusVoicePractice.busy() ||
      nexusSpeechOutput.busy()
    ) {
      oralSay('採点または別の音声入力中です。');
      return;
    }
    if (!currentOral()) {
      oralSay('先に課題を選択してください。');
      return;
    }
    oralResult = null;
    oralOut.replaceChildren();
    oralStarted = performance.now();
    oralSeconds = null;
    nexusVoicePractice.start(oralText, oralSay, {
      practiceSession: automatic === true && oralSource.value === 'practice',
      remote: true,
      allowRemote: true,
      sensitive: oralSource.value !== 'practice',
      allowed: () => !pane.hidden && !oralBusy,
      changed: () => {
        oralInput = 'speech';
      },
      ended: () => {
        oralSeconds =
          oralStarted === null ? null : Math.round((performance.now() - oralStarted) / 1000);
      },
    });
  }
  const oralAutoVoice = el('input');
  oralAutoVoice.type = 'checkbox';
  oralAutoVoice.checked = true;
  oralAutoVoice.id = 'memOralAutoVoice';
  const oralAutoLabel = el('label');
  oralAutoLabel.append(
    oralAutoVoice,
    document.createTextNode(' 架空の課題開始後にマイクを自動でON'),
  );
  oral.append(oralAutoLabel);
  actions(
    oral,
    nexusVoiceButton(button('マイク入力', () => beginSpeech())),
    button('マイク終了', () => {
      oralReadVersion++;
      nexusVoicePractice.finish(oralSay, oralText);
    }),
  );
  note(
    oral,
    '架空の課題は許可後に自動でマイク入力できます。個人カードは手動開始・個別同意が必要です。機密情報は話さないでください。AI採点はローカルAIを使用します。',
  );
  function validateOral(raw, task) {
    if (
      !raw ||
      typeof raw.uncertain !== 'boolean' ||
      !Array.isArray(raw.items) ||
      raw.items.length !== task.criteria.length
    )
      throw Error('採点結果の形式が不正です');
    const seen = new Set();
    const rows = raw.items
      .map((x) => {
        if (
          !x ||
          !Number.isInteger(x.id) ||
          x.id < 1 ||
          x.id > task.criteria.length ||
          seen.has(x.id) ||
          ![0, 1, 2].includes(x.score) ||
          typeof x.evidence !== 'string' ||
          typeof x.feedback !== 'string'
        )
          throw Error('採点項目が不正です');
        seen.add(x.id);
        return {
          id: x.id,
          score: x.score,
          evidence: x.evidence.slice(0, 500),
          feedback: x.feedback.slice(0, 500),
        };
      })
      .sort((a, b) => a.id - b.id);
    return {
      rows,
      uncertain: raw.uncertain,
      points: rows.reduce((n, r) => n + r.score, 0),
      max: task.criteria.length * 2,
    };
  }
  function renderOralResult(r) {
    oralOut.replaceChildren();
    oralOut.append(
      el('h4', r.uncertain ? 'AI採点｜要確認・参考値' : 'AI採点｜練習結果'),
      el(
        'p',
        '得点 ' + r.points + '/' + r.max + '（' + Math.round((r.points / r.max) * 100) + '%）',
      ),
    );
    for (const x of r.rows) {
      const block = el('div');
      block.style.cssText =
        'border-bottom:1px solid #64748b55;padding:8px 0;overflow-wrap:anywhere';
      block.append(
        el('strong', r.task.criteria[x.id - 1] + '：' + x.score + '/2'),
        el('p', '回答の根拠：' + (x.evidence || '記述なし')),
        el('p', '改善点：' + x.feedback),
      );
      oralOut.append(block);
    }
    if (r.task.card) {
      const help = section(oralOut, '元の教材を復習');
      supportLinks(help, {
        front: r.task.question,
        back: r.task.criteria[0].replace('登録正答の内容を意味が同じ形で回答する：', ''),
        explanationUrl: r.task.url,
      });
      if (r.task.key && typeof activityNavigate === 'function')
        help.append(button('NEXUSの元の問題へ', () => activityNavigate(r.task.key)));
      note(
        help,
        '既存カードの正答は独立検証されていない場合があります。採点は登録正答との一致度で、知識の正しさを保証しません。',
      );
    }
    note(
      oralOut,
      'この得点は模擬課題の採点基準充足率です。AIの誤判定の可能性があり、一般的な認知能力や医学的評価とは異なります。',
    );
    if (!r.uncertain)
      oralOut.append(
        button('採点結果を記録（回答文は保存しない）', () => {
          if (oralResult !== r || r.saved) return;
          if (
            change((v) => {
              if (!Array.isArray(v.oralReviews)) v.oralReviews = [];
              v.oralReviews.push({
                day: today(),
                task: r.task.id,
                source: r.task.source || '仮想実務',
                rubricVersion: 1,
                model: r.model,
                gatewayVersion: '1.0.0',
                points: r.points,
                max: r.max,
                items: r.rows.map((x) => ({ id: x.id, score: x.score })),
                input: r.input,
                seconds: r.seconds,
                method: 'local-ai',
              });
            })
          ) {
            r.saved = true;
            renderOralHistory();
            oralSay('AI採点結果を保存しました。音声・回答文は保存していません。');
          }
        }),
      );
    else
      note(oralOut, '判定が不確実なため統計には保存しません。回答や採点根拠を確認してください。');
  }
  async function gradeOral() {
    if (oralBusy || nexusVoicePractice.busy()) {
      oralSay('音声入力を終了してから採点してください。');
      return;
    }
    const task = currentOral(),
      answer = oralText.value.trim(),
      model = oralModel.value.trim();
    if (!task) {
      oralSay('課題を選んでください。');
      return;
    }
    if (!answer) {
      oralSay('回答を入力してください。');
      return;
    }
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,100}$/.test(model) || /cloud/i.test(model)) {
      oralSay(
        'インストール済みのローカルモデル名を入力してください。クラウドモデルは使用できません。',
      );
      return;
    }
    const token = oralToken.value.trim();
    if (!/^[a-f0-9]{64}$/.test(token)) {
      oralSay('ゲートウェイのセッショントークンを入力してください。');
      return;
    }
    if (
      !confirm(
        '回答と採点基準をこのPCのNEXUS AIゲートウェイに送ります。クラウド機能を無効化済みですか？',
      )
    )
      return;
    const id = ++oralVersion;
    oralBusy = true;
    gradeButton.disabled = true;
    oralResult = null;
    oralOut.replaceChildren();
    oralSay('ローカルAIが採点中です。');
    const ctrl = new AbortController();
    oralAbort = ctrl;
    const timeout = setTimeout(() => ctrl.abort(), 120000);
    try {
      const res = await fetch('http://127.0.0.1:8765/v1/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: ctrl.signal,
        body: JSON.stringify({ model, question: task.question, criteria: task.criteria, answer }),
      });
      if (!res.ok) throw Error('HTTP ' + res.status);
      const body = await res.json();
      if (body.model !== model || body.version !== '1.0.0')
        throw Error('AI gateway version/model mismatch');
      const result = validateOral(body, task);
      if (ctrl.signal.aborted || id !== oralVersion) return;
      const normalize = (s) => s.normalize('NFKC').replace(/\s+/g, '');
      if (
        result.rows.some(
          (x) =>
            x.score > 0 &&
            (!x.evidence.trim() || !normalize(answer).includes(normalize(x.evidence))),
        )
      )
        result.uncertain = true;
      oralResult = { ...result, task, model, input: oralInput, seconds: oralSeconds, saved: false };
      renderOralResult(oralResult);
      oralSay('採点終了。採点根拠を確認してください。');
    } catch (e) {
      if (id === oralVersion)
        oralSay(
          '採点できませんでした。ゲートウェイとOllama起動・トークン・モデル名・ブラウザ権限を確認してください。' +
            (e.name === 'AbortError' ? '（中止またはタイムアウト）' : ''),
        );
    } finally {
      clearTimeout(timeout);
      if (id === oralVersion) {
        oralBusy = false;
        oralAbort = null;
        gradeButton.disabled = false;
      }
    }
  }
  const selfResult = el('div');
  selfResult.id = 'cognitiveOralSelfResult';
  let selfTask = null;
  let selfRecorded = false;
  function clearSelfReview() {
    selfTask = null;
    selfResult.replaceChildren();
  }
  function showSelfReview() {
    if (oralBusy || nexusVoicePractice.busy() || nexusSpeechOutput.busy()) {
      oralSay('音声入力・読み上げ・採点を終了してから照合してください。');
      return;
    }
    if (selfRecorded) {
      oralSay('この練習は記録済みです。再練習する場合は回答をクリアして開始してください。');
      return;
    }
    const task = currentOral();
    const answer = oralText.value.trim();
    if (!task || !answer) {
      oralSay('課題を選び、先に自分の言葉で回答してください。');
      return;
    }
    if (selfTask?.task === task && selfTask.answer === answer) return;
    clearSelfReview();
    const attempt = { task, answer, saved: false };
    selfTask = attempt;
    selfResult.append(el('h4', '自己照合｜説明に含められた内容'));
    note(selfResult, '自分の回答と基準を見比べて選択してください。AI接続は不要です。');
    const selections = task.criteria.map((criterion) => {
      const select = field(selfResult, criterion, 'select');
      for (const [value, label] of [
        ['', '未評価'],
        ['0', '説明できなかった'],
        ['1', '一部説明できた'],
        ['2', '十分に説明できた'],
      ]) {
        const option = el('option', label);
        option.value = value;
        select.append(option);
      }
      return select;
    });
    const resultText = note(selfResult, '');
    const saveSelf = button('自己評価を記録', () => {
      if (selfTask !== attempt || attempt.saved || selfRecorded || currentOral() !== task) return;
      if (oralText.value.trim() !== answer || nexusVoicePractice.busy() || oralBusy) return;
      if (selections.some((select) => select.value === '')) {
        resultText.textContent = 'すべての項目を評価してください。';
        return;
      }
      const scores = selections.map((select) => Number(select.value));
      const points = scores.reduce((sum, score) => sum + score, 0);
      const max = scores.length * 2;
      if (
        change((v) => {
          if (!Array.isArray(v.oralSelfReviews)) v.oralSelfReviews = [];
          v.oralSelfReviews.push({
            day: today(),
            task: task.id,
            rubricVersion: 1,
            method: 'self',
            points,
            max,
            scores,
          });
        })
      ) {
        attempt.saved = true;
        selfRecorded = true;
        saveSelf.disabled = true;
        for (const select of selections) select.disabled = true;
        resultText.textContent = '自己評価：' + points + '/' + max + '（回答文は保存していません）';
        renderSelfHistory();
      }
    });
    actions(selfResult, saveSelf, button('照合を閉じる', clearSelfReview));
  }
  const selfProgress = el('div');
  selfProgress.id = 'cognitiveOralProgress';
  selfProgress.append(el('h4', '説明・報告練習の長期推移'));
  note(
    selfProgress,
    '同じ課題・採点基準の自己評価だけを比較します。初回記録は未経験を保証せず、反復成績は実務への転移を保証しません。',
  );
  const progressTask = field(selfProgress, '推移を確認する課題', 'select');
  for (const task of oralCases) {
    const option = el('option', task.title);
    option.value = task.id;
    progressTask.append(option);
  }
  const progressPeriod = field(selfProgress, '集計期間', 'select');
  for (const [value, label] of [
    ['30', '直近30日'],
    ['90', '直近90日'],
  ]) {
    const option = el('option', label);
    option.value = value;
    progressPeriod.append(option);
  }
  const progressBody = el('div');
  selfProgress.append(progressBody);
  function renderSelfProgress() {
    progressBody.replaceChildren();
    const task = oralCases.find((item) => item.id === progressTask.value);
    const v = load();
    if (!task || !v) return;
    const saved = Array.isArray(v.oralSelfReviews) ? v.oralSelfReviews : [];
    const records = saved
      .filter(
        (r) =>
          r.task === task.id &&
          r.method === 'self' &&
          r.rubricVersion === 1 &&
          typeof r.day === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(r.day) &&
          r.day <= today() &&
          Number.isFinite(days(r.day, today())) &&
          Array.isArray(r.scores) &&
          r.scores.length === task.criteria.length &&
          r.scores.every((score) => [0, 1, 2].includes(score)) &&
          r.max === task.criteria.length * 2 &&
          r.points === r.scores.reduce((sum, score) => sum + score, 0),
      )
      .sort((a, b) => a.day.localeCompare(b.day));
    if (!records.length) {
      note(progressBody, '未記録');
      return;
    }
    const first = records[0];
    const percent = (r) => Math.round((100 * r.points) / r.max);
    note(progressBody, '初回記録：' + first.day + '｜' + percent(first) + '%');
    const repeat = records.slice(1);
    if (!repeat.length) {
      note(progressBody, '反復記録なし');
      return;
    }
    const latest = repeat[repeat.length - 1];
    const delta = percent(latest) - percent(first);
    note(
      progressBody,
      '最新反復：' + latest.day + '｜' + percent(latest) + '%（反復 ' + repeat.length + '回）',
    );
    note(progressBody, '初回との差：' + (delta > 0 ? '+' : '') + delta + 'ポイント');
    const length = progressPeriod.value === '90' ? 90 : 30;
    const dates = Array.from({ length }, (_, i) => plus(today(), i - length + 1));
    const groups = dates.map((d) => repeat.filter((r) => r.day === d));
    const values = groups.map((group) =>
      group.length ? group.reduce((sum, row) => sum + percent(row), 0) / group.length : null,
    );
    if (groups.some((group) => group.length)) {
      chart(progressBody, '反復成績の日別平均（%）', dates, values, 100);
      note(
        progressBody,
        '期間内の反復：' + groups.reduce((sum, group) => sum + group.length, 0) + '回',
      );
    } else {
      note(progressBody, '選択期間内の反復記録なし');
    }
    progressBody.append(el('h4', '項目別の初回と最新反復'));
    task.criteria.forEach((criterion, i) => {
      note(progressBody, criterion + '：' + first.scores[i] + '/2 → ' + latest.scores[i] + '/2');
    });
  }
  progressTask.addEventListener('change', renderSelfProgress);
  progressPeriod.addEventListener('change', renderSelfProgress);
  const selfHistory = el('div');
  selfHistory.id = 'cognitiveOralSelfHistory';
  function renderSelfHistory() {
    selfHistory.replaceChildren();
    selfHistory.append(el('h4', '自己評価の履歴（AI採点とは別集計）'));
    const saved = load()?.oralSelfReviews;
    const rows = Array.isArray(saved) ? saved : [];
    renderSelfProgress();
    renderPracticePriority(rows);
    const recent = rows.filter((r) => r.method === 'self' && r.max > 0).slice(-10);
    if (!recent.length) note(selfHistory, '未記録');
    for (const r of recent) {
      const title =
        oralCases.find((task) => task.id === r.task)?.title ||
        linkedTasks.find((task) => task.id === r.task)?.title ||
        '登録カード';
      note(selfHistory, r.day + '｜' + title + '｜' + r.points + '/' + r.max);
    }
  }
  const practicePriority = el('div');
  practicePriority.id = 'cognitivePracticePriority';
  function renderPracticePriority(rows) {
    practicePriority.replaceChildren();
    practicePriority.append(el('h4', '次に練習する課題'));
    note(
      practicePriority,
      '同一課題の直近5回の自己評価から、3回以上記録がある場合だけ練習候補を表示します。AI採点・診断とは別です。',
    );
    const candidates = [];
    for (const task of oralCases) {
      const records = rows
        .filter(
          (r) =>
            r.task === task.id &&
            r.method === 'self' &&
            r.rubricVersion === 1 &&
            Array.isArray(r.scores) &&
            r.scores.length === task.criteria.length &&
            r.scores.every((score) => [0, 1, 2].includes(score)),
        )
        .slice(-5);
      if (records.length < 3) continue;
      const means = task.criteria.map(
        (_, i) => records.reduce((sum, row) => sum + row.scores[i], 0) / records.length,
      );
      const lowest = Math.min(...means);
      if (lowest === 2) continue;
      candidates.push({ task, count: records.length, lowest, index: means.indexOf(lowest) });
    }
    candidates.sort((a, b) => a.lowest - b.lowest || b.count - a.count);
    const best = candidates[0];
    if (!best) {
      note(practicePriority, '現時点では優先候補なし（記録不足、または全項目が十分）。');
      return;
    }
    note(practicePriority, 'おすすめ：' + best.task.title + '（' + best.count + '回の自己評価）');
    note(practicePriority, '重点項目：' + best.task.criteria[best.index]);
    note(practicePriority, '項目平均：' + best.lowest.toFixed(1) + '/2');
    const openTask = button('この課題を練習', () => {
      if (oralBusy || nexusVoicePractice.busy() || nexusSpeechOutput.busy()) {
        oralSay('音声処理・採点を終了してから課題を変更してください。');
        return;
      }
      if (oralText.value.trim() && !confirm('現在の回答を消して課題を変更しますか？')) return;
      oralSource.value = 'practice';
      reloadOralTasks();
      oralChoice.value = best.task.id;
      resetOral();
    });
    actions(practicePriority, openTask);
  }
  const gradeButton = button('ローカルAIで自動採点', gradeOral);
  actions(
    oral,
    gradeButton,
    button('自分で答え合わせ（AI不要）', showSelfReview),
    button('採点・音声を中止', () => {
      cancelOral();
      oralSay('中止しました。');
    }),
    button('回答をクリア', resetOral),
  );
  oral.append(selfResult, practicePriority, selfProgress, selfHistory);
  const oralHistory = el('div');
  oral.append(oralHistory);
  function renderOralHistory() {
    oralHistory.replaceChildren();
    const rows = load()?.oralReviews || [];
    oralHistory.append(el('h4', 'AI採点の履歴（同一課題・同一モデル別）'));
    const known = [...oralCases, ...linkedTasks];
    const other = [
      ...new Set(rows.filter((r) => !known.some((t) => t.id === r.task)).map((r) => r.task)),
    ].map((id) => ({ id, title: '過去のカード（出題元変更・削除など）' }));
    for (const t of [
      ...known.filter((t) => !t.card || rows.some((r) => r.task === t.id)),
      ...other,
    ]) {
      const models = [
        ...new Set(
          rows.filter((r) => r.task === t.id && r.rubricVersion === 1).map((r) => r.model),
        ),
      ];
      if (!models.length) note(oralHistory, t.title + '：未記録');
      for (const m of models) {
        const a = rows
          .filter((r) => r.task === t.id && r.model === m && r.rubricVersion === 1 && r.max > 0)
          .slice(-10);
        note(
          oralHistory,
          t.title +
            '｜' +
            m +
            '｜直近' +
            a.length +
            '回：' +
            a.map((r) => Math.round((r.points / r.max) * 100) + '%').join(' → '),
        );
      }
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      oralReadVersion++;
      nexusSpeechOutput.cancel(oralText);
    }
  });
  oralSource.addEventListener('change', reloadOralTasks);
  oralChoice.addEventListener('change', resetOral);
  actions(
    oral,
    button('出題元を再読み込み', reloadOralTasks),
    button('ランダム出題', () => {
      const choices = oralSource.value === 'practice' ? oralCases : linkedTasks;
      if (!choices.length) return;
      const pool = choices.filter((t) => t.id !== oralChoice.value);
      oralChoice.value = (pool.length ? pool : choices)[
        Math.floor(Math.random() * (pool.length || choices.length))
      ].id;
      resetOral();
      if (
        oralAutoVoice.checked &&
        oralSource.value === 'practice' &&
        !pane.hidden &&
        !document.hidden &&
        nexusVoicePractice.authorizePractice()
      )
        beginSpeech(true);
    }),
    button('問題を読み上げる', () => {
      const task = currentOral();
      if (!task || !window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        oralSay('読み上げを利用できません。');
        return;
      }
      if (oralBusy || nexusVoicePractice.busy()) {
        oralSay('先に音声入力を終了してください。');
        return;
      }
      const auto =
        oralAutoVoice.checked &&
        oralSource.value === 'practice' &&
        !pane.hidden &&
        !document.hidden &&
        nexusVoicePractice.authorizePractice();
      const version = ++oralReadVersion;
      nexusSpeechOutput.speak(
        oralText,
        task.question,
        0.9,
        oralSay,
        () => {
          if (
            auto &&
            oralAutoVoice.checked &&
            version === oralReadVersion &&
            currentOral() === task &&
            !pane.hidden &&
            !document.hidden &&
            !oralBusy
          )
            beginSpeech(true);
          else if (version === oralReadVersion) oralSay('読み上げ終了。回答してください。');
        },
        (message) => {
          if (version === oralReadVersion) oralSay(message);
        },
      );
    }),
  );
  oralText.addEventListener('input', () => {
    if (oralBusy) cancelOral();
    oralResult = null;
    oralOut.replaceChildren();
    clearSelfReview();
  });
  function cancelDailyVoice() {
    nexusVoicePractice.cancelOwner(daily);
    if (dailyGradeAbort) dailyGradeAbort.abort();
    dailyGradeAbort = null;
  }
  window.addEventListener('pagehide', cancelOral);
  window.addEventListener('pagehide', cancelDailyVoice);
  new MutationObserver(() => {
    if (pane.hidden) {
      cancelOral();
      cancelDailyVoice();
    } else {
      if (oralSource.value !== 'practice') reloadOralTasks();
      renderOralHistory();
    }
  }).observe(pane, { attributes: true, attributeFilter: ['hidden'] });
  reloadOralTasks();
  renderOralHistory();
  renderSelfHistory();

  const transfer = section(root, '4-A｜応用課題・初回挑戦');
  transfer.id = 'cognitiveTransferPractice';
  note(
    transfer,
    '通常の練習とは別の模擬課題です。このブラウザで未出題のものを一度だけ出します。中断も出題済みとして扱います。実際の初見や職務能力を保証する検査ではありません。',
  );
  const transferCases = [
    {
      id: 'transfer-emergency-light-v1',
      question:
        '体育館の非常照明を確認したところ、試験結果が台帳と一致しないとの連絡がありました。明日の午前中に担当者へ状況を説明する必要があります。調査と報告をどう進めますか？',
      criteria: [
        '連絡情報と自分で確認した事実を区別する',
        '台帳と試験記録を照合し相違点を整理する',
        '安全に配慮し担当者に確認する',
        '明日の午前中という期限を把握する',
        '未確認事項と次の対応案を分けて報告する',
      ],
    },
    {
      id: 'transfer-ventilation-v1',
      question:
        '施設の換気設備更新のため、二つの参考見積を受け取りました。金額は異なりますが、対象機器の範囲も異なります。係長から比較結果の説明を求められました。どう対応しますか？',
      criteria: [
        '金額だけで優劣を決めない',
        '対象機器・工事範囲を同じ条件で比較する',
        '見積の前提と不足情報を整理する',
        '不明点を確認し事実と推測を区別する',
        '比較結果と追加確認事項を報告する',
      ],
    },
    {
      id: 'transfer-water-level-v1',
      question:
        '水位計の表示と運転記録の水位に差があると連絡がありました。どちらが正しいかは未確認です。設備を操作せず、責任者に調査方針を報告してください。',
      criteria: [
        '表示と運転記録の差を事実として整理する',
        '両方の測定時刻や条件を確認する',
        '正しい値や原因を断定しない',
        '無断操作をせず安全手順を守る',
        '責任者に確認事項と調査方針を報告する',
      ],
    },
  ];
  const transferCount = note(transfer, '');
  const transferQuestion = el('p');
  transfer.append(transferQuestion);
  const transferAnswer = field(transfer, '応用課題の回答', 'textarea');
  transferAnswer.maxLength = 2000;
  transferAnswer.disabled = true;
  const transferResult = el('div');
  const transferStatus = note(transfer, '');
  transferStatus.setAttribute('role', 'status');
  const transferSay = (message) => (transferStatus.textContent = message);
  let transferSession = null;
  function refreshTransfer() {
    const v = load();
    const seen = Array.isArray(v?.transferSeen) ? v.transferSeen : [];
    const reviews = Array.isArray(v?.transferReviews) ? v.transferReviews : [];
    const remaining = transferCases.filter((task) => !seen.includes(task.id)).length;
    transferCount.textContent =
      '未出題 ' + remaining + '/' + transferCases.length + '題｜保存済み ' + reviews.length + '件';
    transferStart.disabled = !v || !!transferSession || !remaining;
  }
  function clearTransfer() {
    nexusVoicePractice.cancelOwner(transferAnswer);
    transferSession = null;
    transferQuestion.textContent = '';
    transferAnswer.value = '';
    transferAnswer.disabled = true;
    transferResult.replaceChildren();
    refreshTransfer();
  }
  const transferStart = button('未出題の応用課題を開始', () => {
    if (transferSession || nexusVoicePractice.busy() || nexusSpeechOutput.busy()) return;
    const v = load();
    if (!v) return;
    const seen = Array.isArray(v.transferSeen) ? v.transferSeen : [];
    const task = transferCases.find((item) => !seen.includes(item.id));
    if (!task) return;
    if (
      !change((next) => {
        if (!Array.isArray(next.transferSeen)) next.transferSeen = [];
        if (next.transferSeen.includes(task.id)) throw Error('出題済みです');
        next.transferSeen.push(task.id);
      })
    ) {
      refreshTransfer();
      return;
    }
    transferSession = { task, revealed: false, saved: false };
    transferQuestion.textContent = task.question;
    transferAnswer.disabled = false;
    transferSay('自分の言葉で回答してください。照合すると回答が確定します。');
    refreshTransfer();
  });
  function revealTransfer() {
    const session = transferSession;
    if (!session || session.revealed || nexusVoicePractice.busy()) return;
    if (!transferAnswer.value.trim()) {
      transferSay('回答を入力してください。');
      return;
    }
    session.revealed = true;
    transferAnswer.disabled = true;
    transferResult.replaceChildren(el('h4', '応用課題の自己照合'));
    const selects = session.task.criteria.map((criterion) => {
      const select = field(transferResult, criterion, 'select');
      for (const [value, label] of [
        ['', '未評価'],
        ['0', '不足'],
        ['1', '一部'],
        ['2', '十分'],
      ]) {
        const option = el('option', label);
        option.value = value;
        select.append(option);
      }
      return select;
    });
    const save = button('応用課題の自己評価を保存', () => {
      if (transferSession !== session || session.saved) return;
      if (selects.some((select) => select.value === '')) {
        transferSay('すべての項目を評価してください。');
        return;
      }
      const scores = selects.map((select) => Number(select.value));
      const points = scores.reduce((sum, score) => sum + score, 0);
      const max = scores.length * 2;
      if (
        change((v) => {
          if (!v.transferSeen?.includes(session.task.id)) throw Error('出題記録がありません');
          if (!Array.isArray(v.transferReviews)) v.transferReviews = [];
          if (v.transferReviews.some((r) => r.task === session.task.id))
            throw Error('この課題は保存済みです');
          v.transferReviews.push({
            day: today(),
            task: session.task.id,
            rubricVersion: 1,
            method: 'self-transfer',
            points,
            max,
            scores,
          });
        })
      ) {
        session.saved = true;
        clearTransfer();
        transferSay('応用課題：' + points + '/' + max + '（回答文は保存していません）');
      }
    });
    transferResult.append(save);
  }
  actions(
    transfer,
    transferStart,
    nexusVoiceButton(
      button('応用課題のマイク入力', () => {
        if (!transferSession || transferSession.revealed || oralBusy) return;
        nexusVoicePractice.start(transferAnswer, transferSay, {
          remote: true,
          allowRemote: true,
          sensitive: true,
          allowed: () => !pane.hidden && !!transferSession && !transferSession.revealed,
        });
      }),
    ),
    button('応用課題のマイク終了', () => nexusVoicePractice.finish(transferSay, transferAnswer)),
    button('回答を確定して照合', revealTransfer),
    button('応用課題を中止', () => {
      if (!transferSession) return;
      if (!confirm('この課題は出題済みとなり、再出題されません。中止しますか？')) return;
      clearTransfer();
      transferSay('中止しました。得点は保存していません。');
    }),
  );
  transfer.append(transferResult);
  refreshTransfer();
  window.addEventListener('pagehide', () => nexusVoicePractice.cancelOwner(transferAnswer));
  new MutationObserver(() => {
    if (pane.hidden) nexusVoicePractice.cancelOwner(transferAnswer);
  }).observe(pane, { attributes: true, attributeFilter: ['hidden'] });

  const fluency = section(root, '5｜言語流暢性・60秒練習');
  note(
    fluency,
    '例：動物の名前を60秒で挙げる。文字起こしを1語ずつ空白または読点で分けて確認。語の重複を除いた件数であり、カテゴリーの正確性や臨床的な得点ではありません。',
  );
  const fluencyText = field(fluency, '回答（単語を区切って入力）', 'textarea');
  const fluencyStatus = note(fluency, '');
  fluencyStatus.setAttribute('role', 'status');
  let fluencyTimer = null,
    fluencyCompleted = false,
    fluencySaved = false;
  function stopFluency() {
    if (fluencyTimer !== null) clearTimeout(fluencyTimer);
    fluencyTimer = null;
    fluencyCompleted = false;
    nexusVoicePractice.cancelOwner(fluencyText);
  }
  actions(
    fluency,
    nexusVoiceButton(
      button('60秒マイク入力', () => {
        if (oralBusy || nexusVoicePractice.busy() || fluencyTimer) return;
        fluencyText.value = '';
        fluencyCompleted = false;
        fluencySaved = false;
        if (
          !nexusVoicePractice.start(fluencyText, (s) => (fluencyStatus.textContent = s), {
            allowed: () => !pane.hidden,
            remote: true,
            allowRemote: true,
            maxDuration: 60000,
            captureStarted: () => {
              if (fluencyTimer !== null) return;
              fluencyTimer = setTimeout(() => {
                fluencyTimer = null;
                fluencyCompleted = nexusVoicePractice.owns(fluencyText);
                nexusVoicePractice.finish((s) => (fluencyStatus.textContent = s), fluencyText);
              }, 60000);
            },
            ended: (ok) => {
              if (fluencyTimer !== null) {
                clearTimeout(fluencyTimer);
                fluencyTimer = null;
                fluencyCompleted = false;
              } else if (!ok) fluencyCompleted = false;
            },
          })
        )
          return;
      }),
    ),
    button('中止', () => {
      stopFluency();
      fluencyStatus.textContent = '中止しました。';
    }),
    button('単語数を集計', () => {
      if (fluencyTimer || nexusVoicePractice.busy()) return;
      const words = fluencyText.value
        .split(/[\s、,。・]+/)
        .map(nexusVoiceNormalize)
        .filter(Boolean);
      const unique = new Set(words).size;
      fluencyStatus.textContent =
        '重複除外 ' +
        unique +
        '語／入力 ' +
        words.length +
        '語（カテゴリー未判定・' +
        (fluencyCompleted ? '60秒' : '時間未確定') +
        '）。';
      if (
        words.length &&
        fluencyCompleted &&
        !fluencySaved &&
        change((v) => {
          if (!Array.isArray(v.fluencyReviews)) v.fluencyReviews = [];
          v.fluencyReviews.push({
            day: today(),
            unique,
            total: words.length,
            seconds: 60,
            method: 'speech-count',
          });
        })
      )
        fluencySaved = true;
    }),
  );
  window.addEventListener('pagehide', stopFluency);
  new MutationObserver(() => {
    if (pane.hidden) stopFluency();
  }).observe(pane, { attributes: true, attributeFilter: ['hidden'] });
  const refs = section(root, '6｜実践の根拠・注意事項');
  for (const [label, url] of [
    ['分散学習・想起練習の研究レビュー', 'https://doi.org/10.1038/s44159-022-00089-1'],
    [
      '外部記憶補助・記憶方略（外傷性脳損傷向け指針。一般化には注意）',
      'https://doi.org/10.1097/htr.0000000000000837',
    ],
    [
      'CDC：Long COVID と活動後症状増悪',
      'https://www.cdc.gov/long-covid/hcp/clinical-guidance/index.html',
    ],
  ]) {
    const p = el('p'),
      a = el('a', label);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    p.append(a);
    refs.append(p);
  }
  note(refs, '復習間隔・課題数は本アプリ独自の練習設定で、医学的な処方ではありません。');
  const restoreFile = field(refs, 'Cognitive LabのバックアップJSON', 'input', 'file');
  restoreFile.accept = '.json,application/json';
  const restoreStatus = note(refs, '');
  restoreStatus.id = 'cognitiveRestoreStatus';
  restoreStatus.setAttribute('role', 'status');
  note(
    refs,
    '復元は記録のないブラウザに限ります。既存記録は上書きしません。バックアップには日常記録が含まれるため、安全な場所に保管してください。',
  );
  const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
  const validDate = (value) =>
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
  function validateBackup(v) {
    if (
      !isRecord(v) ||
      v.version !== 1 ||
      !isRecord(v.daily) ||
      !Array.isArray(v.cards) ||
      !Array.isArray(v.reviews)
    )
      throw Error('Cognitive Lab v1のバックアップではありません');
    for (const [key, item] of Object.entries(v.daily)) {
      if (!validDate(key) || !isRecord(item)) throw Error('日常記録の形式が不正です');
      for (const fieldName of ['event', 'recall', 'teach', 'plan', 'worsening'])
        if (item[fieldName] != null && typeof item[fieldName] !== 'string')
          throw Error('日常記録の文字列が不正です');
      for (const fieldName of ['sleep', 'fatigue', 'focus', 'minutes', 'match'])
        if (item[fieldName] != null && !Number.isFinite(item[fieldName]))
          throw Error('日常記録の数値が不正です');
    }
    const ids = new Set();
    for (const c of v.cards) {
      if (
        !isRecord(c) ||
        typeof c.id !== 'string' ||
        !c.id ||
        ids.has(c.id) ||
        typeof c.front !== 'string' ||
        typeof c.back !== 'string' ||
        !validDate(c.due) ||
        !validDate(c.lastStudy) ||
        !Number.isInteger(c.step) ||
        c.step < -1 ||
        c.step >= intervals.length
      )
        throw Error('カードの形式が不正です');
      if (c.source != null && c.source !== '') {
        if (typeof c.source !== 'string' || new URL(c.source).protocol !== 'https:')
          throw Error('カードの参照URLが不正です');
      }
      if (c.explanationUrl != null) chatUrl(c.explanationUrl);
      ids.add(c.id);
    }
    for (const key of [
      'reviews',
      'dailyVoiceReviews',
      'eventRecallReviews',
      'oralReviews',
      'oralSelfReviews',
      'transferReviews',
      'fluencyReviews',
      'practiceTimeReviews',
    ]) {
      if (key !== 'reviews' && v[key] === undefined) continue;
      if (!Array.isArray(v[key]) || v[key].some((row) => !isRecord(row) || !validDate(row.day)))
        throw Error('練習履歴の形式が不正です：' + key);
    }
    if (
      v.transferSeen !== undefined &&
      (!Array.isArray(v.transferSeen) ||
        v.transferSeen.some((id) => typeof id !== 'string') ||
        new Set(v.transferSeen).size !== v.transferSeen.length)
    )
      throw Error('応用課題の出題記録が不正です');
    for (const row of v.reviews)
      if (
        typeof row.id !== 'string' ||
        !Number.isFinite(row.interval) ||
        ![0, 0.5, 1].includes(row.score)
      )
        throw Error('復習履歴の内容が不正です');
    for (const key of ['oralSelfReviews', 'transferReviews'])
      for (const row of v[key] || [])
        if (
          typeof row.task !== 'string' ||
          !Array.isArray(row.scores) ||
          !row.scores.length ||
          row.scores.some((score) => ![0, 1, 2].includes(score)) ||
          row.max !== row.scores.length * 2 ||
          row.points !== row.scores.reduce((sum, score) => sum + score, 0)
        )
          throw Error('自己評価の内容が不正です');
    for (const row of v.practiceTimeReviews || [])
      if (
        !practiceTypes.some(([type]) => type === row.type) ||
        !Number.isInteger(row.seconds) ||
        row.seconds < 1
      )
        throw Error('練習時間の記録が不正です');
    return v;
  }
  const restoreButton = button('バックアップを復元', async () => {
    const file = restoreFile.files?.[0];
    if (!file || file.size > 5 * 1024 * 1024) {
      restoreStatus.textContent = '5MB以下のバックアップJSONを選択してください。';
      return;
    }
    if (nexusVoicePractice.busy() || nexusSpeechOutput.busy() || oralBusy || transferSession) {
      restoreStatus.textContent = '練習・音声処理を終了してから復元してください。';
      return;
    }
    restoreButton.disabled = true;
    try {
      const v = validateBackup(JSON.parse(await file.text()));
      const previous = localStorage.getItem(KEY);
      if (previous !== null && JSON.stringify(JSON.parse(previous)) !== JSON.stringify(empty()))
        throw Error('既存記録があります。上書きせず復元を中止しました');
      if (!confirm('選択したバックアップをこのブラウザに復元しますか？')) return;
      if (localStorage.getItem(KEY) !== previous) throw Error('記録が更新されたため中止しました');
      localStorage.setItem(KEY, JSON.stringify(v));
      resetOral();
      clearTransfer();
      resetDelayed();
      active = null;
      shown = false;
      feedback.replaceChildren();
      fillDaily();
      renderCards();
      renderStats();
      refreshDelayed();
      renderOralHistory();
      renderSelfHistory();
      resetPracticeTimer();
      renderDailyMenu();
      restoreStatus.textContent =
        '復元しました。日常記録 ' +
        Object.keys(v.daily).length +
        '件・カード ' +
        v.cards.length +
        '枚。';
      restoreFile.value = '';
    } catch (e) {
      restoreStatus.textContent = '復元できません：' + e.message;
    } finally {
      restoreButton.disabled = false;
    }
  });
  actions(refs, restoreButton);
  actions(
    refs,
    button('Cognitive LabのJSONを書き出す', () => {
      try {
        const v = read(),
          url = URL.createObjectURL(
            new Blob([JSON.stringify(v, null, 2)], { type: 'application/json' }),
          ),
          a = el('a');
        a.href = url;
        a.download = 'nexus-cognitive-lab-' + today() + '.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (e) {
        say('書き出しできません：' + e.message);
      }
    }),
    button('Cognitive Labの記録を削除', () => {
      if (
        !confirm('この研究室の記録を削除します。従来の認知練習履歴は削除しません。よろしいですか？')
      )
        return;
      try {
        localStorage.removeItem(KEY);
        resetDelayed();
        refreshDelayed();
        active = null;
        shown = false;
        feedback.replaceChildren();
        resetOral();
        renderOralHistory();
        renderSelfHistory();
        clearTransfer();
        resetPracticeTimer();
        fillDaily();
        renderCards();
        renderStats();
        renderDailyMenu();
        say('研究室の記録を削除しました。');
      } catch (e) {
        say('削除できませんでした。');
      }
    }),
  );
  pane.append(root);
  fillDaily();
  renderCards();
  renderStats();
  renderDailyMenu();
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) {
      renderCards();
      renderStats();
      refreshDelayed();
      clearSelfReview();
      renderSelfHistory();
      const v = load();
      if (
        transferSession &&
        (!v?.transferSeen?.includes(transferSession.task.id) ||
          v.transferReviews?.some((r) => r.task === transferSession.task.id))
      )
        clearTransfer();
      else refreshTransfer();
      renderDailyMenu();
    }
  });
  new MutationObserver(() => {
    if (!pane.hidden) {
      renderCards();
      renderStats();
      renderDailyMenu();
    } else if (active) {
      active = null;
      shown = false;
      renderCards();
    }
  }).observe(pane, { attributes: true, attributeFilter: ['hidden'] });
})();
