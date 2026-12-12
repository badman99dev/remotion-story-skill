---
name: remotion-story-skill
description: >-
  Root index for the Remotion 2.5D & 3D Storytelling Studio skill
  (`remotion-25d-studio`). Strictly read the exact reference files listed below
  instead of guessing before writing any character, camera, lighting, reflection,
  audio, SFX, caption, or scene code.
---

# Remotion Story Skill (`remotion-story-skill`)

> **STRICT RULE — DO NOT GUESS:** Whatever is covered in this skill **must be read directly from its reference file before coding**. Never guess, improvise, or invent camera curves, lighting rigs, reflection settings, character proportions, SFX pipelines, or caption styles when an exact rule exists in `remotion-25d-studio/`.

## What This Skill Teaches & Enforces
1. **Stage-First, Camera-Last 2.5D & 3D Architecture:** Separate `WorldStage` (art, cast, props, timeline acting) from `CameraDirector` (camera only) and keep all reusable art in `src/library/`.
2. **7-Rule Camera Movement Book & Full-Video Audit:** Continuous motion (zero static frames, `2.5s` max slow camera), speed-graph easing, word-synced rotate/zoom, `~40%` solo framing without clipping, explanation-recommended tubelight color-matched glow + subtle forward/up lift + glowing 2D arrow + typing/reverse-typing labels, and full-video overlap/pass-through screenshot verification.
3. **Scene-Aware Lighting & Material-Realistic Reflections:** Low default visibility on outdoor sky & night scenes with the visible Sun/Moon/lamp as the main `castShadow` light source + soft camera fill; pre-lit bright indoor & close-up shots; GLSL atmospheric sky + real sun scattering; Frame 0–4 reflection warm-up; real-life reflection sharpness per material (mirror vs. rippled water vs. matte).
4. **Audio, SFX Priority & Word-Synced Captions:** `gfxer-sfx-library` → `LuminaBench/lumina-sfx` fallback → leave empty if no perfect match; word-by-word audio-synced highlight captions with In/Out spring animations and **no black background box** (unless opted out).
5. **Deterministic Animation, Physics & Characters:** Zero `useFrame`, `Math.random()`, or `Date.now()`; baked Matter.js physics, guarded IK, and 4 verified character pipelines (including Soft Satin 3D Stylized).

## Complete Repository Map (Where Everything Lives)

| Path | What Is Inside |
| --- | --- |
| `SKILL.md` (this file) | Root entry point, strict no-guessing rule, capabilities overview, and full repo map |
| `README.md` | Repository overview and installation guide |
| `remotion-25d-studio/SKILL.md` | Core studio workflow (10 steps), 7 Golden Rules, always-on quality checklist, engine API cheat-sheet |
| `remotion-25d-studio/references/camera.md` | 7-Rule Camera Book, `2.5s` max slow camera, speed-graph easing, 40% solo framing, explanation object highlight (blink + 2D arrow + typing/reverse-typing), `CameraRig`, collision guard, full-video audit |
| `remotion-25d-studio/references/lighting.md` | Outdoor sky & night vs. indoor & close-up lighting, GLSL sky/sun rules, 2.5D frontal cone, anti-cardboard shadows, Frame 0–4 reflection warm-up, material reflection strength & sharpness table |
| `remotion-25d-studio/references/audio-timeline.md` | Voiceover → `buildTimeline()`, word-synced animated captions (no black box, opt-out rule), TTS/BGM mix, SFX priority (`gfxer-sfx-library` → `LuminaBench/lumina-sfx` → empty) |
| `remotion-25d-studio/references/3d-characters.md` | 4 3D character pipelines (GLB/Mixamo, VRM, Procedural Toon, Soft Satin 3D Stylized Blender-style) |
| `remotion-25d-studio/references/character-design.md` | 2.5D layered character design, breathing/blinking, multi-angle screenshot verification |
| `remotion-25d-studio/references/joints-and-holding.md` | Bone chains, joint spheres, picking up, holding, and handing off props |
| `remotion-25d-studio/references/physics-ik.md` | Baked Matter.js physics, guarded 2-bone IK / FABRIK, `DetachableProp` |
| `remotion-25d-studio/references/diorama-depth.md` | 3D world depth layers, `<Billboard>`, ground anchors, full-width horizon |
| `remotion-25d-studio/references/final-polish.md` | Face/outfit detailing, micro-props, overexposure/white-out fixes, Frame 0–4 reflection warm-up |
| `remotion-25d-studio/references/determinism.md` | Pure frame-driven determinism rules (zero `useFrame` / `Math.random()` / `Date.now()`) |
| `remotion-25d-studio/references/project-setup.md` | Exact Remotion + Three.js package pinning and setup |
| `remotion-25d-studio/references/workflow.md` | End-to-end 10-step production pipeline |
| `remotion-25d-studio/references/preflight.md` | Pre-render verification gates and still inspection checklist |
| `remotion-25d-studio/assets/engine/` | Reusable deterministic engine (`camera/`, `lighting/`, `physics/`, `props/`, `rig/`, `vfx/`, `timeline.ts`, `index.ts`) |
| `remotion-25d-studio/assets/templates/` | Starter `Root.template.tsx` and `Scene.template.tsx` |
| `remotion-25d-studio/scripts/` | `install-engine.sh`, `preflight.sh`, `stills.sh`, `audio-durations.sh`, `verify-physics.ts` |
| `remotion-25d-studio/style/3d-explanation/` | 3D explanation video style guide (`AGENT.md`) and reference `demo/` |
