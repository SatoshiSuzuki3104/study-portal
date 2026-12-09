import { createLearningBridge } from './learning-bridge.mjs';
import { createAdditionalSources } from './additional-sources.mjs';
import { createNoteRepository } from './note-repository.mjs';

const PANELS = {
  knowledge: async () => (await import('./knowledge-ui.mjs')).mountKnowledgeMap,
  recall: async () => (await import('./knowledge-ui.mjs')).mountRecall,
  note: async () => (await import('./research-note-ui.mjs')).mountResearchNote,
};

// One runtime per authenticated host. All private UI is discarded on scope change.
export function createAlphaRuntime(host) {
  let session = null;
  let generation = 0;
  let disposed = false;
  const panels = new Map();

  function closeAll() {
    generation++;
    for (const panel of panels.values()) panel.dispose();
    panels.clear();
    session = null;
  }

  function currentScope() {
    const scope = host.context()?.scope;
    return typeof scope === 'string' && scope && scope !== 'public' ? scope : null;
  }

  function getSession() {
    if (disposed) throw new Error('runtime disposed');
    const scope = currentScope();
    if (session && session.scope !== scope) closeAll();
    if (!scope) throw new Error('account unavailable');
    if (!session) {
      const activeScope = currentScope;
      const sources = createAdditionalSources(host.sources ?? {});
      const bridge = createLearningBridge({
        scope,
        activeScope,
        study: host.study,
        paper: host.paper,
        today: host.today,
        sources,
      });
      session = { scope, bridge, repository: null };
    }
    return session;
  }

  function referenceSearch(query) {
    const { bridge } = getSession();
    bridge.refresh();
    const { items } = bridge.search(query, { limit: 20 });
    return items.map((item) => {
      const { kind, id, scope, title, origin, revision } = item;
      const ref = { kind, id, scope, title, origin };
      if (revision != null) ref.revision = String(revision);
      return ref;
    });
  }

  function search(query, options) {
    const { bridge } = getSession();
    bridge.refresh();
    return bridge.search(query, options);
  }

  function recallSummary() {
    const { bridge } = getSession();
    bridge.refresh();
    return { total: bridge.recall().total };
  }

  function getRepository(active) {
    if (!active.repository) {
      if (!host.storage) throw new Error('durable storage unavailable');
      active.repository = createNoteRepository({
        scope: active.scope,
        activeScope: currentScope,
        read: host.storage.read,
        compareAndSwap: host.storage.compareAndSwap,
      });
    }
    return active.repository;
  }

  async function mount(kind, root) {
    if (!Object.hasOwn(PANELS, kind)) throw new Error('unknown panel');
    const active = getSession();
    if (!root || root.childNodes.length) throw new Error('dedicated empty root required');
    if (panels.has(kind)) throw new Error('panel already mounted');
    const token = generation;
    const factory = await PANELS[kind]();
    if (token !== generation || getSession() !== active) throw new Error('account changed');
    if (panels.has(kind) || root.childNodes.length) throw new Error('panel already mounted');
    let panel;
    if (kind === 'note') {
      const repository = getRepository(active);
      panel = factory(root, repository, {
        scope: active.scope,
        activeScope: currentScope,
        newId: host.newId,
        now: host.now,
        confirm: host.confirm,
        findReferences: referenceSearch,
      });
    } else {
      panel = factory(root, active.bridge);
    }
    panels.set(kind, panel);
    return panel;
  }

  function unmount(kind) {
    const panel = panels.get(kind);
    if (!panel) return true;
    if (panel.canLeave && !panel.canLeave()) return false;
    panel.dispose();
    panels.delete(kind);
    return true;
  }

  function onAccountChange() {
    // Also invalidate pending dynamic imports when the host enters a transition.
    closeAll();
  }

  function dispose() {
    disposed = true;
    closeAll();
  }

  return {
    mount,
    unmount,
    search,
    referenceSearch,
    recallSummary,
    onAccountChange,
    dispose,
  };
}
