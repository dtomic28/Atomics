# Atomics – how it works

Technical and functional analysis of the existing project. It is meant as the starting point for
the upgrade toward a high-school audience. The field-by-field data reference is
[`podatkovni-model.md`](podatkovni-model.md) (Slovenian); this document covers the architecture and
the runtime behaviour around it.

## 1. What the app is

Atomics is a chemistry sandbox for **8th-grade primary school** pupils (the intro screen says
"Učna igra za 8. razred", and the content comes from the e-učbenik *Kemija 8*). The player drags
atoms onto a canvas and bonds them. Valid pairs turn into new substances, and each new substance
opens an infobox. Discoveries fill a 4-stage progress bar that unlocks more atoms, and everything
the player has found is in a "laboratory journal". Progress is saved in `localStorage`.

- 9 atoms: H, O, N, Cl (from the start) · C (stage 2) · Na, Mg, Ca (stage 3) · S (stage 4)
- 26 substances = 19 that count toward progress + SO₃ (extra) + 6 fragments (OH, CH, CH₂, CH₃, NH, NH₂)
- 46 recipes, 7 hand-written rejection explanations
- All UI text, code comments, commit messages and data are in **Slovenian**

## 2. Stack

| Concern | Choice |
|---|---|
| UI | React 19 (function components, hooks, no TypeScript, `.jsx`) |
| Build/dev | Vite 8 + `@vitejs/plugin-react` |
| Routing | `react-router-dom` 7, `BrowserRouter`, routes `/` and `/sandbox` |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/modifiers` (palette → canvas, move, trash) |
| Bonding gesture | custom pointer-event hook (`useBondDrag`), not dnd-kit |
| State | React Context + `useReducer` (pure reducer factory) |
| Persistence | `localStorage`, key `atomics:game`, versioned |
| Styling | plain CSS, one `.css` file per component, CSS custom properties in `src/index.css` |
| Tests | Node's built-in runner (`node --test`), no test libraries, logic only |
| Lint | `oxlint` (react + oxc plugins) |
| Backend | none: a fully static SPA |

## 3. Directory map

```
index.html              Vite entry, lang="sl"
src/main.jsx            StrictMode → BrowserRouter → GameProvider → App
src/App.jsx             Routes: "/" Intro, "/sandbox" SandboxPage
src/pages/
  Intro.jsx             landing screen with floating decorative circles
  SandboxPage.jsx       the game screen; orchestrates dnd-kit, overlays, journal UI state, stage unlocks
src/components/         presentational pieces (each has a matching .css)
  Sandbox.jsx           canvas (droppable), PlacedItem, fusion ghosts, bond preview line, electron transfer
  Molecule.jsx / Atom.jsx / MoleculePreview.jsx   rendering of structures
  AtomBar.jsx           top island: draggable atom chips + "unlock all" toggle
  TrashButton.jsx       droppable delete target
  ProgressBar.jsx       stage bar, per-stage chips, rotating hints
  Infobox.jsx           small non-modal "new discovery" card
  FeaturedInfobox.jsx   big modal for key substances, with "molecule flies into the box" animation
  FeaturedContent.jsx   textbook-style content block (used by FeaturedInfobox and Journal)
  RejectionInfobox.jsx  "these don't combine" card with the explanation
  Journal.jsx / JournalButton.jsx / SubstanceDetails.jsx   laboratory journal (book-style overlay)
src/context/
  gameReducer.js        pure reducer factory + initial state (tested)
  GameProvider.jsx      wires the reducer to real data, persistence and derived values
  GameContext.js / useGame.js
src/logic/              pure, mostly React-free modules (most are tested)
  combine.js            createCombiner(): recipe lookup, validation, rejection explanations
  gameData.js           binds combine.js to the JSON data (the app-side entry point)
  progress.js           getProgress(): stage and percent computed from discoveries
  persistence.js        serialize/deserialize/load/save/clear
  placeProducts.js      where products and remnants appear after a reaction
  structures.js         2D geometry of each substance, sizes, extents, preview scale
  atomSize.js           pm radius → px diameter, ion charge labels
  freeElectrons.js      positions of free-electron dots on fragments
  electronTransfers.js  metal → non-metal electron animation paths
  describeSubstance.js  substance fields → Slovenian labels
  dropPosition.js       dnd-kit drop event → canvas coordinates
  useBondDrag.js        pointer hook for drawing a bond between two items
src/data/
  atoms.json            9 atoms (symbol, name, group, unlock info, radius/ionRadius in pm)
  molecules.json        substances, recipes, rejections, rejectionDefaults
  structures.json       atom offsets + bonds (order) + charges for drawing
  featured.json         long textbook content for the 19 key substances (+ images in public/featured/)
  stages.js             the 4 stages: substances per stage and atoms unlocked
  hints.js              3 hints per counted substance
scripts/
  burndown.mjs          generates docs/burndown/<sprint>.svg from sprints.json (Scrum reports)
  setup-github-project.sh  creates the GitHub Projects board with US1–US14
```

## 4. Runtime flow

### 4.1 Boot
1. `main.jsx` mounts `GameProvider` above the router.
2. `GameProvider` creates the reducer through `createGameReducer({ combine, atoms, isFragment,
   explainRejection, placeProducts })`. All dependencies are injected, so the reducer itself
   imports nothing.
3. The initial state comes from `loadState(localStorage)` → `deserialize`. Invalid or unknown
   entries are dropped, and a version mismatch or broken JSON means a fresh start.
4. A `useEffect` writes the state back to `localStorage` on **every** state change (`lastResult`
   is not persisted).

### 4.2 The three gestures on the sandbox

| Gesture | Mechanism | Result |
|---|---|---|
| Drag an atom chip from the AtomBar onto the canvas | dnd-kit `useDraggable` (`palette-<symbol>`) → `onDragEnd` over `SANDBOX_ID` | `addToCanvas(symbol, x, y)` |
| Drag the **centre** of an item on the canvas | dnd-kit `useDraggable` on `.placed-item__body` | `moveOnCanvas`, or `removeFromCanvas` when dropped on `TRASH_ID` |
| Press on the **edge** of an atom and drag to another item | `useBondDrag`: window pointer listeners, `elementFromPoint` → `[data-item-id]` | `combineOnCanvas(sourceId, targetId, bounds)` |

The edge and the centre are told apart in `PlacedItem.handleEdgeDown`. The `.atom-handle` element
starts a bond only when it is the direct event target. The inner `.atom-handle__move` overlay
carries the dnd-kit listeners instead. Note that **bonding is a separate gesture from dropping one
item on another**: dropping an item on another one just moves it.

### 4.3 A combination, end to end
```
SandboxPage.handleBond(sourceId, targetId, bounds)
  ├─ remembers lastBond = { sourceId, targetId, reactants (canvas items before removal) }
  └─ dispatch COMBINE
        gameReducer
          combine(a.substanceId, b.substanceId)      ← order-independent key "A+B"
          ├─ null  → lastResult = { type:'no-recipe', reason: explainRejection(a,b) }
          └─ hit   → remove both reactants
                     placeProducts(): main product at the target position, remnants pushed
                       "forward" (source→target direction), trying 12 angles to avoid overlap,
                       clamped to canvas bounds
                     new discoveries = products not yet discovered and not atoms
                     inventory += new non-fragment discoveries
                     lastResult = { type:'discovery'|'known', createdIds, products, equation, ... }
SandboxPage (render)
  ├─ 'no-recipe' → Sandbox "nudge" animation on both items + RejectionInfobox
  ├─ success     → describeFusion(): ghosts of the reactants fly into the target,
  │                products grow from that point, ionic → electron-transfer dots + ion resize
  ├─ discovery of a featured substance → FeaturedInfobox (waits 600 ms, molecule flies into it)
  ├─ other discovery → small Infobox
  └─ new non-fragment discovery → journal button shakes, red badge, "novo" tag
```
`lastResult` is cleared by `dismissResult` (closing a box, Esc).

### 4.4 Chemistry model
- Every recipe has exactly **two reactants** and **conserves atoms**. A test checks this, which
  is why many recipes produce remnants (e.g. `H₂ + O → OH + H`).
- `type: 'elementary'` is a real particle collision; `type: 'net'` is a school-level "half"
  reaction (e.g. `Mg + O₂ → MgO + O`). No coefficients: the game does not teach balancing.
- Molecules are built stepwise through **fragments** (C → CH → CH₂ → CH₃ → CH₄). Fragments exist
  only on the canvas: they are not added to the inventory and do not count toward progress.
- The pairing logic lives entirely in data. There is no valence or electronegativity
  computation; `structures.json` holds hand-placed 2D geometry.
- Validation at load time (`createCombiner`) throws on unknown IDs, duplicate recipes,
  non-binary recipes, or a rejection that is also a recipe.

### 4.5 Progress, stages and unlocking
- `getProgress(discoveredIds)` (in `progress.js`) is the single source of the stage. It is
  computed from the discoveries on every render, so it never goes backwards.
- The bar fills by 1/19 per counted substance. Stage *k+1* starts only when **all** substances
  of stages 1..k are found.
- `SandboxPage` has a `useEffect([stage])` that dispatches `UNLOCK_ATOM` for every atom of the
  stages reached so far. The action is idempotent, and the effect also runs after a reload.
- Hints (`ProgressBar`): one random hint for an undiscovered substance of the current stage. It
  changes immediately on any discovery or stage change and otherwise every 20 s (`HINT_INTERVAL_MS`).
- The "unlock all" toggle (`SET_UNLOCK_ALL`) is a debug/testing shortcut that is visible to
  players and persisted.

### 4.6 Rendering of molecules
`getStructure(id)` returns atoms with `{symbol, x, y, charge?, freeElectrons?, size}` around (0,0)
and bonds `{from, to, order}`. Atom size comes from the real radius (`34 + r_pm × 0.28` px;
`ionRadius` is used for charged atoms). `Molecule` draws the bonds in SVG (1–3 parallel lines)
and the atoms as absolutely positioned circles. `MoleculePreview` scales a molecule down to fit a
box (journal, featured slot). Substances without a structure entry are drawn as a single circle
with their formula. Atom colours are CSS variables `--atom-<symbol>`.

### 4.7 UI state that is *not* in the reducer
`SandboxPage` keeps `journalOpen`, `hasUnseenDiscovery`, `newIds`, `journalShake`, `dragged` and
`lastBond` in local state. The project often uses the "adjust state during render" pattern
(compare with the previous value and call `setState` during render) instead of effects:
`SandboxPage` (`seenResult`), `AtomBar` (`prevInventory`) and `ProgressBar` (`hintDeps`). None of
this state is persisted, so the "novo" tags disappear on reload.

## 5. Public API of the game context (`useGame()`)

State: `canvas`, `inventory`, `discoveries`, `lastResult`, `allUnlocked`.
Actions: `addToCanvas`, `moveOnCanvas`, `removeFromCanvas`, `clearCanvas`, `combineOnCanvas`,
`dismissResult`, `unlockAtom`, `setUnlockAll`, `reset` (also clears storage).
Derived: `discoveredSubstances`, `discoveredFragments`, `progress {discovered,total}`,
`isUnlocked`, `getSubstance`, `isFragment`, `explainRejection`.

## 6. Tests and tooling

- `npm test` runs 130 tests in under 1 s. Tests load the JSON with `readFileSync`, because Node
  can't import JSON the way Vite does. That is why `combine.js`, `gameReducer.js` and
  `persistence.js` take their data and dependencies as parameters, while `gameData.js` and
  `structures.js` (which import JSON) are not imported by tests.
- Data-integrity tests cover: atom conservation in every recipe, reachability of every substance
  with the atoms unlocked up to its stage, the 4/6/4/5 stage split, required infobox fields, no
  overlapping atoms in structures, and neutral ionic compounds.
- There are no component or E2E tests: the UI is verified manually.
- `npm run lint` (oxlint) and `npm run build` are clean as of commit `8b7f20a`.

## 7. Process artefacts from the original team
Scrum with 3 sprints (Oct 20 – Nov 2026), user stories US1–US14 (see
`scripts/setup-github-project.sh`), burndown charts in `docs/burndown/`. Branches are named
`feature/<name>` and merged through GitHub PRs into `main` (upstream: `NikKrnjovsek/Atomics`).

## 8. Observations, inconsistencies and technical debt

1. **Discovered substances can't be reused (US7 regression).** Discoveries are added to
   `inventory`, but since the "New UI" commit the AtomBar renders only atoms, and journal cards
   aren't draggable. In practice you can only reuse a product that is still on the canvas.
2. **Duplicated sources of truth:**
   - stage membership: `molecules.json → level` *and* `stages.js → substances`
   - unlock stage: `atoms.json → unlocked/unlockLevel` *and* `stages.js → unlocks` (`unlockLevel` is unused in code)
   - total count: `gameData.TOTAL_SUBSTANCES` *and* `progress.TOTAL_COUNTED`
   - hints: `molecules.json → hint` (unused) *and* `hints.js`
3. **Unused derived values:** `discoveredFragments`, `progress` and `isUnlocked` from the
   context; the `'known'` and `'detail'` Infobox variants are never shown (re-making a known
   substance shows nothing).
4. The **"unlock all" toggle** is available to players and bypasses the stage progression.
5. **Reset confirmation** is built inside the journal (two-step), fine for kids but hidden.
6. `BrowserRouter` means a static host needs an SPA fallback for `/sandbox` on refresh.
7. State is saved to `localStorage` on every change, including every move (cheap, but chatty).
8. The bonding gesture (edge vs. centre of an atom) can't be discovered without explanation:
   there is no tutorial or onboarding.
9. Accessibility: dialogs handle focus and Esc, but bonding is pointer-only (no keyboard path).
10. Content, tone ("Bravo, kemik!"), and scope (no balancing, no oxidation numbers, no
    stoichiometry) are tuned for 13–14-year-olds.

## 9. Extension points (where an upgrade would plug in)

| Want to add… | Touch |
|---|---|
| New atom | `atoms.json`, `--atom-X` colour in `index.css`, `ATOM_ORDER` in `AtomBar.jsx`, `stages.js unlocks` |
| New substance | `molecules.json` (substance + recipes), `structures.json`, optionally `featured.json` + image, `stages.js`, `hints.js` |
| New reducer action | `ActionTypes` + case in `gameReducer.js`, action wrapper in `GameProvider.jsx`, test in `gameReducer.test.js` |
| Persist a new state field | `serialize`/`deserialize` in `persistence.js` (bump `STORAGE_VERSION` if the shape changes) |
| New screen/mode | route in `App.jsx`, page in `src/pages/` |
| New game-rule logic | pure module in `src/logic/` with injected data + `*.test.js` beside it |
