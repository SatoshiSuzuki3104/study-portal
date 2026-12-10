/* Canonical JSON and content digests for reproducible analysis records. */
function createScienceReproducibility(cryptoProvider) {
  function ownData(value, key) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) {
      throw new TypeError('enumerable data properties required');
    }
    return descriptor.value;
  }

  function canonical(value) {
    if (value === null || typeof value === 'boolean' || typeof value === 'string') {
      return JSON.stringify(value);
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      if (Object.is(value, -0)) throw new TypeError('negative zero is not supported');
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
      if (Reflect.ownKeys(value).length !== value.length + 1) {
        throw new TypeError('array must contain only dense elements');
      }
      const entries = [];
      for (let i = 0; i < value.length; i++) {
        if (!Object.hasOwn(value, i)) throw new TypeError('sparse array');
        entries.push(canonical(ownData(value, i)));
      }
      return '[' + entries.join(',') + ']';
    }
    if (value && typeof value === 'object') {
      const proto = Object.getPrototypeOf(value);
      if (proto !== null && Object.getPrototypeOf(proto) !== null) {
        throw new TypeError('plain records required');
      }
      const keys = Reflect.ownKeys(value);
      if (keys.some((key) => typeof key !== 'string')) {
        throw new TypeError('symbol keys are not supported');
      }
      if (Object.prototype.toString.call(value) !== '[object Object]') {
        throw new TypeError('plain records required');
      }
      return (
        '{' +
        keys
          .sort()
          .map((key) => JSON.stringify(key) + ':' + canonical(ownData(value, key)))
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
    let snapshot;
    try {
      snapshot = JSON.parse(canonical(record));
    } catch (error) {
      if (error?.name !== 'TypeError' && error?.name !== 'RangeError') throw error;
      return false;
    }
    const required = [
      'schema',
      'method',
      'revision',
      'sourceRevision',
      'parameters',
      'input',
      'result',
      'inputHash',
      'resultHash',
      'manifestHash',
    ];
    if (
      !snapshot ||
      snapshot.schema !== 'nexus.analysis.v1' ||
      Object.keys(snapshot).length !== required.length ||
      !required.every((key) => Object.hasOwn(snapshot, key)) ||
      ![snapshot.method, snapshot.revision, snapshot.sourceRevision].every(
        (value) => typeof value === 'string' && value.trim(),
      ) ||
      ![snapshot.inputHash, snapshot.resultHash, snapshot.manifestHash].every(
        (value) => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value),
      )
    ) {
      return false;
    }
    const { manifestHash, ...body } = snapshot;
    return (
      (await digest(body.input)) === body.inputHash &&
      (await digest(body.result)) === body.resultHash &&
      (await digest(body)) === manifestHash
    );
  }

  return { canonical, digest, manifest, verify };
}
