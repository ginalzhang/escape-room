import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { BackSide, CanvasTexture, Euler, MathUtils, Object3D, Raycaster, SRGBColorSpace, Vector2 } from 'three';
import { useGame } from '../game/useGame';
import { DESK_X, DESK_Z, ROOM_SCALE, TABLE_RADIUS, TABLE_X, TABLE_Z, movementKeys, resolveWalkPosition, walkDirection, walkStep } from './movement';
import { CalendarProp } from './CalendarProp';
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

export type RoomTurn = 'waiting' | 'left' | 'right' | 'done';

interface SceneControls {
  dragLook: boolean;
  roomTurn?: RoomTurn;
  onRoomRevealed: () => void;
  onLookAt: (id: string | null) => void;
  onInspect: (id: string) => void;
}

function FirstPersonRig({ dragLook, roomTurn, onRoomRevealed, onLookAt, onInspect }: SceneControls) {
  const { camera, gl, scene } = useThree();
  const { state } = useGame();
  const controlsRef = useRef<PointerLockControls | null>(null);
  const raycaster = useMemo(() => new Raycaster(), []);
  const keys = useRef(new Set<string>());
  const lastTarget = useRef<string | null>(null);
  const elevation = useRef(0);
  const startsFacingDoor = useRef(roomTurn === 'waiting');
  const turnProgress = useRef(0);
  const canExplore = state.status === 'playing' && !state.activeHotspotId;
  const canvas = gl.domElement;

  const findTarget = useCallback((point = CENTER) => {
    camera.updateMatrixWorld();
    raycaster.setFromCamera(point, camera);
    raycaster.far = 4.1;
    const hit = raycaster.intersectObjects(scene.children, true)[0];
    return hit ? hotspotOf(hit.object) : null;
  }, [camera, raycaster, scene]);

  useEffect(() => {
    camera.position.set(...START_POSITION);
    elevation.current = 0;
    camera.rotation.set(0, state.sessionId === 0 && startsFacingDoor.current ? Math.PI : 0, 0);
    keys.current.clear();
    lastTarget.current = null;
    onLookAt(null);
  }, [camera, state.sessionId, onLookAt]);

  useEffect(() => {
    const controls = new PointerLockControls(camera, gl.domElement);
    controlsRef.current = controls;
    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl]);

  useEffect(() => {
    const onDown = (event: KeyboardEvent) => {
      if (!canExplore || (!dragLook && document.pointerLockElement !== canvas)) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || ['INPUT', 'TEXTAREA'].includes(event.target.tagName))) return;
      const key = event.key.toLowerCase();
      if (movementKeys.has(key)) { keys.current.add(key); event.preventDefault(); }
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
      clear();
    };
  }, [canExplore, canvas, dragLook]);

  useEffect(() => {
    if (!canExplore) return;
    const rotation = new Euler(0, 0, 0, 'YXZ');
    let gesture: { id: number; x: number; y: number; moved: boolean } | null = null;
    let suppressClick = false;

    const startDrag = (event: PointerEvent) => {
      if (!dragLook || event.button !== 0 || !event.isPrimary) return;
      suppressClick = false;
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
      canvas.setPointerCapture(event.pointerId);
    };
    const moveDrag = (event: PointerEvent) => {
      if (!gesture || gesture.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!gesture.moved && Math.hypot(dx, dy) < 4) return;
      gesture.moved = true;
      gesture.x = event.clientX;
      gesture.y = event.clientY;
      rotation.setFromQuaternion(camera.quaternion);
      rotation.y -= dx * 0.004;
      rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotation.x - dy * 0.004));
      camera.quaternion.setFromEuler(rotation);
    };
    const endDrag = (event: PointerEvent) => {
      if (!gesture || gesture.id !== event.pointerId) return;
      suppressClick = gesture.moved;
      gesture = null;
    };
    const handleClick = (event: MouseEvent) => {
      const captured = document.pointerLockElement === canvas;
      if (!captured && (!dragLook || suppressClick)) return;
      const rect = canvas.getBoundingClientRect();
      const point = captured ? CENTER : new Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((event.clientY - rect.top) / rect.height) * 2,
      );
      const id = findTarget(point);
      if (id) onInspect(id);
    };

    canvas.addEventListener('pointerdown', startDrag);
    canvas.addEventListener('pointermove', moveDrag);
    canvas.addEventListener('lostpointercapture', endDrag);
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('click', handleClick);
    return () => {
      canvas.removeEventListener('pointerdown', startDrag);
      canvas.removeEventListener('pointermove', moveDrag);
      canvas.removeEventListener('lostpointercapture', endDrag);
      canvas.removeEventListener('pointerup', endDrag);
      canvas.removeEventListener('pointercancel', endDrag);
      canvas.removeEventListener('click', handleClick);
      if (gesture && canvas.hasPointerCapture(gesture.id)) canvas.releasePointerCapture(gesture.id);
    };
  }, [camera, canExplore, canvas, dragLook, findTarget, onInspect]);

  useFrame((_, delta) => {
    if (roomTurn === 'left' || roomTurn === 'right') {
      if (turnProgress.current >= 1) return;
      turnProgress.current = Math.min(1, turnProgress.current + Math.min(delta, 0.1) / 0.95);
      const turn = MathUtils.smoothstep(turnProgress.current, 0, 1);
      const direction = roomTurn === 'left' ? 1 : -1;
      camera.rotation.y = Math.PI * (1 + direction * turn);
      if (turnProgress.current === 1) {
        camera.rotation.y = 0;
        onRoomRevealed();
      }
      return;
    }
    const captured = document.pointerLockElement === canvas;
    const active = canExplore && (dragLook || captured);
    if (!active) {
      if (lastTarget.current !== null) { lastTarget.current = null; onLookAt(null); }
      return;
    }
    const [forward, strafe] = walkDirection(keys.current);
    if (forward || strafe) {
      const [forwardDistance, strafeDistance] = walkStep(forward, strafe, delta);
      const oldX = camera.position.x;
      const oldZ = camera.position.z;
      controlsRef.current?.moveForward(forwardDistance);
      controlsRef.current?.moveRight(strafeDistance);
      const [x, z, floorHeight] = resolveWalkPosition(
        oldX / ROOM_SCALE, oldZ / ROOM_SCALE, elevation.current,
        camera.position.x / ROOM_SCALE, camera.position.z / ROOM_SCALE,
      );
      elevation.current = floorHeight;
      camera.position.set(x * ROOM_SCALE, EYE_HEIGHT + floorHeight, z * ROOM_SCALE);
    }
    const target = captured ? findTarget() : null;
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

function Lockbox() {
  const { state } = useGame();
  if (!state.unlockedHotspotIds.includes('desk-drawer')) return null;
  const open = state.solvedPuzzleIds.includes('lockbox-code');
  return <group userData={{ hotspotId: 'iron-lockbox' }} position={[0, 0.7, 0.32]}>
    <mesh><boxGeometry args={[0.76, 0.28, 0.45]} /><meshStandardMaterial color="#474247" metalness={0.55} /></mesh>
    <mesh position={[0, open ? 0.3 : 0.16, open ? -0.17 : 0]} rotation={[open ? -0.9 : 0, 0, 0]}>
      <boxGeometry args={[0.8, 0.065, 0.47]} /><meshStandardMaterial color="#625758" metalness={0.55} />
    </mesh>
    {[-0.16, 0, 0.16].map(x => <mesh key={x} position={[x, 0.045, 0.245]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.052, 0.052, 0.045, 12]} /><meshStandardMaterial color="#c9a066" metalness={0.5} />
    </mesh>)}
  </group>;
}

function Props() {
  const { state } = useGame();
  const drawerOpen = state.unlockedHotspotIds.includes('desk-drawer');
  const paperPrinted = state.solvedPuzzleIds.includes('typewriter-word');
  const keypadPowered = state.unlockedHotspotIds.includes('tower-door');
  return <>
    <group position={[TABLE_X, 0, TABLE_Z]}>
      <mesh position={[0, 0.73, 0]}><cylinderGeometry args={[TABLE_RADIUS, TABLE_RADIUS, 0.14, 12]} /><meshStandardMaterial color="#79533e" /></mesh>
      <mesh position={[0, 0.36, 0]}><cylinderGeometry args={[0.12, 0.17, 0.72, 10]} /><meshStandardMaterial color="#5f3a2e" /></mesh>
      <group userData={{ hotspotId: 'vintage-typewriter' }} position={[0.24, 0.84, 0.35]}>
        <mesh><boxGeometry args={[0.65, 0.09, 0.44]} /><meshStandardMaterial color="#353a39" /></mesh>
        <mesh position={[0, 0.05, 0.07]} rotation={[-0.16, 0, 0]}><boxGeometry args={[0.57, 0.04, 0.22]} /><meshStandardMaterial color="#6c655a" /></mesh>
        {Array.from({ length: 18 }, (_, i) => <mesh key={i} position={[-0.22 + (i % 6) * 0.088, 0.078, Math.floor(i / 6) * 0.067]}>
          <cylinderGeometry args={[0.023, 0.025, 0.022, 8]} /><meshStandardMaterial color="#ead7ac" />
        </mesh>)}
        <mesh position={[0, 0.11, -0.12]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.6, 12]} /><meshStandardMaterial color="#282727" />
        </mesh>
        {paperPrinted && <mesh position={[0, 0.24, -0.17]} rotation={[-0.22, 0, 0]}>
          <boxGeometry args={[0.42, 0.25, 0.012]} /><meshStandardMaterial color="#f4dfad" />
        </mesh>}
      </group>
      <mesh position={[0.28, 0.825, -0.17]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.27, 0.035, 0.34]} /><meshStandardMaterial color="#e6d5ae" />
      </mesh>
      <mesh position={[-0.27, 0.865, -0.12]}>
        <cylinderGeometry args={[0.12, 0.17, 0.13, 10]} /><meshStandardMaterial color="#c5a168" />
      </mesh>
    </group>
    <group position={[-4.2, 0, -0.5]}>
      <mesh position={[0, 1, 0]}><boxGeometry args={[0.85, 2, 1.65]} /><meshStandardMaterial color="#66443a" /></mesh>
      <mesh position={[0.48, 0.75, 0]}><boxGeometry args={[0.05, 0.9, 0.85]} /><meshStandardMaterial color="#e18446" emissive="#c45225" emissiveIntensity={0.5} /></mesh>
    </group>
    <CalendarProp />
    <group position={[DESK_X, 0, DESK_Z]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.56, 0]}><boxGeometry args={[1.35, 1.1, 0.95]} /><meshStandardMaterial color="#76503d" /></mesh>
      <group userData={{ hotspotId: 'desk-drawer' }} position={[0, 0.91, drawerOpen ? 0.72 : 0.49]}>
        <mesh><boxGeometry args={[1.17, 0.24, drawerOpen ? 0.47 : 0.08]} /><meshStandardMaterial color="#593e34" /></mesh>
        <mesh position={[0, 0, drawerOpen ? 0.25 : 0.052]}>
          <boxGeometry args={[0.15, 0.065, 0.045]} /><meshStandardMaterial color="#c89a54" metalness={0.55} />
        </mesh>
      </group>
    </group>
    <group userData={{ hotspotId: 'wall-clock' }} position={[0, 1.96, -4.88]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.69, 0.69, 0.22, 32]} /><meshStandardMaterial color="#654239" /></mesh>
      <mesh position={[0, 0, 0.13]}><circleGeometry args={[0.56, 32]} /><meshStandardMaterial color="#f2e2ba" /></mesh>
      {Array.from({ length: 12 }, (_, i) => i * Math.PI / 6).map(angle => <mesh key={angle}
        position={[Math.sin(angle) * 0.475, Math.cos(angle) * 0.475, 0.15]} rotation={[0, 0, -angle]}>
        <boxGeometry args={[0.027, 0.08, 0.015]} /><meshStandardMaterial color="#684a33" />
      </mesh>)}
      <mesh position={[0, 0.19, 0.17]}><boxGeometry args={[0.034, 0.38, 0.025]} /><meshStandardMaterial color="#3e3031" /></mesh>
      <mesh position={[0.14, 0, 0.18]}><boxGeometry args={[0.28, 0.054, 0.025]} /><meshStandardMaterial color="#3e3031" /></mesh>
      <mesh position={[0, 0, 0.2]}><sphereGeometry args={[0.048, 12, 12]} /><meshStandardMaterial color="#6b4239" /></mesh>
    </group>
    <group userData={{ hotspotId: 'tower-door' }} position={[0, 1.5, 4.96]} rotation={[0, Math.PI, 0]}>
      <mesh><boxGeometry args={[1.75, 3, 0.16]} /><meshStandardMaterial color="#5e3d35" /></mesh>
      <mesh position={[0, 0, 0.09]}><boxGeometry args={[1.47, 2.75, 0.05]} /><meshStandardMaterial color="#8e5940" /></mesh>
      <mesh position={[0.52, -0.17, 0.14]}><sphereGeometry args={[0.1, 10, 10]} /><meshStandardMaterial color="#ddad62" metalness={0.6} /></mesh>
      <mesh position={[0.52, 0.24, 0.16]}><boxGeometry args={[0.28, 0.37, 0.11]} /><meshStandardMaterial color="#3d3536" /></mesh>
      <mesh position={[0.52, 0.32, 0.225]}><boxGeometry args={[0.19, 0.1, 0.024]} />
        <meshStandardMaterial color={keypadPowered ? '#b9d49d' : '#635653'} emissive={keypadPowered ? '#6d9f4f' : '#000000'} />
      </mesh>
    </group>
  </>;
}

export function TowerScene({ dragLook, roomTurn, onRoomRevealed, onLookAt, onInspect }: SceneControls) {
  const { state } = useGame();
  const ended = state.status === 'won' || state.status === 'lost';
  return <Canvas frameloop={ended ? 'never' : 'always'} shadows dpr={[1, 1.5]} camera={{ position: START_POSITION, fov: 78, near: 0.05, far: 40 }}>
    <group scale={[ROOM_SCALE, 1, ROOM_SCALE]}>
      <RoomShell />
      <TowerArchitecture lockbox={<Lockbox />} />
      <Props />
    </group>
    <FirstPersonRig dragLook={dragLook} roomTurn={roomTurn} onRoomRevealed={onRoomRevealed} onLookAt={onLookAt} onInspect={onInspect} />
  </Canvas>;
}
