import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { CatmullRomCurve3, InstancedMesh, Object3D, Vector3 } from 'three';

export type Point = [number, number, number];
export const red = '#ff695b',
  blue = '#65b9ed',
  gold = '#ffd27c',
  mint = '#80e6d0',
  ivory = '#f0dac1';
export const curve = (...points: Point[]) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
type Path = ReturnType<typeof curve>;
export function Cell({
  at,
  size,
  color,
  opacity = 1,
  tilt = 0,
}: {
  at: Point;
  size: Point;
  color: string;
  opacity?: number;
  tilt?: number;
}) {
  return (
    <mesh position={at} scale={size} rotation-z={tilt}>
      <sphereGeometry args={[1, 32, 20]} />
      <meshStandardMaterial
        color={color}
        transparent={opacity < 1}
        depthWrite={opacity === 1}
        opacity={opacity}
        roughness={0.36}
      />
    </mesh>
  );
}
export const Tube = memo(function Tube({
  path,
  r,
  color,
  opacity = 1,
}: {
  path: Path;
  r: number;
  color: string;
  opacity?: number;
}) {
  return (
    <mesh>
      <tubeGeometry args={[path, Math.max(36, path.points.length * 6), r, 12, false]} />
      <meshStandardMaterial
        color={color}
        transparent={opacity < 1}
        depthWrite={opacity === 1}
        opacity={opacity}
        roughness={0.45}
      />
    </mesh>
  );
});

// One draw per stream. Position from absolute progress, never from frame count.
export function Stream({
  path,
  t,
  color,
  count = 10,
  r = 0.045,
  span = 1,
}: {
  path: Path;
  t: number;
  color: string;
  count?: number;
  r?: number;
  span?: number;
}) {
  const ref = useRef<InstancedMesh>(null);
  const temp = useMemo(() => new Object3D(), []);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    for (let i = 0; i < count; i++) {
      const u = (t + (i / count) * span) % 1;
      path.getPointAt(u < 0 ? u + 1 : u, temp.position);
      temp.scale.setScalar(r);
      temp.updateMatrix();
      mesh.setMatrixAt(i, temp.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [t, path, count, r, temp, span]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshBasicMaterial color={color} />
    </instancedMesh>
  );
}
