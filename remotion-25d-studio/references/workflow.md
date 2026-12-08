# Production workflow (with gates)

Each step ends in a **gate**: don't continue until it passes.

## 0. Brief
Write down: story beats, cast, locations, dialogue, format (vertical/landscape),
length, mood. Ask the user **one** focused question only if something blocks the
build (no subject at all); otherwise state assumptions in a line and proceed.
**Gate:** shot list exists (one line per beat: who, where, action, line id, camera intent).

## 1. Setup
`references/project-setup.md` → `scripts/install-engine.sh <project> --templates`.
**Gate:** `scripts/preflight.sh <project>` passes on the empty project (versions pinned, tsc clean).

## 2. Inventory the library
List `src/library/*` and check the premade SVG characters (see SKILL.md; read the zip's `AGENT.md` before using one). For each cast member/location/prop in the shot list: reuse,
or add to the to-build list. Reuse only when it truly fits the brief.
**Gate:** to-build list written.

## 3. Build art, one piece at a time
Characters → `character-design.md`; backgrounds → `diorama-depth.md`; props →
`physics-ik.md`. Look at each piece alone in a still. Save into `src/library/`
(never inline art in a scene).
**Gate:** every assembled character passes the screenshot verification loop (including hard/extreme poses & movements — inspect stills, fix any gap/misalignment, and re-verify until clean) and every background, prop, and **complex 3D model** has multi-angle verified stills (fix & re-screenshot until clean).

## 4. Audio and timeline (if dialogue)
`audio-timeline.md`. **Gate:** `durations.json` + `buildTimeline()` give `totalFrames`.

## 5. WorldStage
Place cast across all story spots on the same 3D textured ground (`FLOOR_Y`…), animate with `<Sequence>`,
drive IK/props from pure helpers. Preview on a static wide camera.
**Gate:** stills at every beat's start/end look right; zero physics warnings.

## 6. CameraDirector
Add the camera last, one intent per beat (e.g., wide establishing → zoom into Spot A → glide across the 3D ground to Spot B for parallax). **Gate:** zero `[CameraGuard]` / light warnings.

## 7. Final gate
`scripts/preflight.sh <project>`; `references/preflight.md` checklist; stills at
key frames. Then `npx remotion render src/index.ts <CompId> out/<name>.mp4`.

## When the user says "make it better/pro"
Upgrade the **same library file** (more clips, expressions, detail) — never
rewrite from scratch or fork a second copy.
