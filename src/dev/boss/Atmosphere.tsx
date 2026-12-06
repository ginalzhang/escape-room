import { memo, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, Group, MeshBasicMaterial, Points, TextureLoader } from 'three';
import { getEncounterTarget } from '../../game/encounterGeometry';
import type { CombatRef, ArenaProps } from './sceneTypes';
import glowUrl from '../../../assets/basement/glow.png';

export const TargetBeacon = memo(function TargetBeacon({ combat, config }: Pick<ArenaProps, 'combat' | 'config'>) {
  const root = useRef<Group>(null);
  const ring = useRef<Group>(null);
  const material = useRef<MeshBasicMaterial>(null);
  useFrame(() => {
    const s = combat.current, target = getEncounterTarget(config, s);
    if (!root.current) return;
    root.current.visible = Boolean(target);
    if (!target) return;
    root.current.position.set(target.at.x, target.at.y, target.at.z + 0.15);
    root.current.scale.setScalar((target.id === config.targetIds.shield ? 1.35 : 0.68) * (1 + Math.sin(s.time * 5) * 0.04));
    if (ring.current) ring.current.rotation.z = s.time * 0.45;
    if (material.current) material.current.color.set(s.coatedTargetId ? '#a4ff77' : '#ffcd88');
  });
  return <group ref={root}>
    <group ref={ring}>
      {[0, 1, 2, 3].map(i => <mesh key={i} rotation={[0, 0, i * Math.PI / 2]}><torusGeometry args={[1, 0.022, 6, 16, 0.65]} />
        {i === 0 ? <meshBasicMaterial ref={material} color="#ffcd88" toneMapped={false} /> : <meshBasicMaterial color="#ffe0ab" toneMapped={false} />}
      </mesh>)}
    </group>
  </group>;
});

export const Atmosphere = memo(function Atmosphere({ combat }: { combat: CombatRef }) {
  const points = useRef<Points>(null);
  const glow = useLoader(TextureLoader, glowUrl);
  const positions = useMemo(() => {
    const array = new Float32Array(100 * 3);
    for (let i = 0; i < 100; i++) {
      array[i * 3] = Math.sin(i * 9.137) * 10;
      array[i * 3 + 1] = 0.3 + ((i * 37) % 100) / 100 * 6.5;
      array[i * 3 + 2] = Math.cos(i * 4.71) * 10;
    }
    return new BufferAttribute(array, 3);
  }, []);
  useFrame(() => { if (points.current) points.current.rotation.y = combat.current.time * 0.018; });
  return <>
    <color attach="background" args={['#30242b']} />
    <fog attach="fog" args={['#30242b', 24, 48]} />
    <hemisphereLight args={['#dfcbb3', '#4d4050', 1.35]} />
    <directionalLight position={[-7, 11, 9]} color="#ffcb92" intensity={3.1} castShadow
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18}
      shadow-camera-near={0.5} shadow-camera-far={50} shadow-bias={-0.0002} shadow-normalBias={0.04} />
    <directionalLight position={[4, 6, -8]} color="#9ebbd8" intensity={2.2} />
    <pointLight position={[-11, 3.8, -4]} color="#ff9e4b" intensity={160} distance={24} decay={2} />
    <pointLight position={[11, 3.8, 6]} color="#f5ad66" intensity={120} distance={24} decay={2} />
    <pointLight position={[0, 5.8, -3.6]} color="#ffd596" intensity={95} distance={14} decay={2} />
    <points ref={points} frustumCulled={false}>
      <bufferGeometry><primitive attach="attributes-position" object={positions} /></bufferGeometry>
      <pointsMaterial color="#f8d3a4" map={glow} size={0.14} sizeAttenuation transparent opacity={0.58} depthWrite={false} blending={AdditiveBlending} />
    </points>
  </>;
});
