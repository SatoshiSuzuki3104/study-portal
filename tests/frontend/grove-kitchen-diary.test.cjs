const test = require('node:test');
const assert = require('node:assert/strict');
test('photo scoring has deterministic rare SSS and counts unique evaluated recipes', async () => {
  const { gradePhoto, diaryProgress } =
    await import('../../frontend/study/grove-kitchen-diary.mjs');
  const answer = {
    suitable: true,
    scores: { recipe: 25, presentation: 25, appetite: 25, photography: 23 },
    impression: '良い',
    advice: '光',
  };
  assert.equal(gradePhoto(answer).rank, 'SSS');
  assert.equal(gradePhoto({ ...answer, scores: { ...answer.scores, photography: 20 } }).rank, 'SS');
  assert.throws(() => gradePhoto({ ...answer, scores: { ...answer.scores, recipe: 26 } }));
  const rejected = gradePhoto({
    suitable: false,
    scores: null,
    impression: '料理不明',
    advice: '料理を撮影',
  });
  assert.equal(rejected.suitable, false);
  assert.deepEqual(
    diaryProgress(
      [
        { recipeId: 'a', rating: gradePhoto(answer) },
        { recipeId: 'a' },
        { recipeId: 'b', rating: rejected },
        { recipeId: 'unknown' },
      ],
      ['a', 'b', 'c'],
    ),
    { posted: 2, rated: 1, total: 3, postedPercent: 66.7, ratedPercent: 33.3 },
  );
});
test('vision contract rejects oversized and malformed input and never invents a score', async () => {
  const { validateKitchenPhotoInput, validateKitchenPhotoOutput, makeKitchenPhotoGeminiBody } =
    await import('../../supabase/functions/nexus-ai-insight/kitchen-photo.mjs');
  const photo = require('node:fs').readFileSync(
    require('node:path').join(__dirname, '../../assets/grove-kitchen/recipe_001.jpg'),
  );
  const input = {
    profile: 'kitchen_photo',
    recipeId: 'recipe_001',
    recipeName: '料理',
    image: photo.toString('base64'),
  };
  let decoded = 0;
  const validate = (body) =>
    validateKitchenPhotoInput(body, (bytes, opts) => {
      decoded++;
      assert.deepEqual(Buffer.from(bytes), photo);
      assert.equal(opts.tolerantDecoding, false);
    });
  const valid = validate(input);
  const frame = photo.findIndex((byte, i) => byte === 255 && [192, 194].includes(photo[i + 1]));
  assert.ok(frame > 0);
  const wide = Buffer.from(photo);
  wide.writeUInt16BE(961, frame + 7);
  const empty = Buffer.from(photo);
  empty.writeUInt16BE(0, frame + 5);
  const broken = Buffer.from(photo);
  broken.writeUInt16BE(1, frame + 2);
  for (const image of [
    '/9j/AAAA',
    ...[photo.subarray(0, -2), wide, empty, broken, Buffer.from([255, 216, 255, 217])].map((b) =>
      b.toString('base64'),
    ),
  ]) {
    assert.throws(() => validate({ ...input, image }));
  }
  assert.deepEqual(makeKitchenPhotoGeminiBody(valid).contents[0].parts[1].inlineData, {
    mimeType: 'image/jpeg',
    data: input.image,
  });
  assert.throws(() => validate({ ...input, image: 'data:image/svg+xml;base64,AAAA' }));
  assert.throws(() => validate({ ...input, image: '/9j/' + 'A'.repeat(480000) }));
  assert.equal(decoded, 1);
  assert.throws(() =>
    validateKitchenPhotoOutput({
      suitable: false,
      scores: {},
      impression: '判別不能',
      advice: '再撮影',
    }),
  );
  assert.throws(() =>
    validateKitchenPhotoOutput({
      suitable: true,
      scores: { recipe: 100 },
      impression: '良い',
      advice: '再撮影',
    }),
  );
});
