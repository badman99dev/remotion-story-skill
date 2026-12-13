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

## Captions (Word-Synced Animated Style — Default On Unless Opted Out)
- **Opt-Out Rule:** If the user/prompt explicitly asks for **no captions** (`"no captions"`, `"bina caption"`, `"without captions"`), **do NOT render captions**.
- **Default Behavior (Word-by-Word Audio Sync):** Otherwise, **always** add dynamic word-by-word captions synced to exact spoken word timestamps (`wordTimings: {word, startFrame, endFrame}[]` derived from TTS/forced-alignment/audio cues):
  1. **Zero Black Background Box:** Never put a dark rectangle/pill box behind the sentence. Float text directly over the video using thick dark outline (`WebkitTextStroke: '7px #09090b'`, `paintOrder: 'stroke fill'`) + crisp drop shadow (`0 4px 14px rgba(0,0,0,0.75)`).
  2. **Spoken-Word Highlight (Not Plain Static Text):** Keep surrounding words crisp white (`#ffffff`) and highlight the **currently spoken word** with a vivid accent color (`#facc15` yellow or `#38bdf8` cyan) + subtle scale pop (`1.0 → 1.14`).
  3. **In & Out Animations (Sentence + Word):**
     - **Chunk In (4–6 frames):** `spring` / eased `translateY(18px → 0)`, `scale(0.86 → 1)`, `opacity(0 → 1)`.
     - **Word Pop:** Each word pops slightly (`scale 1.14`, `-3px` lift) as its `startFrame` hits.
     - **Chunk Out (last 3–4 frames):** Smooth `opacity(1 → 0)`, `translateY(0 → -10px)`, `scale(1 → 0.94)`—never snap off abruptly.
  4. **Short Scannable Chunks:** Show **2–4 words** per phrase (never long 10-word paragraphs) in bold display typography (`800–900` weight).

## Additional Information for Gemini (Voiceover + Silence Cut + BGM Mix)

If you are **Gemini** and have `text_to_speech:generate_speech` + `music_gen:generate_music`:

0. **User-Provided Voiceover Rule:** If the user already supplied a voiceover file, **use it directly without regenerating TTS**, and run `silenceremove` on user-provided audio **only** when the user explicitly requests silence trimming.
1. **Generate Realistic Creator Voiceover:** Call `text_to_speech:generate_speech` with a creator-style `style` (e.g., *"Energetic, conversational YouTube Shorts creator tone"*), matching `voice` (`Puck`, `Fenrir`, `Zephyr`, `Kore`, `Aoede`, `Charon`, `Leda`, `Orus`), and `language_code` (`hi-IN`, `en-US`, etc.).
2. **Cut Silence (No Boring Pauses):** Trim leading/trailing silence and compress long mid-speech gaps before measuring or syncing lip-sync:
   ```bash
   ffmpeg -y -i raw_voice.wav -af "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB,areverse,silenceremove=stop_periods=-1:stop_duration=0.22:stop_threshold=-40dB" public/audio/voice_tight.wav
   ```
3. **Render Video + Lip-Sync:** Extract per-frame RMS amplitudes from `voice_tight.wav` to drive `mouthOpen` lip-sync, then render the video (`video_raw.mp4`).
4. **Generate Matching BGM & Mix (`Voiceover 200%` / `BGM 30%`):** Generate mood-matched BGM via `music_gen:generate_music`, then mux with `ffmpeg`:
   ```bash
   ffmpeg -y -i video_raw.mp4 -i public/audio/voice_tight.wav -i public/audio/bgm.wav \
     -filter_complex "[1:a]volume=2.0[vo];[2:a]volume=0.30,aloop=loop=-1:size=2e+09[bg];[vo][bg]amix=inputs=2:duration=first:dropout_transition=2[aout]" \
     -map 0:v -map "[aout]" -c:v copy -c:a aac -shortest final_video.mp4
   ```

## Sound Effects (SFX) Priority & Clean-Fallback Rule
1. **Primary (`gfxer-sfx-library`):** Always use `gfxer-sfx-library` (`GFXER/sfx-library`) first for SFX selection, lead frames, layering, and dB mix levels.
2. **Custom Fallback (`LuminaBench/lumina-sfx`):** If a needed sound is not in `gfxer-sfx-library`, use `LuminaBench/lumina-sfx` (`engine/` + `recipes/`) to sculpt or layer a custom `.wav` into `public/sfx/`.
3. **No Perfect Match → Leave Empty:** If neither library gives a **perfect match** for a beat/action, **never force a mismatched or fake SFX**—leave that slot empty/silent (and add a `// TODO(sfx): <cue description> @ frame <N>` note in the scene) so the user can place their own sound later.
