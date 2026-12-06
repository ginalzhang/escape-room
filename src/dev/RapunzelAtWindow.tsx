import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, BufferGeometry, Group, MathUtils, Mesh, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RapunzelFigure } from './RapunzelFigure';
import { RapunzelFragments } from './RapunzelFragments';

const DOORWAY_POSITION = new Vector3(0.72, 18.445, 3.27);
// The door swings into the space near z=2.65. Leave Rapunzel well past its reach.
const INSIDE_POSITION = new Vector3(1.56, 18.445, -2.13);
const BRAID_ORIGIN: [number, number, number] = [0.102, 0.92, -0.115];

// The upper lock begins under the sculpted hair and shares the figure's origin.
const braidPath = new CatmullRomCurve3([
  new Vector3(...BRAID_ORIGIN),
  new Vector3(0.165, 0.79, -0.11),
  new Vector3(0.193, 0.62, -0.08),
  new Vector3(0.21, 0.335, -0.07),
  new Vector3(0.21, 0.125, -0.03),
  new Vector3(0.20, -0.095, 0.01),
  new Vector3(0.27, -0.475, 0.11),
  new Vector3(0.44, -1.115, 0.32),
  new Vector3(0.38, -1.895, 0.04),
  new Vector3(0.33, -5.245, -0.55),
  new Vector3(-0.09, -8.945, -0.89),
  new Vector3(0.09, -12.845, -1.27),
  new Vector3(0.26, -17.295, -1.64),
]);

const indoorBraid = new CatmullRomCurve3([
  new Vector3(...BRAID_ORIGIN),
  new Vector3(0.194, 0.66, -0.10),
  new Vector3(0.244, 0.32, -0.08),
  new Vector3(0.259, -0.019, -0.045),
  new Vector3(0.222, -0.34, -0.02),
  new Vector3(0.215, -0.67, 0.02),
  new Vector3(0.13, -0.99, 0.025),
]);

const strandTints = ['#4d1d15', '#662919', '#572117', '#74311e', '#60271a'];

function makeBraidShape(path: CatmullRomCurve3, turns: number, shortened: boolean) {
  const strands = strandTints.map((_, strand) => {
    const curve = new CatmullRomCurve3(Array.from({ length: 112 }, (_, step) => {
      const t = step / 111;
      const plait = Math.max(0, t - 0.085) / 0.915;
      const coil = plait * Math.PI * 2 * turns + strand * Math.PI * 2 / strandTints.length;
      const spread = Math.min(1, t / 0.14) * (0.1 + 0.065 * Math.sin(t * Math.PI));
      const root = path.getPointAt(t);
      const spreadScale = shortened ? 0.65 * (1 - t ** 5 * 0.7) : 1;
      root.x += Math.sin(coil) * spread * spreadScale;
      root.z += Math.cos(coil) * spread * spreadScale;
      return root;
    }));
    const segments = 180;
    const sides = 8;
    const tube = new TubeGeometry(curve, segments, strand === 0 ? 0.13 : 0.083, sides, false);
    const positions = tube.getAttribute('position');
    const vertex = new Vector3();
    for (let ring = 0; ring <= segments; ring += 1) {
      const t = ring / segments;
      const center = curve.getPointAt(t);
      const entry = Math.min(1, t / 0.115);
      const width = (0.16 + 0.84 * entry * (2 - entry)) * (shortened ? 0.76 * (1 - t ** 5 * 0.79) : 1);
      for (let side = 0; side <= sides; side += 1) {
        const position = ring * (sides + 1) + side;
        vertex.fromBufferAttribute(positions, position).lerp(center, 1 - width);
        positions.setXYZ(position, vertex.x, vertex.y, vertex.z);
      }
    }
    return tube;
  });
  const geometry = mergeGeometries(strands, true);
  strands.forEach(strand => strand.dispose());
  return geometry?.translate(-BRAID_ORIGIN[0], -BRAID_ORIGIN[1], -BRAID_ORIGIN[2]);
}

function makeBraidGeometry(): BufferGeometry | undefined {
  const geometry = makeBraidShape(braidPath, 14, false);
  const shorter = makeBraidShape(indoorBraid, 2.8, true);
  if (geometry && shorter) {
    geometry.morphAttributes.position = [shorter.getAttribute('position')];
    geometry.morphAttributes.normal = [shorter.getAttribute('normal')];
  }
  shorter?.dispose();
  return geometry;
}

export function RapunzelAtWindow({ entry, greeting, speaking, shattering, onShattered }: {
  entry: React.RefObject<number>;
  greeting: boolean;
  speaking: boolean;
  shattering: boolean;
  onShattered: () => void;
}) {
  const actor = useRef<Group>(null);
  const figure = useRef<Group>(null);
  const braid = useRef<Mesh>(null);
  const geometry = useMemo(makeBraidGeometry, []);
  useEffect(() => () => geometry?.dispose(), [geometry]);

  useFrame(() => {
    if (!actor.current || !braid.current) return;
    const step = MathUtils.smoothstep(entry.current, 0.05, 0.7);
    const turn = MathUtils.smoothstep(entry.current, 0.5, 0.97);
    actor.current.position.lerpVectors(DOORWAY_POSITION, INSIDE_POSITION, step);
    actor.current.rotation.y = -0.35 * turn;
    if (braid.current.morphTargetInfluences) braid.current.morphTargetInfluences[0] = step;
  });

  return <group name="Rapunzel" ref={actor} position={DOORWAY_POSITION}>
    <group ref={figure}>
      <mesh ref={braid} args={[geometry]} position={BRAID_ORIGIN}>
        {strandTints.map((tint, index) => <meshStandardMaterial key={tint} attach={`material-${index}`}
          color={tint} roughness={0.79} />)}
      </mesh>
      <RapunzelFigure greeting={greeting} speaking={speaking} />
    </group>
    {shattering && <RapunzelFragments source={figure} onComplete={onShattered} />}
  </group>;
}
