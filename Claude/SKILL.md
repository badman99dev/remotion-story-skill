---
name: remotion-story-video
description: >-
  Portable single-file Claude skill for building 2.5D & 3D story, explainer, and
  Shorts videos in Remotion. Strictly forbids guessing: instructs Claude to
  clone https://github.com/badman99dev/remotion-story-skill, read its SKILL.md
  and planning workflow first, and follow every rule in that repository before
  writing any character, asset, camera, lighting, audio, or scene code.
---

# Remotion 2.5D & 3D Story Video (Portable Claude Skill)

> **CRITICAL RULE — ZERO GUESSING:**
> Whenever the user asks you to make a video, animation, character, or Remotion scene, **DO NOT improvise or guess** camera curves, lighting, reflections, character proportions, SFX, or captions from prior knowledge. You **MUST** clone the repository below, read its `SKILL.md` and reference docs first, and follow every gate inside it.

---

## 1. Clone & Read the Repository First (Mandatory Before Any Work)

Run this command first in your shell/workspace:

```bash
git clone https://github.com/badman99dev/remotion-story-skill.git
```

*(If already cloned, run `git pull origin main` inside `remotion-story-skill/`.)*

Before proposing a visual plan or writing **any** code, read:
1. `remotion-story-skill/SKILL.md`
2. `remotion-story-skill/remotion-video-studio/SKILL.md`
3. `remotion-story-skill/remotion-video-studio/references/workflow.md`

---

## 2. Follow the Mandatory Planning Step First

When the user gives a script, idea, or script + audio:
1. **Confirm Format & Delivery Mode:**
   - **Dimension/Style:** **3D**, **2.5D**, or **Hybrid**.
   - **Delivery Mode:**
     - **Option A — Direct MP4 Video** (`npx remotion render`)
     - **Option B — Self-Render Browser Player ZIP** (`@remotion/player` Vite build with `./assets/...`, **Export MP4 (WebCodecs)** + **Record WebM (MediaRecorder)** buttons, shared **Resolution & Bitrate** selectors, **Rendered/Total Frame counter**, and **Live FPS Meter**)
     - **Option C — Demo / Preview First**
2. **Present 3–4 Options (`[Recommended]`):** Tag the most cinematic, situation-appropriate option as **`[Recommended]`**.
3. **Present a Full Scene-by-Scene, Second-by-Second Visual Plan:** Cover every second's camera movement (`<= 2.5s` slow cap), character acting, lighting & reflections, SFX, BGM, and word-synced captions (no black box unless opted out).
4. **Create `todo.md` + 4 Spec Files:**
   - `todo.md`: live checklist — **read and check off `[x]` immediately after every completed task**.
   - `script.md`: full script, beat/word timings, emphasis cues.
   - `visual.md`: second-by-second visual plan + negative prompts + `from [document path]` pointers per scene.
   - `characters.md`: per-character specs + **negative prompts** + `from [document path]` pointers.
   - `assets.md`: all non-character visible subjects/props/backgrounds with buildable details, **negative prompts**, and `from [document path]` pointers.

---

## 3. Execute Strictly From the Repo's Reference Docs

Never guess implementation details—read the exact doc in `remotion-story-skill/remotion-video-studio/references/` before each phase:
- **Characters (`character-design.md` / `3d-characters.md`):** Build **one character at a time**; inspect multi-angle & extreme-pose stills; do not start the next character until the current one meets 100% of `characters.md` and has zero negative-prompt violations.
- **Stage & Physics (`diorama-depth.md`, `physics-ik.md`, `joints-and-holding.md`):** Pure frame-driven determinism (`determinism.md`), no `useFrame` / `Math.random()` / `Date.now()`.
- **Lighting & Reflections (`lighting.md`):** Low default visibility on outdoor sky & night scenes with visible Sun/Moon/lamp as `castShadow` source + soft camera fill; pre-lit bright indoor & close-up shots; material-accurate reflection sharpness; Frame 0–4 warm-up.
- **Audio & Captions (`audio-timeline.md`):** `gfxer-sfx-library` → `LuminaBench/lumina-sfx` → empty; word-by-word audio-synced highlight captions with In/Out springs and zero black box.
- **Camera & Moving-Subject Audit (`camera.md`):** 7-Rule Camera Book, `<= 2.5s` slow cap, `~40%` solo framing, word-synced zoom/rotate, and **scene-by-scene, second-by-second collision/pass-through checks for both camera and every moving character/subject** (extra scrutiny for dual-moving interactions like a character passing through a moving door).
- **Animation-Time Refresh:** Re-read `visual.md`, `characters.md`, `assets.md`, and every `from [document path]` pointer right before animating each scene.

---

## 4. Optional Remotion Studio Skill

If you encounter general Remotion Studio CLI or environment issues outside this storytelling pipeline, you may **optionally** download/use an official Remotion Studio skill to help troubleshoot—**this is optional**. All creative, planning, rigging, camera, lighting, audio, and animation decisions must still follow `https://github.com/badman99dev/remotion-story-skill` without guessing.
