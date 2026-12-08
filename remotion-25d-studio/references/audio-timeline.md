# Audio → timeline (dialogue-driven videos)

**Why:** hard-coded frame numbers break the moment a line changes. Let audio
length decide the timing; everything else derives from it.

## Pipeline
1. **Script** → one line per audio file, ids like `l01_hero`, `l02_villain`.
   Keep lines short (one breath each) — easier to time and to act.
2. **Generate speech** per line with whatever TTS the user has access to; save
   to `public/audio/<id>.mp3`. If no TTS is available, ask the user for audio
   or ask which provider to use — don't fake durations.
3. **Measure**: `scripts/audio-durations.sh public/audio > src/data/durations.json`
   (needs `ffprobe`).
4. **Timeline**: 
   ```ts
   const t = buildTimeline(
     [{id: 'l01_hero', durationSec: d.l01_hero}, {id: 'l02_villain', durationSec: d.l02_villain, gapSec: 0.6}],
     fps, {leadInSec: 0.5, defaultGapSec: 0.3});
   // composition length:  t.totalFrames (+ an outro hold if wanted)
   ```
5. **Place**: for each line, one `<Sequence from={t.byId.l01_hero.startFrame} durationInFrames={…}>`
   containing the `<Audio src={staticFile('audio/l01_hero.mp3')} />` **and** the
   acting for that beat (speaker `action="talk"`, listener reaction).
6. Register the composition with `durationInFrames = t.totalFrames`.

## Acting around speech
- The speaker starts moving ~2–4 frames before the audio (anticipation); the
  listener reacts after the line ends, not during.
- Give each beat a camera intent (see `camera.md`); cut/move on line boundaries.
- Silent gaps are acting time — use them for reactions, walks, props.

## Captions (if wanted)
Derive caption windows from the same `startFrame/endFrame`; never retime
captions separately from audio.
