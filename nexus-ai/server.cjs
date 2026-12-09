'use strict';

const http = require('node:http');
const crypto = require('node:crypto');
const { VERSION, localModel, validateRequest, makePayload, validateResult } = require('./core.cjs');

const insight = require('./world-insight.cjs');

const HOST = '127.0.0.1';
const PORT = 8765;
const DEFAULT_ORIGIN = 'https://satoshisuzuki3104.github.io';
const OLLAMA = 'http://127.0.0.1:11434/api/chat';

function createGateway({ model, token, origin = DEFAULT_ORIGIN, fetchImpl = fetch }) {
  localModel(model);
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error('Invalid session token');
  if (origin !== DEFAULT_ORIGIN && !/^http:\/\/(?:localhost|127\.0\.0\.1):\d{1,5}$/.test(origin))
    throw new Error('Unsupported origin');
  let busy = false;

  return http.createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    const allowed = req.headers.origin === origin && req.headers.host === HOST + ':' + PORT;
    const headers = allowed
      ? {
          'Access-Control-Allow-Origin': origin,
          Vary: 'Origin',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'authorization, content-type',
          'Access-Control-Allow-Private-Network': 'true',
        }
      : {};
    function send(status, body) {
      if (res.destroyed || res.writableEnded) return;
      res.writeHead(status, {
        ...headers,
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(status === 204 ? undefined : JSON.stringify(body));
    }
    if (!allowed) return send(403, { error: 'origin_denied' });
    if (!['/v1/grade', '/v1/status', '/v1/world-insight'].includes(req.url))
      return send(404, { error: 'not_found' });
    if (req.method === 'OPTIONS') return send(204);
    if (req.method !== 'POST') return send(405, { error: 'method_denied' });
    const actual = Buffer.from(req.headers.authorization || '');
    const expected = Buffer.from('Bearer ' + token);
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected))
      return send(401, { error: 'unauthorized' });
    if (req.url === '/v1/status') return send(200, { version: VERSION, model, busy });
    if (busy) return send(429, { error: 'busy' });
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
      return send(415, { error: 'content_type' });
    busy = true;
    const controller = new AbortController();
    const abort = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.on('close', abort);
    const timer = setTimeout(() => controller.abort(), 120000);
    try {
      let bytes = 0;
      const chunks = [];
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 32768) {
          send(413, { error: 'body_too_large' });
          req.destroy();
          return;
        }
        chunks.push(chunk);
      }
      const scientific = req.url === '/v1/world-insight';
      let input;
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        input = scientific
          ? insight.validateInsightRequest(parsed, model)
          : validateRequest(parsed, model);
      } catch (_) {
        return send(400, { error: 'invalid_request' });
      }
      const upstream = await fetchImpl(OLLAMA, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scientific ? insight.makeInsightPayload(input) : makePayload(input)),
        signal: controller.signal,
        redirect: 'error',
      });
      if (!upstream.ok) return send(502, { error: 'ollama_unavailable' });
      // Bound the local model response; never forward raw upstream errors or prompts.
      const raw = await upstream.text();
      if (raw.length > 131072) return send(502, { error: 'invalid_ai_output' });
      const body = JSON.parse(raw);
      const output = JSON.parse(body.message?.content || '');
      const result = scientific
        ? insight.validateInsightResult(output)
        : validateResult(output, input);
      send(200, { ...result, version: scientific ? insight.VERSION : VERSION, model });
    } catch (_) {
      send(502, { error: 'assessment_failed' });
    } finally {
      clearTimeout(timer);
      res.removeListener('close', abort);
      busy = false;
    }
  });
}

if (require.main === module) {
  const model = process.argv[2];
  const origin = process.argv[3] || DEFAULT_ORIGIN;
  if (!model) {
    console.error('Usage: node nexus-ai/server.cjs <installed-local-model> [allowed-origin]');
    process.exit(1);
  }
  if (process.env.NEXUS_OLLAMA_LOCAL_CONFIRMED !== '1') {
    console.error(
      'Disable Ollama cloud features, restart Ollama and verify its log; then set NEXUS_OLLAMA_LOCAL_CONFIRMED=1.',
    );
    process.exit(1);
  }
  const token = crypto.randomBytes(32).toString('hex');
  const gateway = createGateway({ model, token, origin });
  gateway.listen(PORT, HOST, () => {
    console.log('NEXUS AI gateway: http://' + HOST + ':' + PORT);
    console.log('Model: ' + model + ' | Allowed origin: ' + origin);
    console.log('Session token (paste into NEXUS, do not share): ' + token);
  });
}

module.exports = { createGateway };
