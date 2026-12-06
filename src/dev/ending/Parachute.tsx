import { DoubleSide, Quaternion, Vector3 } from 'three';

const panels = ['#9369b9', '#e6acd0', '#f9dfa0', '#b995d7'];
const segments = Array.from({ length: 12 }, (_, index) => index);

function Cord({ from, to }: { from: Vector3; to: Vector3 }) {
  const midpoint = from.clone().add(to).multiplyScalar(0.5);
  const direction = to.clone().sub(from);
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize());
  return <mesh position={midpoint} quaternion={rotation}>
    <cylinderGeometry args={[0.012, 0.012, direction.length(), 5]} />
    <meshStandardMaterial color="#fff4d7" roughness={0.9} />
  </mesh>;
}

export function Parachute({ firstPerson = false }: { firstPerson?: boolean }) {
  const radius = firstPerson ? 3.4 : 2.1;
  return <group>
    <group scale={[1, 0.56, 1]}>
      {segments.map(index => <mesh key={index}>
        <sphereGeometry args={[radius, 8, 12, index * Math.PI / 6, Math.PI / 6, 0, Math.PI / 2]} />
        <meshStandardMaterial color={panels[index % panels.length]} side={DoubleSide} roughness={0.85} />
      </mesh>)}
    </group>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radius, 0.028, 6, 72]} />
      <meshStandardMaterial color="#fff1cc" />
    </mesh>
    {segments.filter(index => index % 2 === 1).map(index => {
      const angle = index * Math.PI / 6;
      const x = Math.sin(angle) * radius;
      return <Cord key={index} from={new Vector3(x, 0, Math.cos(angle) * radius)}
        to={new Vector3(Math.sign(x) * (firstPerson ? 0.8 : 0.2), firstPerson ? -3.7 : -2.7, firstPerson ? 1 : 0)} />;
    })}
  </group>;
}
