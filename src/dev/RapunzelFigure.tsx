import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Group, Vector2, Vector3 } from 'three';

type Point = [number, number, number];
const skin = '#d88c6c';
const auburn = '#672719';
const hairShadow = '#4b1c19';
const lace = '#d06cba';
const gold = '#d6a253';

function Oval({ at, size, color, tilt = 0 }: { at: Point; size: Point; color: string; tilt?: number }) {
  return <mesh position={at} scale={size} rotation={[0, 0, tilt]}>
    <sphereGeometry args={[1, 22, 16]} />
    <meshStandardMaterial color={color} roughness={0.76} />
  </mesh>;
}

function Line({ through, radius, color }: { through: Point[]; radius: number; color: string }) {
  const curve = new CatmullRomCurve3(through.map(point => new Vector3(...point)));
  return <mesh>
    <tubeGeometry args={[curve, 22, radius, 8, false]} />
    <meshStandardMaterial color={color} roughness={0.82} />
  </mesh>;
}

function Flower({ at, size }: { at: Point; size: number }) {
  return <group position={at} scale={size}>
    {[0, 1, 2, 3, 4].map(index => {
      const angle = index * Math.PI * 2 / 5;
      return <Oval key={index} at={[Math.sin(angle) * 0.035, Math.cos(angle) * 0.035, 0]}
        size={[0.022, 0.038, 0.013]} color={index % 2 ? '#ba3983' : '#e957a6'} tilt={-angle} />;
    })}
    <Oval at={[0, 0, 0.013]} size={[0.018, 0.019, 0.011]} color="#f2ba56" />
  </group>;
}

function Eyes({ lids }: { lids: React.RefObject<Group | null> }) {
  return <group ref={lids} position={[0, 0.028, 0]}>
    {[-1, 1].map(side => <group key={side} position={[side * 0.089, 0, 0.159]} rotation={[0, side * 0.3, side * 0.10]} scale={[0.94, 0.89, 1]}>
      <Oval at={[0, 0, 0]} size={[0.057, 0.032, 0.025]} color="#59332f" />
      <Oval at={[0, -0.003, 0.008]} size={[0.054, 0.026, 0.026]} color="#fff1e2" />
      <Oval at={[0.008, -0.002, 0.029]} size={[0.023, 0.023, 0.009]} color="#8b4b28" />
      <Oval at={[0.009, -0.002, 0.036]} size={[0.013, 0.017, 0.004]} color="#2e1920" />
      <Oval at={[0.001, 0.009, 0.039]} size={[0.0065, 0.0065, 0.003]} color="#fff9ed" />
      <Line through={[[-0.051, 0.005, 0.014], [-0.025, 0.025, 0.026], [0.02, 0.026, 0.029], [0.052, 0.006, 0.014]]}
        radius={0.0055} color="#492625" />
    </group>)}
  </group>;
}

const faceProfile = [
  [0, -0.216], [0.06, -0.206], [0.105, -0.178], [0.154, -0.122], [0.182, -0.065],
  [0.197, 0.007], [0.199, 0.075], [0.188, 0.138], [0.159, 0.194], [0.102, 0.235], [0, 0.257],
].map(([r, y]) => new Vector2(r, y));

function Face({ head, eyes }: { head: React.RefObject<Group | null>; eyes: React.RefObject<Group | null> }) {
  return <group ref={head} position={[0, 0.812, 0.02]} scale={0.88}>
    <Oval at={[0.016, 0.056, -0.064]} size={[0.242, 0.255, 0.175]} color={hairShadow} />
    <Oval at={[0.011, 0.134, -0.024]} size={[0.233, 0.167, 0.183]} color={auburn} />
    <mesh scale={[1, 1, 0.86]}>
      <latheGeometry args={[faceProfile, 40]} />
      <meshStandardMaterial color={skin} roughness={0.78} />
    </mesh>
    {[-1, 1].map(side => <group key={side}>
      <Oval at={[side * 0.19, -0.048, 0.01]} size={[0.034, 0.058, 0.028]} color={skin} />
      <Oval at={[side * 0.198, -0.091, 0.035]} size={[0.012, 0.014, 0.012]} color={gold} />
      <Oval at={[side * 0.12, -0.065, 0.119]} size={[0.039, 0.018, 0.009]} color="#d38569" />
      <Line through={[[side * 0.039, 0.08, 0.16], [side * 0.084, 0.101, 0.162], [side * 0.126, 0.095, 0.141]]}
        radius={0.008} color="#693024" />
    </group>)}
    <Eyes lids={eyes} />
    <Oval at={[0, -0.053, 0.171]} size={[0.031, 0.030, 0.028]} color={skin} />
    <Line through={[[-0.052, -0.109, 0.121], [-0.025, -0.127, 0.139], [0.019, -0.128, 0.143], [0.054, -0.105, 0.121]]}
      radius={0.008} color="#914149" />
    <Oval at={[0.004, -0.135, 0.127]} size={[0.031, 0.008, 0.016]} color="#c06763" />

    <Oval at={[-0.092, 0.197, 0.098]} size={[0.148, 0.067, 0.083]} color="#79331d" tilt={0.49} />
    <Oval at={[0.108, 0.172, 0.105]} size={[0.156, 0.080, 0.079]} color="#74301b" tilt={-0.69} />
    <Oval at={[0.181, 0.059, 0.043]} size={[0.065, 0.133, 0.085]} color={auburn} tilt={0.31} />
    <Oval at={[-0.176, 0.049, 0.018]} size={[0.054, 0.118, 0.072]} color="#592218" tilt={-0.26} />
    <Line through={[[-0.015, 0.246, 0.143], [0.074, 0.236, 0.167], [0.142, 0.175, 0.174], [0.192, 0.1, 0.128]]}
      radius={0.009} color="#944824" />
    <Line through={[[0.034, 0.245, 0.144], [0.117, 0.224, 0.158], [0.176, 0.163, 0.154], [0.207, 0.112, 0.118]]}
      radius={0.006} color="#8b3f21" />
    <Flower at={[0.194, 0.124, 0.114]} size={0.95} />
    <Flower at={[0.223, 0.066, 0.105]} size={0.64} />
  </group>;
}

const skirtProfile = [
  [0.389, -0.495], [0.405, -0.471], [0.376, -0.405], [0.31, -0.27], [0.227, -0.108], [0.133, 0.04],
].map(([r, y]) => new Vector2(r, y));

const bodiceProfile = [
  [0.133, 0.017], [0.129, 0.074], [0.121, 0.151], [0.145, 0.23], [0.184, 0.323],
  [0.18, 0.405], [0.141, 0.466], [0.075, 0.497],
].map(([r, y]) => new Vector2(r, y));

function Dress() {
  return <group>
    <mesh scale={[1, 1, 0.68]}>
      <latheGeometry args={[skirtProfile, 56]} />
      <meshStandardMaterial color="#75236c" roughness={0.84} />
    </mesh>
    <mesh scale={[1.012, 1, 0.69]}>
      <latheGeometry args={[skirtProfile, 14, -0.36, 0.72]} />
      <meshStandardMaterial color="#9d3f84" roughness={0.87} />
    </mesh>
    <mesh position={[0, -0.478, 0]} scale={[1, 0.68, 1]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.392, 0.012, 8, 56]} />
      <meshStandardMaterial color="#d886ad" roughness={0.79} />
    </mesh>
    <mesh scale={[1, 1, 0.68]}>
      <latheGeometry args={[bodiceProfile, 48]} />
      <meshStandardMaterial color="#77246e" roughness={0.82} />
    </mesh>
    <mesh position={[0, 0.04, 0]} scale={[1, 1, 0.72]}>
      <cylinderGeometry args={[0.139, 0.156, 0.047, 36]} />
      <meshStandardMaterial color="#773a42" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.043, 0.111]}>
      <boxGeometry args={[0.076, 0.056, 0.021]} />
      <meshStandardMaterial color={gold} roughness={0.46} metalness={0.24} />
    </mesh>
    <Oval at={[0, 0.559, 0.012]} size={[0.064, 0.10, 0.061]} color={skin} />
    <Oval at={[0, 0.493, 0.01]} size={[0.094, 0.05, 0.074]} color="#592250" />
    <Oval at={[0, 0.494, 0.086]} size={[0.017, 0.017, 0.01]} color={gold} />
    {[-1, 1].map(side => <group key={side}>
      <Line through={[[side * 0.039, 0.464, 0.102], [side * 0.092, 0.335, 0.112], [side * 0.059, 0.22, 0.102]]}
        radius={0.008} color={lace} />
      <Line through={[[side * 0.095, -0.14, 0.148], [side * 0.165, -0.29, 0.189], [side * 0.26, -0.445, 0.201]]}
        radius={0.009} color={lace} />
      <Oval at={[side * 0.207, -0.384, 0.201]} size={[0.013, 0.041, 0.01]} tilt={side * 0.65} color="#e88eb5" />
      <Oval at={[side * 0.267, -0.449, 0.195]} size={[0.013, 0.031, 0.01]} tilt={side * 0.85} color="#e88eb5" />
    </group>)}
  </group>;
}

function Arm({ side, upper, lower }: { side: number; upper?: React.RefObject<Group | null>; lower?: React.RefObject<Group | null> }) {
  return <group ref={upper} position={[side * 0.163, 0.444, 0.004]} rotation={[0, 0, side * 0.16]}>
    <Oval at={[side * 0.025, -0.037, 0]} size={[0.088, 0.111, 0.079]} color="#a74191" />
    {[-1, 0, 1].map(stripe => <Oval key={stripe} at={[side * 0.025 + stripe * 0.034, -0.044, 0.074]}
      size={[0.011, 0.078, 0.009]} tilt={stripe * 0.1} color="#c662ae" />)}
    <Oval at={[side * 0.023, -0.207, 0]} size={[0.043, 0.12, 0.043]} color={skin} />
    <group ref={lower} position={[side * 0.023, -0.285, 0]}>
      <Oval at={[0, -0.080, 0.019]} size={[0.037, 0.112, 0.037]} color={skin} />
      <Oval at={[0, -0.177, 0.025]} size={[0.038, 0.06, 0.027]} color={skin} />
      <Oval at={[-side * 0.035, -0.161, 0.027]} size={[0.015, 0.039, 0.018]} tilt={-side * 0.35} color={skin} />
    </group>
  </group>;
}

export function RapunzelFigure({ greeting, speaking }: { greeting: boolean; speaking: boolean }) {
  const head = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const upperArm = useRef<Group>(null);
  const lowerArm = useRef<Group>(null);
  const greetingTime = useRef(0);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    if (head.current) {
      head.current.rotation.z = Math.sin(time * 1.45) * 0.033 - 0.045;
      head.current.rotation.y = Math.sin(time * 0.85) * 0.11;
      head.current.rotation.x = speaking ? Math.sin(time * 2.2) * 0.055 : 0;
    }
    if (eyes.current) {
      const blink = Math.max(0, 1 - Math.abs((time + 1.5) % 4.6 - 2.3) * 12);
      eyes.current.scale.y = 1 - 0.88 * blink;
    }

    greetingTime.current = greeting ? greetingTime.current + delta : 0;
    const wave = greeting ? Math.max(0, Math.min(1, greetingTime.current * 4, (2.8 - greetingTime.current) * 3)) : 0;
    if (upperArm.current) upperArm.current.rotation.z = 0.16 + wave * 1.44;
    if (lowerArm.current) lowerArm.current.rotation.z = wave * (0.89 + Math.sin(time * 9) * 0.28);
  });

  return <>
    {[-1, 1].map(side => <group key={side} position={[side * 0.1, -0.428, side * 0.021]}
      rotation={[0, side * 0.15, side * (side > 0 ? 0.18 : 0.1)]}>
      <Oval at={[0, -0.186, 0]} size={[0.062, 0.235, 0.06]} color="#d9a0cc" />
      <group position={[0, -0.39, 0]} rotation={[0, 0, -side * 0.035]}>
        <Oval at={[0, -0.134, 0]} size={[0.055, 0.19, 0.058]} color="#492d43" />
        <Oval at={[0, -0.296, 0.049]} size={[0.064, 0.046, 0.114]} color="#442a3d" />
        <Oval at={[0, -0.006, 0]} size={[0.057, 0.013, 0.062]} color={gold} />
      </group>
    </group>)}
    <Dress />
    <Arm side={-1} />
    <Arm side={1} upper={upperArm} lower={lowerArm} />
    <Face head={head} eyes={eyes} />
  </>;
}
