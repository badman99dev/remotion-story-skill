import React, {useMemo} from 'react';
import * as THREE from 'three';

export const DESK_Y = -1.2;

function makeWoodDeskTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7c5335';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(62, 38, 20, 0.22)' : 'rgba(155, 110, 72, 0.14)';
    ctx.fillRect(0, y, 512, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePhoneScreenTexture(status: 'charging' | 'disconnected'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#0f1b2e');
  grad.addColorStop(1, '#182b47');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('10:42', 256, 220);

  if (status === 'charging') {
    ctx.strokeStyle = '#34e86c';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(256, 540, 130, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#34e86c';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('⚡ 85%', 256, 555);
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('CHARGING', 256, 750);
  } else {
    ctx.strokeStyle = '#ff5252';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.arc(256, 540, 130, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('UNPLUGGED', 256, 552);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('Charge Disconnected', 256, 755);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMotherboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f4c3a';
  ctx.fillRect(0, 0, 512, 1024);

  // Gold copper PCB traces
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  for (let i = 0; i < 24; i++) {
    const y = 40 + i * 40;
    ctx.beginPath();
    ctx.moveTo(30, y);
    ctx.lineTo(180 + (i % 4) * 50, y);
    ctx.lineTo(220 + (i % 4) * 50, y + 20);
    ctx.lineTo(480, y + 20);
    ctx.stroke();
  }

  // Main SoC Processor Chip
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(156, 210, 200, 200);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.strokeRect(156, 210, 200, 200);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SoC CPU', 256, 322);

  // Power IC & Memory modules
  ctx.fillStyle = '#334155';
  ctx.fillRect(90, 520, 140, 110);
  ctx.fillRect(280, 520, 140, 110);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(190, 740, 130, 90);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCurrentLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 110;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 320, 110);

  ctx.fillStyle = 'rgba(12, 24, 20, 0.9)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 304, 94, 22);
  ctx.fill();
  ctx.strokeStyle = '#38f275';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#4bff88';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Current ⚡', 160, 70);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoomSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#6294c9');
  grad.addColorStop(0.65, '#a8d1ec');
  grad.addColorStop(1, '#f3dec0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#fff5cc';
  ctx.beginPath();
  ctx.arc(380, 120, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(160, 180, 42, 0, Math.PI * 2);
  ctx.arc(210, 168, 52, 0, Math.PI * 2);
  ctx.arc(260, 182, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#53677d';
  ctx.fillRect(40, 340, 80, 172);
  ctx.fillRect(140, 290, 95, 222);
  ctx.fillRect(260, 320, 85, 192);
  ctx.fillRect(365, 280, 100, 232);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Full-width Desk + Studio Room Wall + Window (Never Empty!) */
export const DeskAndStudioBg: React.FC = () => {
  const woodTex = useMemo(makeWoodDeskTexture, []);
  const windowTex = useMemo(makeRoomSkyTexture, []);

  return (
    <>
      <mesh position={[0, DESK_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 22]} />
        <meshStandardMaterial map={woodTex} roughness={0.78} />
      </mesh>
      <mesh position={[0, DESK_Y + 4.5, -3.2]} receiveShadow>
        <planeGeometry args={[42, 14]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
      </mesh>
      <mesh position={[0, DESK_Y + 0.25, -3.15]}>
        <boxGeometry args={[42, 0.5, 0.08]} />
        <meshStandardMaterial color="#64748b" roughness={0.85} />
      </mesh>

      <group position={[-5.1, DESK_Y + 3.2, -3.1]}>
        <mesh>
          <planeGeometry args={[4.2, 3.0]} />
          <meshBasicMaterial map={windowTex} toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.54, 0.04]}>
          <boxGeometry args={[4.4, 0.14, 0.1]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
        <mesh position={[0, -1.54, 0.04]}>
          <boxGeometry args={[4.4, 0.14, 0.1]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
        <mesh position={[-2.14, 0, 0.04]}>
          <boxGeometry args={[0.14, 3.1, 0.1]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
        <mesh position={[2.14, 0, 0.04]}>
          <boxGeometry args={[0.14, 3.1, 0.1]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
      </group>

      <group position={[4.5, DESK_Y + 2.7, -2.9]}>
        <mesh castShadow>
          <boxGeometry args={[2.8, 0.12, 0.6]} />
          <meshStandardMaterial color="#6e472b" roughness={0.8} />
        </mesh>
        <mesh position={[-0.6, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.15, 0.42, 16]} />
          <meshStandardMaterial color="#b45309" roughness={0.8} />
        </mesh>
        <mesh position={[-0.6, 0.65, 0]} castShadow>
          <sphereGeometry args={[0.32, 14, 14]} />
          <meshStandardMaterial color="#2f7a44" roughness={0.85} />
        </mesh>
        <mesh position={[0.45, 0.32, 0]} castShadow>
          <boxGeometry args={[0.32, 0.52, 0.4]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.75} />
        </mesh>
        <mesh position={[0.8, 0.28, 0]} castShadow>
          <boxGeometry args={[0.28, 0.44, 0.4]} />
          <meshStandardMaterial color="#7c2d12" roughness={0.75} />
        </mesh>
      </group>
    </>
  );
};

/** 3D Electric Wall Board + Switch + Plugged-in Charger Adapter */
export const ElectricBoard3D: React.FC<{position: [number, number, number]; powerOn: boolean}> = ({
  position,
  powerOn,
}) => {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.45, 1.05, 0.14]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
      </mesh>
      <mesh position={[-0.38, 0.05, 0.09]} rotation={[powerOn ? -0.15 : 0.15, 0, 0]} castShadow>
        <boxGeometry args={[0.22, 0.34, 0.08]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
      </mesh>
      <mesh position={[-0.38, 0.34, 0.09]}>
        <sphereGeometry args={[0.04, 12, 12]} />
        <meshStandardMaterial
          color={powerOn ? '#22c55e' : '#ef4444'}
          emissive={powerOn ? '#16a34a' : '#7f1d1d'}
          emissiveIntensity={1.5}
        />
      </mesh>
      <mesh position={[0.25, 0, 0.08]}>
        <cylinderGeometry args={[0.28, 0.28, 0.04, 24]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
      </mesh>
      <group position={[0.25, 0, 0.26]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.54, 0.34]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.15, 0.175]}>
          <boxGeometry args={[0.22, 0.04, 0.02]} />
          <meshStandardMaterial
            color={powerOn ? '#38f275' : '#475569'}
            emissive={powerOn ? '#22c55e' : '#000000'}
            emissiveIntensity={1.4}
          />
        </mesh>
      </group>
    </group>
  );
};


function makePartLabelTexture(text: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 360, 96);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 344, 80, 18);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 180, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const PartCallout3D: React.FC<{
  text: string;
  fullLength: number;
  visible: boolean;
  color: string;
  position: [number, number, number];
  arrowDir: 'down' | 'up';
}> = ({text, visible, color, position, arrowDir}) => {
  const tex = useMemo(() => makePartLabelTexture(text, color), [text, color]);
  if (!visible || text.length === 0) return null;
  const dy = arrowDir === 'down' ? -0.32 : 0.32;
  const coneRot: [number, number, number] = arrowDir === 'down' ? [Math.PI, 0, 0] : [0, 0, 0];

  return (
    <group position={position} rotation={[0, 0.72, 0]}>
      <mesh>
        <planeGeometry args={[1.18, 0.32]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, dy * 0.65, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.24, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0, dy * 1.15, 0]} rotation={coneRot}>
        <coneGeometry args={[0.065, 0.14, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
};

/**
 * 4-Layer Explodable 3D Smartphone:
 * 1. Back Cover (dhakkan) with camera bump
 * 2. Inner Battery (with glowing green fill bar)
 * 3. Motherboard (PCB with SoC chip & gold traces)
 * 4. Front Screen + Bezel
 */
export const PhoneExplodable3D: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
  shellOpacity: number;
  explode: number;
  batteryFill: number;
  isCharging: boolean;
  frame: number;
}> = ({position, rotation, shellOpacity, explode, batteryFill, isCharging, frame}) => {
  const chargingTex = useMemo(() => makePhoneScreenTexture('charging'), []);
  const disconnectedTex = useMemo(() => makePhoneScreenTexture('disconnected'), []);
  const pcbTex = useMemo(makeMotherboardTexture, []);
  const screenTex = isCharging ? chargingTex : disconnectedTex;
  const isTransparent = shellOpacity < 0.99;

  // Exploded Z offsets along phone's local Z (front = +Z, back = -Z)
  const backZ = 0.02 - explode * 1.10;
  const batteryZ = 0.06 - explode * 0.35;
  const pcbZ = 0.08 + explode * 0.38;
  const screenZ = 0.11 + explode * 1.15;

  return (
    <group position={position} rotation={rotation}>
      {/* Layer 1: Back Cover (Dhakkan) + Camera Module */}
      {shellOpacity > 0.02 && (
        <group position={[0, 0, backZ]}>
          <mesh castShadow={!isTransparent} receiveShadow>
            <boxGeometry args={[1.08, 2.15, 0.045]} />
            <meshStandardMaterial
              color="#1e293b"
              roughness={0.35}
              metalness={0.55}
              transparent={isTransparent}
              opacity={shellOpacity}
              depthWrite={!isTransparent}
            />
          </mesh>
          {/* Rear Camera Bump */}
          <mesh position={[-0.26, 0.72, -0.035]}>
            <boxGeometry args={[0.38, 0.42, 0.04]} />
            <meshStandardMaterial
              color="#0f172a"
              roughness={0.3}
              transparent={isTransparent}
              opacity={shellOpacity}
            />
          </mesh>
        </group>
      )}

      {/* Layer 2: Inner 3D Battery */}
      <group position={[-0.1, -0.08, batteryZ]}>
        <mesh castShadow>
          <boxGeometry args={[0.68, 1.25, 0.075]} />
          <meshStandardMaterial color="#1f2937" roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.66, 0]}>
          <boxGeometry args={[0.2, 0.05, 0.06]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.56 + (1.12 * batteryFill) / 2, 0.045]}>
          <boxGeometry args={[0.54, 1.12 * batteryFill, 0.02]} />
          <meshStandardMaterial
            color="#34e86c"
            emissive="#18b849"
            emissiveIntensity={isCharging ? 1.35 : 0.45}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Layer 3: Motherboard (PCB + SoC Chip) */}
      {(shellOpacity > 0.02 || explode > 0.02) && (
        <group position={[0.04, 0.04, pcbZ]}>
          <mesh castShadow>
            <boxGeometry args={[0.92, 1.88, 0.035]} />
            <meshStandardMaterial map={pcbTex} roughness={0.45} metalness={0.25} />
          </mesh>
          {/* Raised 3D SoC Chip on PCB */}
          <mesh position={[0, 0.35, 0.03]}>
            <boxGeometry args={[0.32, 0.32, 0.03]} />
            <meshStandardMaterial color="#111827" roughness={0.3} metalness={0.7} />
          </mesh>
        </group>
      )}

      {/* Layer 4: Front Screen & Bezel */}
      {shellOpacity > 0.02 && (
        <group position={[0, 0, screenZ]}>
          <mesh castShadow={!isTransparent} receiveShadow>
            <boxGeometry args={[1.08, 2.15, 0.045]} />
            <meshStandardMaterial
              color="#0f172a"
              roughness={0.25}
              metalness={0.45}
              transparent={isTransparent}
              opacity={shellOpacity}
              depthWrite={!isTransparent}
            />
          </mesh>
          <mesh position={[0, 0, 0.026]}>
            <planeGeometry args={[0.96, 1.98]} />
            <meshBasicMaterial
              map={screenTex}
              transparent={isTransparent}
              opacity={shellOpacity}
              depthWrite={!isTransparent}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {/* Sequential Typing Callouts during Exploded Dismantle (frames 148..214) */}
      {explode > 0.85 && (() => {
        const typeStr = (label: string, start: number) => {
          if (frame < start) return '';
          const n = Math.min(label.length, Math.max(1, Math.floor(((frame - start) / 13) * label.length)));
          const cursor = frame < start + 13 ? '|' : '';
          return label.slice(0, n) + cursor;
        };
        return (
          <group>
            <PartCallout3D
              text={typeStr('Display Screen', 150)}
              fullLength={14}
              visible={frame >= 150}
              color="#38bdf8"
              position={[0, 1.48, screenZ]}
              arrowDir="down"
            />
            <PartCallout3D
              text={typeStr('Motherboard', 165)}
              fullLength={11}
              visible={frame >= 165}
              color="#34d399"
              position={[0.04, 1.72, pcbZ]}
              arrowDir="down"
            />
            <PartCallout3D
              text={typeStr('Li-ion Battery', 180)}
              fullLength={14}
              visible={frame >= 180}
              color="#4ade80"
              position={[-0.1, 1.24, batteryZ]}
              arrowDir="down"
            />
            <PartCallout3D
              text={typeStr('Back Cover', 195)}
              fullLength={10}
              visible={frame >= 195}
              color="#f59e0b"
              position={[0, 1.56, backZ]}
              arrowDir="down"
            />
          </group>
        );
      })()}
    </group>
  );
};

/** 3D Data Cable + Glowing Green Current Pulses + "Current" Arrow Callout */
export const DataCableWithCurrent3D: React.FC<{
  cableCurve: THREE.CatmullRomCurve3;
  showCurrent: boolean;
  pulsePhase: number;
}> = ({cableCurve, showCurrent, pulsePhase}) => {
  const cableGeo = useMemo(() => new THREE.TubeGeometry(cableCurve, 48, 0.036, 10, false), [cableCurve]);
  const labelTex = useMemo(makeCurrentLabelTexture, []);

  const endPt = cableCurve.getPoint(1);
  const pulseOffsets = [0, 0.2, 0.4, 0.6, 0.8];
  const arrowAnchor = cableCurve.getPoint(0.55);

  return (
    <group>
      <mesh geometry={cableGeo} castShadow>
        <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
      </mesh>
      <mesh position={[endPt.x, endPt.y, endPt.z]} castShadow>
        <boxGeometry args={[0.14, 0.09, 0.22]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.5} />
      </mesh>

      {showCurrent &&
        pulseOffsets.map((base, idx) => {
          const u = (base + pulsePhase) % 1;
          const pt = cableCurve.getPoint(u);
          return (
            <mesh key={idx} position={[pt.x, pt.y, pt.z]}>
              <sphereGeometry args={[0.075, 14, 14]} />
              <meshStandardMaterial
                color="#4bff88"
                emissive="#22c55e"
                emissiveIntensity={2.2}
                toneMapped={false}
              />
            </mesh>
          );
        })}

      {showCurrent && (
        <group position={[arrowAnchor.x, arrowAnchor.y + 0.65, arrowAnchor.z]}>
          <mesh position={[0, 0.38, 0]}>
            <planeGeometry args={[1.15, 0.4]} />
            <meshBasicMaterial map={labelTex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.34, 10]} />
            <meshStandardMaterial color="#4bff88" emissive="#22c55e" emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0, -0.16, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.09, 0.18, 12]} />
            <meshStandardMaterial color="#4bff88" emissive="#22c55e" emissiveIntensity={1.6} />
          </mesh>
        </group>
      )}

    </group>
  );
};
