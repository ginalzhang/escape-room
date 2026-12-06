import { memo, Suspense, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, Vector3 } from 'three';
import { ARENA } from '../game/encounterGeometry';
import { Basement } from './boss/Basement';
import { Gothel } from './boss/Gothel';
import { Players } from './boss/Players';
import { Rats } from './boss/Rats';
import { Hazards } from './boss/Hazards';
import { Effects } from './boss/Effects';
import { Chandelier, BasementExit } from './boss/Chandelier';
import { Atmosphere, TargetBeacon } from './boss/Atmosphere';
import type { ArenaProps } from './boss/sceneTypes';

/** Two following cameras share one scene, GPU context, and shadow map. */
function SplitCameras({ combat, shake }: Pick<ArenaProps, 'combat' | 'shake'>) {
  const { gl, scene, size } = useThree();
  const cameras = useMemo(() => [new PerspectiveCamera(58, 1, 0.1, 80), new PerspectiveCamera(58, 1, 0.1, 80)], []);
  const scratch = useMemo(() => ({ desired: new Vector3(), focus: [new Vector3(0, 2.8, -2.6), new Vector3(0, 2.8, -2.6)], initialized: false }), []);
  useFrame((_, delta) => {
    const s = combat.current;
    const half = Math.floor(size.width / 2);
    gl.autoClear = false;
    gl.setScissorTest(true);
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    for (let i = 0; i < 2; i++) {
      const player = s.players[i], camera = cameras[i];
      const dx = player.x - s.boss.x, dz = player.z - s.boss.z;
      const length = Math.max(1, Math.hypot(dx, dz));
      const backX = dx / length, backZ = dz / length;
      const followDistance = 5.8 + Math.max(0, 6 - length) * 0.8;
      const shoulder = i === 0 ? 0.65 : -0.65;
      const impact = shake ? Math.max(0, 1 - (s.time - s.lastBossHitAt) / 0.4) * 0.1
        + Math.max(0, 1 - (s.time - player.lastHitAt) / 0.4) * 0.13
        + (s.phase === 'falling' ? Math.max(0, 1 - Math.abs(s.time - s.phaseAt - 1.4) / 0.35) * 0.28 : 0) : 0;
      scratch.desired.set(
        Math.max(-ARENA.halfWidth - 2.4, Math.min(ARENA.halfWidth + 2.4, player.x + backX * followDistance + backZ * shoulder)),
        3.6 + Math.sin(s.time * 61) * impact,
        Math.min(ARENA.back + 5.6, player.z + backZ * followDistance - backX * shoulder),
      );
      if (!scratch.initialized) camera.position.copy(scratch.desired);
      camera.position.lerp(scratch.desired, 1 - Math.exp(-Math.min(delta, 0.1) * 10));
      scratch.desired.set(s.boss.x * 0.8 + player.x * 0.2, s.phase === 'finisher' ? 3.65 : 0.8, s.boss.z * 0.85 + player.z * 0.15);
      scratch.focus[i].lerp(scratch.desired, 1 - Math.exp(-Math.min(delta, 0.1) * 6));
      camera.lookAt(scratch.focus[i]);
      const width = i === 0 ? half : size.width - half;
      camera.aspect = width / size.height;
      camera.fov = 58 + player.moving * 1.2;
      camera.updateProjectionMatrix();
      gl.setViewport(i * half, 0, width, size.height);
      gl.setScissor(i * half, 0, width, size.height);
      gl.clear();
      gl.render(scene, camera);
      if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug')) {
        gl.domElement.dataset.drawCalls = String(gl.info.render.calls);
        gl.domElement.dataset.triangles = String(gl.info.render.triangles);
      }
    }
    scratch.initialized = true;
    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.width, size.height);
  }, 1);
  return null;
}

export const BossArena = memo(function BossArena(props: ArenaProps) {
  return <Canvas shadows={{ type: PCFShadowMap }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    onCreated={({ gl }) => { gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; }}>
    <Suspense fallback={null}>
      <Atmosphere combat={props.combat} />
      <Basement />
      <BasementExit combat={props.combat} />
      <Gothel combat={props.combat} />
      <Chandelier combat={props.combat} />
      <Rats combat={props.combat} />
      <Players combat={props.combat} />
      <Hazards combat={props.combat} />
      <TargetBeacon combat={props.combat} config={props.config} />
      <Effects combat={props.combat} />
      <SplitCameras combat={props.combat} shake={props.shake} />
    </Suspense>
  </Canvas>;
});
