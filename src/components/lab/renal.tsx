import { Cell, Tube, Stream, curve, gold, red, blue, mint } from './Plate';
import { ramp, type Experiment, type Frame } from './engine';
const tuft = curve(
  [-2.46, 1.28, 0],
  [-1.92, 1.28, 0],
  [-1.84, 0.77, 0.17],
  [-1.55, 1.12, 0.19],
  [-1.95, 1.07, -0.18],
  [-1.62, 0.82, -0.12],
  [-1.69, 1.39, 0],
  [-2.44, 1.52, 0],
);
const tubule = [
  curve([-1.72, 1.05, 0.1], [-1.53, 0.68, 0.1], [-1.36, 0.51, 0]),
  curve(
    [-1.36, 0.51, 0],
    [-0.98, 0.88, 0],
    [-1.1, 1.32, 0],
    [-0.62, 1.39, 0],
    [-0.58, 0.76, 0],
    [-0.28, 0.55, 0],
  ),
  curve([-0.28, 0.55, 0], [-0.32, -1.26, 0], [0.11, -1.44, 0], [0.33, -1.21, 0], [0.36, 0.55, 0]),
  curve([0.36, 0.55, 0], [0.77, 0.83, 0], [0.72, 1.39, 0], [1.16, 1.36, 0], [1.3, 0.88, 0], [1.83, 0.75, 0]),
  curve([1.83, 0.75, 0], [1.83, -0.46, 0], [1.83, -1.55, 0]),
];
const vessels = curve(
  [-2.44, 1.52, 0],
  [-2.42, 0.07, -0.17],
  [-0.85, 0.22, -0.2],
  [-0.73, -1.3, -0.1],
  [0.06, -1.68, -0.1],
  [0.87, -1.24, -0.2],
  [0.94, 0.22, -0.15],
  [1.44, 0.21, -0.16],
  [1.45, -1.48, 0],
);
const exchange = [
  curve([-1.04, 0.8, 0], [-1.13, 0.2, 0]),
  curve([-0.3, -0.66, 0], [-0.74, -0.66, 0]),
  curve([0.34, -0.41, 0], [0.91, -0.41, 0]),
  curve([0.94, 0.22, 0], [0.79, 0.82, 0]),
  curve([1.83, -0.87, 0], [1.45, -0.87, 0]),
];
const starts = [0, 0.18, 0.4, 0.63, 0.8, 1];
export const fluid = (t: number) =>
  1 -
  0.65 * ramp(t, 0.18, 0.4) -
  0.15 * ramp(t, 0.4, 0.51) -
  0.04 * ramp(t, 0.63, 0.8) -
  0.15 * ramp(t, 0.8, 1);
function Nephron({ t, view, stage }: Frame) {
  const focus = view === 1;
  const point = tubule[stage].getPointAt(ramp(t, starts[stage], starts[stage + 1]));
  return (
    <group scale={focus ? 2.65 : 1} position={focus ? [4.62, -2.72, 0] : [0, 0, 0]}>
      <Cell at={[-1.76, 1.06, 0]} size={[0.51, 0.54, 0.45]} color={gold} opacity={0.21} />
      <Tube path={tuft} color={red} r={0.075} opacity={0.65} />
      <Stream path={tuft} color={red} t={t} count={9} />
      <Tube path={vessels} color="#b75f6b" r={0.062} opacity={0.55} />
      <Stream path={vessels} color={red} t={t} count={21} r={0.033} />
      {tubule.map((path, i) => (
        <group key={i}>
          <Tube
            path={path}
            r={i === 2 ? 0.079 : 0.118}
            color={i === stage ? gold : '#ecd7b2'}
            opacity={i === stage ? 0.62 : 0.32}
          />
          <Stream path={path} color={gold} t={t} count={i === 2 ? 10 : 5} r={0.035} />
        </group>
      ))}
      {exchange.map((path, i) => (
        <Stream key={i} path={path} t={4 * t} color={i === 3 ? blue : mint} count={3} r={0.04} />
      ))}
      <Cell at={[point.x, point.y, 0.16]} size={[0.102, 0.102, 0.102]} color={gold} />
    </group>
  );
}
export default {
  title: 'Urine formation',
  subtitle: 'Renal corpuscle to collecting duct',
  views: ['Nephron', 'Glomerulus'],
  legend: ['Gold · filtrate', 'Coral · blood', 'Mint · recovery', 'Blue · secretion'],
  seconds: () => 13,
  trace: 'Water remaining · example fraction',
  range: [0, 1],
  signal: fluid,
  phases: [
    [
      0,
      'Glomerular filtration',
      'Pressure moves water and small solutes from the capillary tuft into the capsule. Cells and most plasma proteins remain in blood. The chart starts with filtered water.',
    ],
    [
      0.18,
      'Proximal tubule',
      'Most filtered water and sodium return to blood. Glucose and amino acids are normally reclaimed here. The example returns 65 of 100 water units.',
    ],
    [
      0.4,
      'Nephron loop',
      'Water exits the descending limb. The ascending limb returns salts but is comparatively impermeable to water, so the water trace levels off.',
    ],
    [
      0.63,
      'Distal secretion',
      'Selected substances move from blood into tubular fluid, opposite to reabsorption. Distal segments help regulate potassium and acid balance.',
    ],
    [
      0.8,
      'Collecting duct',
      'Water permeability varies with antidiuretic hormone. This example leaves one unit of water in urine, which drains toward the renal pelvis. It does not estimate kidney function.',
    ],
  ],
  status: ({ value }) => (100 * value).toFixed(1) + ' / 100 water units · illustrative balance',
  key: 'kidney_l',
  organ: 'kidneys',
  source: '25-6-tubular-reabsorption',
  Scene: Nephron,
} satisfies Experiment;
