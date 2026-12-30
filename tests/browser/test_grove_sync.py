"""Isolated real IDB: synchronization replica application and transaction races."""

import argparse

from playwright.sync_api import sync_playwright

from test_study_roadmap import ORIGIN, serve_local
from copy import deepcopy


def run(browser):
    ctx = browser.new_context(service_workers="block")
    ctx.route("**/*", serve_local)
    page = ctx.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    result = page.evaluate(
        """async () => {
          const core = await import('/frontend/study/roadmap-core.mjs');
          const backup = await import('/frontend/study/grove-backup.mjs');
          const sync = await import('/frontend/study/grove-sync.mjs');
          const adapter = await import('/frontend/study/grove-mvp.mjs');
          const log = await import('/frontend/study/grove-log.mjs');
          const ecosystem = await import('/frontend/study/grove-ecosystem.mjs');
          const scope = 'isolated-grove-sync';
          let account = scope;
          const now = Date.now();
          const qualificationIds = ['met'];
          const repository = core.createLedgerRepository(indexedDB);
          const local = sync.createGroveLocalStore({
            repository, currentScope: () => account, clock: () => now, qualificationIds
          });
          const remoteInitial = core.emptyLedger();
          remoteInitial.sessions.push({
            id: 'study', qualification: 'met', subject: '', mode: 'nexus',
            review: false, start: now - 75*60000, end: now - 2
          });
          adapter.enqueueGroveStudy(remoteInitial, 'study');
          adapter.claimGroveStudy(remoteInitial, scope, 'isolated-seed', now - 2);
          log.syncTrees(remoteInitial, scope, now - 2);
          const create = saved => backup.createGroveBackup(saved, scope, now, qualificationIds);
          let remoteState = { revision: 1, backup: await create(remoteInitial) };
          const remote = {
            read: async () => structuredClone(remoteState),
            cas: async (_, {expectedRevision, backup}) => {
              if (remoteState.revision !== expectedRevision) return {ok:false};
              remoteState = {revision: expectedRevision+1, backup: structuredClone(backup)};
              return {ok:true, revision:remoteState.revision};
            }
          };
          const go = () => sync.synchronizeGrove({
            scope, localStore:local, remoteStore:remote, now, qualificationIds
          });
          await repository.update(scope, saved => { saved.budget.weekday = 7; });
          const first = await go();
          let stored = await repository.read(scope);
          const exact = JSON.stringify(stored.grove) === JSON.stringify(remoteInitial.grove);
          const budget = stored.budget.weekday;
          const base1 = stored.groveSyncBase.revision;
          await repository.update(scope, saved => {
            saved.grove.ecosystem = ecosystem.harvestTree(saved.grove.ecosystem, {
              scope, id:'pc-harvest', ordinal: 1,
              treeId:saved.grove.ecosystem.trees[0].id, at:now - 1
            }, now - 1);
          });
          const second = await go();
          stored = await repository.read(scope);
          const sent = JSON.stringify(stored.grove) === JSON.stringify(remoteState.backup.data.grove);
          const base2 = stored.groveSyncBase.revision;
          const pending = await local.read(scope);
          await repository.update(scope, saved => {
            saved.grove.ecosystem = ecosystem.harvestTree(saved.grove.ecosystem, {
              scope, id:'pc-harvest-two', ordinal: 2,
              treeId:saved.grove.ecosystem.trees[0].id, at:now
            }, now);
          });
          const racing = await local.commit(scope, {
            expectedBackup: pending.backup, expectedBase:pending.base,
            nextBackup:remoteState.backup, confirmedBase:pending.base
          });
          const retained = (await repository.read(scope)).grove.ecosystem.events.at(-1).id;
          account = 'different-account';
          const hidden = await local.read(scope) === null;
          const rejected = await local.commit(scope, {
            expectedBackup: pending.backup, expectedBase:pending.base,
            nextBackup:remoteState.backup, confirmedBase:pending.base
          });
          account = scope;
          await repository.update(scope, saved => {
            saved.active = {id:'timer-running'};
          });
          const activeBlocked = await local.read(scope) === null;
          return {first:first.action, exact, budget, base1, second:second.action, sent, base2,
            racing, retained, hidden, rejected, activeBlocked};
        }"""
    )
    assert result == {
        "first": "synced",
        "exact": True,
        "budget": 7,
        "base1": 1,
        "second": "synced",
        "sent": True,
        "base2": 2,
        "racing": False,
        "retained": "pc-harvest-two",
        "hidden": True,
        "rejected": False,
        "activeBlocked": True,
    }, result
    ctx.close()


def run_two_devices(browser):
    remote = None
    scope = "isolated-two-device-sync"

    def read(target):
        assert target == scope
        return deepcopy(remote)

    def cas(target, request):
        nonlocal remote
        assert target == scope
        revision = remote["revision"] if remote else 0
        if revision != request["expectedRevision"]:
            return {"ok": False}
        remote = {"revision": revision + 1, "backup": deepcopy(request["backup"])}
        return {"ok": True, "revision": revision + 1}

    devices = []
    for width in (1280, 390):
        ctx = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
        ctx.route("**/*", serve_local)
        page = ctx.new_page()
        page.expose_function("fixtureRead", read)
        page.expose_function("fixtureCas", cas)
        page.goto(ORIGIN, wait_until="domcontentloaded")
        page.evaluate(
            """async scope => {
              const core = await import('/frontend/study/roadmap-core.mjs');
              const adapter = await import('/frontend/study/grove-mvp.mjs');
              const log = await import('/frontend/study/grove-log.mjs');
              const ecosystem = await import('/frontend/study/grove-ecosystem.mjs');
              const sync = await import('/frontend/study/grove-sync.mjs');
              const repository = core.createLedgerRepository(indexedDB);
              const clock = () => Date.now();
              const qualificationIds = ['met'];
              const localStore = sync.createGroveLocalStore({
                repository, currentScope:() => scope, clock, qualificationIds
              });
              const remoteStore = {read:window.fixtureRead, cas:window.fixtureCas};
              window.fixtureSync = () => sync.synchronizeGrove({
                scope, localStore, remoteStore, now:clock, qualificationIds
              });
              window.fixtureSnapshot = async () => {
                const saved = await localStore.read(scope);
                return {data:saved.backup.data, base:saved.base};
              };
              window.fixtureSeed = () => repository.update(scope, saved => {
                const now = clock();
                saved.sessions.push({
                  id:'study', qualification:'met', subject:'', mode:'nexus', review:false,
                  start:now-90*60000, end:now-10
                });
                adapter.enqueueGroveStudy(saved, 'study');
                adapter.claimGroveStudy(saved, scope, 'two-device-seed', now-10);
                log.syncTrees(saved, scope, now-10);
              });
              window.fixtureHarvest = (id, ordinal) => repository.update(scope, saved => {
                const now = clock();
                saved.grove.ecosystem = ecosystem.harvestTree(saved.grove.ecosystem, {
                  scope, id, ordinal, treeId:saved.grove.ecosystem.trees[0].id, at:now
                }, now);
              });
            }""",
            scope,
        )
        devices.append((ctx, page))
    pc, phone = (item[1] for item in devices)
    try:
        pc.evaluate("() => fixtureSeed()")
        assert pc.evaluate("() => fixtureSync()")["action"] == "synced"
        assert phone.evaluate("() => fixtureSync()")["action"] == "synced"
        assert pc.evaluate("() => fixtureSnapshot()") == phone.evaluate("() => fixtureSnapshot()")
        phone.evaluate("() => fixtureHarvest('phone-first', 1)")
        assert phone.evaluate("() => fixtureSync()")["action"] == "synced"
        assert pc.evaluate("() => fixtureSync()")["action"] == "synced"
        assert pc.evaluate("() => fixtureSnapshot()") == phone.evaluate("() => fixtureSnapshot()")
        # Both offline copies consume ordinal 2 independently. The first CAS wins;
        # the other retains its entire local candidate and reports a conflict.
        pc.evaluate("() => fixtureHarvest('pc-second', 2)")
        phone.evaluate("() => fixtureHarvest('phone-second', 2)")
        before = phone.evaluate("() => fixtureSnapshot()")
        assert pc.evaluate("() => fixtureSync()")["action"] == "synced"
        result = phone.evaluate("() => fixtureSync()")
        assert result["action"] == "conflict" and result["reason"] == "concurrent-changes"
        assert phone.evaluate("() => fixtureSnapshot()") == before
        assert remote["revision"] == 3
        assert remote["backup"]["data"]["grove"]["ecosystem"]["events"][-1]["id"] == "pc-second"
    finally:
        for ctx, _ in devices:
            ctx.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--executable-path", default=None)
    args = parser.parse_args()
    with sync_playwright() as p:
        with getattr(p, args.engine).launch(executable_path=args.executable_path) as browser:
            run(browser)
            run_two_devices(browser)
    print(
        "PASS: real IDB replica transfer, scope, timer, transaction races and separate PC/mobile contexts"
    )
