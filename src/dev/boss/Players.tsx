import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group } from 'three';
import { Band, Oval, Tube } from './art';
import type { CombatRef } from './sceneTypes';
import type { PlayerId } from '../../game/encounterTypes';

function Tool({ sprayer }: { sprayer: boolean }) {
  const glow = sprayer ? '#8ee677' : '#ffbf4f';
  return <group position={[0.39, 1.1, 0.15]} rotation={[0.04, 0, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.105, 0.14, 0.62, 12]} /><meshStandardMaterial color="#b0905e" metalness={0.65} roughness={0.3} /></mesh>
    <mesh position={[0, -0.14, -0.13]} rotation={[-0.2, 0, 0]}><boxGeometry args={[0.13, 0.25, 0.15]} /><meshStandardMaterial color="#4d352c" /></mesh>
    <Band at={[0, 0, 0.18]} radius={0.115} rotation={[0, 0, 0]} color="#483a37" width={0.03} />
    <Oval at={[0, 0, 0.33]} size={[0.085, 0.085, 0.05]} color={glow} glow={2} />
    {!sprayer && [-1, 1].map(side => <mesh key={side} position={[side * 0.11, 0, 0.32]} rotation={[0, side * -0.15, 0]}><boxGeometry args={[0.035, 0.045, 0.28]} /><meshStandardMaterial color="#d8b97a" metalness={0.7} /></mesh>)}
  </group>;
}

const Player = memo(function Player({ combat, id }: { combat: CombatRef; id: PlayerId }) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  const braid = useRef<Group>(null);
  const sprayer = id === 0;
  const cloth = sprayer ? '#367366' : '#bd803f';
  const lightCloth = sprayer ? '#72b19a' : '#e1ac61';
  const skin = sprayer ? '#dfac89' : '#bb8467';
  const hair = sprayer ? '#9a5f35' : '#423132';
  useFrame((_, delta) => {
    const s = combat.current, player = s.players[id];
    if (!root.current) return;
    root.current.position.x += (player.x - root.current.position.x) * Math.min(1, delta * 22);
    root.current.position.z += (player.z - root.current.position.z) * Math.min(1, delta * 22);
    root.current.rotation.y = player.yaw;
    const step = Math.sin(s.time * 16) * player.moving;
    const hurt = Math.max(0, 1 - (s.time - player.lastHitAt) / 0.5);
    root.current.position.y = hurt * Math.sin((s.time - player.lastHitAt) * 8) * 0.18;
    if (body.current) {
      body.current.position.y = Math.abs(step) * 0.055;
      body.current.rotation.z = step * 0.04 + Math.sin(s.time * 35) * hurt * 0.13;
      body.current.rotation.x = player.moving * 0.12 - Math.max(0, 1 - (s.time - player.lastShotAt) * 9) * 0.06;
    }
    if (leftLeg.current) leftLeg.current.rotation.x = step * 0.58;
    if (rightLeg.current) rightLeg.current.rotation.x = -step * 0.58;
    if (braid.current) braid.current.rotation.x = Math.sin(s.time * 9) * player.moving * 0.15;
  });
  return <group ref={root} position={[sprayer ? -3.1 : 3.1, 0, 5.2]} rotation={[0, Math.PI, 0]}>
    {[-1, 1].map(side => <group ref={side < 0 ? leftLeg : rightLeg} key={side} position={[side * 0.15, 0.74, 0]}>
      <Oval at={[0, -0.19, 0]} size={[0.13, 0.25, 0.14]} color="#4b4447" />
      <Oval at={[0, -0.43, -0.015]} size={[0.115, 0.23, 0.13]} color="#4a302a" />
      <Band at={[0, -0.3, 0]} radius={0.12} width={0.025} color="#ae8555" />
      <Oval at={[0, -0.63, 0.1]} size={[0.14, 0.11, 0.24]} color="#3f2c29" />
    </group>)}
    <group ref={body}>
      <mesh position={[0, 0.96, 0]} castShadow><cylinderGeometry args={[0.23, 0.34, 0.67, 20]} /><meshStandardMaterial color={cloth} roughness={0.95} /></mesh>
      <Oval at={[0, 1.17, 0]} size={[0.29, 0.22, 0.22]} color={cloth} />
      <mesh position={[0, 0.83, 0]} scale={[1, 1, 0.75]}><cylinderGeometry args={[0.3, 0.31, 0.08, 20]} /><meshStandardMaterial color="#51352d" /></mesh>
      <mesh position={[0, 0.83, 0.24]}><boxGeometry args={[0.12, 0.1, 0.03]} /><meshStandardMaterial color="#c9a060" metalness={0.6} /></mesh>
      <Oval at={[-0.28, 0.8, 0]} size={[0.13, 0.18, 0.1]} color="#986a42" />
      {[-1, 1].map(side => <group key={side}>
        <Oval at={[side * 0.29, 1.16, 0]} size={[0.14, 0.19, 0.15]} color={lightCloth} />
        <Oval at={[side * 0.34, 1.02, 0.13]} size={[0.095, 0.18, 0.1]} color={cloth} rotation={[-0.65, 0, side * 0.15]} />
        <Oval at={[side * 0.34, 0.99, 0.31]} size={[0.1, 0.095, 0.12]} color="#72513c" />
        <Tube points={[[side * 0.15, 1.33, -0.12], [side * 0.23, 1.1, 0.2], [side * 0.21, 0.88, 0.21]]} radius={0.025} color="#664638" />
      </group>)}
      <Oval at={[0, 1.35, 0]} size={[0.19, 0.075, 0.2]} color={sprayer ? '#d9b56f' : '#7b4d63'} />
      <Oval at={[0, 1.6, 0.01]} size={[0.25, 0.28, 0.23]} color={skin} />
      <Oval at={[0, 1.74, -0.045]} size={[0.27, 0.17, 0.235]} color={hair} />
      <Oval at={[-0.16, 1.73, 0.1]} size={[0.14, 0.09, 0.19]} rotation={[0, 0, -0.25]} color={hair} />
      {[-1, 1].map(side => <group key={side}>
        <Oval at={[side * 0.24, 1.58, 0]} size={[0.055, 0.08, 0.045]} color={skin} />
        <Oval at={[side * 0.09, 1.62, 0.214]} size={[0.036, 0.045, 0.02]} color="#2a2629" />
        <Oval at={[side * 0.09 - 0.01, 1.638, 0.23]} size={[0.009, 0.012, 0.004]} color="#fff0cc" />
      </group>)}
      <Oval at={[0, 1.56, 0.24]} size={[0.04, 0.055, 0.04]} color={skin} />
      <Tube points={[[-0.065, 1.48, 0.2], [0, 1.46, 0.224], [0.065, 1.48, 0.2]]} radius={0.012} color="#915949" />
      {sprayer && <group ref={braid} position={[0.16, 1.65, -0.16]}>
        {[0, 1, 2, 3, 4].map(i => <Oval key={i} at={[Math.sin(i * 2) * 0.03, -i * 0.095, -0.05]} size={[0.08 - i * 0.007, 0.075, 0.065]} color={hair} />)}
      </group>}
      <mesh position={[0, 1.06, -0.29]} castShadow><cylinderGeometry args={[0.19, 0.2, 0.6, 16]} /><meshStandardMaterial color={sprayer ? '#78b773' : '#caa368'} roughness={0.23} metalness={0.3} /></mesh>
      <Oval at={[0, 1.06, -0.46]} size={[0.09, 0.21, 0.02]} color={sprayer ? '#a3ef83' : '#ffe3a0'} glow={0.7} />
      {[0.8, 1.3].map(y => <Band key={y} at={[0, y, -0.29]} radius={0.2} width={0.035} />)}
      <Tube points={[[0.15, 0.83, -0.3], [0.4, 0.7, -0.2], [0.5, 0.85, 0.2], [0.4, 1.12, 0.15]]} radius={0.035} color="#3d3832" />
      <Tool sprayer={sprayer} />
    </group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
      <ringGeometry args={[0.41, 0.45, 32]} /><meshBasicMaterial color={sprayer ? '#88e2a0' : '#ffcd79'} transparent opacity={0.7} />
    </mesh>
  </group>;
});

export const Players = memo(function Players({ combat }: { combat: CombatRef }) {
  return <><Player combat={combat} id={0} /><Player combat={combat} id={1} /></>;
});
