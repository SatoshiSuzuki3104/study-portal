import contract from '../../../nexus-ai/cloud-prompt-contract.v1.json' with { type: 'json' };
import { validateInput, validateOutput, makeGeminiBody, outputContractReason, validateDiscoveryInput, validateDiscoveryOutput, makeDiscoveryGeminiBody } from './contract.mjs';

import { decode } from 'npm:jpeg-js@0.4.4';
import { validateKitchenPhotoInput, validateKitchenPhotoOutput, makeKitchenPhotoGeminiBody } from './kitchen-photo.mjs';

const ORIGIN = 'https://satoshisuzuki3104.github.io';
const MODEL = 'gemini-3.1-flash-lite';
const cors = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
Deno.serve(async (req) => {
  if (req.headers.get('origin') !== ORIGIN) return reply(403, { error: 'origin_denied' });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method_denied' });
  const key = Deno.env.get('NEXUS_GEMINI_API_KEY');
  const owner = Deno.env.get('NEXUS_AI_OWNER_ID');
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key || !owner || !url || !anon || !serviceRole || Deno.env.get('NEXUS_AI_FREE_ONLY_CONFIRMED') !== '1') return reply(503, { error: 'not_configured' });
  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return reply(401, { error: 'login_required' });
  let stage = 'auth_request';
  let input: ReturnType<typeof validateDiscoveryInput> | ReturnType<typeof validateInput> | ReturnType<typeof validateKitchenPhotoInput> | undefined;
  try {
    const user = await fetch(url + '/auth/v1/user', { headers: { apikey: anon, Authorization: auth }, signal: AbortSignal.any([req.signal, AbortSignal.timeout(8000)]), redirect: 'error' });
    stage = 'auth_response';
    if (!user.ok || (await user.json()).id !== owner) return reply(403, { error: 'owner_only' });
    if (!req.headers.get('content-type')?.startsWith('application/json')) return reply(415, { error: 'invalid_type' });
    stage = 'request_body';
    const reader = req.body?.getReader();
    if (!reader) return reply(400, { error: 'invalid_input' });
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 500000) { await reader.cancel(); return reply(413, { error: 'too_large' }); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    try {
      const body = JSON.parse(new TextDecoder().decode(bytes));
      if (body?.profile === 'kitchen_photo') input = validateKitchenPhotoInput(body, decode);
      else if (size > 32768) return reply(413, { error: 'too_large' });
      else if (body?.profile === 'discovery_dialogue') input = validateDiscoveryInput(body);
      else if (body?.profile === undefined) input = validateInput(body);
      else return reply(400, { error: 'invalid_input' });
    }
    catch { return reply(400, { error: 'invalid_input' }); }
    if (req.signal.aborted) return reply(408, { error: 'request_cancelled' });
    // Reserve before sending; failed or cancelled attempts are not refunded.
    stage = 'quota_request';
    const quota = await fetch(url + '/rest/v1/rpc/nexus_ai_reserve_attempt', {
      method: 'POST',
      headers: { apikey: serviceRole, Authorization: 'Bearer ' + serviceRole, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_owner: owner }),
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(5000)]),
      redirect: 'error',
    });
    if (!quota.ok) return reply(503, { error: 'quota_unavailable' });
    stage = 'quota_response';
    const reserved = await quota.json();
    if (reserved !== true) return reply(reserved === false ? 429 : 503, { error: reserved === false ? 'application_quota_exhausted' : 'quota_unavailable' });
    if (req.signal.aborted) return reply(408, { error: 'request_cancelled' });
    // No paid fallback; the dedicated Google project must have billing disabled.
    stage = 'provider_request';
    const upstream = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify('image' in input ? makeKitchenPhotoGeminiBody(input) : 'item' in input ? makeDiscoveryGeminiBody(input) : makeGeminiBody(contract, input)),
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(35000)]),
      redirect: 'error',
    });
    if (upstream.status === 429) return reply(429, { error: 'free_quota_exhausted' });
    if (!upstream.ok) return reply(502, { error: 'provider_failed', upstreamStatus: upstream.status });
    stage = 'provider_response';
    const data = await upstream.json();
    const candidate = data.candidates?.[0];
    if (candidate?.finishReason !== 'STOP') return reply(502, { error: 'incomplete_response' });
    stage = 'output_json';
    const raw = candidate.content?.parts?.filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text || '').join('');
    const parsed = JSON.parse(raw);
    stage = 'output_contract';
    if ('image' in input) {
      return reply(200, { profile: 'kitchen_photo', recipeId: input.recipeId, answer: validateKitchenPhotoOutput(parsed) });
    }
    if ('item' in input) {
      const answer = validateDiscoveryOutput(parsed, input);
      return reply(200, { profile: 'discovery_dialogue', itemId: input.item.id, answer });
    }
    const sections = validateOutput(parsed, input, contract.profiles.world_insight);
    return reply(200, { sections, provider: 'Google Gemini', model: typeof data.modelVersion === 'string' ? data.modelVersion : MODEL + ' (設定モデル)', promptVersion: contract.version });
  } catch (error) {
    if (req.signal.aborted) return reply(408, { error: 'request_cancelled' });
    if (input && 'item' in input && error instanceof DOMException && error.name === 'TimeoutError')
      return reply(504, { error: 'request_timeout' });
    // Only fixed stage identifiers are exposed. Never log tokens, input, raw output or exceptions.
    console.warn('nexus_ai_failure_stage', stage);
    if (stage === 'quota_request' || stage === 'quota_response') return reply(503, { error: 'quota_unavailable', stage });
    if (stage === 'output_contract') return reply(502, { error: 'ai_unavailable', stage, reason: outputContractReason(error) });
    return reply(502, { error: 'ai_unavailable', stage });
  }
});
