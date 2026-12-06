import { useMemo } from 'react';
import { CatmullRomCurve3, Vector3 } from 'three';

export type V3 = [number, number, number];

export function Oval({ at = [0, 0, 0], size = [1, 1, 1], color, rotation, metal = 0, glow = 0 }: {
  at?: V3; size?: V3; color: string; rotation?: V3; metal?: number; glow?: number;
}) {
  return <mesh position={at} scale={size} rotation={rotation} castShadow={Math.max(...size) >= 0.4} receiveShadow>
    <sphereGeometry args={[1, 20, 14]} />
    <meshStandardMaterial color={color} roughness={metal ? 0.34 : 0.77} metalness={metal} emissive={color} emissiveIntensity={glow} />
  </mesh>;
}

export function Tube({ points, radius, color, metal = 0 }: { points: V3[]; radius: number; color: string; metal?: number }) {
  const curve = useMemo(() => new CatmullRomCurve3(points.map(p => new Vector3(...p))), [points]);
  return <mesh castShadow={radius >= 0.08}><tubeGeometry args={[curve, 24, radius, 7, false]} />
    <meshStandardMaterial color={color} metalness={metal} roughness={metal ? 0.3 : 0.8} />
  </mesh>;
}

export function Band({ at, radius, width = 0.04, color = '#bd904a', rotation = [Math.PI / 2, 0, 0] }: {
  at: V3; radius: number; width?: number; color?: string; rotation?: V3;
}) {
  return <mesh position={at} rotation={rotation} castShadow>
    <torusGeometry args={[radius, width, 8, 32]} /><meshStandardMaterial color={color} roughness={0.3} metalness={0.7} />
  </mesh>;
}

export function Book({ color = '#783a32' }: { color?: string }) {
  return <group>
    <mesh castShadow><boxGeometry args={[0.64, 0.16, 0.86]} /><meshStandardMaterial color="#c5b190" roughness={0.96} /></mesh>
    {[-0.1, 0.1].map(y => <mesh key={y} position={[0, y, 0]} castShadow>
      <boxGeometry args={[0.7, 0.055, 0.92]} /><meshStandardMaterial color={color} roughness={0.8} />
    </mesh>)}
    <mesh position={[-0.33, 0, 0]}><boxGeometry args={[0.07, 0.24, 0.92]} /><meshStandardMaterial color={color} /></mesh>
    <mesh position={[0, 0.132, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
      <ringGeometry args={[0.15, 0.18, 4]} /><meshStandardMaterial color="#d6ad62" metalness={0.5} roughness={0.6} />
    </mesh>
  </group>;
}
