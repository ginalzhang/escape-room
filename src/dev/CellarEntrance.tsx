import { useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Group, TextureLoader } from 'three';
import { towerCellarEntrance } from '../data/rapunzelRoom';
import { cellarRevealPose, type EntranceMotion } from './cellarReveal';
import clothUrl from '../../assets/basement/woven-cloth.png';

export function CellarEntrance({ motion }: { motion?: EntranceMotion }) {
  const rug = useRef<Group>(null), left = useRef<Group>(null), right = useRef<Group>(null);
  const cloth = useLoader(TextureLoader, clothUrl);
  useFrame(() => {
    const pose = cellarRevealPose(motion?.current.elapsed ?? 0);
    if (rug.current) { rug.current.position.x = pose.rug * 2.25; rug.current.position.z = -pose.rug * 0.25; rug.current.rotation.y = -pose.rug * 0.24; }
    if (left.current) left.current.rotation.z = pose.hatch * 1.5;
    if (right.current) right.current.rotation.z = -pose.hatch * 1.5;
  });
  return <group position={[towerCellarEntrance.x, 0, towerCellarEntrance.z]} userData={{ hotspotId: towerCellarEntrance.hotspotId }}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.044, 0]}><planeGeometry args={[1.75, 1.72]} /><meshBasicMaterial color="#0c0b12" /></mesh>
    {[-1, 1].map(side => <group key={side} ref={side < 0 ? left : right} position={[side * 0.86, 0.07, 0]}>
      <mesh position={[-side * 0.43, 0, 0]}><boxGeometry args={[0.85, 0.07, 1.7]} /><meshStandardMaterial color="#5c4034" /></mesh>
      {[-0.57, 0.57].map(z => <mesh key={z} position={[-side * 0.43, 0.045, z]}><boxGeometry args={[0.79, 0.045, 0.08]} /><meshStandardMaterial color="#a48a59" metalness={0.4} /></mesh>)}
      <mesh position={[-side * 0.73, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.02, 6, 16]} /><meshStandardMaterial color="#bca16b" metalness={0.5} /></mesh>
    </group>)}
    <group ref={rug}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.13, 0]} receiveShadow><planeGeometry args={[1.96, 1.94]} /><meshStandardMaterial color="#653d66" map={cloth} bumpMap={cloth} bumpScale={0.02} roughness={1} /></mesh>
      {[-1, 1].map(side => <group key={side}>
        <mesh position={[side * 0.87, 0.135, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.065, 1.8]} /><meshStandardMaterial color="#d4b17b" /></mesh>
        <mesh position={[0, 0.135, side * 0.86]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.75, 0.065]} /><meshStandardMaterial color="#d4b17b" /></mesh>
        {Array.from({ length: 15 }, (_, i) => <mesh key={i} position={[-0.87 + i * 0.124, 0.13, side * 1.03]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.025, 0.16]} /><meshStandardMaterial color="#c6a577" /></mesh>)}
      </group>)}
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]} position={[0, 0.14, 0]}><ringGeometry args={[0.49, 0.54, 4]} /><meshStandardMaterial color="#d4af76" /></mesh>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, -i * Math.PI / 4]} position={[Math.sin(i * Math.PI / 4) * 0.18, 0.145, Math.cos(i * Math.PI / 4) * 0.18]} scale={[0.5, 1, 1]}><circleGeometry args={[0.16, 12]} /><meshStandardMaterial color="#c4a164" /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, 0]}><circleGeometry args={[0.12, 16]} /><meshStandardMaterial color="#bc7b55" /></mesh>
    </group>
  </group>;
}
