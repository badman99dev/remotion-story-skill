# 3D Explanation Style (`style/3d-explanation/`)

Use this style whenever the user wants a **3D technical / product / mechanism explanation video** (e.g., showing how a phone charges, how an engine or circuit works, X-ray internal reveals, or exploded-view part breakdowns).

## Core Techniques Demonstrated in `demo/`

1. **Full-Width Non-Empty Studio Environment (`DeskAndStudioBg`)**
   - Always place the hero 3D object on a textured 3D surface (`receiveShadow`) with a full-width room/wall, window (sky, sun, clouds, city/mountains outside), and shelf/props so no angle looks empty.

2. **X-Ray / Cutaway Opacity Reveal (`shellOpacity`)**
   - Fade outer casing & screen opacity (`1 -> 0`) smoothly with `interpolate` + `Easing.bezier(0.25, 0.1, 0.25, 1)` to reveal the internal 3D component (e.g., `Li-ion Battery` inside the phone). Hide outer shell meshes when `shellOpacity <= 0.02` so internal parts stay 100% crisp.

3. **Animated Energy / Current Flow Along a 3D Curve (`DataCableWithCurrent3D`)**
   - Build cables/pipes with `THREE.CatmullRomCurve3` + `THREE.TubeGeometry`.
   - Drive emissive pulse spheres along `(base + pulsePhase) % 1` (`curve.getPoint(u)`) and attach a 3D arrow + `CanvasTexture` badge (e.g., `Current ⚡`) pointing at the flow.

4. **Floating 3D Exploded Dismantle & Reassembly (`PhoneExplodable3D`)**
   - Model the hero object as distinct, layered 3D sub-assemblies (`Back Cover`, `Battery`, `Motherboard PCB`, `Display Screen`).
   - Unplug/disconnect external cables first, lift and rotate the object upright in mid-air, separate layers cleanly along local Z (`explode: 0 -> 1`), then reassemble (`1 -> 0`), return to the desk, and re-plug to complete the loop.

5. **Sequential Typing Callouts with Arrows (`PartCallout3D`)**
   - **Never show all part names at once.** Trigger each part's arrow + pill label sequentially (staggered `frame` windows, e.g., `150`, `165`, `180`, `195`) with a frame-pure character-by-character typing effect (`label.slice(0, n) + '|'`) and staggered heights so labels never overlap.

## Reference Demo Files (`demo/`)
- `demo/PhoneCharging3D.tsx` — 4-layer explodable 3D smartphone, electric wall board + charger, 3D data cable with animated green current pulses, studio room background, and `PartCallout3D` sequential typing labels.
- `demo/PhoneExplainDemoScene.tsx` — 285-frame (`9.5s @ 30fps`) `WorldStage` + `CameraDirector` orchestrating X-ray reveal, unplugging, floating dismantle, sequential typing callouts, reassembly, and charger re-plug.
- `demo/StarliteLauncher3D.tsx` — 4-stage explodable 3D satellite launcher, internal X-ray fuel/oxidizer tanks (`LOX` + `RP-1`), gantry tower, ascent sky/clouds/fog layers, and ignition fire & smoke.
- `demo/StarliteLauncherScene.tsx` — 840-frame (`28s @ 30fps`, `1920×1080`) multi-beat showcase: per-part forward-left close-up with red highlight blink + right-side typing physics formula HUD, X-ray fuel zoom, thruster ignition, cloud/fog ascent, Stage 1 separation, fairing jettison, and satellite deployment.

## Using the demos
The demo files are written to be copied into a project that has the engine
installed (`scripts/install-engine.sh`): put `PhoneCharging3D.tsx` /
`StarliteLauncher3D.tsx` in `src/library/models/` and the two `*Scene.tsx`
files in `src/scenes/` (imports are `../../engine` and `../library/models/…`).
They are technique references (X-ray, explode, current flow, callouts): build
your own objects and layout for the brief, don't reuse their art.
