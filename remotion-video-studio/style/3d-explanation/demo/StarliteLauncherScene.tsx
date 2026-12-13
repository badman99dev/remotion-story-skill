import React from 'react';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas as RemotionThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {StageLight} from '../engine';
import {
  FLOOR_Y,
  LaunchpadBg,
  PartCallout3D,
  PartTransform,
  StarliteLauncher3D,
} from '../library/models/StarliteLauncher3D';

const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE} as const;

interface PhysicsCardInfo {
  title: string;
  formula: string;
  note: string;
  accent: string;
  startFrame: number;
}

function getPhysicsInfo(frame: number): PhysicsCardInfo | null {
  if (frame >= 45 && frame < 115) {
    return {
      title: '1. Stage 1 Booster',
      formula: 'F_net = Thrust - m·g',
      note: 'Main booster with 4 fins & bell nozzle. Generates massive thrust to lift the entire rocket off the pad.',
      accent: '#f97316',
      startFrame: 45,
    };
  }
  if (frame >= 115 && frame < 185) {
    return {
      title: '2. Stage 2 Engine',
      formula: 'Δv = Isp · g₀ · ln(m₀ / mf)',
      note: 'Upper-stage vacuum thruster. Fires in thin upper atmosphere to accelerate the payload toward orbital speed.',
      accent: '#38bdf8',
      startFrame: 115,
    };
  }
  if (frame >= 185 && frame < 255) {
    return {
      title: '3. Payload Fairing',
      formula: 'q = ½ · ρ · v²',
      note: 'Aerodynamic nose cone. Shields the delicate satellite from extreme air pressure & friction heat.',
      accent: '#facc15',
      startFrame: 185,
    };
  }
  if (frame >= 255 && frame < 325) {
    return {
      title: '4. Starlite Satellite',
      formula: 'v_orbit = √(G·M / r)',
      note: 'Core spacecraft with golden bus & solar wings. Deployed at ~7.8 km/s to maintain stable Earth orbit.',
      accent: '#4ade80',
      startFrame: 255,
    };
  }
  if (frame >= 355 && frame < 415) {
    return {
      title: 'X-Ray: Fuel & LOX',
      formula: 'p = m·v  (Newton 3rd Law)',
      note: 'Internal RP-1 Fuel & LOX Oxidizer mix and burn in the chamber, pushing hot exhaust downward.',
      accent: '#0ea5e9',
      startFrame: 355,
    };
  }
  if (frame >= 460 && frame < 555) {
    return {
      title: 'Main Thruster Ignition',
      formula: 'a = (Thrust - m·g) / m',
      note: 'Gantry arm retracts as main engine ignites with fire & smoke, overcoming gravity for liftoff!',
      accent: '#ef4444',
      startFrame: 460,
    };
  }
  if (frame >= 565 && frame < 635) {
    return {
      title: 'Stage 1 Separation',
      formula: 'm_total ↓  ⇒  a ↑',
      note: 'Empty Stage 1 detaches to shed dead weight; Stage 2 ignites and continues climbing!',
      accent: '#38bdf8',
      startFrame: 565,
    };
  }
  if (frame >= 660 && frame < 725) {
    return {
      title: 'Fairing Jettison',
      formula: 'ρ ≈ 0  (Space Vacuum)',
      note: 'Above the atmosphere, fairing halves split away—exposing Starlite Satellite to space.',
      accent: '#facc15',
      startFrame: 660,
    };
  }
  if (frame >= 740) {
    return {
      title: 'Satellite Deployed!',
      formula: 'F_gravity = m·v² / r',
      note: 'Starlite separates, unfolds solar wings, and enters stable orbit around Earth!',
      accent: '#4ade80',
      startFrame: 740,
    };
  }
  return null;
}

const PhysicsHudOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const info = getPhysicsInfo(frame);
  if (!info) return null;

  const elapsed = frame - info.startFrame;
  const typeText = (s: string, dur: number, delay = 0) => {
    const f = Math.max(0, elapsed - delay);
    const n = Math.min(s.length, Math.floor((f / dur) * s.length));
    return s.slice(0, n) + (f < dur ? '|' : '');
  };

  return (
    <div
      style={{
        position: 'absolute',
        right: 64,
        top: '50%',
        transform: 'translateY(-50%)',
        width: 540,
        background: 'rgba(10, 16, 28, 0.90)',
        border: `3px solid ${info.accent}`,
        borderRadius: 20,
        padding: '28px 32px',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        boxShadow: '0 24px 48px rgba(0,0,0,0.55)',
      }}
    >
      <div style={{fontSize: 18, fontWeight: 700, color: info.accent, textTransform: 'uppercase', letterSpacing: 1.5}}>
        {typeText(info.title, 14, 0)}
      </div>
      <div
        style={{
          marginTop: 14,
          fontSize: 30,
          fontWeight: 700,
          fontFamily: 'ui-monospace, Menlo, monospace',
          color: '#fef08a',
          minHeight: 40,
        }}
      >
        {typeText(info.formula, 18, 6)}
      </div>
      <div style={{marginTop: 14, fontSize: 21, lineHeight: 1.48, color: '#cbd5e1', minHeight: 84}}>
        {typeText(info.note, 28, 12)}
      </div>
    </div>
  );
};

/** Helper: compute forward-left showcase curve for a part during [start, end] */
function partShowcase(frame: number, start: number, end: number, baseY: number): PartTransform {
  const mid1 = start + 14;
  const mid2 = end - 14;
  if (frame < start || frame > end) return {x: 0, y: baseY, z: 0, rotY: 0, scale: 1};
  const t =
    frame < mid1
      ? interpolate(frame, [start, mid1], [0, 1], CLAMP)
      : frame > mid2
      ? interpolate(frame, [mid2, end], [1, 0], CLAMP)
      : 1;
  return {
    x: t * -2.2,
    y: baseY * (1 - t) + t * 0.4,
    z: t * 5.2,
    rotY: t * Math.sin((frame - start) * 0.05) * 0.45,
    scale: 1 + t * 0.25,
  };
}

function getRocketState(frame: number) {
  // Base explode during dismantle showcase (25..345)
  const explode =
    frame < 200
      ? interpolate(frame, [25, 42], [0, 1], CLAMP)
      : interpolate(frame, [325, 348], [1, 0], CLAMP);

  // Ascent Y curve with brief staging pauses!
  let rocketY = FLOOR_Y;
  if (frame >= 505) {
    const leg1 = interpolate(frame, [505, 575], [0, 11.5], CLAMP);
    const leg2 = interpolate(frame, [620, 745], [0, 18.0], CLAMP);
    rocketY = FLOOR_Y + leg1 + leg2;
  }

  // Stage 1 detachment drop (575..630)
  const s1Drop = frame >= 575 ? interpolate(frame, [575, 635], [0, -8.5], CLAMP) : 0;
  // Fairing jettison split (660..715)
  const fairingJettison = frame >= 660 ? interpolate(frame, [660, 715], [0, 1], CLAMP) : 0;
  // Satellite deployment rise (740..840)
  const satDeploy = frame >= 740 ? interpolate(frame, [740, 820], [0, 1], CLAMP) : 0;

  return {explode, rocketY, s1Drop, fairingJettison, satDeploy};
}

const WorldStage: React.FC = () => {
  const frame = useCurrentFrame();
  const {explode, rocketY, s1Drop, fairingJettison, satDeploy} = getRocketState(frame);

  // Part-by-part showcase transforms (45..325)
  const p0 = partShowcase(frame, 45, 115, 0);
  p0.y += s1Drop;
  const p1 = partShowcase(frame, 115, 185, explode * 0.85);
  const p2 = partShowcase(frame, 185, 255, explode * 2.75);
  p2.y -= fairingJettison * 4.5;
  const p3 = partShowcase(frame, 255, 325, explode * 1.85);
  p3.y += satDeploy * 1.65;

  const activePartIndex =
    frame >= 45 && frame < 115 ? 0 : frame >= 115 && frame < 185 ? 1 : frame >= 185 && frame < 255 ? 2 : frame >= 255 && frame < 325 ? 3 : -1;
  const blinkOn = Math.sin(frame * 0.55) > 0;

  // X-ray Fuel Reveal (355..418)
  const xrayOpacity =
    frame < 390
      ? interpolate(frame, [355, 372], [1, 0.1], CLAMP)
      : interpolate(frame, [402, 418], [0.1, 1], CLAMP);

  // Gantry arm & Thrusters
  const armRetract = interpolate(frame, [440, 462], [0, 1], CLAMP);
  const s1Thrust =
    frame >= 465 && frame < 580
      ? interpolate(frame, [465, 488], [0, 1], CLAMP)
      : 0;
  const s2Thrust =
    frame >= 605 && frame < 755
      ? interpolate(frame, [605, 622], [0, 1], CLAMP)
      : 0;

  const solarDeploy =
    frame >= 255 && frame < 325
      ? interpolate(frame, [260, 278], [0, 1], CLAMP)
      : satDeploy;

  const fairingSplit = explode * 0.45 + fairingJettison * 2.4;

  const typeLabel = (label: string, start: number) => {
    if (frame < start) return '';
    const n = Math.min(label.length, Math.max(1, Math.floor(((frame - start) / 14) * label.length)));
    return label.slice(0, n) + (frame < start + 14 ? '|' : '');
  };

  return (
    <>
      <StageLight yawDeg={8} elevationDeg={20} z={14} aim={[0, rocketY + 2, 0]} shadowCameraSize={20} />
      <LaunchpadBg armRetract={armRetract} />

      <StarliteLauncher3D
        position={[0.2, rocketY, 0]}
        xrayOpacity={xrayOpacity}
        activePartIndex={activePartIndex}
        blinkOn={blinkOn}
        s1Thrust={s1Thrust}
        s2Thrust={s2Thrust}
        solarDeploy={solarDeploy}
        fairingSplit={fairingSplit}
        partOffsets={[p0, p1, p2, p3]}
        frame={frame}
      />

      <PartCallout3D
        text={typeLabel('LOX Oxidizer', 368)}
        visible={frame >= 368 && frame < 412}
        color="#38bdf8"
        position={[-0.65, FLOOR_Y + 1.48, 0.5]}
        side="left"
      />
      <PartCallout3D
        text={typeLabel('RP-1 Fuel', 380)}
        visible={frame >= 380 && frame < 412}
        color="#f59e0b"
        position={[-0.65, FLOOR_Y + 0.72, 0.5]}
        side="left"
      />
    </>
  );
};

/* ============ Part 2 — Dynamic CameraDirector following every story beat ============ */
const CameraDirector: React.FC = () => {
  const frame = useCurrentFrame();
  const {camera} = useThree();
  const {rocketY, satDeploy} = getRocketState(frame);

  // Camera Z & X & target Y across the 840-frame journey
  let camZ = 14.5;
  let camX = 0.2;
  let camY = 0.8;
  let lookY = 0.2;

  if (frame < 45) {
    // Wide establishing
    camZ = interpolate(frame, [0, 45], [15.5, 13.5], CLAMP);
  } else if (frame < 345) {
    // Part showcase framing (left part + right HUD)
    camZ = 13.5;
    camX = 0.6;
    camY = 1.0;
    lookY = 0.3;
  } else if (frame < 435) {
    // Zoom forward to launcher for X-ray fuel, then back out!
    const inOut =
      frame < 395
        ? interpolate(frame, [345, 370], [0, 1], CLAMP)
        : interpolate(frame, [405, 435], [1, 0], CLAMP);
    camZ = interpolate(inOut, [0, 1], [13.5, 6.2]);
    camX = interpolate(inOut, [0, 1], [0.4, 1.4]);
    camY = interpolate(inOut, [0, 1], [0.8, -0.4]);
    lookY = interpolate(inOut, [0, 1], [0.2, -0.9]);
  } else if (frame < 505) {
    // Zoom down to the Thruster Nozzle!
    const t = interpolate(frame, [435, 465], [0, 1], CLAMP);
    camZ = interpolate(t, [0, 1], [13.5, 6.8]);
    camX = interpolate(t, [0, 1], [0.2, 1.2]);
    camY = interpolate(t, [0, 1], [0.8, -1.3]);
    lookY = interpolate(t, [0, 1], [0.2, -1.8]);
  } else {
    // Track rocket upward through clouds, staging, and satellite deployment!
    const trackPull = interpolate(frame, [505, 540], [0, 1], CLAMP);
    camZ = interpolate(trackPull, [0, 1], [6.8, 11.2]);
    camX = interpolate(trackPull, [0, 1], [1.2, 1.5]);
    const targetTrackY = rocketY + 2.4 + satDeploy * 1.4;
    camY = targetTrackY + 0.4;
    lookY = targetTrackY;
  }

  const cam = camera as THREE.PerspectiveCamera;
  if (cam.isPerspectiveCamera) cam.fov = 50;
  camera.position.set(camX, camY, camZ);
  camera.lookAt(camX * 0.4, lookY, 0);
  camera.updateProjectionMatrix();
  return null;
};

export const StarliteLauncherScene: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#02040a'}}>
      <RemotionThreeCanvas width={width} height={height} shadows="soft" style={{backgroundColor: '#02040a'}}>
        <WorldStage />
        <CameraDirector />
      </RemotionThreeCanvas>
      <PhysicsHudOverlay />
    </AbsoluteFill>
  );
};
