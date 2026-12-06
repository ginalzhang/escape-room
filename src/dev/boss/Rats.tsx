import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, InstancedMesh, Matrix4, Object3D, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hazardProgress, scissorAngle, SCISSOR_HALF_SPAN, waveX } from '../../game/encounterGeometry';
import type { CombatRef } from './sceneTypes';
import type { V3 } from './art';

const RATS_PER_BLADE = Math.ceil(SCISSOR_HALF_SPAN * 2 / 0.95);
const ATTACK_RAT_COUNT = Math.max(64, RATS_PER_BLADE * 2);

/** An original sculpt, batched into one draw call for the entire swarm. */
function ratGeometry() {
  const parts: BufferGeometry[] = [];
  function add(geometry: BufferGeometry, color: string, at: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) {
    geometry.scale(...scale).translate(...at);
    const flat = geometry.toNonIndexed();
    const shade = new Color(color);
    const colors = new Float32Array(flat.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) shade.toArray(colors, i);
    flat.setAttribute('color', new Float32BufferAttribute(colors, 3));
    parts.push(flat);
    geometry.dispose();
  }
  const oval = (at: V3, size: V3, color: string) => add(new SphereGeometry(1, 10, 7), color, at, size);
  oval([0, 0.4, 0], [0.44, 0.36, 0.68], '#6a6065');
  oval([0, 0.49, 0.53], [0.34, 0.3, 0.36], '#74676d');
  oval([0, 0.4, 0.86], [0.21, 0.17, 0.28], '#b5a2a0');
  oval([0, 0.42, 1.08], [0.11, 0.085, 0.08], '#d18e9a');
  for (const side of [-1, 1]) {
    oval([side * 0.28, 0.8, 0.52], [0.21, 0.25, 0.1], '#71626b');
    oval([side * 0.28, 0.8, 0.6], [0.15, 0.18, 0.035], '#d5a0a6');
    oval([side * 0.19, 0.57, 0.79], [0.055, 0.065, 0.045], '#f5c67e');
    oval([side * 0.19, 0.58, 0.82], [0.027, 0.04, 0.02], '#1d2025');
    for (const z of [-0.4, 0.49]) oval([side * 0.34, 0.12, z], [0.17, 0.11, 0.24], '#aa8790');
  }
  add(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.28, -0.5), new Vector3(0.3, 0.2, -1.1), new Vector3(0.68, 0.25, -1.25), new Vector3(0.75, 0.38, -1)]), 12, 0.055, 5, false), '#c399a0');
  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return geometry;
}

export const Rats = memo(function Rats({ combat }: { combat: CombatRef }) {
  const swarm = useRef<InstancedMesh>(null);
  const attackers = useRef<InstancedMesh>(null);
  const geometry = useMemo(ratGeometry, []);
  const dummy = useMemo(() => new Object3D(), []);
  const tint = useMemo(() => new Color(), []);
  const hidden = useMemo(() => new Matrix4().makeScale(0, 0, 0), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    const s = combat.current;
    const shielded = s.phase === 'shield' && s.exposedUntil <= s.time;
    const scatter = s.phase === 'shield' && s.exposedUntil > s.time ? Math.min(1, (s.time - s.lastBossHitAt) * 2.5) : 1;
    if (swarm.current) {
      swarm.current.visible = shielded || scatter < 1;
      for (let i = 0; i < 32; i++) {
        const angle = i * 2.39996 + s.time * (i % 2 ? 1.5 : -1.2);
        const ring = i % 3;
        const radius = (ring === 0 ? 2.1 : ring === 1 ? 1.6 : 1.9) + (shielded ? 0 : scatter * 4);
        dummy.position.set(s.boss.x + Math.sin(angle) * radius, 0.12 + ring * 0.85 + Math.sin(angle * 3) * 0.14, s.boss.z + Math.cos(angle) * radius * 0.78);
        dummy.rotation.set(Math.sin(angle) * 0.18, angle + (i % 2 ? Math.PI / 2 : -Math.PI / 2), Math.cos(angle) * 0.14);
        dummy.scale.setScalar((0.4 + (i % 4) * 0.035) * (shielded ? 1 : 1 - scatter));
        dummy.updateMatrix();
        swarm.current.setMatrixAt(i, dummy.matrix);
        swarm.current.setColorAt(i, tint.set(s.coatedTargetId === 'swarm' ? '#98ff63' : '#ffffff'));
      }
      swarm.current.instanceMatrix.needsUpdate = true;
      if (swarm.current.instanceColor) swarm.current.instanceColor.needsUpdate = true;
    }
    if (!attackers.current) return;
    let index = 0;
    for (const hazard of s.hazards) {
      const progress = hazardProgress(hazard, s.time);
      if (progress < 0 || progress > 1 || hazard.kind === 'book') continue;
      const count = hazard.kind === 'wave' ? 14 : RATS_PER_BLADE * 2;
      for (let i = 0; i < count && index < ATTACK_RAT_COUNT; i++) {
        if (hazard.kind === 'wave') {
          dummy.position.set(waveX(hazard, s.time) + (i % 4 - 1.5) * 0.39, 0.08 + Math.abs(Math.sin(s.time * 23 + i)) * 0.1, hazard.at.z + (Math.floor(i / 4) - 1.2) * 0.32);
          dummy.rotation.set(0, hazard.direction * Math.PI / 2, 0);
        } else {
          const side = i < RATS_PER_BLADE ? -1 : 1;
          const x = ((i % RATS_PER_BLADE) / (RATS_PER_BLADE - 1) * 2 - 1) * SCISSOR_HALF_SPAN;
          const angle = scissorAngle(hazard, s.time) * side;
          dummy.position.set(hazard.at.x + x * Math.cos(angle), 0.1 + Math.abs(Math.sin(s.time * 25 + i)) * 0.06, hazard.at.z + x * Math.sin(angle));
          dummy.rotation.set(0, Math.PI / 2 - angle, 0);
        }
        dummy.scale.setScalar(0.46);
        dummy.updateMatrix();
        attackers.current.setMatrixAt(index++, dummy.matrix);
      }
    }
    attackers.current.count = index;
    for (; index < ATTACK_RAT_COUNT; index++) attackers.current.setMatrixAt(index, hidden);
    attackers.current.instanceMatrix.needsUpdate = true;
  });
  return <>
    <instancedMesh ref={swarm} args={[geometry, undefined, 32]} frustumCulled={false}><meshStandardMaterial vertexColors roughness={0.85} /></instancedMesh>
    <instancedMesh ref={attackers} args={[geometry, undefined, ATTACK_RAT_COUNT]} frustumCulled={false}><meshStandardMaterial vertexColors roughness={0.85} /></instancedMesh>
  </>;
});
