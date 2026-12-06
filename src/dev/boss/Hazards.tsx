import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three';
import { clamp, hazardProgress, scissorAngle, SCISSOR_HALF_SPAN, WAVE_HALF_SPAN } from '../../game/encounterGeometry';
import type { CombatRef } from './sceneTypes';
import { Book } from './art';

function HazardSlot({ combat, index }: { combat: CombatRef; index: number }) {
  const root = useRef<Group>(null);
  const circle = useRef<Group>(null);
  const wave = useRef<Group>(null);
  const scissors = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const book = useRef<Group>(null);
  const countdown = useRef<Mesh>(null);
  const red = useMemo(() => new MeshBasicMaterial({ color: '#ff5339', transparent: true, opacity: 0.22, depthWrite: false, side: DoubleSide, toneMapped: false }), []);
  useEffect(() => () => red.dispose(), [red]);
  useFrame(() => {
    const s = combat.current, h = s.hazards[index];
    if (!root.current) return;
    root.current.visible = Boolean(h && s.time >= h.start);
    if (!h) return;
    const progress = hazardProgress(h, s.time);
    const warning = progress < 0;
    red.opacity = warning ? 0.18 + Math.sin(s.time * 14) * 0.06 : 0.36;
    if (circle.current) { circle.current.visible = h.kind === 'book'; circle.current.position.set(h.at.x, 0.04, h.at.z); }
    if (countdown.current) countdown.current.scale.setScalar(clamp((s.time - h.start) / h.warning));
    if (wave.current) { wave.current.visible = h.kind === 'wave'; wave.current.position.z = h.at.z; }
    if (scissors.current) {
      scissors.current.visible = h.kind === 'scissors';
      scissors.current.position.set(h.at.x, 0.05, h.at.z);
      if (left.current) left.current.rotation.y = scissorAngle(h, s.time);
      if (right.current) right.current.rotation.y = -scissorAngle(h, s.time);
    }
    if (book.current) {
      book.current.visible = h.kind === 'book' && warning;
      const flight = clamp((s.time - h.start - 0.3) / (h.warning - 0.3));
      book.current.position.set(h.from.x + (h.at.x - h.from.x) * flight, 4.8 * (1 - flight) + Math.sin(flight * Math.PI) * 2.3 + 0.22, h.from.z + (h.at.z - h.from.z) * flight);
      book.current.rotation.set(flight * 9, flight * 6 + h.id, flight * 5);
      book.current.scale.setScalar(1.5);
    }
  });
  return <group ref={root} visible={false}>
    <group ref={circle}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={red}><circleGeometry args={[1.35, 48]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}><ringGeometry args={[1.28, 1.35, 48]} /><meshBasicMaterial color="#ff694a" toneMapped={false} /></mesh>
      <mesh ref={countdown} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}><ringGeometry args={[1.18, 1.25, 40]} /><meshBasicMaterial color="#ffc079" toneMapped={false} /></mesh>
      {[-1, 1].map(side => <mesh key={side} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, side * Math.PI / 4]}><planeGeometry args={[0.55, 0.055]} /><meshBasicMaterial color="#ffd4a6" /></mesh>)}
    </group>
    <group ref={wave} position={[0, 0.035, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={red}><planeGeometry args={[WAVE_HALF_SPAN * 2, 1.7]} /></mesh>
      {[-0.85, 0.85].map(z => <mesh key={z} position={[0, 0.01, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[WAVE_HALF_SPAN * 2, 0.035]} /><meshBasicMaterial color="#ff8055" toneMapped={false} /></mesh>)}
      {Array.from({ length: Math.floor(WAVE_HALF_SPAN * 2 / 1.1) }, (_, i) => <mesh key={i} position={[-WAVE_HALF_SPAN + 0.55 + i * 1.1, 0.012, 0]} rotation={[-Math.PI / 2, 0, -0.6]}><planeGeometry args={[0.12, 1.45]} /><meshBasicMaterial color="#ff8c5d" transparent opacity={0.5} /></mesh>)}
    </group>
    <group ref={scissors}>
      {[left, right].map((blade, i) => <group ref={blade} key={i}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={red}><planeGeometry args={[SCISSOR_HALF_SPAN * 2, 1.3]} /></mesh>
        {[-0.65, 0.65].map(z => <mesh key={z} position={[0, 0.015, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[SCISSOR_HALF_SPAN * 2, 0.045]} /><meshBasicMaterial color="#ff925f" toneMapped={false} /></mesh>)}
      </group>)}
    </group>
    <group ref={book}><Book /></group>
  </group>;
}

export const Hazards = memo(function Hazards({ combat }: { combat: CombatRef }) {
  return <>{[0, 1, 2].map(index => <HazardSlot key={index} combat={combat} index={index} />)}</>;
});
