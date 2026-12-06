import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, CatmullRomCurve3, DoubleSide, MathUtils, Matrix4, PerspectiveCamera, Quaternion, SRGBColorSpace, Vector3 } from 'three';

import { towerIntroDialogue as dialogue } from '../data/rapunzelRoom';
import { RapunzelAtWindow } from './RapunzelAtWindow';
import { TowerEntrance } from './TowerEntrance';
import { TOWER_CAMERA_FOV, TOWER_SPAWN } from './TowerScene';

type IntroPhase = 'arrival' | 'approaching' | 'at-base' | 'climbing' | 'at-window' | 'entering' | 'closing-door' | 'dialogue' | 'shattering';

const ivyLeaves = Array.from({ length: 180 }, (_, index) => {
  const high = index >= 112;
  const local = high ? index - 112 : index;
  const y = high ? 12.8 + (local % 68) * 0.063 : 0.6 + (local % 112) * 0.059;
  const angle = index * 2.39996;
  const radius = 1.9 - y * 0.028 + 0.08;
  return { x: Math.sin(angle) * radius, y, z: Math.cos(angle) * radius, size: 0.12 + (index % 5) * 0.025, flower: index % 19 === 0 };
});

const ivyCanopy = Array.from({ length: 125 }, (_, index) => {
  const high = index >= 85;
  const local = high ? index - 85 : index;
  const y = high ? 13.1 + (local % 40) * 0.086 : 0.32 + (local % 85) * 0.067;
  const x = Math.sin(index * 3.73) * (high ? 1.12 : 1.38);
  const radius = 1.9 - y * 0.028;
  return { x, y, z: Math.sqrt(Math.max(0, radius * radius - x * x)) + 0.08, size: 0.12 + (index % 4) * 0.038, flower: index % 13 === 0 };
});

function makeShingleTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#634783';
  context.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 24; row++) {
    const y = row * 23;
    for (let column = -1; column < 14; column++) {
      const x = column * 42 + (row % 2) * 21;
      context.fillStyle = (row + column) % 3 ? '#745993' : '#8066a1';
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + 39, y);
      context.lineTo(x + 37, y + 17);
      context.quadraticCurveTo(x + 21, y + 26, x + 2, y + 17);
      context.closePath();
      context.fill();
      context.strokeStyle = '#4b3568';
      context.lineWidth = 2;
      context.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const masonry = Array.from({ length: 46 }, (_, index) => {
  const y = 2.1 + index * 0.245;
  const x = Math.sin(index * 7.1) * 0.68;
  const radius = 1.9 - y * 0.028;
  return { x, y, z: Math.sqrt(Math.max(0, radius * radius - x * x)) + 0.012, width: 0.18 + index % 4 * 0.08 };
});

function Roof({ position, radius, height }: { position: [number, number, number]; radius: number; height: number }) {
  const bands = Array.from({ length: 11 }, (_, index) => index);
  const shingles = useMemo(makeShingleTexture, []);
  return <group position={position}>
    <mesh position={[0, height / 2, 0]} castShadow>
      <coneGeometry args={[radius, height, 32]} />
      <meshStandardMaterial map={shingles} roughness={0.94} />
    </mesh>
    {bands.map(index => {
      const t = index / 11;
      return <mesh key={index} position={[0, t * height + 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * (1 - t) - 0.04, 0.026, 5, 48]} />
        <meshStandardMaterial color={index % 2 ? '#8b70a9' : '#493365'} roughness={1} />
      </mesh>;
    })}
    <mesh position={[0, height + 0.27, 0]}><sphereGeometry args={[0.21, 12, 8]} /><meshStandardMaterial color="#a1cba3" metalness={0.25} /></mesh>
    <mesh position={[0, height + 0.49, 0]}><sphereGeometry args={[0.12, 12, 8]} /><meshStandardMaterial color="#b6dbb5" metalness={0.25} /></mesh>
    <mesh position={[0, height + 0.91, 0]}><cylinderGeometry args={[0.015, 0.025, 0.75, 6]} /><meshStandardMaterial color="#69817b" metalness={0.5} /></mesh>
  </group>;
}

function TowerModel() {
  const vineCurves = useMemo(() => Array.from({ length: 4 }, (_, vine) => new CatmullRomCurve3(
    Array.from({ length: 24 }, (_, step) => {
      const y = 0.6 + step * 0.72;
      const radius = 1.9 - y * 0.028 + 0.04;
      const angle = vine * Math.PI / 2 + step * 0.28;
      return new Vector3(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
    }),
  )), []);
  return <group>
    <mesh position={[0, -0.12, 0]} receiveShadow><cylinderGeometry args={[2.75, 2.93, 0.7, 32]} /><meshStandardMaterial color="#506b64" roughness={1} /></mesh>
    <mesh position={[0, 0.18, 0]}><torusGeometry args={[2.68, 0.14, 8, 48]} /><meshStandardMaterial color="#6f8980" roughness={1} /></mesh>
    <mesh position={[0, 8.28, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[1.46, 1.91, 16.5, 32]} />
      <meshStandardMaterial color="#e7d7b9" roughness={1} />
    </mesh>
    {masonry.map((brick, index) => <mesh key={index} position={[brick.x, brick.y, brick.z]} rotation={[0, -brick.x * 0.25, 0]}>
      <boxGeometry args={[brick.width, 0.115, 0.045]} />
      <meshStandardMaterial color={index % 3 ? '#bda98d' : '#cbb998'} transparent opacity={0.74} roughness={1} />
    </mesh>)}
    {vineCurves.map((curve, index) => <mesh key={index}>
      <tubeGeometry args={[curve, 100, 0.025, 5, false]} />
      <meshStandardMaterial color="#477447" roughness={1} />
    </mesh>)}
    {ivyLeaves.map((leaf, index) => <group key={index} position={[leaf.x, leaf.y, leaf.z]}>
      <mesh rotation={[0, index * 0.7, index * 0.37]} scale={[leaf.size, leaf.size * 0.52, 0.055]}>
        <sphereGeometry args={[1, 6, 5]} /><meshStandardMaterial color={index % 3 ? '#5c8a4c' : '#87a65c'} roughness={1} />
      </mesh>
      {leaf.flower && <mesh position={[0.04, 0.04, 0.08]}><sphereGeometry args={[0.075, 7, 5]} /><meshStandardMaterial color="#cc9aca" /></mesh>}
    </group>)}
    {ivyCanopy.map((leaf, index) => <group key={`canopy-${index}`} position={[leaf.x, leaf.y, leaf.z]}>
      <mesh rotation={[0, index * 0.4, index * 0.7]} scale={[leaf.size, leaf.size * 0.7, 0.06]}>
        <sphereGeometry args={[1, 6, 5]} /><meshStandardMaterial color={index % 4 ? '#4e7d46' : '#94ad61'} roughness={1} />
      </mesh>
      {leaf.flower && <mesh position={[0, 0.06, 0.07]}><sphereGeometry args={[0.08, 7, 5]} /><meshStandardMaterial color="#ce9bcd" /></mesh>}
    </group>)}
    <mesh position={[0, 16.23, 0]} castShadow><cylinderGeometry args={[2.9, 2.55, 0.55, 32]} /><meshStandardMaterial color="#6b6258" roughness={1} /></mesh>
    {Array.from({ length: 12 }, (_, index) => {
      const angle = index * Math.PI / 6;
      return <group key={index} rotation={[0, angle, 0]}>
        <mesh position={[0, 15.4, 2.25]} rotation={[-0.36, 0, 0]} castShadow><boxGeometry args={[0.19, 1.8, 0.25]} /><meshStandardMaterial color="#615146" /></mesh>
        <mesh position={[0, 16.45, 2.85]}><boxGeometry args={[0.44, 0.18, 0.32]} /><meshStandardMaterial color="#9a745c" /></mesh>
      </group>;
    })}
    {[16.72, 20.37].map(y => <mesh key={y} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[2.82, 0.13, 7, 48]} /><meshStandardMaterial color="#625347" />
    </mesh>)}
    {Array.from({ length: 7 }, (_, index) => {
      const angle = (index + 1) * Math.PI / 4 + Math.PI / 8;
      return <mesh key={index} position={[Math.sin(angle) * 2.79, 18.45, Math.cos(angle) * 2.79]} rotation={[0, angle, 0]}>
        <boxGeometry args={[0.15, 3.8, 0.2]} /><meshStandardMaterial color="#55473d" />
      </mesh>;
    })}
    {/* The projecting teal bay and the front window match the reference silhouette. */}
    <group position={[-1.38, 18.35, 2.6]}>
      <mesh position={[0, 0, 0.18]} castShadow><boxGeometry args={[1.35, 2.24, 0.55]} /><meshStandardMaterial color="#33594f" /></mesh>
      <mesh position={[0, 0.06, 0.48]}><boxGeometry args={[1.08, 1.84, 0.05]} /><meshStandardMaterial color="#d6eff0" emissive="#8bbfc0" emissiveIntensity={0.16} /></mesh>
      {[-0.33, 0.33].map(x => <mesh key={x} position={[x, 0.06, 0.52]}><boxGeometry args={[0.085, 1.9, 0.08]} /><meshStandardMaterial color="#28443f" /></mesh>)}
      <mesh position={[0, 1.13, 0.39]}><boxGeometry args={[1.5, 0.19, 0.75]} /><meshStandardMaterial color="#436e62" /></mesh>
      <mesh position={[0, -1.14, 0.39]}><boxGeometry args={[1.5, 0.19, 0.75]} /><meshStandardMaterial color="#436e62" /></mesh>
    </group>
    <mesh position={[0, 20.83, 0]} castShadow><cylinderGeometry args={[3.15, 3.4, 0.58, 32]} /><meshStandardMaterial color="#564067" roughness={1} /></mesh>
    <Roof position={[0, 21.05, 0]} radius={2.9} height={1.85} />
    <Roof position={[0.35, 22.34, -0.25]} radius={1.15} height={6.3} />
    <group position={[-2.05, 19.98, -0.8]}>
      <mesh position={[0, 0.65, 0]}><cylinderGeometry args={[0.85, 0.9, 1.5, 16]} /><meshStandardMaterial color="#dccaa7" /></mesh>
      <Roof position={[0, 1.32, 0]} radius={1.1} height={3.3} />
    </group>
    <group position={[2.45, 20.17, -0.6]}><Roof position={[0, 0, 0]} radius={0.78} height={2.3} /></group>

  </group>;
}

const START_POSITION = new Vector3(0.8, 1.7, 34);
const BASE_POSITION = new Vector3(0.8, 1.7, 3.3);
const WINDOW_POSITION = new Vector3(0.8, 18.45, 6.1);
const START_LOOK = new Vector3(0.8, 14, 0);
const BASE_LOOK = new Vector3(0.8, 2.3, 1.8);
const WINDOW_LOOK = new Vector3(0.8, 18.48, 3.26);

// Place the exterior doorway at the playable room's oak door.
const TOWER_OFFSET = new Vector3(-0.83, -17.275, 2.90);
const DOOR_THRESHOLD = 2.65;
const OUTSIDE_CAMERA_FOV = 68;
const INSIDE_POSITION = new Vector3(...TOWER_SPAWN).sub(TOWER_OFFSET);
const INSIDE_LOOK = INSIDE_POSITION.clone().add(new Vector3(0, 0, -1));
const UP = new Vector3(0, 1, 0);
const entryFacing = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(WINDOW_POSITION, WINDOW_LOOK, UP));
const insideFacing = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(INSIDE_POSITION, INSIDE_LOOK, UP));
const ENTRY_SECONDS = 1.65;

function CinematicCamera({ phase, movement, entry, onPhaseChange, onReachedWindow, onCrossed, onEntered }: {
  phase: IntroPhase;
  movement: React.RefObject<number>;
  entry: React.RefObject<number>;
  onPhaseChange: (phase: IntroPhase) => void;
  onReachedWindow: () => void;
  onCrossed: () => void;
  onEntered: () => void;
}) {
  const { camera } = useThree();
  const currentLook = useRef(START_LOOK.clone());
  const travel = useRef(0);
  const currentPhase = useRef<IntroPhase>('arrival');
  const crossed = useRef(false);
  useEffect(() => {
    camera.position.copy(START_POSITION).add(TOWER_OFFSET);
    camera.lookAt(START_LOOK.clone().add(TOWER_OFFSET));
    if (camera instanceof PerspectiveCamera) {
      camera.fov = OUTSIDE_CAMERA_FOV;
      camera.updateProjectionMatrix();
    }
  }, [camera]);
  useFrame((_, delta) => {
    if (phase === 'entering') {
      if (entry.current >= 1) return;
      entry.current = Math.min(1, entry.current + Math.min(delta, 0.1) / ENTRY_SECONDS);
      const step = MathUtils.smoothstep(entry.current, 0, 1);
      camera.position.lerpVectors(WINDOW_POSITION, INSIDE_POSITION, step).add(TOWER_OFFSET);
      camera.quaternion.slerpQuaternions(entryFacing, insideFacing, step);
      if (camera instanceof PerspectiveCamera) {
        camera.fov = MathUtils.lerp(OUTSIDE_CAMERA_FOV, TOWER_CAMERA_FOV, step);
        camera.updateProjectionMatrix();
      }
      if (!crossed.current && camera.position.z < DOOR_THRESHOLD + TOWER_OFFSET.z - 0.12) {
        crossed.current = true;
        onCrossed();
      }
      if (entry.current >= 1) onEntered();
      return;
    }
    if (travel.current >= 2 || movement.current === 0) return;
    const direction = movement.current;
    const onApproach = travel.current < 1 || (travel.current === 1 && direction < 0);
    const towerTravelSeconds = direction > 0 ? 3.2 : 5.5;
    const approachSeconds = direction > 0 ? 2.8 : 4.5;
    const duration = onApproach ? approachSeconds : towerTravelSeconds;
    travel.current = Math.max(0, Math.min(2, travel.current + direction * Math.min(delta, 0.1) / duration));
    const climbing = travel.current > 1;
    const t = climbing ? travel.current - 1 : travel.current;
    camera.position.lerpVectors(climbing ? BASE_POSITION : START_POSITION, climbing ? WINDOW_POSITION : BASE_POSITION, t).add(TOWER_OFFSET);
    currentLook.current.lerpVectors(climbing ? BASE_LOOK : START_LOOK, climbing ? WINDOW_LOOK : BASE_LOOK, t).add(TOWER_OFFSET);
    camera.lookAt(currentLook.current);
    if (travel.current >= 2) { onReachedWindow(); return; }
    const nextPhase: IntroPhase = travel.current === 0 ? 'arrival' : climbing ? 'climbing' : travel.current >= 0.99 ? 'at-base' : 'approaching';
    if (nextPhase !== currentPhase.current) {
      currentPhase.current = nextPhase;
      onPhaseChange(nextPhase);
    }
  });
  return null;
}

function OpeningScene({ phase, movement, inside, onPhaseChange, onReachedWindow, onCrossed, onEntered, onDoorClosed, onShattered }: {
  phase: IntroPhase;
  movement: React.RefObject<number>;
  inside: boolean;
  onPhaseChange: (phase: IntroPhase) => void;
  onReachedWindow: () => void;
  onCrossed: () => void;
  onEntered: () => void;
  onDoorClosed: () => void;
  onShattered: () => void;
}) {
  const entry = useRef(0);
  const doorClosing = phase === 'closing-door' || phase === 'dialogue' || phase === 'shattering';
  return <>
    {!inside && <>
      <color attach="background" args={['#b9b4c4']} />
      <fog attach="fog" args={['#b9b4c4', 48, 90]} />
      <ambientLight intensity={1.6} />
      <hemisphereLight args={['#f5e9dc', '#557165', 1.8]} />
    </>}
    <group position={TOWER_OFFSET}>
      {!inside && <>
        <directionalLight position={[-7, 18, 11]} intensity={3} castShadow shadow-mapSize={[1024, 1024]} />
        <mesh position={[0, -0.52, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[44, 64]} /><meshStandardMaterial color="#697c6d" side={DoubleSide} roughness={1} />
        </mesh>
        <TowerModel />
      </>}
      <TowerEntrance closing={doorClosing} onClosed={onDoorClosed} inside={inside} />
      <RapunzelAtWindow entry={entry} greeting={phase === 'at-window'} speaking={phase === 'dialogue'}
        shattering={phase === 'shattering'} onShattered={onShattered} />
    </group>
    <CinematicCamera phase={phase} movement={movement} entry={entry} onPhaseChange={onPhaseChange}
      onReachedWindow={onReachedWindow} onCrossed={onCrossed} onEntered={onEntered} />
  </>;
}

export function TowerIntro({ active, onComplete, onDissolved, renderScene }: {
  active: boolean;
  onComplete: () => void;
  onDissolved: () => void;
  renderScene: (inside: boolean, opening?: ReactNode) => ReactNode;
}) {
  const [inside, setInside] = useState(false);
  const [phase, setPhase] = useState<IntroPhase>('arrival');
  const [line, setLine] = useState(0);
  const movement = useRef(0);
  const pressedKeys = useRef(new Set<string>());
  const pointerDirection = useRef(0);
  const updateMovement = useCallback(() => {
    const up = pressedKeys.current.has('arrowup') || pressedKeys.current.has('w');
    const down = pressedKeys.current.has('arrowdown') || pressedKeys.current.has('s');
    movement.current = (Number(up) - Number(down)) || pointerDirection.current;
  }, []);
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!['arrowup', 'arrowdown', 'w', 's'].includes(key)) return;
      event.preventDefault();
      pressedKeys.current.add(key);
      updateMovement();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      pressedKeys.current.delete(event.key.toLowerCase());
      updateMovement();
    };
    const onBlur = () => { pressedKeys.current.clear(); pointerDirection.current = 0; updateMovement(); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [active, updateMovement]);
  const holdPointer = (direction: number) => (event: React.PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerDirection.current = direction;
    updateMovement();
  };
  const releasePointer = () => { pointerDirection.current = 0; updateMovement(); };
  const stepInside = useCallback(() => {
    setPhase(current => current === 'at-window' ? 'entering' : current);
  }, []);
  useEffect(() => {
    if (!active || phase !== 'at-window') return;
    const onStep = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== 'ArrowUp' && event.key.toLowerCase() !== 'w')) return;
      event.preventDefault();
      stepInside();
    };
    window.addEventListener('keydown', onStep);
    return () => window.removeEventListener('keydown', onStep);
  }, [active, phase, stepInside]);
  const nextLine = useCallback(() => {
    if (line < dialogue.length - 1) setLine(current => current + 1);
    else setPhase('shattering');
  }, [line]);
  useEffect(() => {
    if (!active || phase !== 'dialogue') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      nextLine();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, nextLine, phase]);
  const approachingDoor = phase === 'arrival' || phase === 'approaching' || phase === 'at-base' || phase === 'climbing';
  return <>
    {renderScene(!active || inside, active ? <OpeningScene phase={phase} movement={movement} inside={inside}
      onPhaseChange={setPhase} onReachedWindow={() => setPhase('at-window')}
      onCrossed={() => setInside(true)} onEntered={() => setPhase('closing-door')}
      onDoorClosed={() => setPhase('dialogue')} onShattered={onDissolved} /> : undefined)}
    {active && <div className="tower-intro-overlay">
      {!inside && <div className="intro-vignette" aria-hidden="true" />}
      {!inside && <div className="intro-heading"><span>Rapunzel’s Clock Tower</span>{(phase === 'arrival' || phase === 'approaching') && <small>The tower at dusk</small>}</div>}
      <button className="intro-skip" onClick={onComplete}>Skip introduction</button>
      {approachingDoor && <div className="intro-controls">
        <p>{phase === 'arrival' ? 'Rapunzel’s long brown braid hangs from the tower. Walk toward it.' : phase === 'approaching' ? 'Keep walking toward the braid.' : phase === 'at-base' ? 'You reached her braid. Climb to the open door.' : 'Climb up her braid to reach the open door.'}</p>
        <div className="intro-controls__buttons">
          <button onPointerDown={holdPointer(1)} onPointerUp={releasePointer} onPointerCancel={releasePointer}>↑ <span>Hold to move / climb</span></button>
          <button onPointerDown={holdPointer(-1)} onPointerUp={releasePointer} onPointerCancel={releasePointer}>↓ <span>Hold to back up / descend</span></button>
        </div>
        <small>Keyboard: ↑ / W forward · ↓ / S back</small>
      </div>}
      {phase === 'at-window' && <div className="intro-controls intro-talk">
        <button className="primary" autoFocus onClick={stepInside}>Step inside</button>
        <small>Press ↑ or W to step through the oak door.</small>
      </div>}
      {phase === 'dialogue' && <section className="conversation-card" aria-label="Rapunzel speaks">
        <h2>Rapunzel</h2>
        <p aria-live="polite">{dialogue[line]}</p>
        <div className="conversation-actions">
          <span>Line {line + 1} of {dialogue.length}</span>
          <button className="primary" type="button" autoFocus onClick={nextLine}>
            Continue
          </button>
        </div>
      </section>}
    </div>}
  </>;
}
