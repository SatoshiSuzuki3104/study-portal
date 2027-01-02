# Study Grove ecosystem — phase 1 (#818)

Historical phase-1 notes (before browser integration): this was a testable game-state foundation for the follow-up to #815. It was not
yet loaded by the browser at that stage. See the current exploration presentation below. There are no changes to the existing timer,
roadmap storage, diary, service worker, backend, or production data. Link the
new module to the host only after the current grove UI is integrated.

## Catalog and state contract

- 30 island environments in stable unlock order; append new biome entries,
  never reorder existing ones. Island index 0 is the starter meadow. Confirmed
  lifetime earned trees unlock another island every 25 trees. Physical
  tree fusion does not decrease lifetime progress.
- 92 animal species, 5 color variants per species (460 combinations). Each
  has a fictional material and HP/ATK; ATK is reserved for future gameplay.
  Normal/pale/dark/gold/special weights are 80/9/6/4/1. Special colors are
  different per environment. Food animals require five active individuals of
  the same species on the same island before processing one.
- 49 tree definitions include 30 native trees, eight seasonal trees,
  and 11 celestial trees. Each draw has total weight 1000 and the mythic
  constellation seed occupies one unit. Cosmic environments increase
  other celestial tree odds. Fusion uses distinct active tree IDs and
  consumes both atomically in the returned state. The final celestial level
  discovers one of 15 stylized patterns (14 constellations and one asterism).
  There is no real-sky claim. Patterns are eligible for background rendering
  from 18:00 to 06:00 JST. They are plain normalized point data; no UI yet.
- Seasonal tree drops and food recipes, non-celestial tree fusion, physical
  animations, inventory UI, and a complete encyclopedia are later phases.

## Integration checklist

The host must:

1. Work from the current #815 timer branch after its integration. Reuse the
   existing account scope, finished-session validation and atomic repository
   transaction. Never award from active timer projection or manual edits.
2. Persist a stable account-associated random seed and schema-1 grove state,
   using deliberately reviewed storage migration/backup integration. This
   draft has no new persistent keys or database schema.
3. Convert confirmed cumulative 25-minute milestones to immutable ordinals.
   Establish the historical migration baseline once, avoiding reissuing past
   rewards on reload/import. Supply trusted progress to recordIslandProgress
   and rewardStudyTree. The state transition is pure; no external write
   happens without the host transaction.
4. Connect a real confirmed exercise-log source. The exercise event source
   ID must be immutable across edits/import. Daily limit and duplicate source
   checks exist in the reducer; an unverified user-provided event is not
   proof of real exercise. Do not create reward-only workout records.
5. Invoke state transitions against the **latest persisted account state**
   inside a read-write transaction, not a stale tab copy. Persist the results
   with event keys, HP, inventory, discovery and tree status together. Render
   only after commit. Use a stable confirmed action ID for any retried
   operation. This is still client-side integrity, not tamper-proof security.
6. Integrate the diary via ecosystemDay using the verified existing date
   boundary (default 04:00 JST in this adapter). Distinguish actual study
   and exercise records from game rewards. Do not overwrite diary prose.
7. Wire the timer UI and grove renderer to catalog data; leave existing
   progress/record/backup flows intact. Add scoped multi-tab, reload,
   migration, offline PWA and browser regression tests before deployment.

Pure-state unit fixtures are synthetic. This phase does not verify browser,
persistent multi-tab behavior, real workout records, or public deployment.

## Culinary and provenance foundation (draft extension)

- Added 48 pantry trees (27 seasoning trees) with stable real ingredient IDs,
  15 original two-serving home-cooking recipes with ingredient quantities and
  steps, six separate fantasy visual effects, and a catalogue checklist.
- Tree harvest consumes one already-issued milestone credit across the entire
  grove; seasonal trees require their harvest season. Every material award is
  a dated source lot. Cooking consumes oldest eligible lots (FIFO), checks
  available inventory, records a unique completed meal including the
  ingredients/lot IDs, optional fantasy effect and completion timestamp.
- The game-unit count is intentionally distinct from the display quantities
  in the real recipe. Fantasy effects are game-only, not edible or real
  ingredients. Image rendering and the actual cooking/warehouse/history UI
  are not yet connected.
- The event timeline supports type, island, material, and time filtering;
  the diary reducer includes meals and material events. No independent
  writes or actual exercise/diary/backup integration have been introduced.

## Functional MVP and trial grove

The preceding phase-1 sections describe the original isolated engine. This
follow-up connects the timer, a small interactive garden, warehouse, tomato
processing, simple recipes, HP collection, constellation fusion, animated
icons, history and a diary-copy summary.

- The trial garden is intentionally synthetic, starts with 20 harvest
  credits, tomato/rice/egg/water/oil/salt/star trees, a gold rabbit and two
  constellation-IV trees. It exists only in module memory; no demo operation
  enters the account-scoped ledger, real progress, diary or backups. Reset
  simply replaces the demo state. Switch demo/real from the grove panel.
- The warehouse offers 530 game-only processing recipes (including the unchanged
  three-tomato ketchup recipe), with 511 processed-only items. Filter by category,
  ingredient or availability; each recipe shows the exact missing quantities
  and output. The illustrated shelf shows availability, discovery progress and
  product uses, with links to the next process and missing ingredient recipes.
  Existing materials can also be produced by alternate recipes.
  Multi-stage processing consumes the original tracked lots and records parent
  lots, events and discoveries using the existing transaction. New processed-only
  items are never harvestable; additional raw-material pantry trees share the existing 40% crop pool.
  The game quantities are not real food-production instructions. The omelet-rice
  recipe displays general real ingredients/steps separately from fictional decoration.
- Keep the expanded processing registry when rolling back the UI or restoring
  backups created after this update: older validators do not recognize the new
  processing event IDs. Do not delete those events or downgrade a saved forest.
- Optional fields `groveStudyQueue` and `grove` are introduced in the existing
  account-scoped IDB ledger object (no DB/object-store name, root schema,
  timer-session shape or other storage key changes). Explicit live timer
  finalization enqueues a source; hidden-tab valid NEXUS completion also
  enqueues. Manual, imported, stale/review-required and preexisting sessions
  are not credited. Claims validate the current session interval against
  the queued source, count each unique ID once and commit grove state together
  with queue/claim status by the existing read-write repository. Timer records
  are never edited by grove. Source queue and game state remain account scoped.
- Export includes optional grove fields. Existing study merge-backup preserves
  local grove state and intentionally does not restore imported grove state;
  the UI discloses this MVP limitation. A future reviewed validation and
  conflict-resolution policy is needed before grove imports/merging.
- Real exercise is explicitly self-reported, with a confirmation and
  three-reward daily cap. It is not sensor verified. Local tampering cannot be
  completely prevented. Diary copy is manual: no automatic editing of diary
  prose in the MVP.
- Hidden development chronicle: in the trial grove, click its heading five
  consecutive times (keyboard Enter also works). Actual prior GitHub
  timestamps and links are shown; the timeline points to the live PR commit
  list. Future changes should append verified prior commit records; a commit
  cannot truthfully contain its own SHA. Rollback of this UI hides the optional
  fields but preserves them; old timer code continues to use the existing
  ledger data contract.
- Cache revision includes the new module dependencies and roadmap v2 assets;
  PWA regression asserts that all grove modules are precached.

## Isometric world interaction

The grove now uses the original timer's five-by-five diamond projection (shared
`islandCells`) in a full-size, responsive view. Original Canvas art draws the
island, fruit-bearing trees and celestial trees, with separate DOM hit targets.
Hover previews a material; click/tap or keyboard selects a tree; an explicit
harvest action or dragging onto the basket spends one real harvest credit.
Dragging two trees together previews the actual existing fusion recipe, then
requires an explicit confirmation. Hover or a cancelled drag never mutates
state. The same existing reducers and scoped IDB transaction are authoritative.
The new scene does not add saved fields, dependencies or network assets.
Art remains a stylized illustration, with several biome palettes and shared
procedural tree styles, not unique art for all 97 species and 30 environments.

## Exploration presentation (2026-12-30)

The integrated grove now has a full-screen original oblique island renderer,
with material previews, pointer/touch and keyboard selection, explicit harvest
and fusion confirmation, and a room map. Four existing island indices form one
floor; access still follows the existing lifetime-tree unlock rule. The demo
provides eight rooms on two floors, with synthetic discovery data and no writes
to real study, inventory, or diary records.

Room metadata reports the original island-unlock event timestamp, or an
explicitly labelled earliest tree/animal record if the starter island lacks an
unlock event. Missing dates are not fabricated. Room transitions select the
existing island; there is no walking avatar or randomized procedural corridor
layout. Automatic harvest collects at most one item per eligible active tree
in the selected room, one confirmed harvest ordinal per item, with season and
source checks and replay protection. Every harvest is recorded individually
through the existing state reducer, and persisted by the existing host
transaction. This is not an unattended background farming mode.

### Aquatic terrain

The sea forest uses a continuous water surface and visible ripples around
tree roots rather than a floating land tile. The abyss uses a continuous
sediment basin, rock formations, aquatic plants, subtle particles and
bioluminescent trees; it has no sky, sun, moon or floating platform. Logical
positions, hit targets and harvesting rules are unchanged. The astronomical
background is shown in sky-bearing locations rather than underwater.

## Confirmed-study growth (2027-01-02)

The growth rule is independent of elapsed wall time and animation. Existing confirmed
25-minute reward ordinals and harvest credits are unchanged. The real adapter mirrors
its confirmed cumulative study milliseconds into the optional ecosystem field
`growthClockMs`. A newly awarded plant carries `growthStartMs` equal to its milestone
position (ordinal × 25 minutes); newly earned plants no longer begin mature.
A successfully harvested plant keeps its ID and starts a new 25-minute cycle at the
current confirmed clock. Growth proceeds simultaneously across all islands after
confirmed sessions, at 0/5/10/15/20/25-minute stages. The clock never advances from
rendering, preview, an active timer, clock changes, or manual/imported sessions.

Plants without a growth start, including legacy saves and the isolated sample garden,
are mature. The upgrade adds optional metadata only and does not reroll or replace
old trees, discard credits or touch already acquired materials. A successful new
harvest records its start on both the plant and append-only event. Manual harvesting,
room collection and HOME collection all require mature plants in addition to the
existing credit/season rules; HOME cannot repeatedly pick the same immature plant.
Fusion continues to produce a mature result, but requires mature parent trees.

Complete backup validation checks the growth clock against the existing confirmed
study total, the marked plant/harvest events against the growth metadata, and
successive marked harvests against 25-minute growth. Older unmarked events remain
historical records; do not rewrite their lots or spent credits. Sync rejects a
regressed growth clock along with existing append-only history protections. No
new storage key, database schema, server request, or reward source is introduced.
An older installed PWA may not enforce the new growth rule until updated; its
previously committed harvests must be retained. The central integration must verify
current PWA/cache, complete backup and cross-device behavior before production.
Rollback reverts runtime code only and preserves optional growth metadata in saved
state; do not export an older backup over a grown forest.

The initial UI exposes the current stage and remaining confirmed study minutes.
The existing four meadow crop art frames are mapped to the six growth stages; the
read-only growth preview and brief harvest animation remain visual only. Other
species still use their existing art, and new six-stage individual art and smooth
species-specific transitions are separate visual work (#932, #938).


### 加工工房：500候補のカタログ拡張

- 提供の500候補を番号固定の `grove-workshop-data.mjs` に収録。既存の素材・加工IDと同義候補を統合し、498種類の対応素材／499種類の対応工程、既存分込みで530工程。新規工程465、新規加工限定素材455。
- 単一の代表原材料はゲームの在庫単位。配合、食品安全、製造法、個別料理50種類以上を示すものではない。デュラムセモリナ用原材料、牛・鴨脂肪、ザーサイの生・漬物表記を区別。
- 新規代表素材143は既存パントリー収穫・倉庫・ロット処理に追加。パントリー総抽選40%、島特産各8%、神話0.1%を維持。非特産の候補数増加に伴い個別確率は変動する（既得樹種・履歴・保存キーは維持）。現実の農業・畜産を再現する仕様ではない。
- 工房は40件ずつ表示し、検索・選択・前後工程・発見数は全カタログ対象。既存完成料理とおうちレシピには実際の対応素材IDで連携。既存のゲーム料理14素材に加え、未対応484素材にゲーム内限定の創作料理を既存料理処理で連携。現実のレシピには混入させず、既存のHOME自動料理では消費しない。現実の料理用途は一致した41素材に限って案内。
- 画像は25タイル単位のオリジナル生成素材アトラス、候補番号で固定参照。新規原材料143も別の6アトラスで表示。候補加工品の表示を新規画像へ更新し、既存素材画像ファイル・料理画像を保持し、サービスワーカーのキャッシュ変更を同一PRで検査。
- ロールバックはUIのみに限定し、新規素材・木・加工・創作料理IDや検証契約は、ユーザー生成履歴の互換性を保つために保持する。
