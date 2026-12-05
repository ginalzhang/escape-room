import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { CanvasTexture, CatmullRomCurve3, DoubleSide, MeshBasicMaterial, SRGBColorSpace, TextureLoader, Vector3 } from 'three';

type IntroPhase = 'arrival' | 'approaching' | 'at-base' | 'climbing' | 'dialogue' | 'dissolving';

const dialogue = [
  'You found my tower. I feared the path had forgotten me.',
  'The blue braid brought you here. I can only stay long enough to show you the way.',
  'Walk with W, A, S, and D. Move the mouse to look. Aim at an object and click to inspect it. Press Esc to free the mouse.',
  'Start with the painted mural. Its clues lead through the chest, the clock, and the music box.',
  'Find the golden key and open the door before the final chime. Perhaps I’m only a memory now. If I fade, keep going.',
];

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

const hairStrands = Array.from({ length: 5 }, (_, strand) => {
  const points = Array.from({ length: 32 }, (_, step) => {
    const t = step / 31;
    const coil = t * Math.PI * 28 + strand * Math.PI * 2 / 5;
    const taper = 0.12 + 0.09 * Math.sin(t * Math.PI);
    return new Vector3(
      0.8 + 0.3 * Math.sin(t * 7) + Math.sin(coil) * taper,
      18.25 - t * 17.1,
      3.03 - t * 1.4 + Math.cos(coil) * taper,
    );
  });
  return new CatmullRomCurve3(points);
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

function Ghost({ phase }: { phase: IntroPhase }) {
  const texture = useLoader(TextureLoader, '/ghost-rapunzel.svg');
  const material = useRef<MeshBasicMaterial>(null);
  useFrame((_, delta) => {
    if (!material.current) return;
    const target = phase === 'dialogue' ? 0.78 : 0;
    material.current.opacity += (target - material.current.opacity) * Math.min(1, delta * (phase === 'dissolving' ? 1.3 : 3));
  });
  return <mesh position={[0.8, 18.42, 3.22]}>
    <planeGeometry args={[1.75, 2.05]} />
    <meshBasicMaterial ref={material} map={texture} transparent opacity={0} depthWrite={false} side={DoubleSide} toneMapped={false} />
  </mesh>;
}

function TowerModel({ phase }: { phase: IntroPhase }) {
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
    <mesh position={[0, 18.5, 0]} castShadow receiveShadow><cylinderGeometry args={[2.78, 2.78, 4.0, 32]} /><meshStandardMaterial color="#dfcba8" roughness={1} /></mesh>
    {[16.72, 20.37].map(y => <mesh key={y} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[2.82, 0.13, 7, 48]} /><meshStandardMaterial color="#625347" />
    </mesh>)}
    {Array.from({ length: 8 }, (_, index) => {
      const angle = index * Math.PI / 4 + Math.PI / 8;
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
    <group position={[0.8, 18.46, 2.8]}>
      <mesh><boxGeometry args={[1.7, 2.32, 0.18]} /><meshStandardMaterial color="#765746" /></mesh>
      <mesh position={[0, 0, 0.12]}><boxGeometry args={[1.42, 2.07, 0.08]} /><meshStandardMaterial color="#27374a" /></mesh>
      <mesh position={[0, -1.26, 0.42]}><boxGeometry args={[1.95, 0.17, 0.68]} /><meshStandardMaterial color="#8a765e" /></mesh>
      <mesh position={[0, 1.24, 0.15]}><boxGeometry args={[1.95, 0.19, 0.33]} /><meshStandardMaterial color="#6e594b" /></mesh>
    </group>
    <mesh position={[0, 20.83, 0]} castShadow><cylinderGeometry args={[3.15, 3.4, 0.58, 32]} /><meshStandardMaterial color="#564067" roughness={1} /></mesh>
    <Roof position={[0, 21.05, 0]} radius={2.9} height={1.85} />
    <Roof position={[0.35, 22.34, -0.25]} radius={1.15} height={6.3} />
    <group position={[-2.05, 19.98, -0.8]}>
      <mesh position={[0, 0.65, 0]}><cylinderGeometry args={[0.85, 0.9, 1.5, 16]} /><meshStandardMaterial color="#dccaa7" /></mesh>
      <Roof position={[0, 1.32, 0]} radius={1.1} height={3.3} />
    </group>
    <group position={[2.45, 20.17, -0.6]}><Roof position={[0, 0, 0]} radius={0.78} height={2.3} /></group>
    {hairStrands.map((curve, index) => <mesh key={index}>
      <tubeGeometry args={[curve, 180, index === 0 ? 0.075 : 0.046, 6, false]} />
      <meshStandardMaterial color={index % 2 ? '#a9e2ff' : '#82c6f4'} emissive="#6ebeff" emissiveIntensity={phase === 'climbing' ? 0.9 : 0.55} transparent opacity={0.49} depthWrite={false} />
    </mesh>)}
    <Ghost phase={phase} />
  </group>;
}

function CinematicCamera({ phase, onReached }: { phase: IntroPhase; onReached: (phase: IntroPhase) => void }) {
  const { camera } = useThree();
  const start = useRef(new Vector3(0, 13.5, 36));
  const startLook = useRef(new Vector3(0, 14.8, 0));
  const currentLook = useRef(new Vector3(0, 14.8, 0));
  const progress = useRef(0);
  const reached = useRef(false);
  useEffect(() => {
    if (phase === 'arrival') {
      camera.position.set(0, 13.5, 36);
      currentLook.current.set(0, 14.8, 0);
      camera.lookAt(currentLook.current);
    }
    start.current.copy(camera.position);
    startLook.current.copy(currentLook.current);
    progress.current = 0;
    reached.current = false;
  }, [camera, phase]);
  useFrame((_, delta) => {
    if (phase !== 'approaching' && phase !== 'climbing') return;
    const duration = phase === 'approaching' ? 3.6 : 4.4;
    progress.current = Math.min(1, progress.current + Math.min(delta, 0.1) / duration);
    const t = progress.current * progress.current * (3 - 2 * progress.current);
    const destination = phase === 'approaching' ? new Vector3(0.8, 3.1, 10) : new Vector3(0.8, 18.2, 6.4);
    const lookDestination = phase === 'approaching' ? new Vector3(0.8, 11.2, 0) : new Vector3(0.8, 18.5, 2.5);
    camera.position.lerpVectors(start.current, destination, t);
    currentLook.current.lerpVectors(startLook.current, lookDestination, t);
    camera.lookAt(currentLook.current);
    if (progress.current >= 1 && !reached.current) { reached.current = true; onReached(phase); }
  });
  return null;
}

function ExteriorScene({ phase, onReached }: { phase: IntroPhase; onReached: (phase: IntroPhase) => void }) {
  return <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 13.5, 36], fov: 48, near: 0.1, far: 100 }}>
    <color attach="background" args={['#b9b4c4']} />
    <fog attach="fog" args={['#b9b4c4', 48, 90]} />
    <ambientLight intensity={1.6} />
    <hemisphereLight args={['#f5e9dc', '#557165', 1.8]} />
    <directionalLight position={[-7, 18, 11]} intensity={3} castShadow shadow-mapSize={[1024, 1024]} />
    <mesh position={[0, -0.52, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[44, 64]} /><meshStandardMaterial color="#697c6d" side={DoubleSide} roughness={1} />
    </mesh>
    <TowerModel phase={phase} />
    <CinematicCamera phase={phase} onReached={onReached} />
  </Canvas>;
}

export function TowerIntro({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<IntroPhase>('arrival');
  const [line, setLine] = useState(0);
  const onReached = useCallback((reachedPhase: IntroPhase) => {
    if (reachedPhase === 'approaching') setPhase('at-base');
    if (reachedPhase === 'climbing') setPhase('dialogue');
  }, []);
  const nextLine = useCallback(() => {
    if (line < dialogue.length - 1) setLine(current => current + 1);
    else setPhase('dissolving');
  }, [line]);
  useEffect(() => {
    if (phase !== 'dialogue') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      nextLine();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextLine, phase]);
  useEffect(() => {
    if (phase !== 'dissolving') return;
    const timeout = window.setTimeout(onComplete, 1900);
    return () => window.clearTimeout(timeout);
  }, [onComplete, phase]);
  return <div className={`tower-intro tower-intro--${phase}`}>
    <div className="intro-scene"><ExteriorScene phase={phase} onReached={onReached} /></div>
    <div className="intro-vignette" aria-hidden="true" />
    {(phase === 'dialogue' || phase === 'dissolving') && <div className={`intro-window-ghost ${phase === 'dissolving' ? 'is-dissolving' : ''}`} aria-hidden="true"><img src="/ghost-rapunzel.svg" alt="" /></div>}
    <div className="intro-heading"><span>Rapunzel’s Clock Tower</span><small>{phase === 'arrival' || phase === 'approaching' ? 'The tower at dusk' : 'A voice in the window'}</small></div>
    <button className="intro-skip" onClick={onComplete}>Skip introduction</button>
    {phase === 'arrival' && <div className="intro-action"><p>A pale blue braid trails from the highest window.</p><button onClick={() => setPhase('approaching')}>Approach the tower <span aria-hidden="true">→</span></button></div>}
    {phase === 'at-base' && <div className="intro-action"><p>The braid glimmers like moonlight. It feels almost weightless.</p><button onClick={() => setPhase('climbing')}>Climb the spectral hair <span aria-hidden="true">↑</span></button></div>}
    {(phase === 'approaching' || phase === 'climbing') && <p className="intro-motion-caption">{phase === 'approaching' ? 'Following the path to the tower…' : 'Climbing toward the window…'}</p>}
    {(phase === 'dialogue' || phase === 'dissolving') && <section className="ghost-dialogue" aria-label="Rapunzel speaks">
      <div className="ghost-dialogue__name">RAPUNZEL</div>
      <div className={`ghost-dialogue__portrait ${phase === 'dissolving' ? 'is-dissolving' : ''}`}><img src="/ghost-rapunzel.svg" alt="Spectral Rapunzel, with translucent blue hair" /></div>
      <p aria-live="polite">{phase === 'dissolving' ? '…' : dialogue[line]}</p>
      {phase === 'dialogue' && <button className="ghost-dialogue__next" onClick={nextLine} aria-label="Continue Rapunzel’s dialogue"><span aria-hidden="true">➜</span><small>{line + 1} / {dialogue.length}</small></button>}
    </section>}
  </div>;
}
