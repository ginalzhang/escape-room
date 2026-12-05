import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { BackSide, CanvasTexture, Object3D, Raycaster, SRGBColorSpace, Vector2 } from 'three';
import { useGame } from '../game/useGame';
import { resolveWalkPosition, walkStep } from './movement';
import { TowerArchitecture } from './TowerArchitecture';

const EYE_HEIGHT = 1.65;
const START_POSITION: [number, number, number] = [0, EYE_HEIGHT, 2.7];
const CENTER = new Vector2(0, 0);

function hotspotOf(object: Object3D): string | null {
  let current: Object3D | null = object;
  while (current) {
    if (typeof current.userData.hotspotId === 'string') return current.userData.hotspotId;
    current = current.parent;
  }
  return null;
}

function FirstPersonRig({ onLookAt, onInspect }: { onLookAt: (id: string | null) => void; onInspect: (id: string) => void }) {
  const { camera, gl, scene } = useThree();
  const { state } = useGame();
  const controlsRef = useRef<PointerLockControls | null>(null);
  const raycaster = useMemo(() => new Raycaster(), []);
  const keys = useRef(new Set<string>());
  const lastTarget = useRef<string | null>(null);
  const elevation = useRef(0);

  const findTarget = useCallback(() => {
    raycaster.setFromCamera(CENTER, camera);
    raycaster.far = 3.2;
    const hit = raycaster.intersectObjects(scene.children, true)[0];
    return hit ? hotspotOf(hit.object) : null;
  }, [camera, raycaster, scene]);

  useEffect(() => {
    camera.position.set(...START_POSITION);
    elevation.current = 0;
    camera.rotation.set(0, 0, 0);
    keys.current.clear();
    lastTarget.current = null;
    onLookAt(null);
  }, [camera, state.sessionId, onLookAt]);

  useEffect(() => {
    const controls = new PointerLockControls(camera, gl.domElement);
    controlsRef.current = controls;
    const onDown = (event: KeyboardEvent) => {
      if (document.pointerLockElement !== gl.domElement) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || ['INPUT', 'TEXTAREA'].includes(event.target.tagName))) return;
      const key = event.key.toLowerCase();
      if (['w', 'a', 's', 'd'].includes(key)) { keys.current.add(key); event.preventDefault(); }
    };
    const onUp = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    const clear = () => keys.current.clear();
    const onVisibility = () => { if (document.hidden) clear(); };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', clear);
    document.addEventListener('pointerlockchange', clear);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('pointerlockchange', clear);
      document.removeEventListener('visibilitychange', onVisibility);
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl]);

  useEffect(() => {
    const handleClick = () => {
      if (document.pointerLockElement !== gl.domElement || state.status !== 'playing' || state.activeHotspotId) return;
      const id = findTarget();
      if (id) onInspect(id);
    };
    gl.domElement.addEventListener('click', handleClick);
    return () => gl.domElement.removeEventListener('click', handleClick);
  }, [findTarget, gl, onInspect, state.status, state.activeHotspotId]);

  useFrame((_, delta) => {
    const active = state.status === 'playing' && !state.activeHotspotId && document.pointerLockElement === gl.domElement;
    if (!active) {
      if (lastTarget.current !== null) { lastTarget.current = null; onLookAt(null); }
      return;
    }
    const forward = Number(keys.current.has('w')) - Number(keys.current.has('s'));
    const strafe = Number(keys.current.has('d')) - Number(keys.current.has('a'));
    if (forward || strafe) {
      const [forwardDistance, strafeDistance] = walkStep(forward, strafe, delta);
      const oldX = camera.position.x;
      const oldZ = camera.position.z;
      controlsRef.current?.moveForward(forwardDistance);
      controlsRef.current?.moveRight(strafeDistance);
      const [x, z, floorHeight] = resolveWalkPosition(oldX, oldZ, elevation.current, camera.position.x, camera.position.z);
      elevation.current = floorHeight;
      camera.position.set(x, EYE_HEIGHT + floorHeight, z);
    }
    const target = findTarget();
    if (target !== lastTarget.current) { lastTarget.current = target; onLookAt(target); }
  });
  return null;
}

function RoomShell() {
  const posts = Array.from({ length: 12 }, (_, i) => i * Math.PI / 6);
  const mural = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.fillStyle = '#e9d3a1';
    context.fillRect(0, 0, canvas.width, canvas.height);
    // Painted vines and sunflowers wrap around the plaster like the reference.
    for (let panel = 0; panel < 12; panel++) {
      const origin = panel * canvas.width / 12;
      const center = origin + canvas.width / 24;
      context.strokeStyle = panel % 2 ? '#b37e57' : '#9a7655';
      context.lineWidth = 7;
      context.beginPath();
      context.moveTo(center - 55, 980);
      context.bezierCurveTo(center + 55, 775, center - 85, 610, center + 30, 250);
      context.stroke();
      for (let leaf = 0; leaf < 6; leaf++) {
        const y = 780 - leaf * 100;
        const side = leaf % 2 ? 1 : -1;
        context.save();
        context.translate(center + side * (20 + leaf * 5), y);
        context.rotate(side * 0.7);
        context.fillStyle = leaf % 3 ? '#8b8d59' : '#b59b59';
        context.beginPath();
        context.ellipse(side * 25, 0, 34, 12, 0, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      const blossomY = 260 + panel % 3 * 70;
      for (let petal = 0; petal < 8; petal++) {
        const angle = petal * Math.PI / 4;
        context.fillStyle = panel % 3 ? '#c88d5b' : '#c9ad65';
        context.beginPath();
        context.ellipse(center + 30 + Math.cos(angle) * 37, blossomY + Math.sin(angle) * 37, 28, 13, angle, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = '#a55b46';
      context.beginPath();
      context.arc(center + 30, blossomY, 19, 0, Math.PI * 2);
      context.fill();
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => () => mural?.dispose(), [mural]);
  return <>
    <color attach="background" args={['#b69a7b']} />
    <ambientLight intensity={1.5} />
    <hemisphereLight args={['#fff4dc', '#6b4439', 1.1]} />
    <pointLight position={[0, 3.5, 0]} intensity={45} color="#ffdc9b" distance={11} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[5.2, 48]} /><meshStandardMaterial color="#a75f49" roughness={1} />
    </mesh>
    <mesh position={[0, 2.7, 0]}>
      <cylinderGeometry args={[5.2, 5.2, 5.4, 48, 1, true]} />
      <meshStandardMaterial color="#ffffff" map={mural} side={BackSide} roughness={1} />
    </mesh>
    <mesh position={[0, 5.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <circleGeometry args={[5.2, 48]} /><meshStandardMaterial color="#6b4538" side={BackSide} />
    </mesh>
    {posts.map(angle => <group key={angle} position={[Math.sin(angle) * 5.08, 0, Math.cos(angle) * 5.08]} rotation={[0, angle, 0]}>
      <mesh position={[0, 2.7, 0]}><boxGeometry args={[0.18, 5.4, 0.22]} /><meshStandardMaterial color="#5d392f" /></mesh>
      <mesh position={[0, 4.7, 0.12]}><boxGeometry args={[0.7, 0.16, 0.2]} /><meshStandardMaterial color="#76503a" /></mesh>
    </group>)}
  </>;
}

function Props() {
  const { state } = useGame();
  const chestOpen = state.solvedPuzzleIds.includes('chest-code');
  const clockRestored = state.solvedPuzzleIds.includes('clock-time');
  const boxOpen = state.solvedPuzzleIds.includes('music-box-riddle');
  return <>
    {/* Low center table: visible landmark and movement obstacle. */}
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.73, 0]}><cylinderGeometry args={[0.84, 0.84, 0.14, 12]} /><meshStandardMaterial color="#79533e" /></mesh>
      <mesh position={[0, 0.36, 0]}><cylinderGeometry args={[0.12, 0.17, 0.72, 10]} /><meshStandardMaterial color="#5f3a2e" /></mesh>
    </group>
    <group position={[-4.2, 0, -0.5]}>
      <mesh position={[0, 1, 0]}><boxGeometry args={[0.85, 2, 1.65]} /><meshStandardMaterial color="#66443a" /></mesh>
      <mesh position={[0.48, 0.75, 0]}><boxGeometry args={[0.05, 0.9, 0.85]} /><meshStandardMaterial color="#e18446" emissive="#c45225" emissiveIntensity={0.5} /></mesh>
    </group>
    <group userData={{ hotspotId: 'painted-mural' }} position={[0, 1.65, -5.05]}>
      <mesh><boxGeometry args={[2.25, 1.4, 0.12]} /><meshStandardMaterial color="#8f6049" /></mesh>
      <mesh position={[0, 0, 0.075]}><planeGeometry args={[2.05, 1.2]} /><meshStandardMaterial color="#e8bc7c" /></mesh>
      <mesh position={[-0.62, 0.08, 0.105]}><circleGeometry args={[0.24, 12]} /><meshStandardMaterial color="#f2d15c" /></mesh>
      <mesh position={[0, 0.08, 0.105]}><circleGeometry args={[0.24, 8]} /><meshStandardMaterial color="#b65853" /></mesh>
      <mesh position={[0.62, 0.08, 0.105]}><circleGeometry args={[0.24, 4]} /><meshStandardMaterial color="#e3843e" /></mesh>
    </group>
    <group position={[-2.45, 0, -2.35]}>
      <mesh position={[0, 0.56, 0]}><boxGeometry args={[1.35, 1.1, 0.95]} /><meshStandardMaterial color="#76503d" /></mesh>
      <group userData={{ hotspotId: 'dressing-table-chest' }}>
        <mesh position={[0, 1.15, 0]}><boxGeometry args={[0.9, 0.47, 0.62]} /><meshStandardMaterial color="#a76b42" /></mesh>
        <mesh position={[0, chestOpen ? 1.62 : 1.43, chestOpen ? -0.29 : 0]} rotation={[chestOpen ? -0.65 : 0, 0, 0]}>
          <boxGeometry args={[0.94, 0.12, 0.66]} /><meshStandardMaterial color="#60402f" />
        </mesh>
      </group>
      {chestOpen && <group userData={{ hotspotId: 'diary-page' }}>
        <mesh position={[0, 1.42, 0.38]} rotation={[-0.5, 0, 0]}><boxGeometry args={[0.53, 0.03, 0.43]} /><meshStandardMaterial color="#f4e8bb" /></mesh>
      </group>}
    </group>
    <group userData={{ hotspotId: 'tower-clock' }} position={[2.65, 2.05, -4.22]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.84, 0.84, 0.22, 32]} /><meshStandardMaterial color={clockRestored ? '#c08a44' : '#654239'} metalness={0.3} roughness={0.5} /></mesh>
      <mesh position={[0, 0, 0.13]}><circleGeometry args={[0.7, 32]} /><meshStandardMaterial color="#f2e2ba" /></mesh>
      <mesh position={[0, 0.24, 0.16]}><boxGeometry args={[0.055, 0.5, 0.025]} /><meshStandardMaterial color="#3e3031" /></mesh>
      <mesh position={[-0.23, 0, 0.17]} rotation={[0, 0, -Math.PI / 2]}><boxGeometry args={[0.05, 0.43, 0.025]} /><meshStandardMaterial color="#3e3031" /></mesh>
      <mesh position={[0, -0.01, 0.19]}><sphereGeometry args={[0.07, 12, 12]} /><meshStandardMaterial color="#6b4239" /></mesh>
    </group>
    <group position={[3.25, 0, -0.4]}>
      <mesh position={[0, 0.52, 0]}><cylinderGeometry args={[0.34, 0.42, 1.04, 8]} /><meshStandardMaterial color="#654536" /></mesh>
      <group userData={{ hotspotId: 'lantern-music-box' }} position={[0, 1.2, 0]}>
        <mesh><cylinderGeometry args={[0.43, 0.43, 0.27, 8]} /><meshStandardMaterial color={boxOpen ? '#cfaa62' : '#8d623e'} metalness={0.35} /></mesh>
        <mesh position={[0, 0.41, 0]}><cylinderGeometry args={[0.25, 0.38, 0.7, 6]} /><meshStandardMaterial color={clockRestored ? '#ffe0a0' : '#b3a283'} emissive={clockRestored ? '#d78937' : '#000000'} emissiveIntensity={0.35} /></mesh>
        <mesh position={[0, 0.83, 0]}><coneGeometry args={[0.38, 0.2, 6]} /><meshStandardMaterial color="#6f4938" /></mesh>
      </group>
    </group>
    <group userData={{ hotspotId: 'tower-door' }} position={[0, 1.5, 5.03]} rotation={[0, Math.PI, 0]}>
      <mesh><boxGeometry args={[1.75, 3, 0.16]} /><meshStandardMaterial color="#5e3d35" /></mesh>
      <mesh position={[0, 0, 0.09]}><boxGeometry args={[1.47, 2.75, 0.05]} /><meshStandardMaterial color="#8e5940" /></mesh>
      <mesh position={[0.52, 0, 0.14]}><sphereGeometry args={[0.1, 10, 10]} /><meshStandardMaterial color="#ddad62" metalness={0.6} /></mesh>
    </group>
  </>;
}

export function TowerScene({ onLookAt, onInspect }: { onLookAt: (id: string | null) => void; onInspect: (id: string) => void }) {
  return <Canvas shadows dpr={[1, 1.5]} camera={{ position: START_POSITION, fov: 72, near: 0.05, far: 40 }}>
    <RoomShell />
    <TowerArchitecture />
    <Props />
    <FirstPersonRig onLookAt={onLookAt} onInspect={onInspect} />
  </Canvas>;
}
