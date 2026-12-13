---
name: remotion-story-skill
description: >-
  Root index for the Remotion 2.5D & 3D Storytelling Studio skill
  (`remotion-video-studio`). Strictly read the exact reference files listed below
  instead of guessing before writing any character, camera, lighting, reflection,
  audio, SFX, caption, or scene code.
---

# Remotion Story Skill (`remotion-story-skill`)

> **STRICT RULE — DO NOT GUESS:** Whatever is covered in this skill **must be read directly from its reference file before coding**. Never guess, improvise, or invent camera curves, lighting rigs, reflection settings, character proportions, SFX pipelines, or caption styles when an exact rule exists in `remotion-video-studio/`.

## What This Skill Teaches & Enforces
1. **Planning Step (Script / Script + Audio Pre-Production Gate):** Whenever given only a script or script + audio:
   - First confirm **3D / 2.5D / Hybrid** AND **Delivery Mode** with the user: **(A) Direct MP4 video**, **(B) Self-Render `@remotion/player` ZIP** (built at the end with relative `./assets/...`, WebCodecs MP4 + MediaRecorder WebM export buttons, shared Resolution & Bitrate selectors, Rendered/Total Frame counter, and live FPS Meter for own-device encoding), or **(C) Demo/Preview First**.
   - Read the entire skill first (zero guessing), then present **3–4 visual options** with **`[Recommended]`** on the most cinematic, situation-fit option.
   - Present a **full second-by-second visual plan** (every second's camera movement, character acting, lighting & reflections, SFX, BGM, and captions).
   - Create **`todo.md`** + **4 spec files** (`script.md`, `visual.md`, `characters.md`, `assets.md`) with buildable looks, explicit **negative prompts**, and `from [document path]` pointers at the bottom of each visual scene, character, and asset entry whenever an applicable doc exists.
   - **Full Ground/Background/Foreground & Real-Life Location Decoding:** In `assets.md` & `visual.md`, never leave ground, background, or foreground empty (always include sky + sun/moon, detailed foreground props like tables/chairs/dustbins, and real-life shop/home details like a chai tapri's side benches + center stove/kettle/glasses—never plain box buildings).
   - **Strict `todo.md` Rule:** Immediately after finishing **every single task** (each character, asset, scene, or gate), **read `todo.md` and mark it `[x]`** before moving to the next task. **Never start Character `N+1` until Character `N` passes every criterion and negative check via screenshots and is marked `[x]` in `todo.md`.**
2. **Pay Attention to All Rules & `from [document path]` During Animation:** While animating scenes (`WorldStage`, `CameraDirector`, character acting, prop/asset placement), **strictly re-read `visual.md`, `characters.md`, `assets.md`, and every `from [document path]` pointer between scenes/entries** at the exact moment you build or animate that scene so all rules (camera, lighting, reflections, acting, captions, negative prompts) stay fresh in context and nothing is skipped or guessed.
3. **Stage-First, Camera-Last 2.5D & 3D Architecture:** Separate `WorldStage` (art, cast, props, timeline acting) from `CameraDirector` (camera only) and keep all reusable art in `src/library/`.
4. **7-Rule Camera Movement Book & Full-Video Audit:** Continuous motion (zero static frames, `2.5s` max slow camera), speed-graph easing, word-synced rotate/zoom, `~40%` solo framing without clipping, explanation-recommended tubelight color-matched glow + subtle forward/up lift + glowing 2D arrow + typing/reverse-typing labels, and **scene-by-scene, second-by-second overlap/pass-through verification for both the camera and every character/moving subject** (with extra scrutiny whenever **two objects move simultaneously**, such as a character passing through a moving door).
5. **Scene-Aware Lighting & Material-Realistic Reflections:** Low default visibility on outdoor sky & night scenes with the visible Sun/Moon/lamp as the main `castShadow` light source + soft camera fill; pre-lit bright indoor & close-up shots; GLSL atmospheric sky + real sun scattering; Frame 0–4 reflection warm-up; real-life reflection sharpness per material (mirror vs. rippled water vs. matte).
6. **Audio, SFX Priority & Word-Synced Captions:** `gfxer-sfx-library` → `LuminaBench/lumina-sfx` fallback → leave empty if no perfect match; word-by-word audio-synced highlight captions with In/Out spring animations and **no black background box** (unless opted out).
7. **Deterministic Animation, Custom Acting, Physics & Unique Characters:** Write custom story-driven animation code (no forced/unnecessary loops on characters); vary face shapes (oval/andakar, chubby, puffed lower cheeks) and hairstyles per character; Zero `useFrame`, `Math.random()`, or `Date.now()`; baked Matter.js physics, guarded IK, and 4 verified character pipelines (including Soft Satin 3D Stylized).

## Complete Repository Map (Where Everything Lives)

| Path | What Is Inside |
| --- | --- |
| `SKILL.md` (this file) | Root entry point, strict no-guessing rule, Planning Step + `todo.md` mandate, animation-time refresh rule, and full repo map |
| `README.md` | Repository overview and installation guide |
| `Gemini/SKILL.md` | Portable single-file Gemini skill (clone & follow this repo with zero guessing) |
| `Claude/SKILL.md` | Portable single-file Claude skill (clone & follow this repo with zero guessing) |
| `remotion-video-studio/SKILL.md` | Core studio workflow (Steps 0–10), Planning Step, 7 Golden Rules, always-on quality checklist, engine API cheat-sheet |
| `remotion-video-studio/references/workflow.md` | Step-0/Step-1 Script-to-Visual gate (3D/2.5D/Hybrid, 3–4 `[Recommended]` options, second-by-second plan), `todo.md` live checklist + 4 spec `.md` files (`script.md`, `visual.md`, `characters.md`, `assets.md`) with negative prompts + `from [document path]` pointers, and per-character pass gate |
| `remotion-video-studio/references/camera.md` | 7-Rule Camera Book, `2.5s` max slow camera, speed-graph easing, 40% solo framing, explanation object highlight (tubelight flicker + subtle lift + 2D arrow + typing/reverse-typing), `CameraRig`, collision guard, full-video audit |
| `remotion-video-studio/references/lighting.md` | Outdoor sky & night vs. indoor & close-up lighting, GLSL sky/sun rules, 2.5D frontal cone, anti-cardboard shadows, Frame 0–4 reflection warm-up, material reflection strength & sharpness table |
| `remotion-video-studio/references/audio-timeline.md` | Voiceover → `buildTimeline()`, word-synced animated captions (no black box, opt-out rule), TTS/BGM mix, SFX priority (`gfxer-sfx-library` → `LuminaBench/lumina-sfx` → empty) |
| `remotion-video-studio/references/3d-characters.md` | 4 3D character pipelines (GLB/Mixamo, VRM, Procedural Toon, Soft Satin 3D Stylized Blender-style) |
| `remotion-video-studio/references/character-design.md` | 2.5D layered character design, breathing/blinking, multi-angle screenshot verification |
| `remotion-video-studio/references/joints-and-holding.md` | Bone chains, joint spheres, picking up, holding, and handing off props |
| `remotion-video-studio/references/physics-ik.md` | Baked Matter.js physics, guarded 2-bone IK / FABRIK, `DetachableProp` |
| `remotion-video-studio/references/diorama-depth.md` | 3D world depth layers, `<Billboard>`, ground anchors, full-width horizon |
| `remotion-video-studio/references/final-polish.md` | Face/outfit detailing, micro-props, overexposure/white-out fixes, Frame 0–4 reflection warm-up |
| `remotion-video-studio/references/determinism.md` | Pure frame-driven determinism rules (zero `useFrame` / `Math.random()` / `Date.now()`) |
| `remotion-video-studio/references/project-setup.md` | Exact Remotion + Three.js package pinning and setup |
| `remotion-video-studio/references/preflight.md` | Pre-render verification gates and still inspection checklist |
| `remotion-video-studio/assets/engine/` | Reusable deterministic engine (`camera/`, `lighting/`, `physics/`, `props/`, `rig/`, `vfx/`, `timeline.ts`, `index.ts`) |
| `remotion-video-studio/assets/templates/` | Starter `Root.template.tsx` and `Scene.template.tsx` |
| `remotion-video-studio/scripts/` | `install-engine.sh`, `preflight.sh`, `stills.sh`, `audio-durations.sh`, `verify-physics.ts` |
| `remotion-video-studio/style/3d-explanation/` | 3D explanation video style guide (`AGENT.md`) and reference `demo/` |
| `remotion-video-studio/reference-assets/` | ZackD reference camera-movement videos (`zackd-fewer-choices.mp4`, `zackd-sympathize-thanos.mp4`) — watch when video-capable |
