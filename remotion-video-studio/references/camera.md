# Rule 6 — Stage first, camera last (2.5D & 3D)

> Camera rules stay the **same across both 2.5D and full 3D** scenes (only `mode` switches between `'2.5d'` and `'3d'`).

**Why:** if you bend character motion to suit a camera angle, acting bugs hide
until the camera changes. The cast acts in its world; the camera only records.

## Three phases
1. **Diorama & cast** in world coordinates. No camera code.
2. **Animate the full story** with `<Sequence>`s. Check on a **static wide**
   camera that the acting reads in 3D (use `scripts/stills.sh`).
3. **Record**: add the camera only after the stage is locked.

Every scene file has two components, in this order:
- `WorldStage` — diorama, cast, props, VFX, all timeline animation. No camera, no `useThree`.
- `CameraDirector` — `<CameraRig mode="2.5d" enableCollisionGuard />` and nothing else.
(`assets/templates/Scene.template.tsx` has the skeleton.)

---

## Reference Camera Videos (`reference-assets/`)
Two reference videos live in `remotion-video-studio/reference-assets/`:
- `reference-assets/zackd-fewer-choices.mp4`
- `reference-assets/zackd-sympathize-thanos.mp4`

**Mandatory Check When Video Viewing Is Available:** If your environment/agent has the capability to watch or inspect videos (e.g., `load_video`, `view_file` on `.mp4`, or sampling frames), **watch/inspect these reference videos before planning or animating camera moves** and match their camera movement style, speed-graph pacing, dynamic transitions, and framing energy.

---

## Camera Movement Rule Book (Short-Form & Animation)

### Rule 1: Static Frame Ban (Never Stop the Camera)
- **Rule:** The camera must **never** remain completely static on screen—not even for 1 second.
- **What to do:** Even during dialogue holds or idle beats, keep a subtle `2%–5%` slow zoom-in or continuous drift active (`keyframeRatios` must never hold `[from, from, to]` flat with zero motion) so the 3D scene always feels alive.

### Rule 2: Slow Zoom-In (Push-In) — Focus & Suspense
- **When to use:**
  - Showing a micro-detail, text, label, or proof.
  - When a character delivers an important dialogue, secret, or emotional line.
  - When building tension or suspense.
- **Effect:** Pulls viewer attention off the background and locks it onto the main subject.

### Rule 3: Fast Zoom-Out (Pull-Back) — Scale & Surprise Reveal
- **When to use:**
  - After building curiosity with a close-up, to reveal the full picture.
  - When showing the massive scale of an object or the entire environment/location.
- **Effect:** Delivers an "Aha!" or "Whoa!" reveal.

### Rule 4: Pan (Left–Right) & Tilt (Up–Down) — Connection & Space
- **When to use:**
  - **Pan (Left ↔ Right):** Multiple characters or items arranged in a line that do not fit simultaneously in a vertical 9:16 frame.
  - **Tilt (Up ↕ Down):** Connecting vertical relationships (e.g., sky to ground, or an overhead threat to a shelter below).
- **Effect:** Gives the viewer full spatial awareness without cutting.

### Rule 5: Tracking / Follow Shot — Action & Continuity
- **When to use:** Whenever a character walks, runs, or enters from one area to another.
- **Effect:** Avoids jarring cuts and keeps story flow smooth like a movie/game.

### Rule 6: Angle Switch & X-Ray Cut-Away — Retention Reset
- **When to use:**
  - **Every 2–4 seconds:** Never hold the exact same camera angle longer than ~4 s—smoothly transition between front, side, top-down (bird's-eye), or back angles.
  - **X-Ray / Cut-Away:** When explaining an internal mechanism or hidden action, peel back the outer layer and show it from a side/cut-away angle.
- **No Hard Cuts Inside the Same Scene:** Never use jarring hard camera cuts within the same scene; bridge angles via smooth 3D orbit/arc/dolly travel or dedicated cut-away beats.

### Rule 7: Camera Shake / Crash Zoom — Impact & Danger
- **When to use:** Explosions, heavy drops, collisions, or sudden danger.
- **Effect:** Paired with heavy SFX, micro camera shake + crash zoom gives physical weight and punch.

### Quick Summary Table

| Situation / Scene | Camera Move | Main Purpose |
| --- | --- | --- |
| New scene / Location | Wide Shot / Slow Zoom-Out | Establish full environment |
| Important fact / Detail / Dialogue | Slow Zoom-In | Lock attention on main point |
| Surprise / Big scale reveal | Fast Zoom-Out | Pay off curiosity & shock |
| Nearby or vertical spatial link | Smooth Pan / Tilt | Connect space without cutting |
| Character movement / Entry | Tracking / Follow Shot | Smooth flow & continuity |
| Every 3–4 seconds (retention reset) | Smooth Angle Change / Top-Down | Reset viewer attention |
| Internal mechanism | X-Ray / Side Cut-Away | Simplify complex logic |
| Explosion / Drop / Collision | Micro Shake + Crash Zoom | Add weight & punch to action |

---

## 3D Speed-Graph, Word-Sync & Framing Rules

1. **Speed-Graph Easing (No Linear Motion):**
   - Never use linear camera speed. Use speed-graph easing (`Easing.bezier(...)`) so the camera starts **slow**, accelerates smoothly in the middle of travel, and **slows down as it approaches the subject** (soft settle).
   - **2.5 s Max Slow Camera Limit:** Never leave the camera in slow movement/drift for longer than **2.5 seconds**—always trigger a fast speed-graph move, angle switch, or zoom within `<= 2.5 s`.
2. **Word / Script-Synced Fast Rotate or Zoom:**
   - Sync fast camera rotations (orbit/pan) and push-ins to the **spoken words/phrases in the script** (`buildTimeline()` / `DialogueTimeline`) so the camera snaps smoothly onto whichever subject is being mentioned right as the word lands.
3. **Minimum Distance & Framing Limits:**
   - **Multiple subjects (conversations / group beats):** Keep the camera further back so all interacting subjects stay comfortably framed with breathing room.
   - **Single subject / object (solo focus, no other topic-related object nearby):** You may push in close enough that the character or object covers **up to ~40% of the screen**.
   - **Hard Exception (Zero Clipping):** Never get so close that **any part** of the character, object, or subject is cropped/cut off by the camera frame.

---


4. **Script-Synced Object Highlighting — Recommended for Explanation Videos (Tubelight Glow + Subtle Lift + 2D Glowing Arrow + Typing Label):**
   - **Recommended for all explanation / educational videos** whenever the script names an object, part, or shape:
     - **Camera Pre-Positioned First:** Ensure the camera finishes arriving at the subject *before* the highlight begins.
     - **Tubelight-Ignition Glow (Matching Subject Color, No Red):** Flicker the target 3D object like a tubelight turning on (`on → dip → on → dip → steady glow`) using an `emissive` glow matching the **object's own color** (`emissiveIntensity ~ 0.95`), then hold steady while explaining.
     - **Subtle Forward & Upward Lift:** Gently float the explained subject slightly forward (`+Z`) and up (`+Y`) while highlighted, then ease it back right before leaving.
     - **2D Glowing Arrow + Glowing Typing-Effect Label** projecting from the object (`0 → full text` forward typing).
     - **Reverse-Type Out Before Camera Leaves:** Right before the camera transitions to the next subject, immediately retract the arrow and **reverse-type** the label back to empty (`full text → 0`) so the screen is clean for the next move.

## Mandatory Full-Video Camera & Collision Verification

Before any final render, audit **every scene** across the entire video:
1. **Zero Screen Overlap:** Confirm in every scene that characters/subjects do not overlap each other awkwardly on screen.
2. **Zero Missing Camera Movement:** Verify that camera movement code is present and active in **every single scene/Sequence**—no scene is accidentally left static or missing `CameraDirector`.
3. **Path & Pass-Through Estimation + Screenshot Inspection:**
   - For every scene, trace the camera's 3D path (`from → mid → to`) and estimate what objects/characters sit in between so the camera never passes **through** (clips) a subject or prop.
   - Wherever there is any risk of clipping, overlap, or framing cutoff, **take stills/screenshots (`scripts/stills.sh`)**, inspect them visually, and fix the camera path before rendering.

### All Moving Subjects & Dual-Moving Collisions (Scene-by-Scene, Second-by-Second)
Just like the camera, **every character and every moving subject/prop** must be estimated and verified **scene-by-scene and second-by-second** so nothing overlaps, clips into, or passes straight through another subject, wall, or prop:
- **Trace Every Moving Trajectory:** Estimate each character's and moving prop's bounding box (`x, y, z` + limb/swing radius) second-by-second against nearby furniture, walls, props, and other characters.
- **Extra Scrutiny for Dual-Moving Interactions (Tip):** Whenever **two things move simultaneously** (e.g., a character walking through an opening/closing **door**, a hand catching a moving prop, or two characters crossing paths), inspect those exact crossing/contact frames **extra carefully** with multi-angle screenshots (`scripts/stills.sh`) and adjust timing/clearance until zero pass-through remains.

---

## `CameraRig`
```ts
interface CameraRigProps {
  mode?: '2.5d' | '3d';                 // default '2.5d'
  preset?: 'dramaticZoom'|'pan'|'crane'|'dollyZoom'|'orbit3D'|'handheldFloat'|'impactShake';
  zoom?: [number, number, number];      // camera Z keyframes (dolly)
  lookY?: [number, number, number];     // crane / tilt
  panX?: [number, number, number];      // lateral slide
  orbit?: [number, number];             // yaw start→end (3d only)
  keyframeRatios?: [number, number, number]; // where from/mid/to sit in the shot; default [0, 0.3, 1]
  enableCollisionGuard?: boolean;       // default false — turn on
  clearance?: number;                   // default 0.8
}
```
- **Smooth curves only**: `Easing.bezier(0.25, 0.1, 0.25, 1)` (or punchier speed-graph bezier for fast-travel / slow-settle beats). Linear camera motion reads robotic.
- **`2.5d` locks yaw/pitch to 0** — flat planes stay flat. Only X (pan), Y (crane) and Z (dolly) move. Use `3d` only when the scene is truly 3D.
- Choose moves from **story intent** (push in on a realization, pan to follow a walk, hold on a wide for scale), not to show off presets.

## Shot timing
`CameraRig` times its keyframes against `useVideoConfig().durationInFrames`.
Inside a `<Sequence durationInFrames={N}>` Remotion reports **N** (the
Sequence's length), and `useCurrentFrame()` is local to it, so wrap each shot in
a Sequence with an explicit `durationInFrames`. Without one, the duration is
"everything left in the composition", and the move stretches over the wrong length.
Tune the hold-then-move rhythm per shot with `keyframeRatios` (keeping continuous drift so no frame range is 100% static).

## Collision guard
Solid environment registers a box: `<Collider name="Pahad2" min={[-30, -2.2, -15]} max={[30, 8, -11.5]} />`.
Each frame, a camera inside any box expanded by `clearance` is clamped to the
nearest safe face and warns:
`[CameraGuard] frame 42: camera clipped into "Pahad2" → clamped to safe boundary`.
Fix the **path** before the final render; clamping is a safety net, not a plan.
The look-ray test is an exact ray/box intersection (thin walls can't slip
through) and only applies to colliders marked `blocksLook`.

`<GuardHud camera={sameProps} />` (HTML overlay, placed after `<ThreeCanvas>`)
recomputes the same camera with the pure `resolveCamera()` + `guardCamera()` and
prints warnings in debug stills. Put the `<Collider>` elements **outside** the
canvas (they're invisible) so the registry is filled before the HUD renders.

## Gotcha: field of view
`<ThreeCanvas>` (react-three-fiber) defaults to `fov = 75`. `CameraRig` pins
`fov = 50`; if you ever build your own camera, pin it or the scene won't fill
the frame the way the layers were sized for.

## Multi-spot parallax choreography (Wide → Spot A → Spot B)
When multiple scenes or story beats share the same 3D textured ground:
1. Animate all spots concurrently inside `WorldStage` first (no camera code).
2. In `CameraDirector`, start **zoomed out** (`zoom[0]`, e.g. `17.5`) to establish the 3D ground, distant mountains, houses, and all story spots.
3. **Dolly/zoom in** (`zoom[1]`, `panX[1]`) to the active story spot, then **glide/pan across the 3D ground** (`panX[2]`) to the next spot. Because the 3D ground, characters (`z=0`), houses (`z=-3.5..-7`), and mountains (`z=-11..-14.5`) sit at different depths, the camera glide creates natural multi-layer parallax.

## Hybrid 3D + 2.5D orbit showcase
When a scene combines true 3D furniture/vehicles with 2.5D characters, a gentle `mode="3d"` `orbit3D` move (e.g. `orbit={[0.22, -0.35]}`, `elevationDeg={15}`) reveals the 3D depth of tables, chairs, and vehicles while keeping 2D cardboard backdrops readable.

---

## Measured Viral Shorts Benchmarks, Whip Tricks & `CAMJUMP` Check (Additive)
Add these measured benchmarks on top of the rules above (without replacing any 3D, framing, or collision rule):
- **Active Motion & Micro-Hold:** Keep the camera actively moving ~77% of the time (`> 10%/s`) and drifting ~97% of the time (`> 2%/s`); keep pure holds to `~0.4 s` max.
- **Move Cadence & Velocity Curve:** Trigger a distinct camera move roughly every `~2.2 s` (median move length `~1.3 s`), ramping up over `~0.3 s`, peaking velocity around **~40% of the move**, and settling softly with a longer ease-out.
- **Push-In on Noun/Verb (~53%) & Fast Pull-Back (~22%):** Land push-ins directly on the spoken **noun or verb**, and use fast whip pull-backs for scale/context reveals.
- **3–6 Frame Cross-Dissolves:** At location or time changes, prefer **3–6 frame cross-dissolves** over frequent hard cuts (~1 hard cut per ~65 s short).
- **Fast-Whip Motion Blur & Hidden Foreground-Wipe Cuts:** Add subtle motion blur on ultra-fast whips, and hide occasional location cuts behind a foreground object wiping across the lens.
- **`CAMJUMP` Stability Check:** Before final render, verify that camera position, direction, and FOV never pop/jump for 1–2 frames inside a continuous take.
