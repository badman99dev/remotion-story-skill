import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useSilhouetteDepthMaterial} from '../../engine';

export const FLOOR_Y = -2.2;

const mulberry32 = (seed: number) => {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

function makeLaunchpadGroundTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(909);

  ctx.fillStyle = '#3f5a36';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 128, 68, 0.22)' : 'rgba(42, 62, 32, 0.22)';
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * h, 6 + rand() * 18, 4 + rand() * 10, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(w * 0.28, h * 0.28, w * 0.44, h * 0.44);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(w * 0.31, h * 0.31, w * 0.38, h * 0.38);
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 58, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAscentSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  // Top = deep starry space, mid = stratosphere blue, bottom = warm horizon
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#02040a');
  grad.addColorStop(0.28, '#07142b');
  grad.addColorStop(0.55, '#1d4978');
  grad.addColorStop(0.82, '#6ba8d6');
  grad.addColorStop(1, '#dcebf7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Deterministic stars in upper space band
  const rand = mulberry32(314);
  for (let i = 0; i < 240; i++) {
    const sx = rand() * 512;
    const sy = rand() * 440;
    const sr = 0.7 + rand() * 1.6;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + rand() * 0.6})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
  for (const [cx, cy, r] of [[130, 150, 62], [210, 125, 82], [300, 130, 76], [375, 155, 56]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMountainTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  const peaks = [[0, h], [0, 260], [180, 140], [360, 250], [540, 120], [720, 240], [900, 160], [w, 260], [w, h]];
  ctx.beginPath();
  ctx.moveTo(peaks[0][0], peaks[0][1]);
  for (let i = 1; i < peaks.length; i++) ctx.lineTo(peaks[i][0], peaks[i][1]);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 120, 0, h);
  grad.addColorStop(0, '#51637a');
  grad.addColorStop(1, '#313f52');
  ctx.fillStyle = grad;
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBadgeTexture(text: string, borderColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 400, 96);
  ctx.fillStyle = 'rgba(10, 16, 28, 0.92)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 384, 80, 18);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 200, 60);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const PartCallout3D: React.FC<{
  text: string;
  visible: boolean;
  color: string;
  position: [number, number, number];
  side?: 'left' | 'right';
}> = ({text, visible, color, position, side = 'left'}) => {
  const tex = useMemo(() => makeBadgeTexture(text, color), [text, color]);
  if (!visible || text.length === 0) return null;
  const dir = side === 'left' ? 1 : -1;
  return (
    <group position={position}>
      <mesh position={[-dir * 0.9, 0, 0]}>
        <planeGeometry args={[1.65, 0.4]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[-dir * 0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 0.45, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[dir * 0.22, 0, 0]} rotation={[0, 0, -dir * (Math.PI / 2)]}>
        <coneGeometry args={[0.075, 0.16, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
};

/** Full-width Launchpad + Tall Stratosphere/Space Sky + Clouds + Fog Layers + Gantry Tower */
export const LaunchpadBg: React.FC<{armRetract: number}> = ({armRetract}) => {
  const groundTex = useMemo(makeLaunchpadGroundTexture, []);
  const skyTex = useMemo(makeAscentSkyTexture, []);
  const cloudTex = useMemo(makeCloudTexture, []);
  const mtnTex = useMemo(makeMountainTexture, []);
  const mtnDepth = useSilhouetteDepthMaterial(mtnTex);

  const clouds: [number, number, number, number][] = [
    [-14, 7.5, -18, 6.5],
    [-4, 12.2, -18.5, 7.8],
    [8, 9.5, -18.2, 6.4],
    [15, 16.5, -18.4, 7.4],
    [-11, 20.5, -18.6, 8.2],
    [5, 25.0, -18.3, 7.6],
    [-6, 30.0, -18.1, 8.5],
  ];

  // Soft atmospheric fog layers at altitude (y = 14, 22, 28)
  const fogLayers: [number, number, number][] = [
    [0, 14.5, -8],
    [0, 22.0, -9],
    [0, 28.5, -10],
  ];

  return (
    <>
      {/* Tall Ascent Sky (Launchpad -> Stratosphere -> Starry Space) */}
      <mesh position={[0, 32, -24]}>
        <planeGeometry args={[180, 96]} />
        <meshBasicMaterial map={skyTex} toneMapped={false} />
      </mesh>
      <mesh position={[8, 9.5, -21.5]}>
        <circleGeometry args={[2.0, 32]} />
        <meshBasicMaterial color="#fff3cf" toneMapped={false} />
      </mesh>
      {clouds.map(([cx, cy, cz, cw], i) => (
        <mesh key={i} position={[cx, cy, cz]}>
          <planeGeometry args={[cw, cw * 0.5]} />
          <meshBasicMaterial map={cloudTex} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      {fogLayers.map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[64, 26]} />
          <meshBasicMaterial color="#e2eef8" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      ))}

      {/* 3D Textured Launchpad Ground */}
      <mesh position={[0, FLOOR_Y, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[92, 64]} />
        <meshStandardMaterial map={groundTex} roughness={0.9} />
      </mesh>

      {/* Full-Width 2D Cardboard Mountains */}
      <mesh position={[0, FLOOR_Y + 4.4, -14.5]} castShadow customDepthMaterial={mtnDepth}>
        <planeGeometry args={[76, 8.8]} />
        <meshStandardMaterial map={mtnTex} transparent alphaTest={0.5} shadowSide={THREE.DoubleSide} />
      </mesh>

      {/* 3D Launchpad Steel Gantry Tower */}
      <group position={[-2.1, FLOOR_Y, -0.3]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.3, 0.4, 1.3]} />
          <meshStandardMaterial color="#4b5563" roughness={0.8} />
        </mesh>
        {[[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].map(([cx, cz], i) => (
          <mesh key={i} position={[cx, 3.0, cz]} castShadow>
            <boxGeometry args={[0.1, 5.6, 0.1]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.5} roughness={0.5} />
          </mesh>
        ))}
        {[1.2, 2.4, 3.6, 4.8, 5.6].map((by, i) => (
          <mesh key={i} position={[0, by, 0]} castShadow>
            <boxGeometry args={[1.0, 0.08, 1.0]} />
            <meshStandardMaterial color="#6b7280" metalness={0.4} roughness={0.5} />
          </mesh>
        ))}
        <group position={[0.45, 3.6, 0]} rotation={[0, 0, armRetract * 0.9]}>
          <mesh position={[0.75, 0, 0]} castShadow>
            <boxGeometry args={[1.5, 0.14, 0.22]} />
            <meshStandardMaterial color="#dc2626" roughness={0.55} />
          </mesh>
        </group>
      </group>
    </>
  );
};

export interface PartTransform {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
}

export interface StarliteLauncherProps {
  position: [number, number, number];
  xrayOpacity: number;
  activePartIndex: number;
  blinkOn: boolean;
  s1Thrust: number;
  s2Thrust: number;
  solarDeploy: number;
  fairingSplit: number;
  partOffsets: [PartTransform, PartTransform, PartTransform, PartTransform]; // 0:S1, 1:S2, 2:Fairing, 3:Sat
  frame: number;
}

export const StarliteLauncher3D: React.FC<StarliteLauncherProps> = ({
  position,
  xrayOpacity,
  activePartIndex,
  blinkOn,
  s1Thrust,
  s2Thrust,
  solarDeploy,
  fairingSplit,
  partOffsets,
  frame,
}) => {
  const isXray = xrayOpacity < 0.99;
  const redEmissive = (idx: number) => (activePartIndex === idx && blinkOn ? '#ff2424' : '#000000');
  const redIntensity = (idx: number) => (activePartIndex === idx && blinkOn ? 1.8 : 0);

  const smokePuffs = useMemo(() => {
    const rand = mulberry32(777);
    return Array.from({length: 16}, (_, i) => ({
      id: i,
      dx: (rand() - 0.5) * 1.6,
      dz: (rand() - 0.5) * 1.1,
      speed: 0.7 + rand() * 0.9,
      size: 0.28 + rand() * 0.35,
      phase: rand(),
    }));
  }, []);

  const [p0, p1, p2, p3] = partOffsets;

  return (
    <group position={position}>
      {/* ===== PART 0: Stage 1 Booster + Internal X-Ray Fuel Tanks ===== */}
      <group position={[p0.x, p0.y, p0.z]} rotation={[0, p0.rotY, 0]} scale={p0.scale}>
        <group position={[0, 1.05, 0]}>
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.65, 20]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={isXray ? 1.1 : 0.2} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.72, 20]} />
            <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={isXray ? 1.1 : 0.2} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.18]}>
            <cylinderGeometry args={[0.04, 0.04, 1.35, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>

        {xrayOpacity > 0.02 && (
          <group>
            <mesh position={[0, 1.08, 0]} castShadow={!isXray} receiveShadow>
              <cylinderGeometry args={[0.38, 0.4, 1.85, 24]} />
              <meshStandardMaterial
                color="#f1f5f9"
                emissive={redEmissive(0)}
                emissiveIntensity={redIntensity(0)}
                roughness={0.4}
                transparent={isXray}
                opacity={xrayOpacity}
                depthWrite={!isXray}
              />
            </mesh>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.405, 0.405, 0.25, 24]} />
              <meshStandardMaterial
                color="#ea580c"
                emissive={redEmissive(0)}
                emissiveIntensity={redIntensity(0)}
                transparent={isXray}
                opacity={xrayOpacity}
                depthWrite={!isXray}
              />
            </mesh>
          </group>
        )}

        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, i) => (
          <mesh
            key={i}
            position={[Math.sin(ang) * 0.44, 0.35, Math.cos(ang) * 0.44]}
            rotation={[0, ang, 0]}
            castShadow
          >
            <boxGeometry args={[0.05, 0.55, 0.32]} />
            <meshStandardMaterial
              color="#334155"
              emissive={redEmissive(0)}
              emissiveIntensity={redIntensity(0)}
              roughness={0.6}
            />
          </mesh>
        ))}
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.28, 0.28, 20]} />
          <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.4} />
        </mesh>

        {s1Thrust > 0.05 && (
          <group position={[0, -0.06, 0]}>
            <mesh position={[0, -0.55 * s1Thrust, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.24 * s1Thrust, 1.25 * s1Thrust + Math.sin(frame * 1.7) * 0.14, 16]} />
              <meshBasicMaterial color="#fef08a" toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.92 * s1Thrust, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.38 * s1Thrust, 1.9 * s1Thrust + Math.cos(frame * 1.3) * 0.2, 16]} />
              <meshBasicMaterial color="#f97316" transparent opacity={0.85} toneMapped={false} />
            </mesh>
            {smokePuffs.map((p) => {
              const life = (frame * 0.045 * p.speed + p.phase) % 1;
              const sy = -0.35 - life * 2.5 * s1Thrust;
              const sc = p.size * (0.7 + life * 1.9) * s1Thrust;
              return (
                <mesh key={p.id} position={[p.dx * (0.4 + life), sy, p.dz * (0.4 + life)]}>
                  <sphereGeometry args={[sc, 10, 10]} />
                  <meshStandardMaterial color="#d1d5db" transparent opacity={(1 - life) * 0.72} depthWrite={false} />
                </mesh>
              );
            })}
          </group>
        )}
      </group>

      {/* ===== PART 1: Stage 2 Engine & Interstage ===== */}
      <group position={[p1.x, 2.15 + p1.y, p1.z]} rotation={[0, p1.rotY, 0]} scale={p1.scale}>
        <mesh position={[0, 0.35, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.38, 0.85, 24]} />
          <meshStandardMaterial
            color="#334155"
            emissive={redEmissive(1)}
            emissiveIntensity={redIntensity(1)}
            roughness={0.45}
            metalness={0.3}
          />
        </mesh>
        <mesh position={[0, -0.15, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.22, 0.24, 18]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
        </mesh>
        {s2Thrust > 0.05 && (
          <group position={[0, -0.28, 0]}>
            <mesh position={[0, -0.45 * s2Thrust, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.16 * s2Thrust, 1.0 * s2Thrust + Math.sin(frame * 1.9) * 0.1, 16]} />
              <meshBasicMaterial color="#bae6fd" toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.7 * s2Thrust, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.26 * s2Thrust, 1.45 * s2Thrust, 16]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} toneMapped={false} />
            </mesh>
          </group>
        )}
      </group>

      {/* ===== PART 3: Starlite Satellite ===== */}
      <group position={[p3.x, 3.05 + p3.y, p3.z]} rotation={[0, p3.rotY, 0]} scale={p3.scale}>
        <mesh castShadow>
          <boxGeometry args={[0.32, 0.42, 0.32]} />
          <meshStandardMaterial
            color="#eab308"
            emissive={redEmissive(3)}
            emissiveIntensity={redIntensity(3)}
            metalness={0.75}
            roughness={0.25}
          />
        </mesh>
        <mesh
          position={[-(0.14 + solarDeploy * 0.36), 0, 0]}
          scale={[Math.max(0.01, solarDeploy), 1, 1]}
          castShadow
        >
          <boxGeometry args={[0.42, 0.24, 0.03]} />
          <meshStandardMaterial
            color="#1d4ed8"
            emissive={redEmissive(3)}
            emissiveIntensity={redIntensity(3)}
            metalness={0.4}
            roughness={0.3}
          />
        </mesh>
        <mesh
          position={[0.14 + solarDeploy * 0.36, 0, 0]}
          scale={[Math.max(0.01, solarDeploy), 1, 1]}
          castShadow
        >
          <boxGeometry args={[0.42, 0.24, 0.03]} />
          <meshStandardMaterial
            color="#1d4ed8"
            emissive={redEmissive(3)}
            emissiveIntensity={redIntensity(3)}
            metalness={0.4}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* ===== PART 2: Payload Fairing (Nose Cone halves) ===== */}
      <group position={[p2.x, 3.15 + p2.y, p2.z]} rotation={[0, p2.rotY, 0]} scale={p2.scale}>
        <mesh position={[-fairingSplit, 0.35, 0]} castShadow>
          <coneGeometry args={[0.36, 0.95, 24, 1, false, Math.PI, Math.PI]} />
          <meshStandardMaterial
            color="#f8fafc"
            emissive={redEmissive(2)}
            emissiveIntensity={redIntensity(2)}
            roughness={0.35}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[fairingSplit, 0.35, 0]} castShadow>
          <coneGeometry args={[0.36, 0.95, 24, 1, false, 0, Math.PI]} />
          <meshStandardMaterial
            color="#e2e8f0"
            emissive={redEmissive(2)}
            emissiveIntensity={redIntensity(2)}
            roughness={0.35}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
};
