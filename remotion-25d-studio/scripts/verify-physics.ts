/* Verification harness for the physics upgrade (run via esbuild → node). */
import {
  bakePendulum,
  clampDeg,
  fk2BoneMatter,
  fk2BoneRig,
  resetPhysicsWarningLog,
  samplePendulum,
  solveBoneChain,
  solveTwoBoneIK,
  solveTwoBoneIKRig,
} from '../assets/engine/physics';

let failures = 0;
const ok = (label: string, pass: boolean, detail = '') => {
  if (!pass) failures++;
  console.log(`${pass ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`);
};

console.log('\n=== 1. Parent-controlled child locks ===');
resetPhysicsWarningLog();

const shoulderChain = solveBoneChain([
  {name: 'shoulder', angleDeg: 20, childLock: {minDeg: 0, maxDeg: 145, mode: 'free'}},
  {name: 'elbow', parent: 'shoulder', angleDeg: 160},
]);
const elbow = shoulderChain.world.elbow;
ok(
  'free clamp: shoulder locks elbow to [0°,145°]',
  elbow.clamped && Math.abs(elbow.localDeg - 145) < 1e-9,
  `requested 160° → ${elbow.localDeg}°`,
);

const gripChain = solveBoneChain([
  {name: 'shoulder', angleDeg: 10, childLock: {minDeg: 0, maxDeg: 145, mode: 'rigidLock'}},
  {name: 'elbow', parent: 'shoulder', angleDeg: 24},
]);
ok(
  'rigidLock: weapon hand forced to 0° local',
  Math.abs(gripChain.world.elbow.localDeg) < 1e-9,
  `requested 24° → ${gripChain.world.elbow.localDeg}°`,
);

const planted = solveBoneChain([
  {
    name: 'hip',
    angleDeg: 25,
    childLock: {minDeg: -140, maxDeg: 0, mode: 'free'},
  },
  {
    name: 'knee',
    parent: 'hip',
    angleDeg: -50,
    childLock: {minDeg: -45, maxDeg: 45, mode: 'worldStabilize', worldTargetDeg: 0},
  },
  {name: 'ankle', parent: 'knee', angleDeg: 0},
]);
ok(
  'worldStabilize: flat foot counter-rotates the parent (world = 0°)',
  Math.abs(planted.world.ankle.worldDeg) < 1e-9 && !planted.world.ankle.clamped,
  `hip 25° + knee -50° → ankle local ${planted.world.ankle.localDeg}°, world ${planted.world.ankle.worldDeg}°`,
);

const overStab = solveBoneChain([
  {name: 'hip', angleDeg: 120, childLock: {minDeg: -140, maxDeg: 0, mode: 'free'}},
  {
    name: 'knee',
    parent: 'hip',
    angleDeg: -60,
    childLock: {minDeg: -30, maxDeg: 30, mode: 'worldStabilize', worldTargetDeg: 0},
  },
  {name: 'ankle', parent: 'knee', angleDeg: 0},
]);
ok(
  'worldStabilize clamps at the local limit and warns',
  overStab.world.ankle.clamped && Math.abs(overStab.world.ankle.localDeg + 30) < 1e-9,
  `wanted -60° → clamped ${overStab.world.ankle.localDeg}°`,
);

console.log('\n=== 2. Two-bone IK reach / stretch guard ===');
const len1 = 0.55;
const len2 = 0.5;

const straight = solveTwoBoneIK({x: 0, y: 0}, {x: 1.42, y: 0}, len1, len2, 1, {label: 'armR'});
const straightFk = fk2BoneMatter({x: 0, y: 0}, straight.rootAngle, straight.jointAngle, len1, len2);
ok(
  'allowStretch:false → limb straight-locks, pin stays attached',
  straight.clamped &&
    Math.abs(straight.stretch - 1) < 1e-9 &&
    Math.abs(Math.hypot(straightFk.tip.x, straightFk.tip.y) - (len1 + len2)) < 1e-9,
  `target 1.42u, reach ${(len1 + len2).toFixed(2)}u, tip ${Math.hypot(straightFk.tip.x, straightFk.tip.y).toFixed(2)}u`,
);

const stretched = solveTwoBoneIK({x: 0, y: 0}, {x: 1.42, y: 0}, len1, len2, 1, {
  allowStretch: true,
  maxStretch: 1.15,
  label: 'armR',
});
ok(
  'allowStretch:true → capped at 1.15× with a warning',
  Math.abs(stretched.stretch - 1.15) < 1e-9 && stretched.clamped,
  `stretch ${stretched.stretch.toFixed(2)}×, solved d ${stretched.distance.toFixed(3)}u`,
);

const rigReach = solveTwoBoneIKRig({x: 0.45, y: 1.05}, len1, len2, {
  allowStretch: false,
  label: 'armR',
});
const rigReachFk = fk2BoneRig({x: 0, y: 0}, rigReach.shoulderAngle, rigReach.elbowAngle, len1, len2);
ok(
  'rig IK reach guard: out-of-reach target straight-locks',
  rigReach.clamped && Math.abs(rigReach.stretch - 1) < 1e-9,
  `hand at ${Math.hypot(rigReachFk.tip.x, rigReachFk.tip.y).toFixed(3)}u of 1.05u`,
);

const rigStretch = solveTwoBoneIKRig({x: 0.45, y: 1.05}, len1, len2, {
  allowStretch: true,
  maxStretch: 1.15,
  label: 'armR',
});
const rigStretchFk = fk2BoneRig(
  {x: 0, y: 0},
  rigStretch.shoulderAngle,
  rigStretch.elbowAngle,
  len1 * rigStretch.stretch,
  len2 * rigStretch.stretch,
);
ok(
  'rig IK stretch lands the hand exactly on the out-of-reach target',
  Math.hypot(rigStretchFk.tip.x - 0.45, rigStretchFk.tip.y - 1.05) < 1e-9,
  `stretch ${rigStretch.stretch.toFixed(3)}×, elbow ${((rigStretch.elbowAngle * 180) / Math.PI).toFixed(1)}°`,
);

const reachable = solveTwoBoneIKRig({x: 0.45, y: 0.9}, len1, len2);
const reachableFk = fk2BoneRig({x: 0, y: 0}, reachable.shoulderAngle, reachable.elbowAngle, len1, len2);
ok(
  'rig IK forward-kinematics closes on a reachable target',
  Math.hypot(reachableFk.tip.x - 0.45, reachableFk.tip.y - 0.9) < 1e-9 &&
    Math.abs(reachable.stretch - 1) < 1e-9,
  `tip (${reachableFk.tip.x.toFixed(3)}, ${reachableFk.tip.y.toFixed(3)}), elbow ${((reachable.elbowAngle * 180) / Math.PI).toFixed(1)}°`,
);

console.log('\n=== 3. Baked pendulum (deterministic) ===');
const bakeA = bakePendulum({frames: 150, fps: 30, links: 4});
const bakeB = bakePendulum({frames: 150, fps: 30, links: 4});
const same = bakeA.traj.every((row, f) => row.every((v, i) => v === bakeB.traj[f][i]));
ok('two bakes are bit-identical', same, `${bakeA.traj.length} frames × ${bakeA.links} links`);

const tail = bakeA.traj.slice(100);
const maxTailX = Math.max(...tail.map((row) => Math.abs(row[0])));
ok(
  'frictionAir 0.0005 keeps the chain swinging at the last frame',
  maxTailX > 0.15,
  `max |link-1 x| over frames 100–149 = ${maxTailX.toFixed(3)}`,
);

const clamped = clampDeg(200, -140, 0);
ok('clampDeg(200, -140, 0) = 0', clamped === 0);

console.log(`\n${failures === 0 ? '🎯 ALL PHYSICS CHECKS PASSED' : `💥 ${failures} CHECK(S) FAILED`}\n`);
process.exit(failures === 0 ? 0 : 1);