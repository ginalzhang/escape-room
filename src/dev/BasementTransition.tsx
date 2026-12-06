import { useCallback, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PCFShadowMap } from 'three';
import { towerCellarEntrance } from '../data/rapunzelRoom';
import { TowerArchitecture } from './TowerArchitecture';
import { RoomShell, TowerProps } from './TowerScene';
import { ROOM_SCALE } from './movement';
import { cellarRevealPose, REVEAL_SECONDS, type EntranceMotion } from './cellarReveal';

function RevealCamera({ motion, onBeat, onComplete, fade }: {
  motion: EntranceMotion; onBeat: (beat: number) => void; onComplete: () => void; fade: RefObject<HTMLDivElement | null>;
}) {
  const previousBeat = useRef(0);
  const completed = useRef(false);
  useFrame(({ camera }, delta) => {
    if (completed.current) return;
    // Count visible animation time, so shader warm-up cannot skip the rug reveal.
    motion.current.elapsed += Math.min(delta, 0.05);
    const elapsed = motion.current.elapsed;
    const pose = cellarRevealPose(elapsed);
    const approach = Math.min(1, elapsed / 3.4);
    const lookDown = Math.min(1, Math.max(0, (elapsed - 0.65) / 1.6));
    camera.position.set(-pose.fall * 0.1, 1.65 - pose.fall * pose.fall * 3,
      (2.05 + approach * 0.7 + pose.fall * 0.9) * ROOM_SCALE);
    camera.lookAt(0, 1.05 * (1 - lookDown) - pose.fall * 2.5,
      (4.9 * (1 - lookDown) + towerCellarEntrance.z * lookDown) * ROOM_SCALE);
    if (fade.current) fade.current.style.opacity = String(Math.max(0, (pose.fall - 0.45) / 0.55));
    if (pose.beat !== previousBeat.current) { previousBeat.current = pose.beat; onBeat(pose.beat); }
    if (elapsed >= REVEAL_SECONDS) { completed.current = true; onComplete(); }
  });
  return null;
}

export function BasementTransition({ lines, skipLabel, onComplete }: {
  lines: [string, string, string]; skipLabel: string; onComplete: () => void;
}) {
  const [beat, setBeat] = useState(0);
  const motion = useRef({ elapsed: 0 });
  const fade = useRef<HTMLDivElement>(null);
  const changeBeat = useCallback((next: number) => setBeat(next), []);
  return <div className={`basement-reveal basement-reveal--${beat}`} data-reveal-beat={beat}>
    <Canvas shadows={{ type: PCFShadowMap }} dpr={[1, 1.5]} camera={{ position: [0, 1.65, 2.05 * ROOM_SCALE], fov: 75, near: 0.04 }}>
      <group scale={[ROOM_SCALE, 1, ROOM_SCALE]}>
        <RoomShell />
        <TowerArchitecture entranceMotion={motion} />
        <TowerProps entranceMotion={motion} />
      </group>
      <RevealCamera motion={motion} onBeat={changeBeat} onComplete={onComplete} fade={fade} />
    </Canvas>
    <div className="basement-reveal__vignette" aria-hidden="true" />
    <div className="basement-reveal__fade" ref={fade} aria-hidden="true" />
    <p className="basement-reveal__line" role="status" key={beat}>{lines[beat]}</p>
    <button className="basement-reveal__skip" onClick={onComplete}>{skipLabel}</button>
  </div>;
}
