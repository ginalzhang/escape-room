const trees = Array.from({ length: 24 }, (_, index) => {
  const angle = index * 2.39996;
  const radius = 17 + index % 5 * 8;
  return { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius - 10, scale: 0.9 + index % 4 * 0.3 };
});

export function EndingLandscape() {
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} receiveShadow>
      <circleGeometry args={[180, 64]} /><meshStandardMaterial color="#91b589" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, -0.2]} position={[4, -0.1, 21]}>
      <planeGeometry args={[2.8, 44]} /><meshStandardMaterial color="#dcccad" roughness={1} />
    </mesh>
    {Array.from({ length: 9 }, (_, index) => <mesh key={index}
      position={[(index - 4) * 25, -3, -50 - index % 3 * 13]} scale={[24, 10 + index % 3 * 5, 18]}>
      <sphereGeometry args={[1, 20, 12]} /><meshStandardMaterial color={index % 2 ? '#8eafa3' : '#b0c4ab'} roughness={1} />
    </mesh>)}
    {trees.map((tree, index) => <group key={index} position={[tree.x, 0, tree.z]} scale={tree.scale}>
      <mesh position={[0, 1.1, 0]}><cylinderGeometry args={[0.12, 0.21, 2.2, 7]} /><meshStandardMaterial color="#826148" /></mesh>
      <mesh position={[0, 2.8, 0]} scale={[1, 1.4, 1]}>
        <icosahedronGeometry args={[1.5, 1]} /><meshStandardMaterial color={index % 3 ? '#668f6d' : '#b5be7a'} roughness={1} />
      </mesh>
    </group>)}
    {[-42, -20, 17, 42].map((x, index) => <group key={x} position={[x, 30 + index % 2 * 7, -34 - index * 5]}>
      {[-1, 0, 1].map(part => <mesh key={part} position={[part * 3.2, part === 0 ? 0.8 : 0, 0]} scale={[4.4, 1.2, 1.8]}>
        <sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#fff7e8" />
      </mesh>)}
    </group>)}
    <mesh position={[-33, 30, -68]}><sphereGeometry args={[5, 32, 20]} /><meshBasicMaterial color="#ffdf9e" /></mesh>
    {Array.from({ length: 30 }, (_, index) => <mesh key={index}
      position={[Math.sin(index * 3.4) * 12 + 8, 0.12, 27 + index % 9 * 1.8]} rotation={[-Math.PI / 2, 0, index]}>
      <circleGeometry args={[0.09, 5]} /><meshBasicMaterial color={index % 2 ? '#fff0bd' : '#f2b6cd'} />
    </mesh>)}
  </group>;
}
