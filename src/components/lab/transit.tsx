import { useLayoutEffect, useRef } from 'react';
import { Color, InstancedMesh, Object3D, Vector3 } from 'three';
import { type Experiment, type Frame, ramp, pulse } from './engine';
import { Tube, Stream, Cell, curve, red, gold, mint } from './Plate';
const tract = [
  curve([-0.24, 1.57, 0], [-0.24, 1.25, 0], [-0.15, 0.97, 0], [0.39, 0.79, 0]),
  curve(
    [0.39, 0.79, 0],
    [0.72, 1, 0.02],
    [1.03, 0.74, 0.07],
    [0.84, 0.49, 0],
    [0.37, 0.56, 0],
    [0.55, 0.84, 0.09],
    [0.89, 0.65, 0.1],
    [0.44, 0.44, 0],
    [-0.58, 0.49, 0],
    [-0.69, 0.16, 0.03],
    [-0.42, -0.06, 0.08],
  ),
  curve(
    [-0.42, -0.06, 0.08],
    [0.66, -0.08, 0.1],
    [0.71, -0.34, 0],
    [-0.73, -0.39, 0],
    [-0.68, -0.63, 0.1],
    [0.63, -0.69, 0.1],
    [0.61, -0.95, 0],
    [-1.15, -1.02, 0],
  ),
  curve(
    [-1.15, -1.02, 0],
    [-1.2, -0.6, 0],
    [-1.15, 0.24, 0],
    [0, 0.16, -0.25],
    [1.27, 0.26, -0.09],
    [1.29, -0.96, 0],
    [0.85, -1.25, 0.1],
    [0.13, -1.26, 0],
    [0.06, -1.63, 0],
  ),
];
const limits = [0, 0.2, 0.45, 0.82, 1];
export const transit = (t: number) => limits.slice(1).reduce((s, end, i) => s + ramp(t, limits[i], end), 0);
const vessels = [-0.42, 0.02, 0.46].map((x) =>
  curve([x, -0.38, 0.1], [x + 0.05, -0.52, 0.39], [x, -0.85, 0.55], [x, -1.46, 0.53]),
);
const rings = [0, 2, 3].flatMap((i) => {
  const count = [11, 0, 40, 34][i];
  return Array.from({ length: count }, (_, n) => {
    const x = n / count,
      transform = new Object3D();
    tract[i].getPointAt(x, transform.position);
    transform.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), tract[i].getTangentAt(x));
    return { i, x, transform };
  });
});
function Contractions({ stage, u }: { stage: number; u: number }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!,
      color = new Color();
    rings.forEach(({ i, x, transform }, n) => {
      const pinch = stage === i ? pulse(x, u - 0.065, 0.055) : 0;
      transform.scale.setScalar((i === 3 ? 0.185 : 0.136) * (1 - 0.4 * pinch));
      transform.updateMatrix();
      mesh.setMatrixAt(n, transform.matrix);
      mesh.setColorAt(n, color.set(pinch > 0.25 ? gold : '#de907e'));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }, [stage, u]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, rings.length]} frustumCulled={false}>
      <torusGeometry args={[1, 0.11, 6, 18]} />
      <meshStandardMaterial transparent opacity={0.55} />
    </instancedMesh>
  );
}
function Tract({ stage, value, view }: Frame) {
  const u = value - stage;
  const p = tract[stage].getPointAt(u);
  return (
    <group scale={view ? 1.34 : 1} position-y={view ? 0.68 : 0}>
      {tract.map((path, i) => (
        <Tube
          key={i}
          path={path}
          r={[0.13, 0.103, 0.123, 0.18][i]}
          opacity={stage === i ? 0.56 : 0.23}
          color={i === 3 ? '#d48470' : '#ffc1a2'}
        />
      ))}
      <Cell
        at={[0.68, 0.77, 0]}
        size={[0.56, 0.41 + 0.045 * Math.sin(4 * Math.PI * u) * (stage === 1 ? 1 : 0), 0.35]}
        color={red}
        opacity={0.4}
        tilt={0.36}
      />
      <Contractions stage={stage} u={u} />
      <Cell at={[p.x, p.y, p.z]} size={[0.097, 0.097, 0.097]} color={gold} />
      {stage === 2 &&
        vessels.map((path, i) => (
          <group key={i}>
            <Tube path={path} r={0.053} color={red} opacity={0.32} />
            <Stream path={path} t={u * 3} color={mint} count={5} r={0.038} />
          </group>
        ))}
    </group>
  );
}
export default {
  title: 'Digestive transit',
  subtitle: 'One bolus · compressed time',
  views: ['Whole tract', 'Intestinal focus'],
  legend: ['Gold · bolus & squeeze', 'Mint · absorbed nutrients'],
  seconds: () => 18,
  trace: 'Route progress · stage units',
  range: [0, 4],
  signal: transit,
  phases: [
    [
      0,
      'Esophageal peristalsis',
      'A wave of smooth muscle contraction follows the swallowed bolus. The segment ahead relaxes.',
    ],
    [
      0.2,
      'Gastric mixing',
      'Muscle contractions mix the meal with acid and pepsin, which starts protein digestion. Chyme exits through the pylorus in portions.',
    ],
    [
      0.45,
      'Digestion and uptake',
      'Bile emulsifies fat. Pancreatic enzymes break down nutrients; sugars and amino acids pass through villi into blood. Most absorbed dietary lipids enter lymph first.',
    ],
    [
      0.82,
      'Colonic recovery',
      'The large intestine recovers water and electrolytes. Intermittent mass movements propel the remaining contents toward the rectum.',
    ],
  ],
  status: ({ stage, value }) =>
    ['Esophagus', 'Stomach → duodenum', 'Small intestine', 'Colon'][stage] +
    ' · ' +
    Math.round((value - stage) * 100) +
    '% through stage',
  key: 'stomach',
  organ: 'stomach',
  source: '23-2-digestive-system-processes-and-regulation',
  Scene: Tract,
} satisfies Experiment;
