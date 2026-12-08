/**
 * Scene skeleton — two parts, strictly separated (Rule 6).
 * Copy to src/scenes/<Name>.tsx and fill the TODOs. This file has no art on
 * purpose: characters/backgrounds come from the project's src/library
 * (build them first — see references/character-design.md & diorama-depth.md).
 */
import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import {CameraRig, StageLight, buildTimeline} from '../engine';
// import {Hero} from '../library/characters/Hero';      // TODO your character
// import {ValleyBg} from '../library/backgrounds/ValleyBg'; // TODO your background

// TODO dialogue: ids = audio file names in public/audio, durations from scripts/audio-durations.sh
// import durations from '../data/durations.json';
// const timeline = buildTimeline([{id: 'line1', durationSec: durations.line1}, ...], 30);

/* ============ Part 1 — WorldStage: diorama + cast + acting. NO camera code. ============ */
const WorldStage: React.FC<{showDebugHud?: boolean}> = ({showDebugHud = false}) => (
  <>
    <StageLight yawDeg={8} elevationDeg={18} z={12} />
    {/* TODO <ValleyBg />                       Z zones: Sky -20, FarBG -12, MidBG -5, Stage 0, FG +2.5 */}
    {/* TODO <Sequence from={t.startFrame} layout="none"><Hero action="talk" castShadow /></Sequence> */}
    {/* TODO <Audio> per line inside the same <Sequence> */}
  </>
);

/* ============ Part 2 — CameraDirector: added LAST, records the finished stage. ============ */
const CameraDirector: React.FC = () => <CameraRig mode="2.5d" enableCollisionGuard />;

export const SceneTemplate: React.FC<{showDebugHud?: boolean}> = ({showDebugHud = false}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#05070d'}}>
      <ThreeCanvas width={width} height={height} shadows="soft" style={{backgroundColor: '#05070d'}}>
        <WorldStage showDebugHud={showDebugHud} />
        <CameraDirector />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
