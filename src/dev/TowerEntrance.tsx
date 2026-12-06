import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, Group, MathUtils } from 'three';

const DOOR_CLOSE_SECONDS = 0.85;
const DOOR_OPEN_ANGLE = Math.PI * 0.56;
const oak = '#895638';
const darkOak = '#54342a';
const brass = '#cb9c57';

function Beam({ at, size, color = darkOak }: {
  at: [number, number, number];
  size: [number, number, number];
  color?: string;
}) {
  return <mesh position={at}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.88} />
  </mesh>;
}

function OakEntranceDoor({ closing, onClosed }: { closing: boolean; onClosed: () => void }) {
  const hinge = useRef<Group>(null);
  const closeTime = useRef(0);

  useFrame((_, delta) => {
    if (!hinge.current || !closing || closeTime.current >= DOOR_CLOSE_SECONDS) return;
    closeTime.current = Math.min(DOOR_CLOSE_SECONDS, closeTime.current + delta);
    const motion = MathUtils.smoothstep(closeTime.current, 0, DOOR_CLOSE_SECONDS);
    hinge.current.rotation.y = DOOR_OPEN_ANGLE * (1 - motion);
    if (closeTime.current >= DOOR_CLOSE_SECONDS) onClosed();
  });

  return <group position={[0.83, 18.48, 2.65]}>
    <Beam at={[0, 1.68, 0]} size={[2.01, 0.68, 0.3]} color="#dfcba8" />
    <Beam at={[0, -1.535, 0]} size={[2.01, 0.48, 0.3]} color="#dfcba8" />
    {[-1, 1].map(side => <group key={side}>
      <Beam at={[side * 1.02, 0, -0.11]} size={[0.32, 2.53, 0.56]} color="#dfcba8" />
      <Beam at={[side * 0.86, 0, 0.027]} size={[0.18, 2.52, 0.3]} />
    </group>)}
    <Beam at={[0, 1.23, 0.04]} size={[1.91, 0.21, 0.35]} />
    <Beam at={[0, 1.31, 0.085]} size={[2, 0.072, 0.37]} color="#a38163" />
    <Beam at={[0, -1.224, 0.4]} size={[1.96, 0.15, 0.95]} color="#9b8163" />

    <group ref={hinge} rotation={[0, DOOR_OPEN_ANGLE, 0]} position={[-0.77, 0, 0.027]}>
      <Beam at={[0.747, 0, 0]} size={[1.494, 2.31, 0.14]} color={oak} />
      {Array.from({ length: 6 }, (_, index) => <Beam key={index} at={[0.123 + index * 0.25, 0, 0.002]}
        size={[0.235, 2.22, 0.15]} color={index % 2 ? '#95603e' : oak} />)}
      {[-0.73, 0.73].map(y => <group key={y}>
        <Beam at={[0.75, y, 0]} size={[1.49, 0.13, 0.195]} />
        {[0.14, 1.35].map(x => <mesh key={x} position={[x, y, 0.101]}>
          <sphereGeometry args={[0.024, 8, 6]} />
          <meshStandardMaterial color={brass} metalness={0.55} roughness={0.45} />
        </mesh>)}
      </group>)}
      <Beam at={[1.252, -0.105, 0]} size={[0.145, 0.31, 0.185]} color="#635044" />
      {[-1, 1].map(side => <mesh key={side} position={[1.257, -0.062, side * 0.127]}>
        <sphereGeometry args={[0.065, 14, 10]} />
        <meshStandardMaterial color={brass} metalness={0.55} roughness={0.38} />
      </mesh>)}
    </group>
  </group>;
}

export function TowerEntrance({ closing, onClosed, inside = false }: {
  closing: boolean;
  onClosed: () => void;
  inside?: boolean;
}) {
  return <>
    {!inside && <>
      <mesh position={[0, 18.5, 0]} castShadow>
        <cylinderGeometry args={[2.78, 2.78, 4, 64, 1, true, 0.66, Math.PI * 2 - 0.76]} />
        <meshStandardMaterial color="#dfcba8" roughness={0.86} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 17.195, 0]}>
        <cylinderGeometry args={[2.73, 2.73, 0.16, 60]} />
        <meshStandardMaterial color="#a26950" roughness={0.9} />
      </mesh>
      <mesh position={[0, 20.38, 0]}>
        <cylinderGeometry args={[2.69, 2.69, 0.15, 56]} />
        <meshStandardMaterial color={darkOak} roughness={0.91} />
      </mesh>
      {[-0.5, -1.52, 0.55].map(z => <Beam key={z} at={[0, 20.18, z]} size={[4.3, 0.23, 0.19]} />)}
      {[1.01, 1.55, 2.24].map(radius => <mesh key={radius} position={[0, 17.279, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.012, 5, 64]} />
        <meshStandardMaterial color="#d8b187" roughness={0.9} />
      </mesh>)}
      <Beam at={[-1.52, 17.79, 1.53]} size={[0.68, 1.04, 0.32]} color="#6f4a38" />
      <Beam at={[-1.52, 18.22, 1.34]} size={[0.52, 0.068, 0.3]} color="#976346" />
      <mesh position={[-1.52, 18.43, 1.33]}>
        <cylinderGeometry args={[0.065, 0.073, 0.34, 10]} />
        <meshStandardMaterial color="#f3d4a0" roughness={0.95} />
      </mesh>
      <mesh position={[-1.52, 18.65, 1.33]} scale={[0.041, 0.085, 0.041]}>
        <sphereGeometry args={[1, 12, 9]} />
        <meshBasicMaterial color="#ffd888" />
      </mesh>
      <pointLight position={[-1.42, 18.7, 1.3]} color="#f1b771" intensity={8} distance={5} />
    </>}
    <OakEntranceDoor closing={closing} onClosed={onClosed} />
  </>;
}
