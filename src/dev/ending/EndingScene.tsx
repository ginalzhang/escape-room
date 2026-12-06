import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Group, MathUtils, Vector3 } from 'three';
import { RapunzelFigure } from '../RapunzelFigure';
import { TowerExterior } from '../TowerExterior';
import { TowerEntrance } from '../TowerEntrance';
import { EndingLandscape } from './EndingLandscape';
import { Parachute } from './Parachute';

type ScenePhase = 'celebration' | 'flying' | 'landed';
interface SceneProps { phase: ScenePhase; reducedMotion: boolean; onLanded: () => void }

const FLIGHT_SECONDS = 14;
const flightPath = new CatmullRomCurve3([
  new Vector3(2, 19.05, 4.9), new Vector3(4, 19.25, 7.8),
  new Vector3(7, 16.5, 13), new Vector3(8, 10.5, 23),
  new Vector3(8, 4.5, 33), new Vector3(8, 1.7, 38),
]);
const up = new Vector3(0, 1, 0);
const leaveDoorOpen = () => {};
const braidStrands = Array.from({ length: 3 }, (_, strand) => new CatmullRomCurve3(
  Array.from({ length: 35 }, (_, step) => {
    const t = step / 34;
    const coil = t * Math.PI * 13 + strand * Math.PI * 2 / 3;
    return new Vector3(0.15 + Math.sin(t * Math.PI / 2) * 0.19 + Math.cos(coil) * 0.035,
      0.95 - t * 1.82, -0.1 + Math.sin(coil) * 0.035);
  }),
));

function Terrace() {
  return <group>
    <mesh position={[0, 17.2, 0]}>
      <cylinderGeometry args={[5.5, 5.3, 0.24, 64]} /><meshStandardMaterial color="#c5a789" roughness={1} />
    </mesh>
    {Array.from({ length: 15 }, (_, index) => {
      const angle = -1.4 + index * 0.2;
      if (Math.abs(angle) < 0.45) return null;
      return <mesh key={index} position={[Math.sin(angle) * 5.2, 17.8, Math.cos(angle) * 5.2]}>
        <cylinderGeometry args={[0.065, 0.09, 1.1, 8]} /><meshStandardMaterial color="#806650" />
      </mesh>;
    })}
    {[-1, 1].map(side => <mesh key={side} position={[0, 18.35, 0]} rotation={[Math.PI / 2, 0, side < 0 ? 0.45 : Math.PI - 1.4]}>
      <torusGeometry args={[5.2, 0.055, 6, 28, 0.95]} /><meshStandardMaterial color="#806650" />
    </mesh>)}
  </group>;
}

function EscapeActors({ phase, reducedMotion, onLanded }: SceneProps) {
  const rapunzel = useRef<Group>(null);
  const companionCanopy = useRef<Group>(null);
  const playerCanopy = useRef<Group>(null);
  const flightTime = useRef(0);
  const arrivalTime = useRef(0);
  const finished = useRef(false);
  const vectors = useMemo(() => ({ forward: new Vector3(), right: new Vector3(), point: new Vector3() }), []);

  useFrame(({ camera, size }, delta) => {
    if (!rapunzel.current || !playerCanopy.current || !companionCanopy.current) return;
    const portrait = size.width / size.height < 0.8;
    if (phase === 'celebration') {
      arrivalTime.current += Math.min(delta, 0.05);
      camera.position.set(0.7, 19.2, portrait ? 9.1 : 7.5);
      camera.lookAt(0.7, 19.1, 3.6);
      rapunzel.current.position.set(0.7, 18.45, 3.6);
      rapunzel.current.scale.setScalar(reducedMotion ? 1 : MathUtils.smoothstep(arrivalTime.current, 0, 0.7));
      playerCanopy.current.visible = companionCanopy.current.visible = false;
      return;
    }

    const duration = reducedMotion ? 4 : FLIGHT_SECONDS;
    if (phase === 'flying') flightTime.current = Math.min(duration, flightTime.current + Math.min(delta, 0.1));
    const progress = phase === 'landed' ? 1 : flightTime.current / duration;
    const travel = reducedMotion && phase === 'flying' ? 0.6 : MathUtils.smoothstep(progress, 0, 1);
    flightPath.getPoint(travel, vectors.point);
    camera.position.copy(vectors.point);
    camera.lookAt(0, MathUtils.lerp(18.5, 7, travel), 0);

    camera.getWorldDirection(vectors.forward);
    vectors.forward.y = 0;
    vectors.forward.normalize();
    vectors.right.crossVectors(vectors.forward, up);
    rapunzel.current.position.copy(camera.position)
      .addScaledVector(vectors.forward, portrait ? 10 : 8.5)
      .addScaledVector(vectors.right, portrait ? 1.8 : 4.1);
    rapunzel.current.position.y = camera.position.y - 0.55 + (reducedMotion || phase === 'landed' ? 0 : Math.sin(progress * 18) * 0.12);
    rapunzel.current.rotation.y = Math.atan2(camera.position.x - rapunzel.current.position.x, camera.position.z - rapunzel.current.position.z);
    rapunzel.current.scale.setScalar(1);

    const deploy = reducedMotion ? 1 : MathUtils.smoothstep(flightTime.current, 0.8, 2.1);
    companionCanopy.current.visible = playerCanopy.current.visible = phase === 'flying' && deploy > 0;
    companionCanopy.current.scale.setScalar(deploy);
    playerCanopy.current.position.copy(camera.position);
    playerCanopy.current.quaternion.copy(camera.quaternion);
    playerCanopy.current.scale.setScalar(deploy);

    if (phase === 'flying' && progress >= 1 && !finished.current) {
      finished.current = true;
      onLanded();
    }
  });

  return <>
    <group ref={rapunzel} position={[0.7, 18.45, 3.6]}>
      <RapunzelFigure greeting={!reducedMotion && phase !== 'flying'} speaking={!reducedMotion && phase === 'celebration'} />
      {braidStrands.map((curve, index) => <mesh key={index}>
        <tubeGeometry args={[curve, 70, 0.046, 6, false]} />
        <meshStandardMaterial color={index % 2 ? '#79351e' : '#672719'} roughness={0.8} />
      </mesh>)}
      <group ref={companionCanopy} position={[0, 3.4, 0]} visible={false}><Parachute /></group>
    </group>
    <group ref={playerCanopy} visible={false}>
      <group position={[0, 2.1, -2.2]}><Parachute firstPerson /></group>
    </group>
  </>;
}

export function EndingScene(props: SceneProps) {
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0.7, 19.2, 7.5], fov: 55, near: 0.1, far: 220 }}>
    <color attach="background" args={['#cce3df']} />
    <fog attach="fog" args={['#cce3df', 65, 170]} />
    <ambientLight intensity={1.5} />
    <hemisphereLight args={['#fff0db', '#678571', 2]} />
    <directionalLight position={[-10, 35, 25]} intensity={2.6} color="#ffe4b7" />
    <EndingLandscape />
    <TowerExterior />
    <TowerEntrance closing={false} onClosed={leaveDoorOpen} />
    <Terrace />
    <EscapeActors {...props} />
  </Canvas>;
}
