# Project setup (Remotion project readiness)

Do this once per project, before building art. `scripts/preflight.sh` re-checks
the version rule automatically.

## Versions — the one rule that bites
**Every `remotion` and `@remotion/*` package must be the same exact version**
(no `^`, no `~`). Mixed versions fail at runtime in confusing ways.
- Pin them all to one value in `package.json`; after install run `npx remotion versions` — it should report no mismatch.
- Don't invent versions from memory. Pick the version the project already uses,
  or look up what exists: `npm view remotion version`.
- `@remotion/three` has peer dependencies on `three` and `@react-three/fiber`;
  read them for the pinned version: `npm view @remotion/three@<version> peerDependencies`
  and install compatible versions of `three`, `@react-three/fiber`, `react`.
- Only when the brief needs them: `@pixiv/three-vrm` (VRM avatars); loaders/helpers come from `three/examples/jsm/…` (no extra package).
- Other engine needs: `matter-js` (+ `@types/matter-js`), TypeScript with `jsx: react-jsx`.

## Folders
```
src/engine/            ← skill-owned (scripts/install-engine.sh)
src/library/
  characters/  backgrounds/  props/  styles/  models/    ← project art
src/scenes/            ← one file per video/scene
src/data/              ← durations.json etc.
public/audio  public/models  public/images
```
Install: `bash <skill>/scripts/install-engine.sh <project> --templates`.
Re-run it to update the engine; never hand-edit `src/engine/` (fix the skill instead).

## Scripts to add to the project's package.json (suggested)
`"studio": "remotion studio src/index.ts"`, `"render": "remotion render src/index.ts"`,
`"preflight": "bash <path-to-skill>/scripts/preflight.sh ."`.

## Environment
Rendering needs a Chromium that Remotion can find/download. If rendering fails to
launch a browser in a restricted sandbox, say so and use stills/Studio instead of
guessing.
