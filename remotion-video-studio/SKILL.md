---
name: remotion-video-studio
description: >-
  Build story, explainer and Shorts videos in Remotion as 2.5D theater-stage
  dioramas (flat art planes in 3D space) or full 3D scenes, with rigged
  characters (2D cutout, 3D toon, soft satin 3D, .glb, VRM), premade SVG characters, imported
  3D models/images/video, physics, IK, camera, lighting, narration/lip-sync and
  3D explanation styles (X-ray, exploded view). Rendered deterministically.
  Use whenever the user wants an animated/story/explainer video in Remotion
  Studio, a character or background for one, a camera move, dialogue timing, a
  weapon/prop throw, or hits flicker, Z-fighting, detached limbs, floating feet,
  cardboard shadows, overexposure or camera clipping in a Remotion + three.js
  scene. Load it BEFORE writing any scene, rig, camera or animation code, even
  if the user only says "make a video" or "animate this".
---

# Remotion 2.5D & 3D Studio

> Works in **2.5D and full 3D** with the same camera rules. Engine ready hai
> (math, camera, light); art har story ke liye brief se banao, kisi purane
> character/background ko copy mat karo.

## What you get, and what you must build

| Part | Where | Owner |
| --- | --- | --- |
| **Engine** — physics/IK/child locks, camera rig + collision guard, stage light + shadows, `Billboard`, detachable props, bow rig, aura VFX, rig space helpers, dialogue timeline | `assets/engine/` → copied to project `src/engine/` | **Skill.** Don't edit in the project. |
| **Templates** — `Root` + `Scene` skeletons (no art) | `assets/templates/` | Skill; copy and fill |
| **Scripts** — install, preflight, stills, audio durations, physics check | `scripts/` | Skill |
| **Styles** — 3D explanation (X-ray, exploded dismantle, typing callouts) with demo code | `style/3d-explanation/` (`AGENT.md` + `demo/`) | Skill; read `AGENT.md` first |
| **Art & models** — characters, backgrounds, props, imported `.glb/.gltf/.fbx/.obj`, images, videos, overlays | project `src/library/…`, `public/…` | **You**, per brief |

The skill ships **no character code and no background art on purpose** (premade
SVG characters live in a separate repo, below). If it did, every video would
look the same. Design art from the brief with `references/character-design.md`,
`references/3d-characters.md` and `references/diorama-depth.md`.

## Premade SVG characters

Ready-made characters (SVG parts, one zip per character, grouped in folders like
`mythology-charchter/`) live in https://github.com/badman99dev/Remotion-story-assets
(the repo keeps growing, so list its folders and zips each time). **Before using
any of them, open that character's zip and read its `AGENT.md` fully.** Each zip
can be structured differently, and its `AGENT.md` tells you how to use that
character. Check here first when the brief fits; otherwise design a new character
as usual.

Tips:
- Modifying premade assets' colors to suit the story (time of day, mood, setting)
  is best, so they match the story's look instead of staying in default colors.
- You can modify one character to use it as a different character (change colors,
  clothes, hair, accessories, proportions as needed), so the cast stays varied.

## How to use the reference material (read this)

- Examples show a **pattern with placeholder numbers**. Never paste them as-is.
  Derive sizes, colors, timings and poses from this video's brief.
- Each rule says **why** it exists. If a situation isn't covered, reason from
  the why, not from the nearest example.
- When something looks wrong, look at a **still** (`scripts/stills.sh`) before
  guessing. Don't claim it works without having looked.

## Pick the approach

| The brief is… | Read |
| --- | --- |
| Script or script + audio only (pre-production planning) | `workflow.md` (§0 & §1 — confirm 3D/2.5D/Hybrid, 3–4 `[Recommended]` options, second-by-second plan, `todo.md` + 4 `.md` spec files) |
| Story with flat characters (2.5D cutouts, glossy painted style) | `character-design.md`, `joints-and-holding.md`, `diorama-depth.md` |
| Full 3D characters/creatures (3D toon, soft satin 3D stylized, rigged `.glb`, VRM) | `3d-characters.md` |
| Imported 3D models, images, screen videos, overlays | `diorama-depth.md` (Importing sections) |
| Product/mechanism explainer (X-ray, exploded view, callouts) | `style/3d-explanation/AGENT.md` + `demo/` |
| Narrated video (voiceover, lip-sync, BGM) | `audio-timeline.md` (incl. the Gemini TTS/BGM pipeline) |
| Mixed (3D props + 2.5D characters) | `diorama-depth.md` (hybrid section) + the two above |

## Planning Step (Mandatory When Given Script or Script + Audio)

Before writing any code when the user gives a script (or script + audio):
1. **Confirm Format & Delivery Mode:** Ask whether the user wants **3D**, **2.5D**, or **Hybrid**, AND whether they want **(A) Direct MP4**, **(B) Self-Render `@remotion/player` ZIP** (with WebCodecs MP4 + MediaRecorder WebM export buttons, shared Resolution & Bitrate selectors, Rendered/Total Frame counter, and live FPS Meter for Spck Editor / own device), or **(C) Demo/Preview First**.
2. **Read Full Skill First:** Read `SKILL.md` and every relevant `references/*.md` file—zero guessing.
3. **Present 3–4 Options (`[Recommended]` Tag):** Propose 3–4 visual directions and tag the most cinematic, situation-appropriate option as **`[Recommended]`**.
4. **Present Second-by-Second Visual Plan:** Detail every second's camera move (`<= 2.5s` slow cap), character acting, lighting & reflections, SFX, BGM, and captions.
5. **Create `todo.md` + 4 Spec Files:** Write `todo.md`, `script.md`, `visual.md`, `characters.md`, and `assets.md` (with buildable looks, explicit negative prompts, and `from [document path]` pointers per scene/entry). **Read `todo.md` and mark each task `[x]` immediately as soon as it finishes** before starting the next task.

## The seven rules (one line + why; detail in the linked file)

1. **Frame-pure.** Motion = pure function of `useCurrentFrame()`. No `useFrame`,
   rAF, `Date.now`, unseeded `Math.random`. *Why: Remotion renders frames in
   parallel workers; anything stateful desyncs and flickers.* → `references/determinism.md`
2. **3D textured ground + depth-stacked 2D cutouts.** Upright cutouts stand on
   `FLOOR_Y` in fixed Z zones ≥ `0.05` apart; transparent materials
   `depthWrite={false}`; VFX are separate planes; wrap trees/characters/sprites
   in `<Billboard>` when the camera orbits. *Why: equal Z flickers; edge-on planes
   look like cardboard.* → `references/diorama-depth.md`
3. **Pivot rigging + parent child-locks.** Limb = nested `<group>` on the joint,
   mesh offset `-length/2`; parents define child limits via `solveBoneChain`.
   *Why: detached arms, backward knees, sliding shoes.* → `references/character-design.md`
   (+ `joints-and-holding.md`; full 3D: `3d-characters.md`)
4. **Baked physics, guarded IK, delinking props.** Matter.js baked once and
   sampled by frame; IK clamps reach; thrown props hand off to world space.
   *Why: live stepping is non-deterministic; unguarded IK tears limbs.* → `references/physics-ik.md`
5. **Library separation.** Art lives in `src/library/`, reused by import; rigs
   don't hardcode colors. *Why: reuse, and restyling without re-rigging.* → `references/workflow.md`
6. **Stage first, camera last** (2.5D and 3D). `WorldStage` (no camera code),
   then `CameraDirector`. *Why: faking motion for the camera hides acting bugs.* → `references/camera.md`
7. **Scene-aware light & reflections.** Outdoor sky & night scenes keep
   default visibility low with the visible Sun/Moon/lamp as the main
   `castShadow` source + soft camera fill; **indoor & close-up shots** stay
   brightly pre-lit; 2.5D cutouts use frontal cone + `shadowSide=DoubleSide`;
   reflections pre-warm before Frame 0. → `references/lighting.md`

## Always-on quality rules

- **Planning + `todo.md` + 4 spec `.md` files first.** Follow the **Planning Step** above (`script.md`, `visual.md`, `characters.md`, `assets.md`, plus `todo.md`), include `from [document path]` pointers per scene/entry, re-read them before building and animating each scene, and **read + mark `[x]` in `todo.md` immediately after every finished task**. → `references/workflow.md`
- **One character at a time (strict pass gate).** Before building any character, read its `characters.md` entry + negative prompt; do **not** start the next character until the current one passes all criteria and negative checks via screenshots and is marked `[x]` in `todo.md`. → `references/workflow.md`
- **Never static (2D and 3D).** Every character, even idle or listening, has
  subtle breathing and periodic eye blinking (~85–110 frame cycle, staggered per
  character). → `character-design.md` §12
- **Camera never static + full-video camera audit.** Camera must stay moving in
  every scene (max 2.5s slow movement, speed-graph easing, word-synced rotate/zoom + explanation-recommended tubelight color-matched glow + subtle lift + arrow/typing highlight, max ~40% solo
  framing without clipping, wider for multi-subject, no hard cuts in same scene,
  7-Rule Camera Book). Verify every scene second-by-second for zero screen overlap, zero missing
  camera code, and zero path pass-through risks for **both camera and every moving character/subject** (with extra scrutiny when **two things move simultaneously**, e.g., character + moving door) via screenshots. → `references/camera.md`
- **Never empty ground, background, or foreground + real-life shop detail.** In planning (`assets.md` / `visual.md`), always decode textured ground (road/grass/floor), sky + sun/moon, detailed foreground props (dustbin, table, chair, bench), and real-life shop/home layouts (e.g., chai tapri with side tables + center counter, stove, kettle, glasses—never a plain building box). → `references/workflow.md`
- **No forced animation loops + unique faces/hair.** Never put unnecessary looping animations on characters when the story doesn't call for them—write custom scene-specific animation code (besides subtle idle breathing/blinking). Never give characters identical face shapes or hairstyles (vary oval/andakar, chubby/full cheeks, puffed lower cheeks, square/pear jaws + distinct hair). → `references/workflow.md`, `references/3d-characters.md`
- **Never an empty background.** Sky, sun/moon, clouds and a full-width horizon
  (mountains/buildings/trees) on every side the camera can reach. → `diorama-depth.md`
- **Look before you trust.** Screenshot every assembled character (incl. hard
  poses) and every complex 3D model from several angles; inspect; fix; repeat
  until clean. → `character-design.md` §8
- **Final polish + no white-out** before rendering. → `references/final-polish.md`
- **SFX priority (`gfxer-sfx-library` → `LuminaBench/lumina-sfx` → empty).** Use `gfxer-sfx-library` first, fall back to `LuminaBench/lumina-sfx` for custom sounds, and leave the slot empty (never force a bad match) if no perfect SFX fits. → `references/audio-timeline.md`
- **Word-synced animated captions (unless opted out).** Skip captions only if explicitly requested; otherwise use word-by-word audio-synced highlight captions with In/Out spring animations and **no black background box**. → `references/audio-timeline.md`

## Workflow (every video)

Details and gates in `references/workflow.md`. Short form:

0. **Pre-Production Planning Gate (Script / Script + Audio).** Confirm **3D / 2.5D / Hybrid**, read the full skill (zero guessing), present **3–4 options (`[Recommended]`)** + a **full second-by-second visual plan** (camera, acting, lighting, SFX, BGM, captions).
1. **Create `todo.md` + 4 Spec `.md` Files.** Write `todo.md` (live checklist updated `[x]` after every single task) and `script.md`, `visual.md`, `characters.md`, `assets.md` (with buildable details, negative prompts, and `from [document path]` pointers).
2. **Setup check.** `references/project-setup.md`, then
   `scripts/install-engine.sh <project> --templates`. Mark `[x]` in `todo.md`.
3. **Inventory** `src/library/` and the premade characters; reuse what fits. Mark `[x]` in `todo.md`.
4. **Build & verify missing art** (read `characters.md` / `assets.md` before each piece; **pass 1 character completely—all criteria + zero negative-prompt violations—and mark `[x]` in `todo.md` before starting the next**; screenshot → inspect → fix).
5. **Audio → timeline** (`audio-timeline.md`, `buildTimeline()`). Mark `[x]` in `todo.md`.
6. **WorldStage**: re-read `visual.md` + each scene's `from [document path]` pointers right before animating, place cast, animate with `<Sequence>`, check on a static wide camera. Mark each scene `[x]` in `todo.md`.
7. **CameraDirector**: add the camera last (follow 7-Rule Camera Book + audit every scene's path, overlap, and framing via screenshots → `references/camera.md`). Mark `[x]` in `todo.md`.
8. **Final Polish Pass** (`final-polish.md`).
9. **Gate**: `scripts/preflight.sh <project>` + stills at key frames
   (`scripts/stills.sh`); walk `references/preflight.md`. Fix every warning. Mark `[x]` in `todo.md`.
10. **Render / Package**: Deliver Direct MP4 (`npx remotion render`), Self-Render `@remotion/player` ZIP (if Option B chosen), or Demo/Preview first. Mark `[x]` in `todo.md`.

## Common failures → where the fix lives

| Symptom | Read |
| --- | --- |
| Buildings/planes flicker | diorama-depth |
| 2D planes go paper-thin / cardboard on camera move | diorama-depth (`<Billboard>`) |
| Props slide when camera moves | diorama-depth (ground anchor) |
| `.glb` 404 / textures missing in render | diorama-depth (Importing models), 3d-characters (§3) |
| Arm detaches, knee bends backward, shoe slides | character-design, joints-and-holding |
| Item floats off the hand / pops on pick-up, throw, hand-over | joints-and-holding |
| IK hand flies off | physics-ik (reach guard) |
| Pendulum/rope dies in 1 s or differs per render | physics-ik |
| Thrown prop pops/never leaves the hand | physics-ik (`DetachableProp`) |
| 3D toon chin banding / boxy shoes / static hands | 3d-characters |
| VRM faces backward or squints shut | 3d-characters (§4) |
| Thin dark edge shadow / no shadow / rectangle shadow | lighting |
| Scene/character blows out white (overexposure) | final-polish (§4) |
| Scene doesn't fill frame | camera (`fov`) |
| Camera clips into walls | camera (collision guard) |
| Audio and acting drift | audio-timeline |
| Remotion errors about mismatched versions | project-setup |

## Engine API cheat-sheet

`import {…} from '../engine'`

- Rig space: `charToWorld`, `worldToChar`, `fkChain`
- Math/physics: `solveBoneChain`, `solveTwoBoneIK`, `solveTwoBoneIKRig`, `fk2BoneRig`, `fabrik`, `bakePendulum`, `samplePendulum`, `clampDeg`, `degToRad`, `radToDeg`, `emitPhysicsWarning`
- Props: `Billboard`, `DetachableProp`, `resolveDetachableProp`, `BowRig`, `solveBowRig` (BowRig art is placeholder geometry; its mechanics are the value)
- Camera: `CameraRig`, `resolveCamera`, `Collider`, `GuardHud`, `guardCamera`
- Light: `StageLight`, `ContactShadow`, `resolveStageLight`, `useSilhouetteDepthMaterial`
- VFX: `AuraGlow` · Timing: `buildTimeline`
