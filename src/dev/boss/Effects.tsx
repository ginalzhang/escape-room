import { memo, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { AdditiveBlending, Color, InstancedMesh, Matrix4, Object3D, PointLight, Sprite, SpriteMaterial, TextureLoader, Vector3 } from 'three';
import { clamp } from '../../game/encounterGeometry';
import type { CombatRef } from './sceneTypes';
import glowUrl from '../../../assets/basement/glow.png';

export const Effects = memo(function Effects({ combat }: { combat: CombatRef }) {
  const particles = useRef<InstancedMesh>(null);
  const streaks = useRef<InstancedMesh>(null);
  const rings = useRef<InstancedMesh>(null);
  const flares = useRef<(Sprite | null)[]>([]);
  const lights = useRef<(PointLight | null)[]>([]);
  const glow = useLoader(TextureLoader, glowUrl);
  const scratch = useMemo(() => ({ dummy: new Object3D(), color: new Color(), direction: new Vector3(), up: new Vector3(0, 1, 0), hidden: new Matrix4().makeScale(0, 0, 0) }), []);
  useFrame(() => {
    if (!particles.current || !streaks.current || !rings.current) return;
    const s = combat.current;
    const { dummy, color, direction, up, hidden } = scratch;
    let n = 0, line = 0, ring = 0;
    const placeParticle = (x: number, y: number, z: number, size: number, shade: string) => {
      if (n >= 300) return;
      dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(size); dummy.updateMatrix();
      particles.current!.setMatrixAt(n, dummy.matrix); particles.current!.setColorAt(n++, color.set(shade));
    };
    for (const shot of s.projectiles) {
      const p = clamp((s.time - shot.born) / shot.duration);
      const x = shot.from.x + (shot.to.x - shot.from.x) * p;
      const y = shot.from.y + (shot.to.y - shot.from.y) * p;
      const z = shot.from.z + (shot.to.z - shot.from.z) * p;
      const shade = shot.player === 0 ? '#a5f77d' : '#ffda92';
      for (let j = 0; j < (shot.player === 0 ? 5 : 3); j++) {
        placeParticle(x + Math.sin(shot.id * 3 + j) * 0.075, y + Math.cos(j * 2 + p * 9) * 0.07, z + j * 0.07, (shot.player === 0 ? 0.065 : 0.045) * (1 - j * 0.1), shade);
      }
      if (line < 48) {
        direction.set(shot.to.x - shot.from.x, shot.to.y - shot.from.y, shot.to.z - shot.from.z).normalize();
        dummy.position.set(x - direction.x * 0.38, y - direction.y * 0.38, z - direction.z * 0.38);
        dummy.quaternion.setFromUnitVectors(up, direction);
        dummy.scale.set(shot.player === 0 ? 0.025 : 0.018, shot.player === 0 ? 0.9 : 1.5, 0.025); dummy.updateMatrix();
        streaks.current.setMatrixAt(line, dummy.matrix); streaks.current.setColorAt(line++, color.set(shade));
      }
    }
    const effects = s.effects.slice(-10);
    for (let index = 0; index < 10; index++) {
      const e = effects[index], flare = flares.current[index];
      const age = e ? s.time - e.born : 2;
      if (flare) {
        flare.visible = age < 0.65;
        if (e) {
          const large = e.kind === 'blast' || e.kind === 'crash';
          flare.position.set(e.at.x, e.at.y, e.at.z);
          flare.scale.setScalar((large ? 7 : 2.8) * (0.55 + age));
          const material = flare.material as SpriteMaterial;
          material.opacity = Math.max(0, 1 - age / 0.65) * (large ? 1 : 0.65);
          material.color.set(e.kind === 'coat' ? '#72ed57' : e.kind === 'hit' ? '#ff4d35' : '#ffb653');
        }
      }
      if (!e || age > 1.3) continue;
      const large = e.kind === 'blast' || e.kind === 'crash';
      const size = e.kind === 'crash' ? 1.7 : large ? 1 : 0.48;
      for (let j = 0; j < (large ? 22 : 9); j++) {
        const a = j * 2.39996 + e.id;
        const speed = (1.8 + j % 5 * 0.8) * size;
        const x = e.at.x + Math.sin(a) * age * speed;
        const z = e.at.z + Math.cos(a) * age * speed;
        const y = Math.max(0.06, e.at.y + age * (1.3 + j % 4) * size - age * age * 4.3);
        const fade = Math.max(0, 1 - age / 1.3);
        placeParticle(x, y, z, fade * (large ? 0.12 + j % 3 * 0.055 : 0.065), e.kind === 'coat' ? '#92ef62' : e.kind === 'hit' ? '#ff7d53' : j % 3 ? '#ffb63f' : '#ffebba');
      }
      if (large && age < 0.85 && ring < 10) {
        dummy.position.set(e.at.x, 0.09, e.at.z); dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.setScalar((0.4 + age * 6.5) * size); dummy.updateMatrix();
        rings.current.setMatrixAt(ring, dummy.matrix); rings.current.setColorAt(ring++, color.set('#f5b05f'));
      }
    }
    for (let i = 0; i < 2; i++) {
      const light = lights.current[i];
      const e = s.effects.filter(effect => effect.kind === 'blast' || effect.kind === 'crash').slice(-2)[i];
      if (light) {
        light.intensity = e ? Math.max(0, 1 - (s.time - e.born) / 0.45) * 70 : 0;
        if (e) light.position.set(e.at.x, e.at.y + 0.6, e.at.z);
      }
    }
    particles.current.count = n;
    streaks.current.count = line;
    rings.current.count = ring;
    for (; n < 300; n++) particles.current.setMatrixAt(n, hidden);
    for (; line < 48; line++) streaks.current.setMatrixAt(line, hidden);
    for (; ring < 10; ring++) rings.current.setMatrixAt(ring, hidden);
    for (const mesh of [particles.current, streaks.current, rings.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });
  return <>
    <instancedMesh ref={particles} args={[undefined, undefined, 300]} frustumCulled={false}><sphereGeometry args={[1, 6, 5]} /><meshBasicMaterial toneMapped={false} /></instancedMesh>
    <instancedMesh ref={streaks} args={[undefined, undefined, 48]} frustumCulled={false}><cylinderGeometry args={[1, 1, 1, 5]} /><meshBasicMaterial toneMapped={false} transparent opacity={0.8} blending={AdditiveBlending} depthWrite={false} /></instancedMesh>
    <instancedMesh ref={rings} args={[undefined, undefined, 10]} frustumCulled={false}><ringGeometry args={[0.96, 1, 64]} /><meshBasicMaterial toneMapped={false} transparent opacity={0.45} depthWrite={false} /></instancedMesh>
    {Array.from({ length: 10 }, (_, i) => <sprite key={i} ref={sprite => { flares.current[i] = sprite; }}><spriteMaterial map={glow} blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false} /></sprite>)}
    {[0, 1].map(i => <pointLight key={i} ref={light => { lights.current[i] = light; }} color="#ffad50" intensity={0} distance={12} decay={2} />)}
  </>;
});
