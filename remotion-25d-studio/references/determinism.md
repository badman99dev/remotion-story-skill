# Rule 1 — Frame-pure rendering

**Why:** Remotion renders frames in parallel workers, in any order. A value that
depends on wall-clock time, previous frames, or an unseeded random source will
differ between workers → flicker and mismatched motion.

**Principle:** every pixel is `f(frame, props)`. If you can't recompute frame 90
without having rendered frames 0–89, it is wrong.

Never: `useFrame`, `requestAnimationFrame`, `Date.now()`, `performance.now()`,
unseeded `Math.random()`, stepping a physics engine during render, `setState`
accumulation across frames.

Always drive from Remotion:

```tsx
const frame = useCurrentFrame();
const {fps, durationInFrames} = useVideoConfig();
const x = interpolate(frame, [0, durationInFrames - 1], [a, b], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
const pop = spring({frame, fps, config: {damping: 12, mass: 0.6}});
```

Convert to seconds with `frame / fps` for anything periodic (`Math.sin(2π·hz·t)`),
so changing fps doesn't change the speed of the motion.

## Randomness
Need variety (stars, crowd, sparks)? Use a seeded generator and create it from a
constant seed per element, so each worker gets the same numbers:

```ts
export const mulberry32 = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
```

## Imported/animated assets
- three.js / VRM mixers: `mixer.setTime(frame / fps)` (absolute time, never a delta).
- Live2D-style runtimes: set parameters for this frame, then render once.
- Video/Lottie: use Remotion's own components (`<OffthreadVideo>`, `@remotion/lottie`), not raw DOM players.

## Physics
Matter.js must be **baked once and sampled by frame** — see `physics-ik.md`.

## The one exception: `<Billboard>`
The engine's `Billboard` uses `useFrame`, only to copy the camera's orientation
onto a group. It is stateless (no delta, no clock, no accumulation), so it gives
the same result every time it runs. Don't write your own `useFrame` for anything
else. Check one still with the camera off-axis to confirm sprites face it.

Enforced mechanically by `scripts/preflight.sh` (greps for the banned APIs).
