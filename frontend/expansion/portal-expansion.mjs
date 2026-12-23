import { createStudyPortalAlpha } from './knowledge/study-portal-adapter.mjs';
import { analysisNote } from './research/analysis-note.mjs';
import { createExpansionHost } from './system/exp-gamma-host.mjs';
import { restoreAttempt } from './system/engineering-lab.mjs';
import { installPortalExpansion } from './world/portal-runtime.mjs';

const WORLD_MODES = new Set(['diary', 'world', 'worldStats']);
const ROUTES = {
  EX02: ['world', 'exp-beta-EX02'],
  EX05: ['diary', 'exp-beta-EX05'],
  EX06: ['worldStats', 'exp-beta-EX06'],
};

export function installExpansion(host) {
  const { document, events, account, study, getMode, navigate } = host;
  let owner = account.owner();
  let world = null;
  let worldTicket = 0;
  const alphaRoots = new Map();
  let gammaRoot = null;
  let gammaKind = null;
  let summaries = [];
  const alpha = createStudyPortalAlpha({
    ...study,
    portalDiscoveryContext: () => {
      const scope = account.owner();
      return scope ? { scope } : null;
    },
  });
  const scopeContext = () => {
    const scope = account.owner();
    return scope && scope === owner ? { authorized: true, scope, date: study.todayJST() } : null;
  };
  function checkpointSummary(context, asOf) {
    const saved = account.read(context.scope);
    if (!saved) return [];
    const ids = new Set(study.workRows().map(([id]) => id));
    let count = 0;
    for (const entry of Object.values(saved.practiceStudy?.expCheckpoints ?? {})) {
      try {
        const attempt = restoreAttempt(entry.record, context.scope);
        if (!attempt.completed && ids.has(attempt.id)) count++;
      } catch {
        return [];
      }
    }
    return [
      {
        ...context,
        featureId: 'EX04',
        integrated: true,
        state: count ? 'ready' : 'empty',
        count,
        asOf,
      },
    ];
  }

  const gamma = createExpansionHost((feature) => {
    const context = scopeContext();
    if (!context) return null;
    if (feature === 'EX04') {
      return {
        ...context,
        rows: study.workRows(),
        checkpointPersistenceAllowed: true,
        checkpointRepository: host.checkpoints,
      };
    }
    if (feature === 'EX09') {
      return {
        ...context,
        deviceStatsAllowed: true,
        portalDB: host.portalDB(),
        storage: host.storage,
        now: Date.now(),
        maxAgeMs: 60_000,
      };
    }
    const asOf = new Date().toISOString();
    const count = alpha.recallSummary().total;
    return {
      ...context,
      now: Date.now(),
      searchAvailable: true,
      summaries: [
        ...summaries,
        ...checkpointSummary(context, asOf),
        {
          ...context,
          featureId: 'EX08',
          integrated: true,
          state: count ? 'ready' : 'empty',
          count,
          asOf,
        },
      ],
    };
  }, openRoute);

  function closeWorld(remember = false) {
    worldTicket++;
    if (!world) return;
    const context = world.getContext();
    if (remember && context) {
      summaries = Object.keys(ROUTES).flatMap((id) => {
        const row = world.summary(id);
        return row ? [{ ...row, scope: context.scope, date: context.date, integrated: true }] : [];
      });
    }
    world.dispose();
    world = null;
  }

  function closePrivate() {
    closeWorld();
    alpha.onAccountChange();
    alphaRoots.clear();
    gamma.close();
    gammaKind = null;
    gammaRoot = null;
    summaries = [];
  }

  function accountChanged() {
    const next = account.owner();
    if (next === owner) return;
    closePrivate();
    owner = next;
  }
  function stateReplacing() {
    closePrivate();
  }
  events.addEventListener('nexus-discovery-context', accountChanged);
  events.addEventListener('nexus-exp-state-replacing', stateReplacing);
  events.addEventListener('storage', accountChanged);
  events.addEventListener('nexus-exp-world-date', () => {
    summaries = [];
    world?.refresh();
  });

  function modeChanged() {
    const mode = getMode();
    if (!WORLD_MODES.has(mode)) closeWorld(true);
    else world?.refresh();
    if (mode !== 'paper') {
      for (const kind of alphaRoots.keys()) alpha.unmount(kind);
      alphaRoots.clear();
    }
    if (
      ((gammaKind === 'EX10' || gammaKind === 'EX09') && mode !== 'paper') ||
      (gammaKind === 'EX04' && mode !== 'practice')
    ) {
      gamma.close();
      gammaKind = null;
      gammaRoot = null;
    }
  }

  async function openWorld(feature, control) {
    if (!scopeContext() || !WORLD_MODES.has(getMode())) return false;
    const mode = getMode();
    const ticket = ++worldTicket;
    const initial = owner;
    await host.worldReady();
    if (ticket !== worldTicket || getMode() !== mode || account.owner() !== initial) return false;
    const adapters = host.worldData();
    if (!adapters) return false;
    if (!world) {
      world = installPortalExpansion({
        ...adapters,
        readNewsArchive: () => globalThis.nexusIntelligenceReadNewsArchive?.(),
        account: { owner: account.readableOwner, read: account.read },
        document,
        openAnalysis: () => navigate('worldStats', control),
        openNote: (context, result) => {
          const draft = analysisNote(result);
          return {
            state:
              draft && host.openNote(context.scope, draft, () => navigate('paper', control))
                ? 'ready'
                : 'unavailable',
          };
        },
      });
    }
    const root = document.getElementById(ROUTES[feature][1]);
    const details = root?.querySelector('details');
    if (details) details.open = true;
    root?.scrollIntoView({ block: 'nearest' });
    return !!details;
  }

  async function open(feature, root, control) {
    accountChanged();
    if (!scopeContext()) return false;
    if (Object.hasOwn(ROUTES, feature)) return openWorld(feature, control);
    if (feature === 'EX01' || feature === 'EX08') {
      const kind = feature === 'EX01' ? 'knowledge' : 'recall';
      if (getMode() !== 'paper') return false;
      if (alphaRoots.get(kind) === root) return true;
      await alpha.mount(kind, root);
      if (getMode() !== 'paper' || !scopeContext()) {
        alpha.unmount(kind);
        return false;
      }
      alphaRoots.set(kind, root);
      return true;
    }
    if (gammaRoot === root && gammaKind === feature) {
      gamma.refresh();
      return true;
    }
    if (!gamma.open(feature, root)) return false;
    gammaRoot = root;
    gammaKind = feature;
    return true;
  }

  function openRoute(feature) {
    if (!scopeContext()) return;
    if (feature === 'EX01') {
      if (navigate('qual')) host.openSearch();
    } else if (feature === 'EX08') {
      if (navigate('paper')) document.getElementById('exp-recall-open')?.click();
    } else if (feature === 'EX04') {
      if (navigate('practice')) document.getElementById('exp-ojt-open')?.click();
    } else if (Object.hasOwn(ROUTES, feature) && navigate(ROUTES[feature][0])) {
      document.getElementById('exp-' + feature + '-open')?.click();
    }
  }

  return { open, modeChanged };
}
