import { memo, useEffect, useMemo, useRef } from 'react';
import { useLoader } from '@react-three/fiber';
import { Color, InstancedMesh, Object3D, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';
import { ARENA } from '../../game/encounterGeometry';
import { Book, Tube } from './art';
import woodUrl from '../../../assets/basement/oak-grain.png';
import stoneUrl from '../../../assets/basement/cellar-stone.png';

const HALF_WIDTH = ARENA.halfWidth + 3.2;
const DEPTH = ARENA.back + 18.5;
const CENTER_Z = (ARENA.back - 4.5) / 2;
const SIDE_OFFSET = HALF_WIDTH - 11.3;
const BEAMS = [-7.5, 0, 7.5, 15];

function LibraryBooks() {
  const covers = useRef<InstancedMesh>(null);
  const bands = useRef<InstancedMesh>(null);
  useEffect(() => {
    if (!covers.current || !bands.current) return;
    const dummy = new Object3D(), color = new Color();
    const colors = ['#805341', '#364d4e', '#644153', '#8e7045', '#494139', '#746450'];
    let n = 0;
    for (const side of [-1, 1]) for (let row = 0; row < 4; row++) for (let col = 0; col < 18; col++) {
      const height = 0.55 + ((col * 7 + row * 3) % 5) * 0.09;
      dummy.position.set(side * 5.8 + (col - 8.5) * 0.27, 0.65 + row * 1.16 + height / 2, -10.15);
      dummy.rotation.set(0, 0, (col % 8 === 0 ? 0.08 : 0));
      dummy.scale.set(0.22, height, 0.65);
      dummy.updateMatrix(); covers.current.setMatrixAt(n, dummy.matrix); covers.current.setColorAt(n, color.set(colors[(col + row * 2) % colors.length]));
      for (let band = 0; band < 2; band++) {
        dummy.position.y = 0.65 + row * 1.16 + height * (band ? 0.8 : 0.2);
        dummy.position.z = -9.815;
        dummy.scale.set(0.225, 0.018, 0.014);
        dummy.updateMatrix(); bands.current.setMatrixAt(n * 2 + band, dummy.matrix);
      }
      n++;
    }
    covers.current.instanceMatrix.needsUpdate = true;
    if (covers.current.instanceColor) covers.current.instanceColor.needsUpdate = true;
    bands.current.instanceMatrix.needsUpdate = true;
  }, []);
  return <>
    <instancedMesh ref={covers} args={[undefined, undefined, 144]}><boxGeometry /><meshStandardMaterial roughness={0.93} /></instancedMesh>
    <instancedMesh ref={bands} args={[undefined, undefined, 288]}><boxGeometry /><meshStandardMaterial color="#b18b4f" metalness={0.35} roughness={0.6} /></instancedMesh>
  </>;
}

export const Basement = memo(function Basement() {
  const [wood, stone] = useLoader(TextureLoader, [woodUrl, stoneUrl]);
  const [floorMap, wallMap] = useMemo(() => {
    const floor = wood.clone(), wall = stone.clone();
    for (const texture of [floor, wall]) {
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
      texture.needsUpdate = true;
    }
    floor.repeat.set(4 * HALF_WIDTH * 2 / 23, 4 * DEPTH / 25); wall.repeat.set(3 * HALF_WIDTH * 2 / 23, 2);
    return [floor, wall];
  }, [wood, stone]);
  useEffect(() => () => { floorMap.dispose(); wallMap.dispose(); }, [floorMap, wallMap]);
  return <group>
    <mesh position={[0, 0, CENTER_Z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[HALF_WIDTH * 2 + 0.4, DEPTH]} />
      <meshStandardMaterial map={floorMap} bumpMap={floorMap} bumpScale={0.045} roughness={0.74} color="#b8a38c" />
    </mesh>
    <mesh position={[0, 4.5, -11]} receiveShadow><boxGeometry args={[HALF_WIDTH * 2, 9, 0.5]} /><meshStandardMaterial map={wallMap} bumpMap={wallMap} bumpScale={0.12} roughness={0.95} color="#9f9291" /></mesh>
    {[-1, 1].map(side => <group key={side}>
      <mesh position={[side * HALF_WIDTH, 4.5, CENTER_Z]} receiveShadow><boxGeometry args={[0.5, 9, DEPTH]} /><meshStandardMaterial map={wallMap} bumpMap={wallMap} bumpScale={0.1} roughness={0.95} color="#938989" /></mesh>
      <group position={[side * 5.8, 0, -10.3]}>
        <mesh position={[0, 2.9, -0.2]}><boxGeometry args={[5.4, 5.8, 0.35]} /><meshStandardMaterial color="#35262b" /></mesh>
        {[0.6, 1.76, 2.92, 4.08, 5.3].map(y => <mesh key={y} position={[0, y, 0.15]} castShadow><boxGeometry args={[5.45, 0.12, 1.05]} /><meshStandardMaterial color="#614233" map={wood} /></mesh>)}
        {[-2.7, 2.7].map(x => <mesh key={x} position={[x, 2.85, 0.28]} castShadow><boxGeometry args={[0.18, 5.65, 0.3]} /><meshStandardMaterial color="#7c5639" map={wood} /></mesh>)}
        <mesh position={[0, 5.56, 0.28]}><boxGeometry args={[5.8, 0.22, 0.5]} /><meshStandardMaterial color="#87603d" map={wood} /></mesh>
      </group>
      {BEAMS.map(z => <group key={z} position={[side * (HALF_WIDTH - 0.2), 0, z]}>
        <mesh position={[0, 3.8, 0]} castShadow receiveShadow><cylinderGeometry args={[0.35, 0.47, 7.6, 10]} /><meshStandardMaterial color="#968878" map={stone} bumpMap={stone} bumpScale={0.08} /></mesh>
        {[0.25, 6.9, 7.4].map(y => <mesh key={y} position={[0, y, 0]} castShadow><boxGeometry args={[1.1, 0.28, 1.1]} /><meshStandardMaterial color="#b5a18b" /></mesh>)}
        <mesh position={[-side * 0.43, 2.9, 0]}><boxGeometry args={[0.2, 0.7, 0.3]} /><meshStandardMaterial color="#765432" metalness={0.4} /></mesh>
        <mesh position={[-side * 0.56, 3.15, 0]}><sphereGeometry args={[0.16, 12, 8]} /><meshBasicMaterial color="#ffd096" /></mesh>
      </group>)}
      <group position={[side * SIDE_OFFSET, 0, 0]}>
        <Tube points={[[side * 10.5, 6.6, -9], [side * 10.7, 3.7, -8.5], [side * 9.8, 1.5, -8], [side * 9.3, 0.2, -5.5], [side * 8.9, 0.12, -4.8]]} radius={0.19} color="#625047" />
        <Tube points={[[side * 10.8, 5, -2.5], [side * 10.5, 3, -2], [side * 10.4, 1.4, 0], [side * 9.7, 0.14, 1.2]]} radius={0.14} color="#685343" />
      </group>
      <group position={[side * (HALF_WIDTH - 2.8), 0, -6.5]} rotation={[0, side * 0.3, 0]}>
        <mesh position={[0, 0.75, 0]} castShadow><cylinderGeometry args={[0.63, 0.55, 1.5, 16]} /><meshStandardMaterial color="#70482d" map={wood} /></mesh>
        {[0.25, 1.25].map(y => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.625, 0.625, 0.09, 16]} /><meshStandardMaterial color="#3c3635" metalness={0.6} /></mesh>)}
      </group>
    </group>)}
    <LibraryBooks />
    {BEAMS.map(z => <group key={z} position={[0, 7.4, z]}>
      <mesh castShadow><boxGeometry args={[HALF_WIDTH * 2, 0.4, 0.45]} /><meshStandardMaterial color="#4d342e" map={wood} /></mesh>
      {[-1, 1].map(side => <mesh key={side} position={[side * (HALF_WIDTH - 1.45), -0.9, 0]} rotation={[0, 0, side * -0.6]}><boxGeometry args={[0.3, 2.3, 0.38]} /><meshStandardMaterial color="#684b36" map={wood} /></mesh>)}
    </group>)}
    {/* The inlay is decoration; the entire central floor is walkable. */}
    {[3.6, 3.72, 6.7].map(radius => <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 1.8]}>
      <ringGeometry args={[radius, radius + 0.028, 96]} /><meshStandardMaterial color="#ad874f" metalness={0.45} roughness={0.6} />
    </mesh>)}
    {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[Math.sin(i * Math.PI / 4) * 0.8, 0.018, 1.8 + Math.cos(i * Math.PI / 4) * 0.8]} rotation={[-Math.PI / 2, 0, -i * Math.PI / 4]} scale={[0.45, 1, 1]}>
      <ringGeometry args={[0.5, 0.53, 30]} /><meshStandardMaterial color="#ac8a5b" roughness={0.7} />
    </mesh>)}
    {Array.from({ length: 9 }, (_, i) => <group key={i} position={[(i % 2 ? -1 : 1) * (ARENA.halfWidth + 1.5 + Math.sin(i) * 0.5), 0.17 + (i % 3) * 0.15, -4.8 + Math.floor(i / 2) * 2.5]} rotation={[0, i * 1.7, i % 3 * 0.05]}>
      <Book color={i % 2 ? '#654051' : '#57716a'} />
    </group>)}
    {/* A high barred window adds a cool counter-light to the candlelit cellar. */}
    <group position={[0, 6.7, -10.7]}>
      <mesh><circleGeometry args={[1.1, 32]} /><meshBasicMaterial color="#748e9c" /></mesh>
      <mesh position={[0, 0, 0.1]}><torusGeometry args={[1.12, 0.16, 10, 32]} /><meshStandardMaterial color="#817a75" /></mesh>
      {[-0.5, 0, 0.5].map(x => <mesh key={x} position={[x, 0, 0.18]}><boxGeometry args={[0.045, 1.95, 0.06]} /><meshStandardMaterial color="#33343e" metalness={0.5} /></mesh>)}
    </group>
  </group>;
});
