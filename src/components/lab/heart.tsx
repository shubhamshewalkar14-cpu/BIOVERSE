import { pulse, ramp, type Experiment, type Frame } from './engine';
import { Cell, Stream, Tube, blue, curve, ivory, red } from './Plate';

import { beat } from './beat';
export { beat } from './beat';
export const ecg = (t: number) =>
  0.17 * pulse(t, 0.15, 0.032) -
  0.17 * pulse(t, 0.28, 0.012) +
  pulse(t, 0.304, 0.013) -
  0.31 * pulse(t, 0.326, 0.014) +
  0.29 * pulse(t, 0.59, 0.062);

const paths = [
  curve([-0.49, -0.5, 0.18], [-0.92, -0.12, 0.2], [-1.12, 1, 0.1], [-0.88, 1.38, 0], [0, 1.38, 0]),
  curve([0, 1.38, 0], [0.67, 1.38, 0], [0.85, 1, 0], [0.48, 0.59, 0]),
  curve(
    [0.48, -0.5, 0.18],
    [1.03, -0.17, 0.2],
    [1.27, 0.75, 0],
    [1.81, 0.5, -0.1],
    [1.84, -1.1, 0],
    [1.5, -1.42, 0],
    [0, -1.42, 0],
  ),
  curve([0, -1.42, 0], [-1.56, -1.42, 0], [-1.86, -1, 0], [-1.81, 0.59, 0], [-0.5, 0.59, -0.08]),
];
const inflow = curve([0, 0.65, 0.18], [0, -0.58, 0.18]);
function Leaflets({ open }: { open: boolean }) {
  return (
    <>
      {[-1, 1].map((d) => (
        <group key={d} position={[d * 0.22, 0, 0]} rotation-z={open ? d * 1.18 : d * 0.1}>
          <Cell at={[-d * 0.115, 0, 0]} size={[0.125, 0.033, 0.105]} color={ivory} />
        </group>
      ))}
    </>
  );
}
function Heart({ t, view }: Frame) {
  const { av, out, atrium, ventricle } = beat(t);
  const pump = ramp(t, 0.41, 0.69);
  return (
    <>
      {!view &&
        paths.map((p, i) => {
          const color = i === 0 || i === 3 ? blue : red;
          return (
            <group key={i}>
              <Tube path={p} color={color} r={0.086} opacity={0.38} />
              <Stream path={p} color={color} t={i % 2 ? t : pump} count={[7, 5, 13, 12][i]} r={0.047} />
            </group>
          );
        })}
      {[-1, 1].map((d) => {
        const color = d < 0 ? blue : red;
        const w = 0.46 - 0.115 * ventricle;
        return (
          <group key={d} position-x={d * 0.47}>
            <Cell
              at={[0, 0.59, 0]}
              size={[0.405 - 0.09 * atrium, 0.36 - 0.08 * atrium, 0.38]}
              color={color}
              opacity={0.59}
            />
            <group
              position={[0, -0.48 + 0.07 * ventricle, 0]}
              rotation-z={d * 0.21}
              scale={[w, 0.69 - 0.12 * ventricle, 0.45]}
            >
              <mesh>
                <sphereGeometry args={[1, 40, 28, Math.PI, Math.PI]} />
                <meshStandardMaterial side={2} color="#ab413e" />
              </mesh>
              <Cell at={[0, 0, 0]} size={[0.84, 0.9, 0.7]} color={color} opacity={0.52} />
            </group>
            <group position={[0, 0.156, 0.33]}>
              <Leaflets open={av} />
            </group>
            <group position={[d * 0.48, -0.14, 0.32]} rotation-z={d * 2.67}>
              <Leaflets open={out} />
            </group>
            {av && (
              <Stream
                path={inflow}
                t={t >= 0.77 ? (t - 0.77) / 0.56 : (t + 0.23) / 0.56}
                color={color}
                count={4}
              />
            )}
          </group>
        );
      })}
    </>
  );
}
export default {
  title: 'Cardiac cycle',
  subtitle: 'Two pumps in series',
  views: ['Circulation', 'Isolated cutaway'],
  legend: ['Blue · O₂ poor', 'Coral · O₂ rich', 'Top · lungs', 'Base · body'],
  parameter: ['Heart rate', 'bpm', 45, 140, 72, 112],
  presets: ['Rest', 'Exercise'],
  seconds: (r) => 60 / r,
  trace: 'Illustrative ECG · relative voltage',
  range: [-0.36, 1.05],
  signal: ecg,
  phases: [
    [
      0,
      'Passive filling',
      'Venous blood flows through the open tricuspid and mitral valves. The right heart appears on your left.',
    ],
    [0.19, 'Atrial contraction', 'After the P wave, the atria contract and complete ventricular filling.'],
    [
      0.33,
      'Isovolumetric contraction',
      'Following the QRS complex, ventricular pressure rises. The AV valves close; all four valves are shut.',
    ],
    [
      0.41,
      'Ejection',
      'Pulmonary and aortic valves open. The right ventricle sends blood to the lungs; the left supplies the body. The T wave marks ventricular repolarization.',
    ],
    [
      0.69,
      'Isovolumetric relaxation',
      'Outflow valves close as arterial pressure exceeds ventricular pressure. Both sets stay shut while ventricular pressure falls.',
    ],
    [
      0.77,
      'Early filling',
      'Ventricular pressure drops below atrial pressure. The AV valves reopen and rapid filling begins.',
    ],
  ],
  status: ({ t }) =>
    'AV ' + (beat(t).av ? 'open' : 'closed') + ' · Semilunar ' + (beat(t).out ? 'open' : 'closed'),
  organ: 'heart',
  key: 'heart',
  source: '19-3-cardiac-cycle',
  Scene: Heart,
} satisfies Experiment;
