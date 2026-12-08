/* Canonical JSON and content digests for reproducible analysis records. */
function createScienceReproducibility(cryptoProvider) {
  function canonical(value) {
    if (value === null || typeof value === 'boolean' || typeof value === 'string') {
      return JSON.stringify(value);
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      if (Object.is(value, -0)) throw new TypeError('negative zero is not supported');
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
      const entries = [];
      for (let i = 0; i < value.length; i++) {
        if (!Object.hasOwn(value, i)) throw new TypeError('sparse array');
        entries.push(canonical(value[i]));
      }
      return '[' + entries.join(',') + ']';
    }
    if (value && Object.prototype.toString.call(value) === '[object Object]') {
      const proto = Object.getPrototypeOf(value);
      if (proto !== null && Object.getPrototypeOf(proto) !== null) {
        throw new TypeError('plain records required');
      }
      return (
        '{' +
        Object.keys(value)
          .sort()
          .map((key) => JSON.stringify(key) + ':' + canonical(value[key]))
          .join(',') +
        '}'
      );
    }
    throw new TypeError('unsupported JSON value');
  }

  async function digest(value) {
    const bytes = new TextEncoder().encode(canonical(value));
    const result = await cryptoProvider.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(result), (v) => v.toString(16).padStart(2, '0')).join('');
  }

  async function manifest({ method, revision, sourceRevision, parameters, input, result }) {
    for (const value of [method, revision, sourceRevision]) {
      if (typeof value !== 'string' || !value.trim()) throw new TypeError('missing identity');
    }
    const record = {
      schema: 'nexus.analysis.v1',
      method,
      revision,
      sourceRevision,
      parameters: JSON.parse(canonical(parameters)),
      input: JSON.parse(canonical(input)),
      result: JSON.parse(canonical(result)),
    };
    const inputHash = await digest(record.input);
    const resultHash = await digest(record.result);
    const body = { ...record, inputHash, resultHash };
    return { ...body, manifestHash: await digest(body) };
  }

  async function verify(record) {
    if (!record || record.schema !== 'nexus.analysis.v1') return false;
    const { manifestHash, ...body } = record;
    return (
      (await digest(body.input)) === body.inputHash &&
      (await digest(body.result)) === body.resultHash &&
      (await digest(body)) === manifestHash
    );
  }

  return { canonical, digest, manifest, verify };
}
