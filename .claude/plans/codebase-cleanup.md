# Codebase cleanup

## Context

The app has every feature it was meant to have, so the work left is maintainability: the next
person (most likely an agent, since nobody reviews closely any more) should be able to find
things, trust the names, and change a rule in one place. UI, UX and correctness are out of
scope, and the PR below changes no code.

What a full read of the code found:

- **The docs lag the app.** The README still introduces a distance calculator. It never says
  what someone editing `destinations.ts` most needs to know: which edits are free and which mark
  every saved apartment's travel times missing until they are recalculated, which is billed.

## Decisions

- **The code cleanup has landed**, so the names below are final and the docs describe the
  layout as it now is.
- **Every relative import names its file extension.** Biome's `useImportExtensions` enforces
  it in `.ts` files, but Biome doesn't check `.svelte` script blocks, so a move that touches a
  Svelte import writes `.ts` by hand.
- **The shared/server pairing becomes the stated convention.** A feature's shared types and
  pure logic live in `src/lib/x.ts`. The half that reads `DESTINATIONS` or the database lives in
  `src/lib/server/x.ts`, as `sideBySide`, `travelTimes` and `comparisonTable` already do. PR 1
  writes it into `AGENTS.md`.
- **Goals are judged where they meet stored routes**, in `toTripResults`. That is still read
  time, so editing a goal re-judges every apartment without recalculating.
- **Column keys never change.** `?sort=` links carry them, and the `TABLE_GROUPS` key test pins
  them. A key comes from the destination id, the trip's mode and its column label.
- **Each trip declares its own table column**, in `destinations.ts`, so the README can call
  columns free to change.

## PR 1: Revamp the docs

- **README:**
  - Open with what the app is now: it looks up an apartment's travel times to the places we
    care about, saves every lookup, and tracks status, rent, listing, agent and notes. It
    compares apartments in a sortable table and side by side, behind one shared password.
  - Keep the run, dev-database, deploy and shadcn sections, rewrapping the two over-long lines.
  - Expand "Changing destinations and goals":
    - Titles, goals, labels and columns are free to change, except that a column's label is
      part of its `?sort=` key.
    - Changing a place or trips, their order included, marks saved travel times missing until
      each apartment is recalculated by hand, which is billed.
  - "Interesting parts" gains two entries:
    - Travel times are a snapshot: pages never call Google, and fingerprints catch staleness.
    - Telling apartments apart: `place_id` plus unit, and units share a snapshot.
  - Name files rather than describe mechanism.
- **`AGENTS.md`:** add a few "where code goes" conventions, not a file tree:
  - The shared/server pairing.
  - Google is reached only through `Maps` in `src/lib/server/maps/`, which `fakeMaps` fakes in
    tests and under `MOCK=1`.
  - Nothing hand-written goes in `components/ui/`.
- Fix any comment the earlier PRs left stale. This PR lands the last section, so it deletes this
  plan, per `/plan-advance`.

## Verification

- For every PR, run `npm run lint && npm run check && npm test`. Then read `git status` and the
  diff for secrets, absolute home paths and private addresses.
