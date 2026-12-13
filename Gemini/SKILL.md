---
name: remotion-story-video
description: >-
  Portable single-file Gemini skill for building 2.5D & 3D story, explainer, and
  Shorts videos in Remotion. Strictly forbids guessing: forces the agent to
  clone https://github.com/badman99dev/remotion-story-skill, read its SKILL.md
  and planning workflow first, and follow every rule in that repository before
  writing any art, character, camera, lighting, audio, or scene code.
---

# Remotion 2.5D & 3D Story Video (Portable Gemini Skill)

> **MANDATORY ZERO-GUESSING RULE:**
> Whenever the user asks you to create, animate, or plan a video, animation, character, or Remotion scene, **DO NOT GUESS ANYTHING** from memory. You **MUST** clone the official repository below, read its `SKILL.md` and reference docs first, and follow every single step and gate inside it.

---

## Step 1: Clone & Read the Repository First (Before Any Planning or Code)

Run this immediately in your workspace:

```bash
git clone https://github.com/badman99dev/remotion-story-skill.git
```

*(If `remotion-story-skill` already exists locally, pull the latest `main` branch.)*

Before responding with a plan or writing **any** code, read these files from the cloned repo in order:
1. `remotion-story-skill/SKILL.md` (root rules + full repository map)
2. `remotion-story-skill/remotion-video-studio/SKILL.md` (core studio workflow, 7 Golden Rules, quality checklist)
3. `remotion-story-skill/remotion-video-studio/references/workflow.md` (Step-0/Step-1 Planning Gate, `todo.md`, 4 spec `.md` files, and per-character pass gate)

---

## Step 2: Mandatory Planning Gate (Never Skip)

When the user provides a script, story idea, or script + audio:
1. **Confirm Format & Delivery Mode First:**
   - Ask whether they want **3D**, **2.5D**, or **Hybrid**.
   - Ask how they want the final delivery:
     - **Option A — Direct MP4 Video** (`npx remotion render`)
     - **Option B — Self-Render Browser Player ZIP** (`@remotion/player` Vite build with relative `./assets/...`, **Export MP4 (WebCodecs)** + **Record WebM (MediaRecorder)** buttons, shared **Resolution & Bitrate** selectors, **Rendered/Total Frame counter**, and **Live FPS Meter**)
     - **Option C — Demo / Preview First**
2. **Present 3–4 Options (`[Recommended]` Tag):** Offer 3–4 visual/creative directions tailored to the script and mark the most cinematic, situation-appropriate one with **`[Recommended]`**.
3. **Present a Full Scene-by-Scene, Second-by-Second Visual Plan:** Detail every second's camera movement (`<= 2.5s` slow cap), character acting, lighting & reflections, SFX, BGM, and word-synced captions (no black background box unless opted out).
4. **Create `todo.md` + 4 Spec Files Before Coding Art:**
   - `todo.md` — live checklist; **read and mark `[x]` immediately after every single finished task**.
   - `script.md` — full script, beat/word timings, emphasis cues.
   - `visual.md` — second-by-second plan + camera/visual negative prompts + `from [document path]` pointers at the bottom of each scene.
   - `characters.md` — per-character specs + **explicit negative prompts** + `from [document path]` pointers.
   - `assets.md` — every visible subject/prop/background (excluding characters) with buildable details, **explicit negative prompts**, and `from [document path]` pointers.

---

## Step 3: Strict Execution Rules (Read the Repo's Reference Files, Never Guess)

Before building or animating any part, **read the exact matching file inside `remotion-story-skill/remotion-video-studio/references/`**:
- **Characters:** `references/character-design.md` (2.5D) or `references/3d-characters.md` (3D). Build **one character at a time**—verify 100% of `characters.md` criteria and zero negative-prompt violations via multi-angle/extreme-pose screenshots before starting the next character.
- **Stage & Depth:** `references/diorama-depth.md` + `references/physics-ik.md` + `references/joints-and-holding.md`.
- **Lighting & Reflections:** `references/lighting.md` (outdoor sky & night low default visibility with visible Sun/Moon/lamp as `castShadow` source + soft camera fill; pre-lit bright indoor/close-up; material-realistic reflection sharpness; Frame 0–4 reflection warm-up).
- **Audio, SFX & Captions:** `references/audio-timeline.md` (`gfxer-sfx-library` → `LuminaBench/lumina-sfx` → empty; word-synced animated captions with no black box).
- **Camera & Collision Audit:** `references/camera.md` (7-Rule Camera Book, `2.5s` max slow camera, `~40%` solo framing, word-synced zoom/rotate, scene-by-scene & second-by-second collision/pass-through check for **both camera and every moving character/subject**, with extra scrutiny when two objects move simultaneously like a character + moving door).
- **Animation-Time Refresh:** Right before animating each scene in `WorldStage` and `CameraDirector`, re-read `visual.md`, `characters.md`, `assets.md`, and every `from [document path]` pointer in that scene.
- **Determinism & Polish:** `references/determinism.md` (zero `useFrame`, `Math.random()`, `Date.now()`), `references/final-polish.md`, `references/preflight.md`.

---

## Optional: General Remotion Studio Skill

If you hit general Remotion CLI, rendering, or platform-specific issues not covered by `remotion-story-skill`, you may **optionally** download or consult an official Remotion Studio skill for troubleshooting. However, **this is strictly optional**—for all storytelling, planning, character, camera, lighting, audio, and animation work, `https://github.com/badman99dev/remotion-story-skill` is your primary authority and must be followed without guessing.
