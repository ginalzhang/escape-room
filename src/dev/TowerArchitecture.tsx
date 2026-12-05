import type { ReactNode } from 'react';
import { CatmullRomCurve3, DoubleSide, Vector3 } from 'three';

const WOOD = '#4b3029';
const WOOD_LIGHT = '#754b39';
const TERRACOTTA = '#af684e';
const stairSteps = Array.from({ length: 12 }, (_, index) => ({
  angle: 0.64 + index * 0.145,
  height: 0.2 + index * 0.215,
}));
const stairRail = new CatmullRomCurve3(stairSteps.map(step =>
  new Vector3(Math.sin(step.angle) * 3.62, step.height + 0.82, Math.cos(step.angle) * 3.62),
));

function FloorPattern() {
  const tileColors = ['#a8523e', '#c47350', '#b35e42', '#d0885b', '#9f5945', '#bf7657'];
  const tileRings = [[0.52, 1.55, 12], [1.58, 2.8, 18], [2.83, 4.07, 24], [4.1, 5.08, 30]];
  const petals = Array.from({ length: 8 }, (_, index) => index * Math.PI / 4);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.013, 0]}>
      <circleGeometry args={[5.1, 48]} /><meshStandardMaterial color={TERRACOTTA} roughness={1} />
    </mesh>
    {tileRings.flatMap(([inner, outer, count], ring) => Array.from({ length: count }, (_, index) => {
      const segment = Math.PI * 2 / count;
      return <mesh key={`${ring}-${index}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.024, 0]}>
        <ringGeometry args={[inner + 0.025, outer - 0.025, 4, 1, index * segment + 0.012, segment - 0.024]} />
        <meshStandardMaterial color={tileColors[(index * 3 + ring * 2 + Math.floor(index / 4)) % tileColors.length]} roughness={0.95} side={DoubleSide} />
      </mesh>;
    }))}
    {petals.map(angle => <mesh key={angle} position={[Math.sin(angle) * 0.77, 0.033, Math.cos(angle) * 0.77]} rotation={[-Math.PI / 2, 0, -angle]} scale={[0.58, 0.98, 1]}>
      <circleGeometry args={[0.43, 20]} /><meshStandardMaterial color="#efdca4" />
    </mesh>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.037, 0]}>
      <circleGeometry args={[0.25, 24]} /><meshStandardMaterial color="#d8a856" />
    </mesh>
  </group>;
}

function TimberArches() {
  return <group>
    {[-3.35, 1.65].map(z => <group key={z} position={[0, 0, z]}>
      <mesh position={[-2.65, 2.5, 0]}><boxGeometry args={[0.17, 5, 0.2]} /><meshStandardMaterial color={WOOD} /></mesh>
      <mesh position={[2.65, 2.5, 0]}><boxGeometry args={[0.17, 5, 0.2]} /><meshStandardMaterial color={WOOD} /></mesh>
      <mesh position={[0, 2.58, 0]}><torusGeometry args={[2.65, 0.13, 7, 48, Math.PI]} /><meshStandardMaterial color={WOOD} /></mesh>
      <mesh position={[0, 5.14, 0]}><boxGeometry args={[5.55, 0.19, 0.22]} /><meshStandardMaterial color={WOOD} /></mesh>
    </group>)}
    <mesh position={[0, 5.15, 0]}><boxGeometry args={[0.2, 0.3, 10.2]} /><meshStandardMaterial color={WOOD} /></mesh>
  </group>;
}

function Balcony() {
  const balusters = Array.from({ length: 16 }, (_, index) => -2.65 + index * 0.3);
  return <group>
    <mesh position={[0, 2.88, -3.75]}><boxGeometry args={[6.15, 0.22, 1.85]} /><meshStandardMaterial color={WOOD_LIGHT} /></mesh>
    <mesh position={[0, 2.7, -3.75]}><boxGeometry args={[6.25, 0.18, 1.9]} /><meshStandardMaterial color={WOOD} /></mesh>
    <mesh position={[3.12, 2.88, -2.98]}><boxGeometry args={[0.9, 0.22, 1.05]} /><meshStandardMaterial color={WOOD_LIGHT} /></mesh>
    <mesh position={[-0.45, 3.85, -2.84]}><boxGeometry args={[5.0, 0.13, 0.18]} /><meshStandardMaterial color={WOOD_LIGHT} /></mesh>
    <mesh position={[-0.45, 3.03, -2.84]}><boxGeometry args={[5.0, 0.1, 0.17]} /><meshStandardMaterial color={WOOD} /></mesh>
    {balusters.map(x => <group key={x} position={[x, 3.41, -2.84]}>
      <mesh><cylinderGeometry args={[0.045, 0.08, 0.72, 8]} /><meshStandardMaterial color={WOOD_LIGHT} /></mesh>
      <mesh position={[0, 0.22, 0]}><sphereGeometry args={[0.085, 8, 8]} /><meshStandardMaterial color="#a77352" /></mesh>
    </group>)}
    {[-2.9, 2.05].map(x => <mesh key={x} position={[x, 3.45, -2.84]}>
      <boxGeometry args={[0.18, 1.14, 0.2]} /><meshStandardMaterial color={WOOD_LIGHT} />
    </mesh>)}
    {/* The upper door is scenery; the puzzle exit remains downstairs. */}
    <mesh position={[0, 4.1, -5.01]}><boxGeometry args={[1.33, 2.36, 0.12]} /><meshStandardMaterial color={WOOD} /></mesh>
    <mesh position={[0, 4.1, -4.93]}><boxGeometry args={[1.12, 2.2, 0.08]} /><meshStandardMaterial color="#352721" /></mesh>
    <mesh position={[0.39, 4.09, -4.86]}><sphereGeometry args={[0.07, 8, 8]} /><meshStandardMaterial color="#d6a357" /></mesh>
  </group>;
}

function Staircase() {
  return <group>
    {stairSteps.map((step, index) => <group key={index} position={[Math.sin(step.angle) * 4.2, step.height, Math.cos(step.angle) * 4.2]} rotation={[0, step.angle, 0]}>
      <mesh><boxGeometry args={[1.28, 0.19, 0.92]} /><meshStandardMaterial color="#734c40" /></mesh>
      <mesh position={[0, 0.105, 0]}><boxGeometry args={[1.29, 0.035, 0.93]} /><meshStandardMaterial color="#9b6a57" /></mesh>
      <mesh position={[0, -step.height / 2, 0.35]}><boxGeometry args={[1.27, step.height, 0.16]} /><meshStandardMaterial color={WOOD} /></mesh>
      <mesh position={[0, 0.48, -0.49]}><cylinderGeometry args={[0.055, 0.075, 0.96, 8]} /><meshStandardMaterial color={WOOD_LIGHT} /></mesh>
      <mesh position={[0, 0.92, -0.49]}><sphereGeometry args={[0.09, 8, 8]} /><meshStandardMaterial color="#a77352" /></mesh>
    </group>)}
    <mesh><tubeGeometry args={[stairRail, 80, 0.075, 8, false]} /><meshStandardMaterial color={WOOD_LIGHT} /></mesh>
  </group>;
}

function Window({ x, z }: { x: number; z: number }) {
  return <group position={[x, 3.94, z]}>
    <mesh><boxGeometry args={[0.66, 1.45, 0.13]} /><meshStandardMaterial color={WOOD} /></mesh>
    <mesh position={[0, 0, 0.075]}><planeGeometry args={[0.48, 1.27]} /><meshStandardMaterial color="#fff4c5" emissive="#f8d98c" emissiveIntensity={0.4} side={DoubleSide} /></mesh>
    <mesh position={[0, 0, 0.085]}><boxGeometry args={[0.055, 1.3, 0.02]} /><meshStandardMaterial color={WOOD} /></mesh>
    <mesh position={[0, 0.1, 0.085]}><boxGeometry args={[0.52, 0.05, 0.02]} /><meshStandardMaterial color={WOOD} /></mesh>
  </group>;
}

function Curtains() {
  return <group>
    <mesh position={[0, 2.55, -4.76]}><boxGeometry args={[3.05, 0.11, 0.11]} /><meshStandardMaterial color={WOOD} /></mesh>
    {[-1.22, 1.22].map(x => <group key={x} position={[x, 1.45, -4.75]}>
      <mesh><boxGeometry args={[0.53, 2.12, 0.1]} /><meshStandardMaterial color="#6d4b6b" side={DoubleSide} /></mesh>
      <mesh position={[0, -0.2, 0.08]}><boxGeometry args={[0.59, 0.12, 0.06]} /><meshStandardMaterial color="#c59a63" /></mesh>
    </group>)}
  </group>;
}

function PottedPlant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}>
    <mesh position={[0, 0.18, 0]}><cylinderGeometry args={[0.28, 0.18, 0.36, 10]} /><meshStandardMaterial color="#9b6348" /></mesh>
    <mesh position={[0, 0.64, 0]}><cylinderGeometry args={[0.035, 0.045, 0.63, 6]} /><meshStandardMaterial color="#556742" /></mesh>
    {[-0.65, 0, 0.7].map((angle, index) => <mesh key={index} position={[Math.sin(angle) * 0.2, 0.78 + index * 0.08, Math.cos(angle) * 0.15]} rotation={[0, angle, 0]}>
      <sphereGeometry args={[0.32, 8, 6]} /><meshStandardMaterial color={index === 1 ? '#708347' : '#597449'} roughness={1} />
    </mesh>)}
  </group>;
}

function Bookcase({ children }: { children?: ReactNode }) {
  const bookColors = ['#855d4f', '#c0a66d', '#6e7656', '#9b756a', '#d1b98b'];
  return <group position={[-4.25, 0, -2.5]} rotation={[0, -0.48, 0]}>
    <mesh position={[0, 1.27, 0]}><boxGeometry args={[1.05, 2.5, 0.43]} /><meshStandardMaterial color={WOOD} /></mesh>
    {[0.5, 1.14, 1.78].map(y => <mesh key={y} position={[0, y, 0.24]}><boxGeometry args={[0.96, 0.08, 0.55]} /><meshStandardMaterial color={WOOD_LIGHT} /></mesh>)}
    {children}
    {bookColors.map((color, i) => <mesh key={i} position={[-0.35 + i * 0.17, 1.48, 0.28]}>
      <boxGeometry args={[0.13, 0.48 + (i % 2) * 0.09, 0.28]} /><meshStandardMaterial color={color} />
    </mesh>)}
  </group>;
}

function Furnishings({ lockbox }: { lockbox?: ReactNode }) {
  return <group>
    <Bookcase>{lockbox}</Bookcase>
    <PottedPlant position={[-3.3, 0, -3.4]} scale={0.75} />
    <PottedPlant position={[2.55, 2.98, -3.95]} scale={0.7} />
    <PottedPlant position={[-2.55, 2.98, -3.95]} scale={0.6} />
    <mesh position={[-1.65, 0.5, 1.2]} rotation={[0, 0.35, 0]}><boxGeometry args={[0.55, 0.12, 0.56]} /><meshStandardMaterial color={WOOD_LIGHT} /></mesh>
    <mesh position={[-1.65, 0.91, 1.5]} rotation={[0, 0.35, 0]}><boxGeometry args={[0.55, 0.78, 0.1]} /><meshStandardMaterial color={WOOD} /></mesh>
    <mesh position={[-1.65, 0.27, 1.2]}><boxGeometry args={[0.42, 0.48, 0.42]} /><meshStandardMaterial color={WOOD} /></mesh>
    <mesh position={[0.32, 0.91, 0.15]} rotation={[0, 0.3, 0]}><boxGeometry args={[0.27, 0.035, 0.34]} /><meshStandardMaterial color="#e6d5ae" /></mesh>
    <mesh position={[-0.27, 0.92, -0.12]}><cylinderGeometry args={[0.12, 0.17, 0.13, 10]} /><meshStandardMaterial color="#c5a168" /></mesh>
  </group>;
}

export function TowerArchitecture({ lockbox }: { lockbox?: ReactNode }) {
  return <group>
    <FloorPattern />
    <TimberArches />
    <Balcony />
    <Staircase />
    <Window x={-3.65} z={-3.35} />
    <Window x={3.65} z={-3.35} />
    <Curtains />
    <Furnishings lockbox={lockbox} />
  </group>;
}
