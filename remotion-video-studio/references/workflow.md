# Production workflow (with gates)

Each step ends in a **gate**: don't continue until it passes.

## 0. Script / Script+Audio Pre-Production Planning Gate (Confirm Format + Read Skill + Present Plan)
When the user provides **only a script** or **script + audio** (without an already-approved visual plan):
1. **Confirm Video Format & Delivery Mode First:** Ask/confirm with the user:
   - **Style/Dimension:** **3D**, **2.5D**, or **3rd/Hybrid** video (e.g., 3D environment + 2.5D cutouts, or 3D Explanation style).
   - **Delivery Mode:**
     - **Option A — Direct MP4 Video:** Render the final `.mp4` here via `npx remotion render`.
     - **Option B — Self-Render / Browser Player ZIP (`@remotion/player`):** Compile the scene into a portable Vite ZIP (`index.html` + relative `./assets/...` + `source/` for Spck Editor / local servers) with **`@remotion/player`**, **Export MP4 (WebCodecs `mp4-muxer`)** + **Record WebM (`MediaRecorder` fallback)** buttons, shared **Resolution & Bitrate selectors** (for both buttons), a live **Rendered / Total Frames counter**, and a live **FPS Meter** so the user can preview and encode on their own device.
     - **Option C — Demo / Preview First:** Render quick stills, low-res preview, or an interactive browser demo before committing to the final full render.
2. **Read the Entire Skill First (Zero Guessing):** Read `SKILL.md` and all relevant `references/*.md` files before proposing anything—never guess camera curves, lighting, reflections, SFX, or caption rules.
3. **Present 3–4 Visual Options (`[Recommended]` Tag):** Offer **3–4 concrete creative/visual directions** tailored to the script. Tag the single option that is most cinematic and fits the script's situation best with **`[Recommended]`** and briefly explain why.
4. **Present the Full Detailed Scene-by-Scene, Second-by-Second Visual Plan:** Lay out every second with zero guesswork:
   - **Camera movement (every second):** shot type, exact path/intent, `<= 2.5s` slow-motion cap, speed-graph easing, word-synced zoom/rotate, framing.
   - **Character movement & acting (all characters):** pose-by-pose actions, facial expressions, blinking/breathing, prop handoffs.
   - **Lighting & reflections:** scene type (outdoor sky / night / indoor / close-up), main `castShadow` source, soft camera-side fill, and material-accurate reflection strength/sharpness.
   - **SFX details:** exact sound cues (`gfxer-sfx-library` → `LuminaBench/lumina-sfx` fallback → empty if no perfect match).
   - **BGM details:** mood, tempo, swell/ducking cues.
   - **Auto-caption details:** word-by-word audio-synced highlight + In/Out spring animations + **no black background box** (unless user opts out).
**Gate:** User confirms the video type (**3D / 2.5D / Hybrid**) and visual direction before art or scene coding starts.

## 1. Create `todo.md` + the 4 Mandatory Spec `.md` Files (Read & Update Throughout)
Before writing any character, asset, or scene code, create **`todo.md`** plus these **4 spec files** in the project root (or `specs/`):
0. **`todo.md` (Live Checklist — Read & Mark After Every Task):**
   - List every task in order: setup, inventory, each individual character in `characters.md`, each asset in `assets.md`, audio/timeline, each scene in `WorldStage`, `CameraDirector` + audit, final polish, preflight, and render.
   - **Strict Rule:** As soon as **any single task finishes** (e.g., Character 1 passes screenshots, Asset 1 passes, Scene 1 is animated), **read `todo.md` and mark it `[x]` immediately** before starting the next task. Never batch-skip `todo.md` updates.
1. **`script.md`** — Full script, beat breakdown, word/line timings, emphasis & highlight keywords.
2. **`visual.md`** — Complete scene-by-scene, second-by-second visual plan (camera every second, lighting, reflections, SFX, BGM, auto-captions) **plus explicit Camera & Visual Negative Prompts** (e.g., no static camera `> 2.5s`, no clipping, no black caption box, no Frame 0 missing reflection, no cardboard shadows).
   - **Scene-End `from [document path]` Pointer:** At the bottom/between every visual scene block in `visual.md`, add `from [document path]` (e.g., `from [characters.md#hero, assets.md#mountain-bg, references/camera.md, references/lighting.md]`). Not strictly required if no extra doc applies, **but whenever an applicable doc/file exists, fill it in** so the agent re-reads those exact files right before animating that scene to refresh its context.
3. **`characters.md`** — Detailed entry per character (proportions, silhouette, materials, colors, outfit, expressions, joints, acting) **plus an explicit Negative Prompt per character** listing common AI shortcuts/mistakes to avoid (e.g., boxy feet, featureless face, detached joints, over-glossy plastic skin), and at the bottom of the entry an optional **`from [document path]`** (fill whenever a premade zip `AGENT.md`, `src/library/...`, or reference doc like `references/3d-characters.md` applies).
4. **`assets.md`** — Every visible subject, object, prop, and environment/background element (**excluding characters**), each under its own heading with:
   - **Detailed Look (Buildable Here):** Exact geometry, `CanvasTexture`/GLSL shader, colors, proportions, and reflection roughness achievable in Three.js/Remotion.
   - **Negative Prompt:** Specific lazy AI mistakes to prevent (e.g., plain untextured cube, flat solid color plane, mirror-sharp reflection on matte grass, floating prop).
   - **`from [document path]`:** At the bottom of the entry, list the source/reference path if available (e.g., `from [references/diorama-depth.md, src/library/backgrounds/...]`; leave empty only if none applies).
   - **Mandatory Environment, Ground, Background & Foreground Decoding (Zero Shortcuts):** At the end of planning in `assets.md` and `visual.md`, explicitly decode and list everything that fills the world:
     - **Never Leave Ground Empty:** Always specify textured ground matching the situation (road, grass, indoor floor/tiles, village path).
     - **Never Leave Background Empty (Always Sky + Sun/Moon):** Pack maximum story-appropriate detail into the background (no lazy shortcuts). If it's a **house scene**, list what sits in front of a real home (plants, gate, charpai/cot, electric pole, neighboring houses).
     - **Never Leave Foreground Empty:** Include detailed foreground props fitting the scene (dustbin, sitting table, chairs, benches, signboards).
     - **Imagine Real-Life Shops & Locations (Never Plain Building Boxes):** Never describe a shop as a generic box. Imagine what the shop actually sells and detail its real layout—for example, a **chai tapri** has sitting tables/benches on both outer sides and a main counter table in the middle holding the stove/chulha, kettle/tea setup, and glasses.
**Gate:** `todo.md` and all 4 `.md` files (`script.md`, `visual.md`, `characters.md`, `assets.md`) exist and are complete. Keep reading them—and following every `from [document path]` pointer—step-by-step throughout art building and animation.

## 2. Setup
`references/project-setup.md` → `scripts/install-engine.sh <project> --templates`.
**Gate:** `scripts/preflight.sh <project>` passes on the empty project (versions pinned, tsc clean). Mark done in `todo.md`.

## 3. Inventory the library
List `src/library/*` and check the premade SVG characters (see `SKILL.md`; read the zip's `AGENT.md` before using one). For each cast member/location/prop in `characters.md` and `assets.md`: reuse only when it truly fits, or add to the to-build list.
**Gate:** to-build list written. Mark done in `todo.md`.

## 4. Build art, one piece at a time (Strict Per-Character & Asset Gate)
Characters → `character-design.md` / `3d-characters.md`; backgrounds → `diorama-depth.md`; props → `physics-ik.md`. Save into `src/library/` (never inline art in a scene).
- **Mandatory Character Build Loop:** Before building Character `N`, **read its full entry, negative prompt, and `from [document path]` in `characters.md`**. Build it, render multi-angle + hard/extreme-pose stills, and inspect them. **Do NOT start Character `N+1` until Character `N` satisfies 100% of its `characters.md` criteria and has zero negative-prompt violations, and you have marked Character `N` as `[x]` in `todo.md`.**
- **Mandatory Asset Build Loop:** Before building each asset/prop/background, **read its heading, buildable look, negative prompt, and `from [document path]` in `assets.md`**. Verify multi-angle stills until clean, then mark it `[x]` in `todo.md` before moving on.
**Gate:** Every character in `characters.md` and every asset in `assets.md` passes screenshot verification with zero negative-prompt violations and is checked off in `todo.md`.

## 5. Audio and timeline (if dialogue)
Read `script.md` + `visual.md` + `audio-timeline.md`. **Gate:** `durations.json` + `buildTimeline()` give `totalFrames`, SFX cues, BGM ducking, and word-synced animated captions (no black box unless opted out). Mark done in `todo.md`.

## 6. WorldStage
Read `visual.md` (including every scene's `from [document path]` pointers right before coding that scene) and place cast/assets across all story spots on the same 3D textured ground (`FLOOR_Y`…), animate with `<Sequence>`, drive IK/props from pure helpers, and **write custom story-driven animation code for every beat** (never slap forced/unnecessary animation loops onto characters when the story doesn't call for them—only subtle idle breathing/blinking). Preview on a static wide camera.
**Gate:** trace **every character & moving subject scene-by-scene, second-by-second** (extra scrutiny when **two objects move at once**, e.g. character + moving door) and verify via stills that nothing overlaps or passes through another object; zero physics warnings. Mark each scene `[x]` in `todo.md` as it finishes.

## 7. CameraDirector
Read `visual.md` (camera second-by-second, negative prompt, and `from [document path]`) and `camera.md`. Add the camera last, one intent per beat (`<= 2.5s` slow cap, 7-Rule Camera Book, word-synced zoom/rotate). Run the **Full-Video Camera & Collision Audit** via screenshots.
**Gate:** zero `[CameraGuard]` / light warnings, zero overlaps, zero path pass-through risks. Mark done in `todo.md`.

## 8. Final gate
`scripts/preflight.sh <project>`; `references/preflight.md` + `references/final-polish.md` checklist; stills at key frames (including Frame 0). Then deliver according to the user's chosen **Delivery Mode** (Option A: `npx remotion render src/index.ts <CompId> out/<name>.mp4`; Option B: Vite `base: './'` `@remotion/player` ZIP with WebCodecs MP4 + MediaRecorder WebM export buttons, shared Resolution & Bitrate selectors, Rendered/Total Frame counter, and live FPS Meter; Option C: quick preview/demo first). Mark final gate & render `[x]` in `todo.md`.

## When the user says "make it better/pro"
Upgrade the **same library file** (more clips, expressions, detail) — never rewrite from scratch or fork a second copy.
