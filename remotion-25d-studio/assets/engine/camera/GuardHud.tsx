import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {CameraRigProps, resolveCamera} from './CameraRig';
import {colliderRegistry} from './colliders';
import {formatGuardWarning, guardCamera} from './collision';

/**
 * GuardHud — HTML overlay that prints [CameraGuard] events in the render.
 *
 * It recomputes the SAME camera transform with the pure `resolveCamera()` and
 * re-runs the guard, so it does not depend on react-three-fiber's async mount
 * order. Place it AFTER <ThreeCanvas>, and put your <Collider> elements OUTSIDE
 * the canvas (they are invisible) so the registry is filled.
 */

export interface GuardHudProps {
  /** Must match the <CameraRig> props of the scene. */
  camera?: CameraRigProps;
  color?: string;
  max?: number;
}

export const GuardHud: React.FC<GuardHudProps> = ({camera, color = '#ff5a5a', max = 6}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  const messages = React.useMemo(() => {
    if (!camera) return [] as string[];
    const {position, lookPoint} = resolveCamera(frame, durationInFrames, camera);
    const boxes = camera.colliders ?? colliderRegistry.list();
    const {hits} = guardCamera(position, lookPoint, boxes, camera.clearance ?? 0.8);
    const seen = new Set<string>();
    const out: string[] = [];
    for (const h of hits) {
      const sig = `${h.kind}:${h.name}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      out.push(formatGuardWarning(frame, h));
    }
    return out;
  }, [frame, durationInFrames, camera]);

  if (messages.length === 0) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: 24,
        top: 24,
        zIndex: 10,
        maxWidth: '92%',
        padding: '12px 16px',
        borderRadius: 8,
        background: 'rgba(0,0,0,0.62)',
        color,
        fontFamily: 'monospace',
        fontSize: 26,
        lineHeight: 1.35,
        whiteSpace: 'pre-wrap',
      }}
    >
      {messages.slice(-max).join('\n')}
    </div>
  );
};

export default GuardHud;
