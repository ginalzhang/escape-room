import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DoubleSide, MathUtils, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';

import { towerIntroDialogue as dialogue } from '../data/rapunzelRoom';
import { RapunzelAtWindow } from './RapunzelAtWindow';
import { TowerEntrance } from './TowerEntrance';
import { TowerExterior } from './TowerExterior';
import { TOWER_CAMERA_FOV, TOWER_SPAWN } from './TowerScene';

type IntroPhase = 'arrival' | 'approaching' | 'at-base' | 'climbing' | 'at-window' | 'entering' | 'closing-door' | 'dialogue' | 'shattering';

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
        <TowerExterior />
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
