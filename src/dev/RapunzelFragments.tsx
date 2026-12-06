import { useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';

type Fragment = {
  origin: Vector3;
  velocity: Vector3;
  size: number;
  color: Color;
};

const MAX_FRAGMENTS = 310;

export function RapunzelFragments({ source, onComplete }: {
  source: RefObject<Group | null>;
  onComplete: () => void;
}) {
  const burst = useRef<InstancedMesh>(null);
  const material = useRef<MeshStandardMaterial>(null);
  const fragments = useRef<Fragment[]>([]);
  const elapsed = useRef(0);
  const finished = useRef(false);
  const shard = useMemo(() => new Object3D(), []);

  const gatherFragments = (figure: Group, mesh: InstancedMesh) => {
    const pieces: Fragment[] = [];
    figure.updateWorldMatrix(true, true);
    const relative = figure.matrixWorld.clone().invert();
    const meshToFigure = new Matrix4();

    figure.traverse(object => {
      const partMesh = object as Mesh;
      if (!partMesh.isMesh || pieces.length >= MAX_FRAGMENTS) return;
      const positions = partMesh.geometry.getAttribute('position');
      if (!positions?.count) return;
      const faceMaterial = Array.isArray(partMesh.material) ? partMesh.material[0] : partMesh.material;
      const color = faceMaterial instanceof MeshStandardMaterial ? faceMaterial.color : new Color('#dba66b');
      meshToFigure.multiplyMatrices(relative, partMesh.matrixWorld);

      for (let part = 0; part < 4 && pieces.length < MAX_FRAGMENTS; part++) {
        const index = (pieces.length * 79 + part * 17 + 19) % positions.count;
        const origin = partMesh.getVertexPosition(index, new Vector3()).applyMatrix4(meshToFigure);
        const angle = pieces.length * 2.39996;
        const speed = 0.2 + (pieces.length % 9) * 0.067;
        pieces.push({
          origin,
          velocity: new Vector3(Math.cos(angle) * speed + origin.x * 0.4, 0.18 + (part % 3) * 0.18, Math.sin(angle) * speed),
          size: 0.027 + (pieces.length % 7) * 0.01,
          color: color.clone().lerp(new Color('#efba85'), 0.18),
        });
      }
    });
    fragments.current = pieces;
    mesh.count = pieces.length;
    for (const [index, piece] of pieces.entries()) mesh.setColorAt(index, piece.color);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    figure.visible = false;
  };

  useFrame((_, delta) => {
    if (!source.current || !burst.current || !material.current || finished.current) return;
    if (fragments.current.length === 0) gatherFragments(source.current, burst.current);
    elapsed.current += Math.min(delta, 0.05);
    const time = elapsed.current;
    const fade = Math.min(1, Math.max(0, (time - 0.42) / 1.23));
    material.current.opacity = 1 - fade;

    for (const [index, piece] of fragments.current.entries()) {
      shard.position.copy(piece.origin).addScaledVector(piece.velocity, time);
      shard.position.y = Math.max(-1.14, shard.position.y - time * time * 1.9);
      shard.rotation.set(time * (1 + index % 4), time * 2.4, index + time * 2);
      shard.scale.setScalar(piece.size * (1 - fade * 0.8));
      shard.updateMatrix();
      burst.current.setMatrixAt(index, shard.matrix);
    }
    burst.current.instanceMatrix.needsUpdate = true;
    if (time >= 1.78) {
      finished.current = true;
      onComplete();
    }
  });

  return <instancedMesh ref={burst} args={[undefined, undefined, MAX_FRAGMENTS]} frustumCulled={false}>
    <dodecahedronGeometry args={[1, 0]} />
    <meshStandardMaterial ref={material} color="#fff5e9" emissive="#6b3f30" emissiveIntensity={0.27} transparent depthWrite={false} roughness={0.72} />
  </instancedMesh>;
}
