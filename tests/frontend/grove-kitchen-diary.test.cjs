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
  const input = {
    profile: 'kitchen_photo',
    recipeId: 'recipe_001',
    recipeName: '料理',
    image: '/9j/AAAA',
  };
  const valid = validateKitchenPhotoInput(input);
  assert.deepEqual(makeKitchenPhotoGeminiBody(valid).contents[0].parts[1].inlineData, {
    mimeType: 'image/jpeg',
    data: input.image,
  });
  assert.throws(() =>
    validateKitchenPhotoInput({ ...input, image: 'data:image/svg+xml;base64,AAAA' }),
  );
  assert.throws(() => validateKitchenPhotoInput({ ...input, image: '/9j/' + 'A'.repeat(480000) }));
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
