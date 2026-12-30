# Study Grove ecosystem — phase 1 (#818)

This is a testable game-state foundation for the follow-up to #815. It is **not
yet loaded by the browser**. There are no changes to the existing timer,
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
