/**
 * timeline.ts — turn spoken-line durations into frame positions (pure math).
 *
 * Workflow: generate one audio file per line -> measure each duration
 * (scripts/audio-durations.sh) -> buildTimeline() -> use `startFrame` as the
 * <Sequence from> of both the <Audio> and the matching acting beat.
 * Never hard-code frame numbers for dialogue: change a line and everything
 * downstream re-times itself.
 */

export interface DialogueLine {
  id: string;
  /** Measured audio length in seconds. */
  durationSec: number;
  /** Silence after this line (seconds). Falls back to `defaultGapSec`. */
  gapSec?: number;
}

export interface TimedLine {
  id: string;
  startFrame: number;
  durationInFrames: number;
  endFrame: number;
}

export interface Timeline {
  lines: TimedLine[];
  byId: Record<string, TimedLine>;
  /** Total frames incl. lead-in and the final gap; use for durationInFrames. */
  totalFrames: number;
}

export function buildTimeline(
  lines: DialogueLine[],
  fps: number,
  opts: {leadInSec?: number; defaultGapSec?: number} = {},
): Timeline {
  const {leadInSec = 0.5, defaultGapSec = 0.3} = opts;
  let cursor = Math.round(leadInSec * fps);
  const out: TimedLine[] = [];
  for (const l of lines) {
    const dur = Math.max(1, Math.ceil(l.durationSec * fps));
    out.push({id: l.id, startFrame: cursor, durationInFrames: dur, endFrame: cursor + dur});
    cursor += dur + Math.round((l.gapSec ?? defaultGapSec) * fps);
  }
  const byId: Record<string, TimedLine> = {};
  out.forEach((t) => (byId[t.id] = t));
  return {lines: out, byId, totalFrames: cursor};
}
