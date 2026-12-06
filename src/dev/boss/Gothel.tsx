import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, TextureLoader, Vector2 } from 'three';
import { clamp } from '../../game/encounterGeometry';
import { Band, Oval, Tube } from './art';
import type { CombatRef } from './sceneTypes';
import clothUrl from '../../../assets/basement/woven-cloth.png';

const fur = '#62545e';
const gold = '#cda15e';

function Crown() {
  return <group position={[0, 1.1, -0.13]} rotation={[0.08, 0, -0.17]}>
    <mesh castShadow><cylinderGeometry args={[0.67, 0.62, 0.25, 32, 1, true]} /><meshStandardMaterial color={gold} metalness={0.62} roughness={0.3} side={DoubleSide} /></mesh>
    <Band at={[0, -0.12, 0]} radius={0.64} width={0.045} />
    {Array.from({ length: 7 }, (_, i) => {
      const a = i / 7 * Math.PI * 2;
      return <group key={i} position={[Math.sin(a) * 0.65, 0.12, Math.cos(a) * 0.65]} rotation={[0, a, 0]}>
        <mesh position={[0, 0.19, 0]} castShadow><coneGeometry args={[0.16, i % 2 ? 0.48 : 0.62, 4]} /><meshStandardMaterial color={gold} metalness={0.65} roughness={0.3} /></mesh>
        <Oval at={[0, 0.03, 0.035]} size={[0.075, 0.1, 0.04]} color={i % 2 ? '#624c8e' : '#b53d4e'} metal={0.35} />
      </group>;
    })}
  </group>;
}

function Face({ jaw }: { jaw: React.RefObject<Group | null> }) {
  return <>
    <Oval size={[1.03, 0.94, 0.83]} color={fur} />
    <Oval at={[0, 0.58, -0.1]} size={[0.91, 0.53, 0.74]} color="#51464f" />
    {[-1, 1].map(side => <group key={side}>
      <group position={[side * 0.96, 0.78, 0.01]} rotation={[0.1, side * -0.28, side * -0.22]}>
        <Oval size={[0.54, 0.67, 0.2]} color="#51454e" />
        <Oval at={[0, 0, 0.15]} size={[0.4, 0.51, 0.07]} color="#ac7281" />
        <Oval at={[0, -0.05, 0.205]} size={[0.26, 0.32, 0.03]} color="#cc9191" />
        <Band at={[0, -0.48, 0.12]} radius={0.16} rotation={[0, 0, 0]} width={0.035} />
      </group>
      <group position={[side * 0.46, 0.14, 0.72]} rotation={[0, side * 0.3, side * -0.17]}>
        <Oval size={[0.31, 0.25, 0.16]} color="#2b242b" />
        <Oval at={[0, -0.02, 0.08]} size={[0.25, 0.17, 0.14]} color="#e4b97b" glow={0.35} />
        <Oval at={[-side * 0.035, -0.025, 0.205]} size={[0.073, 0.125, 0.03]} color="#211b23" />
        <Oval at={[-side * 0.065, 0.04, 0.23]} size={[0.036, 0.038, 0.015]} color="#fff2d3" glow={0.7} />
        <Tube points={[[-0.28, 0.2, 0.06], [0, 0.18, 0.2], [0.25, 0.1, 0.1]]} radius={0.065} color="#332a36" />
      </group>
      {[0, 1, 2].map(i => <mesh key={i} position={[side * (0.87 + i * 0.025), -0.23 - i * 0.14, 0.38]} rotation={[0, 0, side * 2.1]} castShadow>
        <coneGeometry args={[0.2 - i * 0.02, 0.62, 5]} /><meshStandardMaterial color={i % 2 ? '#817078' : fur} roughness={0.95} />
      </mesh>)}
    </group>)}
    <Oval at={[0, -0.23, 0.97]} size={[0.62, 0.35, 0.61]} color="#928087" />
    <Oval at={[0, -0.19, 1.52]} size={[0.3, 0.19, 0.15]} color="#b57c87" />
    <Oval at={[-0.07, -0.11, 1.63]} size={[0.085, 0.032, 0.012]} color="#d6a4aa" />
    <group ref={jaw} position={[0, -0.52, 0.93]}>
      <Oval size={[0.49, 0.23, 0.47]} color="#3c2935" />
      <Oval at={[0, -0.12, 0.08]} size={[0.5, 0.14, 0.38]} color="#7d6c76" />
      {[-0.14, 0.14].map(x => <mesh key={x} position={[x, -0.015, 0.4]} rotation={[0.1, 0, x * -0.3]} castShadow>
        <boxGeometry args={[0.22, 0.36, 0.14]} /><meshStandardMaterial color="#f2ddac" roughness={0.57} />
      </mesh>)}
    </group>
    {[-1, 1].flatMap(side => [0, 1, 2].map(i => <Tube key={`${side}-${i}`} points={[
      [side * 0.38, -0.3, 1.3], [side * 0.95, -0.2 - i * 0.13, 1.35], [side * 1.52, -0.12 - i * 0.22, 1.18],
    ]} radius={0.014} color="#d5b9ad" />))}
    <Crown />
  </>;
}

function Arm({ side, arm }: { side: number; arm: React.RefObject<Group | null> }) {
  return <group ref={arm} position={[side * 1.15, 3.15, 0]} rotation={[0.2, 0, side * 0.25]}>
    <Oval at={[side * 0.13, -0.12, 0]} size={[0.49, 0.65, 0.5]} color="#4d3e4e" />
    <Oval at={[side * 0.25, -0.8, 0.05]} size={[0.32, 0.72, 0.33]} color={fur} />
    <Band at={[side * 0.26, -1.32, 0.08]} radius={0.31} width={0.055} />
    <Oval at={[side * 0.27, -1.49, 0.2]} size={[0.4, 0.29, 0.38]} color="#9c7d89" />
    {[-1, 0, 1].map(i => <group key={i} position={[side * 0.27 + i * 0.23, -1.54, 0.42]}>
      <Oval size={[0.11, 0.17, 0.27]} color="#aa8791" />
      <mesh position={[0, -0.015, 0.3]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <coneGeometry args={[0.085, 0.32, 8]} /><meshStandardMaterial color="#dbc8a4" roughness={0.6} />
      </mesh>
    </group>)}
  </group>;
}

export const Gothel = memo(function Gothel({ combat }: { combat: CombatRef }) {
  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const jaw = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const cloak = useRef<Mesh>(null);
  const tail = useRef<Group>(null);
  const heart = useRef<MeshStandardMaterial>(null);
  const cloth = useLoader(TextureLoader, clothUrl);
  const cloakGeometry = useMemo(() => {
    const profile = [[1.95, 0.18], [1.85, 0.45], [1.62, 1.3], [1.32, 2.5], [1.4, 3.2], [0.85, 3.65], [0.6, 3.8]].map(([r, y]) => new Vector2(r, y));
    const geometry = new LatheGeometry(profile, 64, 0.8, Math.PI * 2 - 1.6);
    const vertices = geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), z = vertices.getZ(i), y = vertices.getY(i);
      const pleat = 1 + Math.cos(Math.atan2(x, z) * 17) * 0.05 * (1 - y / 4);
      vertices.setXYZ(i, x * pleat, y, z * pleat);
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  useEffect(() => () => cloakGeometry.dispose(), [cloakGeometry]);
  useFrame(() => {
    const s = combat.current;
    const t = s.time;
    const hit = Math.max(0, 1 - (t - s.lastBossHitAt) / 0.6);
    const running = s.phase === 'hunt' && s.exposedUntil <= t;
    const falling = s.phase === 'falling' || s.phase === 'complete';
    const collapse = falling ? clamp((t - s.phaseAt - 1.1) / 0.3) : 0;
    if (root.current) {
      root.current.position.set(s.boss.x, Math.sin(t * (running ? 12 : 2)) * (running ? 0.13 : 0.045) - collapse * 1.6, s.boss.z - hit * 0.24);
      root.current.rotation.set(-hit * 0.13 + collapse * 0.35, Math.sin(t * 0.8) * (running ? 0.16 : 0.045), hit * Math.sin(t * 25) * 0.06);
      root.current.scale.setScalar(1 - collapse * 0.94);
      root.current.visible = collapse < 1;
    }
    if (head.current) { head.current.rotation.z = Math.sin(t * 1.4) * 0.055 + hit * 0.23; head.current.rotation.x = -hit * 0.25; }
    if (jaw.current) jaw.current.rotation.x = -0.13 - hit * 0.65 - (running ? Math.abs(Math.sin(t * 3)) * 0.24 : 0);
    for (const [arm, side] of [[left, -1], [right, 1]] as const) if (arm.current) {
      arm.current.rotation.z = side * (0.16 + hit * 0.7 + Math.sin(t * (running ? 9 : 2) + side) * (running ? 0.25 : 0.04));
      arm.current.rotation.x = running ? Math.sin(t * 9 + side) * 0.35 : 0.13;
    }
    if (cloak.current) cloak.current.rotation.x = (running ? 0.1 : 0) + Math.sin(t * 3) * 0.025;
    if (tail.current) tail.current.rotation.y = Math.sin(t * 2.1) * 0.2;
    if (heart.current) {
      const coated = s.coatedTargetId === 'heart';
      heart.current.color.set(coated ? '#9aef72' : '#ffc078');
      heart.current.emissive.set(coated ? '#52e939' : '#fa7525');
      heart.current.emissiveIntensity = s.exposedUntil > t ? 1.6 + Math.sin(t * 9) * 0.5 : 0.2;
    }
  });
  return <group ref={root} position={[0, 0, -3.6]}>
    <group ref={tail}>
      <Tube points={[[0, 0.5, -0.8], [1.1, 0.3, -1.6], [2.8, 0.2, -1.3], [3.2, 0.25, 0.1], [2.6, 0.5, 1.1], [2.15, 0.75, 0.8]]} radius={0.16} color="#a07482" />
    </group>
    <mesh ref={cloak} geometry={cloakGeometry} castShadow receiveShadow>
      <meshStandardMaterial color="#582b42" map={cloth} bumpMap={cloth} bumpScale={0.025} roughness={0.86} side={DoubleSide} />
    </mesh>
    <Oval at={[0, 2.1, 0]} size={[1.25, 1.62, 0.92]} color={fur} />
    <Oval at={[0, 1.96, 0.64]} size={[0.87, 1.26, 0.45]} color="#887880" />
    {[-1, 1].map(side => <group key={side}>
      <Oval at={[side * 0.75, 0.26, 0.55]} size={[0.5, 0.28, 0.7]} color="#8d7480" />
      {[-1, 0, 1].map(i => <Oval key={i} at={[side * 0.75 + i * 0.23, 0.18, 1.1]} size={[0.12, 0.13, 0.25]} color="#c2ab99" />)}
      <Tube points={[[side * 0.65, 3.6, 0.35], [side * 1.3, 3.16, 0.6], [side * 1.45, 1.4, 0.8], [side * 1.65, 0.25, 0.95]]} radius={0.035} color={gold} metal={0.45} />
    </group>)}
    <Arm side={-1} arm={left} /><Arm side={1} arm={right} />
    <group ref={head} position={[0, 3.9, 0.3]}><Face jaw={jaw} /></group>
    <Tube points={[[-0.68, 3.56, 0.55], [-0.42, 2.95, 0.92], [0, 2.7, 1.05], [0.42, 2.95, 0.92], [0.68, 3.56, 0.55]]} radius={0.048} color={gold} metal={0.6} />
    <Band at={[0, 2.8, 1.13]} radius={0.43} width={0.07} rotation={[0, 0, 0]} />
    <mesh position={[0, 2.8, 1.22]} scale={[0.85, 1.1, 0.55]}>
      <octahedronGeometry args={[0.37, 0]} /><meshStandardMaterial ref={heart} color="#ffd19b" emissive="#f88a3b" emissiveIntensity={1} metalness={0.3} roughness={0.25} />
    </mesh>
  </group>;
});
