import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, MeshStandardMaterial, PointLight } from 'three';
import { clamp } from '../../game/encounterGeometry';
import { Band, Oval, Tube } from './art';
import type { CombatRef } from './sceneTypes';

export const Chandelier = memo(function Chandelier({ combat }: { combat: CombatRef }) {
  const root = useRef<Group>(null);
  const chain = useRef<Group>(null);
  const metal = useRef<MeshStandardMaterial>(null);
  useFrame(() => {
    const s = combat.current;
    const falling = s.phase === 'falling' || s.phase === 'complete';
    const progress = falling ? clamp((s.time - s.phaseAt - 0.18) / 1.17) : 0;
    if (root.current) {
      root.current.position.y = 5.9 - progress * progress * 5.3;
      root.current.rotation.set(progress * 0.22, Math.sin(s.time * 0.5) * 0.08, Math.sin(s.time) * 0.018 + progress * 0.18);
    }
    if (chain.current) chain.current.visible = !falling;
    if (metal.current) {
      const coated = s.coatedTargetId === 'chain';
      metal.current.color.set(coated ? '#a8ed68' : '#b69b6c');
      metal.current.emissive.set(coated ? '#67d83d' : '#000000');
      metal.current.emissiveIntensity = coated ? 0.9 : 0;
    }
  });
  return <group position={[0, 0, -3.6]}>
    <group ref={chain}>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0, 6.25 + i * 0.22, 0]} rotation={[0, i % 2 * Math.PI / 2, 0]} scale={[0.7, 1, 1]} castShadow>
        <torusGeometry args={[0.15, 0.035, 8, 16]} />
        {i === 2 ? <meshStandardMaterial ref={metal} color="#b69b6c" metalness={0.65} roughness={0.3} /> : <meshStandardMaterial color="#a68856" metalness={0.6} roughness={0.36} />}
      </mesh>)}
    </group>
    <group ref={root} position={[0, 5.9, 0]}>
      <Band at={[0, 0, 0]} radius={1.9} width={0.085} />
      <Band at={[0, -0.16, 0]} radius={1.86} width={0.045} />
      <Oval at={[0, 0.1, 0]} size={[0.22, 0.46, 0.22]} color="#bd945a" metal={0.65} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = i / 8 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
        return <group key={i}>
          <Tube points={[[0, 0.15, 0], [x * 0.8, -0.2, z * 0.8], [x * 1.45, -0.05, z * 1.45], [x * 1.9, 0.05, z * 1.9]]} radius={0.055} color="#b58b4c" metal={0.6} />
          <group position={[x * 1.9, 0.09, z * 1.9]}>
            <mesh castShadow><cylinderGeometry args={[0.18, 0.1, 0.12, 12]} /><meshStandardMaterial color="#c5a16b" metalness={0.6} /></mesh>
            <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.07, 0.09, 0.35, 12]} /><meshStandardMaterial color="#e9cba1" /></mesh>
            <Oval at={[0, 0.43, 0]} size={[0.055, 0.14, 0.055]} color="#ffce83" glow={3} />
            <mesh position={[0, -0.35, 0]} scale={[0.1, 0.28, 0.1]}><octahedronGeometry /><meshStandardMaterial color="#d3bba4" metalness={0.4} roughness={0.1} /></mesh>
          </group>
        </group>;
      })}
    </group>
  </group>;
});

export const BasementExit = memo(function BasementExit({ combat }: { combat: CombatRef }) {
  const left = useRef<Group>(null), right = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const portal = useRef<MeshStandardMaterial>(null);
  useFrame(() => {
    const s = combat.current;
    const open = s.phase === 'falling' || s.phase === 'complete' ? clamp((s.time - s.phaseAt - 1.7) / 1.1) : 0;
    if (left.current) left.current.rotation.y = -open * 1.3;
    if (right.current) right.current.rotation.y = open * 1.3;
    if (light.current) light.current.intensity = open * 180;
    if (portal.current) portal.current.emissiveIntensity = open * 2;
  });
  return <group position={[0, 0, -10.6]}>
    <mesh position={[0, 2, -0.02]}><planeGeometry args={[3.4, 4]} /><meshStandardMaterial ref={portal} color="#dbc6a4" emissive="#ffdfaa" emissiveIntensity={0} /></mesh>
    {[-1, 1].map(side => <group key={side}>
      <mesh position={[side * 1.87, 1.75, 0.1]} castShadow><boxGeometry args={[0.35, 3.5, 0.5]} /><meshStandardMaterial color="#b29b80" /></mesh>
      <group ref={side < 0 ? left : right} position={[side * 1.7, 0, 0.25]}>
        <mesh position={[-side * 0.85, 1.7, 0]} castShadow><boxGeometry args={[1.7, 3.4, 0.2]} /><meshStandardMaterial color="#624b39" roughness={0.9} /></mesh>
        {[0.4, 2.8].map(y => <mesh key={y} position={[-side * 0.85, y, 0.13]}><boxGeometry args={[1.62, 0.13, 0.08]} /><meshStandardMaterial color="#a27e48" metalness={0.5} /></mesh>)}
        <Band at={[-side * 1.43, 1.6, 0.18]} radius={0.1} width={0.025} rotation={[0, 0, 0]} />
      </group>
    </group>)}
    <mesh position={[0, 3.5, 0.1]}><torusGeometry args={[1.86, 0.19, 8, 32, Math.PI]} /><meshStandardMaterial color="#b29b80" /></mesh>
    <pointLight ref={light} position={[0, 2, 1.2]} color="#ffdc9e" intensity={0} distance={17} decay={2} />
  </group>;
});
