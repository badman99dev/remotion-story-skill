---
name: remotion-25d-studio
description: >-
  Build story videos in Remotion as 2.5D theater-stage dioramas (flat art planes
  in 3D space) with rigged characters, physics, IK, camera and lighting, rendered
  deterministically. Use whenever the user wants an animated/story/explainer
  video in Remotion Studio, a character or background for one, a camera move,
  lip-sync/dialogue timing, a weapon/prop throw, or hits flicker, Z-fighting,
  detached limbs, floating feet, cardboard shadows or camera clipping in a
  Remotion + three.js scene. Load it BEFORE writing any scene, rig, camera or
  animation code, even if the user only says "make a video" or "animate this".
---

# Remotion 2.5D & 3D Studio

> Works in **both 2.5D and full 3D**: swap flat plane characters/objects for true 3D characters & 3D models whenever the story needs 3D, while keeping the **exact same camera rules** and **never leaving the background empty**.

> Hinglish: engine ready hai (math, camera, light). Art tum har story ke liye
> brief se banao — kisi purane character/background ko copy mat karo.

## What you get, and what you must build

| Part | Where | Owner |
| --- | --- | --- |
| **Engine** — physics/IK/child locks, camera rig + collision guard, stage light + shadows, detachable props, bow rig, aura VFX, dialogue timeline | `assets/engine/` → copied to project `src/engine/` | **Skill.** Don't edit in the project. |
| **Templates** — `Root` + `Scene` skeletons (no art) | `assets/templates/` | Skill; copy and fill |
| **Art & 3D Models** — characters, backgrounds, props, imported `.glb`/`.gltf`/`.fbx`/`.obj` models, images, 3D-screen videos, and 2D overlays | `src/library/…` + `public/models/` | **You**, per brief (see `references/diorama-depth.md` for `Box3` + `delayRender` + `--bundle-cache=false`). |
| **Scripts** — install, preflight, stills, audio durations, physics check | `scripts/` | Skill |
| **Styles** — 3D explanation, X-ray cutaway, exploded dismantle & sequential typing callouts | `style/3d-explanation/` | Skill (read `AGENT.md` + `demo/`) |

The skill itself ships **no character code and no background art on purpose** (premade SVG characters are in a separate repo, see below). If it did, you
would clone it and every video would look the same and a little off. Characters
and backgrounds are designed from the brief by following
`references/character-design.md` and `references/diorama-depth.md`.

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

- Examples in the references show a **pattern with placeholder numbers**. Never
  paste them as-is. Derive sizes, colors, timings and poses from this video's
  brief, then apply the pattern.
- Each rule below says **why** it exists. If a situation isn't covered, reason
  from the why, not from the nearest example.
- When something looks wrong, look at a **still** (`scripts/stills.sh`) before
  guessing. Don't claim it works without having looked.

## The seven rules (one line + why; detail in the linked file)

1. **Frame-pure.** Motion = pure function of `useCurrentFrame()`. No `useFrame`,
   rAF, `Date.now`, unseeded `Math.random`. *Why: Remotion renders frames in
   parallel workers; anything stateful desyncs and flickers.* → `references/determinism.md`
2. **3D textured ground + depth-stacked 2D cutouts.** Ground is a true 3D XZ plane (`receiveShadow` + procedural texture); upright 2D cutouts (houses, trees, mountains) stand on `FLOOR_Y` in fixed Z zones ≥ `0.05` apart; **never leave the background empty** (always fill sky & full horizon with sun/moon, clouds, mountains, or buildings); use true 3D props (`src/library/props/`) for furniture/vehicles when characters sit/stand between them;
   transparent materials `depthWrite={false}`. *Why: equal Z = Z-fighting
   flicker.* Grounded objects share their surface's zone (+0.05). VFX are
   separate planes, never edits to the character; wrap 2D trees/characters/sprites in `<Billboard>` wherever needed so they don't look like cardboard on camera orbit/move. → `references/diorama-depth.md`
3. **Pivot rigging + parent child-locks.** Limb = nested `<group>` on the joint,
   mesh offset `-length/2`; parents define child limits via `solveBoneChain`.
   *Why: detached arms, backward knees, sliding shoes.* → `references/character-design.md` (+ `references/joints-and-holding.md` for joint basics; for full 3D characters, 3D Toon + Rubber-Hose, rigged `.glb`, or `@pixiv/three-vrm`, see `references/3d-characters.md`)
   - **Never static (2D & 3D):** Every character—even when idle or listening—must have subtle **breathing** (chest/torso `sin` bob/scale) and **periodic eye blinking** (`~85–110` frame cycle). For **2.5D Glossy Painted Cutouts** (thick ink outline + cylindrical shading + glossy rim-shine + `meshPhysicalMaterial` `clearcoat`), see `references/character-design.md` §11–12.
4. **Baked physics, guarded IK, delinking props.** Matter.js is baked once and
   sampled by frame; IK clamps reach; thrown props hand off to world space.
   *Why: live stepping is non-deterministic; unguarded IK tears limbs.* → `references/physics-ik.md`
5. **Library separation.** Art lives in `src/library/`, reused by import; rigs
   don't hardcode colors. *Why: reuse, and restyling without re-rigging.* → `references/workflow.md`
6. **Stage first, camera last.** `WorldStage` (no camera code) then
   `CameraDirector`. *Why: faking motion for the camera hides acting bugs.* → `references/camera.md`
7. **Frontal stage light.** Key light inside the frontal cone; 2D casters get
   `shadowSide=DoubleSide` + silhouette depth material. *Why: side light turns
   flat planes into cardboard edges.* → `references/lighting.md`

## Workflow (every video)

Details and gates in `references/workflow.md`. Short form:

1. **Brief → shot list.** Who, where, what happens, dialogue, length, format.
2. **Setup check.** `references/project-setup.md`, then
   `scripts/install-engine.sh <project> --templates`.
3. **Inventory `src/library/`.** Reuse what fits; list what's missing.
4. **Build & verify missing art & complex 3D models** (high-craft 3D models for main objects/characters → screenshot from multiple angles → inspect & fix until clean) — (characters first, then backgrounds, props) following
   the reference files. **Take screenshots of every assembled character (especially hard poses/movements), inspect them, and loop-fix any gaps or arrangement issues until clean** before using it in a scene.
5. **Audio → timeline.** TTS per line, `scripts/audio-durations.sh`,
   `buildTimeline()` — see `references/audio-timeline.md`.
6. **WorldStage**: place cast, animate with `<Sequence>`, check on a static wide camera.
7. **CameraDirector**: add the camera last.
8. **Final Polish Pass** (`references/final-polish.md`): after scene & camera work, pop colors for engagement, add character blush/eye-catchlights/buttons/outfit-shading, background micro-details, sun & floor reflections on shiny/modern objects, and apply the **overexposure fix** (`envMapIntensity={0}` on matte surfaces + `scene.environmentIntensity = 0.45`).
9. **Gate**: `scripts/preflight.sh <project>` and stills at key frames
   (`scripts/stills.sh`); walk `references/preflight.md`. Fix every warning.
10. **Render**: `npx remotion render src/index.ts <CompId> out/<name>.mp4`.


## Additional Information for Gemini

If you are **Gemini** (with `text_to_speech:generate_speech` and `music_gen:generate_music` available), follow this audio-first creator pipeline automatically whenever making a narrated/story/Shorts video:

0. **User-Provided Voiceover Priority:** If the user has already provided a voiceover/audio file, **use that exact audio as-is**—do NOT overwrite it with TTS, and **only** run silence-cutting on user-provided audio if the user explicitly asks for it.
1. **Generate Realistic Creator-Tone Voiceover:** Use `text_to_speech:generate_speech` with the right character `voice` (`Puck`, `Fenrir`, `Zephyr`, `Kore`, `Aoede`, `Charon`, `Leda`, `Orus`), `language_code` (`hi-IN`, `en-US`, etc.), and a realistic creator `style` (e.g., *"Energetic, natural creator storytelling tone, crisp pace"*).
2. **Cut Dead Silence (Keep Pacing Punchy):** Run `ffmpeg` `silenceremove` on the generated WAV to trim leading/trailing dead air and long pauses (`> 0.22s`) so the video never feels slow or boring.
3. **Build & Render Video with Lip-Sync:** Measure the trimmed audio duration, extract per-frame RMS amplitudes for character lip-sync (`mouthOpen`), and render the Remotion video.
4. **Generate Matching BGM & Mix Audio Levels:** Generate a matching background track with `music_gen:generate_music`, then mix **Voiceover at `200%` (`volume=2.0`)** and **BGM at `30%` (`volume=0.30`)** into the final `.mp4` via `ffmpeg` (see `references/audio-timeline.md` for exact commands).

## Common failures → where the fix lives

| Symptom | Read |
| --- | --- |
| Buildings/planes flicker | diorama-depth |
| 2D planes go paper-thin / look like cardboard on camera move | diorama-depth (`<Billboard>`) |
| Props slide when camera moves | diorama-depth (ground anchor) |
| Arm detaches, knee bends backward, shoe slides | character-design, joints-and-holding |
| 3D toon head chin banding / boxy shoes / static rubber-hose hands | 3d-characters (no `receiveShadow` on white head, rounded boots, `CatmullRomCurve3` arms) |
| `.glb` 404 or broken bones / VRM faces backward or squints shut | 3d-characters (no spaces in `public/models/`, `SkeletonUtils.clone`, `rotateVRM0`, `happy <= 0.25`) |
| Item floats off the hand / pops on pick-up, throw, hand-over | joints-and-holding |
| IK hand flies off | physics-ik (reach guard) |
| Pendulum/rope dies in 1 s or differs per render | physics-ik |
| Thrown prop pops/never leaves the hand | physics-ik (`DetachableProp`) |
| Thin dark edge shadow / no shadow / rectangle shadow | lighting |
| Scene/character blows out white-white (overexposure) | final-polish (`envMapIntensity={0}` on matte, `environmentIntensity=0.45`, dark `Reflector`) |
| Scene doesn't fill frame | camera (`fov`) |
| Camera clips into walls | camera (collision guard) |
| Audio and acting drift | audio-timeline |
| Remotion errors about mismatched versions | project-setup |

## Engine API cheat-sheet

`import {…} from '../engine'`

- Rig space: `charToWorld`, `worldToChar`, `fkChain` (hand/grip world points, IK targets)
- Math/physics: `solveBoneChain`, `solveTwoBoneIK`, `solveTwoBoneIKRig`, `fk2BoneRig`, `fabrik`, `bakePendulum`, `samplePendulum`, `clampDeg`, `degToRad`, `radToDeg`, `emitPhysicsWarning`
- Props: `Billboard`, `DetachableProp`, `resolveDetachableProp`, `BowRig`, `solveBowRig` (BowRig art is placeholder geometry; its mechanics are the value)
- Camera: `CameraRig`, `resolveCamera`, `Collider`, `GuardHud`, `guardCamera`
- Light: `StageLight`, `ContactShadow`, `resolveStageLight`, `useSilhouetteDepthMaterial`
- VFX: `AuraGlow` · Timing: `buildTimeline`
