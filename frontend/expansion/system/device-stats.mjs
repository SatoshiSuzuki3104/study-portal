// Read-only adapter to the existing portalDB.stats() contract.
function readDeviceStats(context) {
  const unavailable = { status: 'unavailable' };
  if (context?.authorized !== true || context.deviceStatsAllowed !== true) {
    return unavailable;
  }
  try {
    const stats = context.portalDB?.stats?.();
    if (!stats) return unavailable;
    if (stats.fault) return { status: 'error' };
    if (stats.ready !== true) return { status: 'unavailable' };
    const fields = ['bytes', 'pending', 'active', 'legacy', 'remaining', 'localBytes'];
    if (fields.some((key) => !Number.isSafeInteger(stats[key]) || stats[key] < 0)) {
      return { status: 'invalid' };
    }
    return {
      status: 'estimated',
      basis: 'device-wide UTF-16 key/value approximation',
      managedBytes: stats.bytes,
      localBytes: stats.localBytes,
      pending: stats.pending,
      recoveryCount: stats.active,
      legacyCount: stats.legacy,
      remaining: stats.remaining,
    };
  } catch {
    return { status: 'error' };
  }
}

export { readDeviceStats };
