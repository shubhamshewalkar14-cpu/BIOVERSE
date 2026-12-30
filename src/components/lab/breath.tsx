import { ease, type Experiment, type Frame } from './engine';
import { Cell, Tube, Stream, curve, mint, blue, red, gold } from './Plate';
export const volume = (t: number) => (t < 0.4 ? ease(t / 0.4) : ease((1 - t) / 0.6));
const sides = [-1, 1];
const airways = sides.map((d) =>
  curve([0, 1.52, 0], [0, 0.48, 0], [0.43 * d, 0.13, 0], [0.72 * d, -0.52, 0.04]),
);
const branches = sides.flatMap((d) =>
  [-1, 0, 1].flatMap((k) => {
    const x = d * (0.83 + 0.24 * k),
      y = 0.22 + 0.45 * k;
    return [-1, 1].map((j) =>
      curve([0.44 * d, 0.12, 0], [x * 0.89, y * 0.8, 0], [x + 0.14 * j, y + 0.19 * j, 0.1 * j]),
    );
  }),
);
const dome = curve([-1.46, -1.34, 0], [-0.8, -1, 0], [0, -1.14, 0], [0.8, -1, 0], [1.46, -1.34, 0]);
const capillary = curve([-1, 0.55, 0], [-1, -0.52, 0], [0, -1.12, 0], [1, -0.52, 0], [1, 0.55, 0]);
const oxygen = curve([-0.28, 0.1, 0.45], [-0.38, -0.93, 0.35]);
const carbon = curve([0.34, -0.93, 0.35], [0.27, 0.1, 0.45]);
function Breath({ t, value: v, view }: Frame) {
  return (
    <>
      {view === 0 && (
        <group position-x={-0.98} scale={0.94}>
          <Tube path={airways[0]} r={0.115} opacity={0.38} color={mint} />
          <Tube path={airways[1]} r={0.105} opacity={0.35} color={mint} />
          {branches.map((p, i) => (
            <Tube key={i} path={p} r={0.031} color={mint} />
          ))}
          {sides.map((d, i) => (
            <group key={d}>
              <Cell
                at={[d * 0.79, 0.02 - v * 0.1, 0]}
                size={[0.55 + 0.095 * v, 0.96 + 0.12 * v, 0.51 + 0.12 * v]}
                tilt={d * 0.25}
                color="#ed9185"
                opacity={0.37}
              />
              <Stream path={airways[i]} color={mint} t={v} count={7} r={0.041} />
            </group>
          ))}
          <group position-y={-0.27 * v} scale-y={1 - 0.05 * v}>
            <Tube path={dome} color={gold} r={0.062} />
          </group>
        </group>
      )}
      <group position-x={view ? 0 : 1.6} scale={view ? 1.15 : 0.75}>
        <Cell
          at={[0, 0.18, 0]}
          size={[0.81 + 0.08 * v, 0.81 + 0.08 * v, 0.79]}
          color="#e2b9ae"
          opacity={0.32}
        />
        <Tube path={capillary} r={0.12} color="#b9779a" opacity={0.56} />
        <Stream path={capillary} t={t} color={red} r={0.07} />
        <Stream path={oxygen} t={t * 2} color={mint} count={4} r={0.055} />
        <Stream path={carbon} t={t * 2} color={blue} count={4} r={0.055} />
      </group>
    </>
  );
}
export default {
  title: 'Ventilation',
  subtitle: 'Airway to alveolus',
  views: ['Lungs + alveolus', 'Gas exchange'],
  legend: ['Mint · air / O₂ into blood', 'Blue · CO₂ to air', 'Gold · diaphragm'],
  parameter: ['Breathing rate', '/min', 8, 36, 14, 28],
  presets: ['Rest', 'Exercise'],
  seconds: (r) => 60 / r,
  trace: 'Tidal excursion · relative volume',
  range: [0, 1],
  signal: volume,
  phases: [
    [
      0,
      'Inspiration',
      'The diaphragm contracts and descends. Thoracic expansion lowers alveolar pressure below atmospheric pressure, drawing air inward.',
    ],
    [
      0.23,
      'Lung expansion',
      'Bronchi conduct air to the lungs. Flow slows as volume approaches its peak at 40% of this cycle.',
    ],
    [
      0.4,
      'Elastic recoil',
      'The diaphragm relaxes. Lung recoil raises alveolar pressure and drives air out during quiet expiration.',
    ],
    [
      0.68,
      'Continuous exchange',
      'At right, a magnified air sac borders a capillary. O₂ enters blood and CO₂ enters alveolar air down partial-pressure gradients during both phases.',
    ],
  ],
  status: ({ t, value }) =>
    (t < 0.4 ? 'Inspiration' : 'Expiration') + ' · ' + Math.round(value * 100) + '% of tidal excursion',
  key: 'lung_l',
  organ: 'lungs',
  source: '22-3-the-process-of-breathing',
  Scene: Breath,
} satisfies Experiment;
