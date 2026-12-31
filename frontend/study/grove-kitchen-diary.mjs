// Independent, account-scoped real-life photo diary. Never mutates game or learning records.
export const PHOTO_LIMIT = 480000;
const dimensions = ['recipe', 'presentation', 'appetite', 'photography'];
export function gradePhoto(answer) {
  if (
    !answer ||
    typeof answer.suitable !== 'boolean' ||
    typeof answer.impression !== 'string' ||
    !answer.impression.trim() ||
    answer.impression.length > 500 ||
    typeof answer.advice !== 'string' ||
    answer.advice.length > 500
  )
    throw Error('AI評価形式が不正です');
  if (!answer.suitable) {
    if (answer.scores !== null) throw Error('AI評価形式が不正です');
    return { suitable: false, scores: null, impression: answer.impression, advice: answer.advice };
  }
  const scores = {};
  for (const key of dimensions) {
    const value = answer.scores?.[key];
    if (!Number.isInteger(value) || value < 0 || value > 25) throw Error('AI評価形式が不正です');
    scores[key] = value;
  }
  const total = dimensions.reduce((sum, key) => sum + scores[key], 0);
  const rank = [
    [98, 'SSS'],
    [95, 'SS'],
    [90, 'S'],
    [80, 'A'],
    [70, 'B'],
    [60, 'C'],
    [50, 'D'],
    [40, 'E'],
    [0, 'F'],
  ].find(([min]) => total >= min)[1];
  return {
    suitable: true,
    scores,
    total,
    rank,
    impression: answer.impression,
    advice: answer.advice,
  };
}
export function diaryProgress(records, recipeIds) {
  const catalog = new Set(recipeIds);
  const posted = new Set(
    records.filter((row) => catalog.has(row.recipeId)).map((row) => row.recipeId),
  );
  const rated = new Set(
    records
      .filter((row) => catalog.has(row.recipeId) && row.rating?.suitable === true)
      .map((row) => row.recipeId),
  );
  const percent = (count) => (catalog.size ? Math.round((count / catalog.size) * 1000) / 10 : 0);
  return {
    posted: posted.size,
    rated: rated.size,
    total: catalog.size,
    postedPercent: percent(posted.size),
    ratedPercent: percent(rated.size),
  };
}

function openDiary() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nexus-kitchen-photo-diary', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore('entries', { keyPath: ['scope', 'id'] }).createIndex('scope', 'scope');
      db.createObjectStore('photos', { keyPath: ['scope', 'id'] });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error('料理記録を開けません'));
  });
}
async function transaction(stores, mode, operation) {
  const db = await openDiary();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      let request;
      try {
        request = operation(tx);
      } catch (error) {
        tx.abort();
        reject(error);
        return;
      }
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error || Error('料理記録を保存できません'));
      tx.onerror = () => reject(tx.error || Error('料理記録を保存できません'));
    });
  } finally {
    db.close();
  }
}
const listEntries = (scope) =>
  transaction(['entries'], 'readonly', (tx) =>
    tx.objectStore('entries').index('scope').getAll(scope),
  );
const photoFor = (scope, id) =>
  transaction(['photos'], 'readonly', (tx) => tx.objectStore('photos').get([scope, id]));
function addEntry(row, jpeg) {
  return transaction(['entries', 'photos'], 'readwrite', (tx) => {
    tx.objectStore('photos').add({ scope: row.scope, id: row.id, jpeg });
    return tx.objectStore('entries').add(row);
  });
}
function saveRating(row, rating) {
  return transaction(['entries'], 'readwrite', (tx) => {
    const store = tx.objectStore('entries');
    const request = store.get([row.scope, row.id]);
    request.onsuccess = () => {
      const entry = request.result;
      if (entry) store.put({ ...entry, rating, evaluatedAt: new Date().toISOString() });
    };
  });
}
function deleteEntry(scope, id) {
  return transaction(['entries', 'photos'], 'readwrite', (tx) => {
    tx.objectStore('photos').delete([scope, id]);
    return tx.objectStore('entries').delete([scope, id]);
  });
}
async function preparePhoto(file) {
  if (!file || !file.type.startsWith('image/') || file.size > 20 * 1024 * 1024)
    throw Error('20MB以下の画像を選択してください');
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 960 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.84, 0.7, 0.5, 0.32]) {
      const jpeg = canvas.toDataURL('image/jpeg', quality);
      if (jpeg.startsWith('data:image/jpeg;base64,') && jpeg.length <= PHOTO_LIMIT) return jpeg;
    }
    throw Error('画像を縮小できませんでした');
  } finally {
    image.close();
  }
}
const activeEvaluations = new Set();
export function kitchenDiary({ scope, demo, recipe, recipeIds, node, button, summary }) {
  const panel = node('section', '', 'nx-kitchen-diary');
  panel.append(node('h3', '料理フォト日誌'));
  if (demo) {
    panel.append(node('p', '試遊中は写真登録・AI評価を行いません。'));
    return panel;
  }
  const status = node('p', '', 'nx-kitchen-results');
  status.setAttribute('role', 'status');
  const history = node('div');
  const currentScope = () => window.portalDiscoveryContext?.()?.scope === scope;
  const isVisible = () => panel.isConnected && currentScope();
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/*';
  file.setAttribute('aria-label', '料理写真');
  const save = button('写真を登録', async () => {
    if (!currentScope() || !file.files?.[0]) {
      status.textContent = '写真を選択してください。';
      return;
    }
    save.disabled = true;
    status.textContent = '写真を保存しています…';
    try {
      const jpeg = await preparePhoto(file.files[0]);
      if (!currentScope()) throw Error('保存対象が変更されました');
      await addEntry(
        {
          scope,
          id: crypto.randomUUID(),
          recipeId: recipe.id,
          createdAt: new Date().toISOString(),
        },
        jpeg,
      );
      file.value = '';
      status.textContent = '写真を登録しました。';
      await refresh();
    } catch {
      status.textContent =
        '写真の保存に失敗しました。画像形式・容量・ログイン状態を確認してください。';
    } finally {
      save.disabled = false;
    }
  });
  panel.append(
    node(
      'small',
      'この端末にアカウント別で保存します。AI評価を押したときだけ縮小写真を送信（位置情報等の元画像メタデータは除去）。',
    ),
    file,
    save,
    status,
    history,
  );
  async function refresh() {
    try {
      const entries = await listEntries(scope);
      if (!isVisible()) return;
      const progress = diaryProgress(entries, recipeIds);
      summary.textContent =
        '料理写真登録 ' +
        progress.posted +
        '/' +
        progress.total +
        '（' +
        progress.postedPercent +
        '%） ｜ AI評価済 ' +
        progress.rated +
        '/' +
        progress.total +
        '（' +
        progress.ratedPercent +
        '%）';
      history.replaceChildren();
      const rows = entries
        .filter((row) => row.recipeId === recipe.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      if (!rows.length) history.append(node('p', 'まだ写真がありません。'));
      for (const row of rows) {
        const card = node('article', '', 'nx-kitchen-diary-entry');
        card.append(node('small', '登録日時：' + new Date(row.createdAt).toLocaleString('ja-JP')));
        const photo = await photoFor(scope, row.id);
        if (!isVisible()) return;
        if (!photo?.jpeg) {
          card.append(node('p', '写真を読み込めません'));
          history.append(card);
          continue;
        }
        const image = document.createElement('img');
        image.src = photo.jpeg;
        image.alt = recipe.name + 'の登録写真';
        image.loading = 'lazy';
        card.append(image);
        if (row.rating) {
          const rating = row.rating;
          card.append(
            node(
              'strong',
              rating.suitable ? rating.rank + ' ｜ ' + rating.total + '/100点' : '採点対象外',
            ),
          );
          if (rating.suitable)
            card.append(
              node(
                'small',
                '料理らしさ ' +
                  rating.scores.recipe +
                  '/25 ｜ 盛り付け ' +
                  rating.scores.presentation +
                  '/25 ｜ おいしそうな見た目 ' +
                  rating.scores.appetite +
                  '/25 ｜ 写真 ' +
                  rating.scores.photography +
                  '/25',
              ),
            );
          card.append(
            node('p', rating.impression),
            node('p', '改善点：' + rating.advice),
            node('small', '評価日時：' + new Date(row.evaluatedAt).toLocaleString('ja-JP')),
          );
        }
        const key = scope + ':' + row.id;
        const evaluate = button(
          row.rating ? 'もう一度AI評価' : 'AIに写真を評価してもらう',
          async () => {
            if (activeEvaluations.has(key) || !isVisible()) return;
            if (scope === 'guest' || typeof window.portalAskDiscovery !== 'function') {
              status.textContent = 'AI評価には本人アカウントのログインが必要です。';
              return;
            }
            if (
              !window.confirm(
                '縮小した写真とレシピ名をAI（Google Gemini）に送信します。無料枠を1回使用します。実行しますか？',
              )
            )
              return;
            activeEvaluations.add(key);
            evaluate.disabled = true;
            status.textContent = 'AIが写真を審査しています…';
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 55000);
            try {
              const result = await window.portalAskDiscovery(
                scope,
                {
                  profile: 'kitchen_photo',
                  recipeId: recipe.id,
                  recipeName: recipe.name,
                  image: photo.jpeg.split(',')[1],
                },
                controller.signal,
              );
              if (!currentScope() || controller.signal.aborted) return;
              if (result?.profile !== 'kitchen_photo' || result.recipeId !== recipe.id)
                throw Error('評価応答不正');
              await saveRating(row, gradePhoto(result.answer));
              status.textContent = '評価を保存しました。';
              activeEvaluations.delete(key);
              await refresh();
            } catch (error) {
              status.textContent =
                error?.status === 429
                  ? 'AI無料枠・利用上限に達しました。'
                  : 'AI評価に失敗しました。写真はそのまま保存されています。';
            } finally {
              clearTimeout(timeout);
              activeEvaluations.delete(key);
              evaluate.disabled = false;
            }
          },
          activeEvaluations.has(key),
        );
        const remove = button('この記録を削除', async () => {
          if (
            !isVisible() ||
            activeEvaluations.has(key) ||
            !window.confirm('この写真と評価記録を削除しますか？')
          )
            return;
          remove.disabled = true;
          try {
            await deleteEntry(scope, row.id);
            await refresh();
          } catch {
            status.textContent = '削除に失敗しました。';
          } finally {
            remove.disabled = false;
          }
        });
        card.append(evaluate, remove);
        history.append(card);
      }
    } catch {
      if (panel.isConnected) status.textContent = '写真記録を読み込めませんでした。';
    }
  }
  panel.append(
    node(
      'small',
      '写真で確認できる見た目だけを評価します。味・香り・加熱の安全性は判定できません。',
    ),
  );
  void refresh();
  return panel;
}
