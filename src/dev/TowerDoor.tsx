import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { cellarRevealPose, type EntranceMotion } from './cellarReveal';

/** Shared by the playable room and the rug/hatch reveal, so the exit stays the same. */
export function TowerDoor({ powered, motion }: { powered: boolean; motion?: EntranceMotion }) {
  const hinge = useRef<Group>(null);
  useFrame(() => { if (hinge.current) hinge.current.rotation.y = motion ? -cellarRevealPose(motion.current.elapsed).door * 0.7 : 0; });
  return <group userData={{ hotspotId: 'tower-door' }} position={[0, 1.5, 4.96]} rotation={[0, Math.PI, 0]}>
    <mesh><boxGeometry args={[1.75, 3, 0.16]} /><meshStandardMaterial color="#5e3d35" /></mesh>
    {motion && <mesh position={[0, 0, 0.085]}><planeGeometry args={[1.46, 2.74]} /><meshBasicMaterial color="#ffdda1" /></mesh>}
    <group ref={hinge} position={[-0.735, 0, 0.09]}>
      <mesh position={[0.735, 0, 0]}><boxGeometry args={[1.47, 2.75, 0.05]} /><meshStandardMaterial color="#8e5940" /></mesh>
      <mesh position={[1.255, -0.17, 0.05]}><sphereGeometry args={[0.1, 10, 10]} /><meshStandardMaterial color="#ddad62" metalness={0.6} /></mesh>
      <mesh position={[1.255, 0.24, 0.07]}><boxGeometry args={[0.28, 0.37, 0.11]} /><meshStandardMaterial color="#3d3536" /></mesh>
      <mesh position={[1.255, 0.32, 0.135]}><boxGeometry args={[0.19, 0.1, 0.024]} />
        <meshStandardMaterial color={powered ? '#b9d49d' : '#635653'} emissive={powered ? '#6d9f4f' : '#000000'} />
      </mesh>
    </group>
  </group>;
}
