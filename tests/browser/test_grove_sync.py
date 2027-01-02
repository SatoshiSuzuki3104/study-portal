"""Isolated real IDB: synchronization replica application and transaction races."""

import argparse
import json
import re
from copy import deepcopy

from playwright.sync_api import sync_playwright

from test_study_roadmap import ORIGIN, ROOT, serve_local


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
            review: false, start: now - 76*60000, end: now - 2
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
          // Abort after the restore write is queued, before IDB can commit it.
          const original = await repository.read(scope);
          const put = IDBObjectStore.prototype.put;
          let aborted = false;
          IDBObjectStore.prototype.put = function (...args) {
            const request = put.apply(this, args);
            if (args[1] === scope && args[0].grove) {
              this.transaction.abort();
              aborted = true;
            }
            return request;
          };
          try {
            await repository.update(scope, saved => {
              backup.restoreVerifiedGroveBackup(
                saved, remoteState.backup.data, scope, now, qualificationIds
              );
            });
            throw Error('Aborted restore reported success');
          } catch (error) {
            if (!aborted || error.message === 'Aborted restore reported success') throw error;
          } finally {
            IDBObjectStore.prototype.put = put;
          }
          if (JSON.stringify(await repository.read(scope)) !== JSON.stringify(original))
            throw Error('Partial restore persisted');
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
              treeId:saved.grove.ecosystem.trees[1].id, at:now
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


def run_two_devices(browser, asymmetric=False):
    scope = "isolated-two-device-sync"
    cloud = (ROOT / "cloud.js").read_text(encoding="utf-8")
    transport = cloud[
        cloud.index("  let groveCache =") : cloud.index("  window.portalTimerHistory =")
    ]
    row = {"revision": 1, "payload": {}, "updated_at": "v1"}
    writes = []

    def request(path, options):
        if not options.get("method"):
            return [deepcopy(row)]
        assert path == "/rest/v1/rpc/study_portal_commit"
        body = options["body"]
        writes.append(body["p_expected"])
        if len(writes) == 1:
            # A legacy PWA saved an unrelated field between GET and CAS.
            row.update(revision=2, updated_at="v2", payload={"legacy": "keep"})
        if body["p_expected"] != row["revision"]:
            return {"ok": False}
        revision = row["revision"] + 1
        row.update(
            revision=revision, updated_at=f"v{revision}", payload=deepcopy(body["p_payload"])
        )
        return {"ok": True, "revision": revision}

    devices = []
    for width in (1280, 390, 820):
        ctx = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
        ctx.route("**/*", serve_local)
        page = ctx.new_page()
        page.expose_function("fixtureRequest", request)
        page.goto(ORIGIN, wait_until="domcontentloaded")
        page.locator("#nx-roadmap-launch").wait_for()
        page.evaluate(
            """scope => {
              const session = {user:{id:'fixture'}}, canSyncStudy = target => target === scope;
              const account = () => scope, token = async () => 'fixture', schedule = () => {};
              const plain = value => value && typeof value === 'object';
              const clone = structuredClone, request = window.fixtureRequest;
              let confirmedRemote = null;
            """
            + transport
            + "}",
            scope,
        )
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
              window.fixtureAccount = (target = scope) => {
                window.portalDiscoveryContext = () => ({scope: target});
                window.dispatchEvent(new Event('nexus-discovery-context'));
              };
              fixtureAccount();
              window.fixtureSnapshot = async () => {
                const saved = await localStore.read(scope);
                return {data:saved.backup.data, base:saved.base};
              };
              window.fixtureSeed = () => repository.update(scope, saved => {
                const now = clock();
                saved.sessions.push({
                  id:'study', qualification:'met', subject:'', mode:'nexus', review:false,
                  start:now-110*60000, end:now-30*60000
                });
                adapter.enqueueGroveStudy(saved, 'study');
                adapter.claimGroveStudy(saved, scope, 'two-device-seed', now-30*60000);
                log.syncTrees(saved, scope, now-30*60000);
              });
              window.fixtureExtraStudy = () => repository.update(scope, saved => {
                const now = clock();
                saved.sessions.push({
                  id:'local-only', qualification:'met', subject:'', mode:'nexus', review:false,
                  start:now-25*60000-100, end:now-100
                });
                adapter.enqueueGroveStudy(saved, 'local-only');
                adapter.claimGroveStudy(saved, scope, 'two-device-seed', now-100);
                log.syncTrees(saved, scope, now-100);
              });
              window.fixtureHarvest = (id, ordinal) => repository.update(scope, saved => {
                const now = clock();
                saved.grove.ecosystem = ecosystem.harvestTree(saved.grove.ecosystem, {
                  scope, id, ordinal, treeId:saved.grove.ecosystem.trees[ordinal-1].id, at:now
                }, now);
              });
            }""",
            scope,
        )
        page.locator("#nx-roadmap-launch").click()
        page.locator(".nx-roadmap-dialog").get_by_role(
            "button", name="森で遊ぶ", exact=True
        ).click()
        page.locator("#grove-sync-status").wait_for(state="attached")
        devices.append((ctx, page))
    pc, phone, tablet = (item[1] for item in devices)
    try:
        for ctx, _ in devices:
            ctx.set_offline(True)
        pc.evaluate("() => fixtureSeed()")

        def reconnect(page, revision):
            status = page.locator("#grove-sync-status")
            status.filter(has_text="オフライン").wait_for()
            page.context.set_offline(False)
            status.filter(has_text=re.compile("^森の最終同期")).wait_for(timeout=15000)
            assert page.evaluate("async () => (await fixtureSnapshot()).base?.revision") == revision

        reconnect(pc, 1)
        assert writes == [1, 2] and row["payload"]["legacy"] == "keep"
        reconnect(phone, 1)
        assert pc.evaluate("() => fixtureSnapshot()") == phone.evaluate("() => fixtureSnapshot()")
        reconnect(tablet, 1)
        tablet.context.set_offline(True)
        phone.context.set_offline(True)
        phone.evaluate("() => fixtureHarvest('phone-first', 1)")
        reconnect(phone, 2)
        pc.context.set_offline(True)
        reconnect(pc, 2)
        reconnect(tablet, 2)
        assert tablet.evaluate("() => fixtureSnapshot()") == pc.evaluate("() => fixtureSnapshot()")
        assert pc.evaluate("() => fixtureSnapshot()") == phone.evaluate("() => fixtureSnapshot()")
        for ctx, _ in devices:
            ctx.set_offline(True)
        pc.evaluate("() => fixtureHarvest('pc-second', 2)")
        if asymmetric:
            phone.evaluate("() => fixtureExtraStudy()")
        else:
            phone.evaluate("() => fixtureHarvest('phone-second', 2)")
        before = phone.evaluate("() => fixtureSnapshot()")
        reconnect(pc, 3)
        phone.context.set_offline(False)
        phone.locator("#grove-sync-status").filter(has_text="競合").wait_for()
        assert phone.evaluate("() => fixtureSnapshot()") == before
        remote = row["payload"]["groveReplica"]
        assert remote["revision"] == 3
        assert remote["backup"]["data"]["grove"]["ecosystem"]["events"][-1]["id"] == "pc-second"
        saved_row = deepcopy(row)
        saved_writes = writes.copy()
        for _ in range(3):
            phone.context.set_offline(True)
            phone.locator("#grove-sync-status").filter(has_text="オフライン").wait_for()
            phone.context.set_offline(False)
            phone.locator("#grove-sync-status").filter(has_text="競合").wait_for()
            assert phone.evaluate("() => fixtureSnapshot()") == before
            assert row == saved_row and writes == saved_writes
        phone.get_by_role("button", name="競合した森を比較").click()
        box = phone.locator("#grove-conflict")
        with phone.expect_download() as download:
            box.get_by_text("この端末の森を保存", exact=True).click()
        archive = download.value.path()
        assert json.loads(archive.read_text())["data"] == before["data"]
        local_file = {
            "name": "phone.json",
            "mimeType": "application/json",
            "buffer": archive.read_bytes(),
        }
        phone.on("dialog", lambda dialog: dialog.accept())
        apply = box.get_by_text("クラウドの森をこの端末に採用")
        if asymmetric:
            assert len(before["data"]["sessions"]) == 2
            assert len(remote["backup"]["data"]["sessions"]) == 1
            with phone.expect_download() as cloud_download:
                box.get_by_text("クラウドの森を保存", exact=True).click()
            cloud_archive = cloud_download.value.path()
            assert json.loads(cloud_archive.read_text())["data"] == remote["backup"]["data"]
            cloud_file = {
                "name": "cloud.json",
                "mimeType": "application/json",
                "buffer": cloud_archive.read_bytes(),
            }
            local_picker = box.get_by_label("端末の退避ファイル")
            cloud_picker = box.get_by_label("クラウドの退避ファイル")
            viewport = phone.viewport_size
            for width in (390, 820, 1280):
                phone.set_viewport_size({"width": width, "height": 860})
                assert box.evaluate("""panel => {
                  const root = document.documentElement, saved = root.dataset.theme;
                  const luminance = color => color.match(/[0-9.]+/g).slice(0,3).reduce((sum,c,i)=>{
                    const v = Number(c)/255;
                    return sum + [0.2126,0.7152,0.0722][i]*(v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
                  },0);
                  function check(el) {
                    const s = getComputedStyle(el);
                    const a = luminance(s.color), b = luminance(s.backgroundColor);
                    if (s.opacity !== '1' || s.backgroundColor === 'rgba(0, 0, 0, 0)' ||
                        (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05) < 4.5)
                      throw Error([root.dataset.theme, el.tagName, s.color, s.backgroundColor,s.opacity]);
                  }
                  for (const theme of ['dark','light','green','sepia']) {
                    root.dataset.theme = theme;
                    check(document.querySelector('#grove-sync-status'));
                    check(panel.querySelector('.nx-grove-card'));
                    for (const el of panel.querySelectorAll('button,input')) {
                      const disabled = el.disabled;
                      el.disabled=false;
                      check(el);
                      el.focus();
                      check(el);
                      el.disabled=true;
                      check(el);
                      el.disabled=disabled;
                    }
                    if (panel.scrollWidth > panel.clientWidth + 1) throw Error('conflict panel overflow');
                  }
                  if (saved === undefined) delete root.dataset.theme;
                  else root.dataset.theme=saved;
                  return true;
                }""")
            phone.set_viewport_size(viewport)
            local_picker.set_input_files(local_file)
            apply.click()
            phone.get_by_text(
                "退避したクラウドのJSONも選択してください。", exact=False
            ).first.wait_for()
            assert phone.evaluate("() => fixtureSnapshot()") == before
            cloud_picker.set_input_files(local_file)
            apply.click()
            phone.get_by_text(
                "クラウドの最新のバックアップを選んでください。", exact=False
            ).first.wait_for()
            assert phone.evaluate("() => fixtureSnapshot()") == before
            assert row == saved_row and writes == saved_writes
            cloud_picker.set_input_files(cloud_file)
            apply.click()
            box.wait_for(state="hidden")
            assert phone.evaluate("() => fixtureSnapshot()")["data"] == remote["backup"]["data"]
            assert row == saved_row and writes == saved_writes
            reconnect(tablet, 3)
            assert tablet.evaluate("() => fixtureSnapshot()") == phone.evaluate(
                "() => fixtureSnapshot()"
            )
            assert row == saved_row and writes == saved_writes
            return
        # A valid PC backup cannot stand in for the phone's unsynced harvest.
        picker = box.get_by_label("端末の退避ファイル")
        picker.set_input_files(
            {
                "name": "pc.json",
                "mimeType": "application/json",
                "buffer": json.dumps(remote["backup"]).encode(),
            }
        )
        apply.click()
        phone.get_by_text(
            "この端末の最新のバックアップを選んでください。", exact=False
        ).first.wait_for(state="attached")
        assert phone.evaluate("() => fixtureSnapshot()") == before
        assert row == saved_row and writes == saved_writes
        picker.set_input_files(local_file)
        # Pause after explicit confirmation but before the archive has been read.
        # Closing the dialog or changing accounts must invalidate that choice.
        for switch_account in (False, True):
            phone.wait_for_function(
                """() => document.querySelector('#grove-conflict input')
                    ?.files[0]?.name === 'phone.json'"""
            )
            phone.evaluate("""() => {
              const input = document.querySelector('#grove-conflict input');
              const button = input.closest('section').querySelectorAll('button');
              window.pendingApply = [...button].find(el => el.textContent.includes('採用'));
              // FileList wrappers may change between evaluate and click in WebKit.
              const read = File.prototype.text;
              const original = Object.getOwnPropertyDescriptor(File.prototype, 'text');
              File.prototype.text = function () {
                if (this.name !== 'phone.json') return read.call(this);
                if (original) Object.defineProperty(File.prototype, 'text', original);
                else delete File.prototype.text;
                return new Promise(resolve => {
                  window.resumeFile = () => resolve(read.call(this));
                });
              };
            }""")
            apply.click()
            phone.wait_for_function("typeof window.resumeFile === 'function'")
            if switch_account:
                phone.evaluate("() => fixtureAccount('another-account')")
                phone.locator("#nx-roadmap-launch").wait_for()
                assert box.count() == 0
                phone.evaluate("() => fixtureAccount()")
            else:
                phone.locator("#nx-roadmap-dialog").get_by_role(
                    "button", name="閉じる", exact=True
                ).first.click()
            phone.evaluate("() => { resumeFile(); delete window.resumeFile; }")
            phone.wait_for_function("!window.pendingApply.disabled")
            assert phone.evaluate("() => fixtureSnapshot()") == before
            phone.locator("#nx-roadmap-launch").click()
            phone.locator("#nx-roadmap-dialog").get_by_role(
                "button", name="森で遊ぶ", exact=True
            ).click()
            box.get_by_text("競合した森を比較").click()
            box.get_by_label("端末の退避ファイル").set_input_files(local_file)
        row.update(revision=6, updated_at="v6")
        remote["revision"] = 4
        apply.click()
        phone.get_by_text("クラウドの森が変わりました。", exact=False).first.wait_for(
            state="attached"
        )
        assert phone.evaluate("() => fixtureSnapshot()") == before
        box.get_by_text("変更せず保留").click()
        box.get_by_text("競合した森を比較").click()
        box.get_by_label("端末の退避ファイル").set_input_files(local_file)
        apply.click()
        box.wait_for(state="hidden")
        assert phone.evaluate("() => fixtureSnapshot()")["data"] == remote["backup"]["data"]
        # Even a successful legacy row replacement cannot trigger a blind re-upload.
        pc.context.set_offline(True)
        preserved = pc.evaluate("() => fixtureSnapshot()")
        row.update(revision=7, updated_at="v7", payload={"legacy": "keep"})
        pc.context.set_offline(False)
        pc.locator("#grove-sync-status").filter(has_text="競合").wait_for()
        assert pc.evaluate("() => fixtureSnapshot()") == preserved
        assert writes == [1, 2, 3, 4]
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
            run_two_devices(browser, asymmetric=True)
    print(
        "PASS: real IDB replica transfer, scope, timer, transaction races and separate PC/mobile/tablet contexts"
    )
