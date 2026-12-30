import { type Experiment, type Frame, ramp, ease } from './engine';
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { InstancedMesh, Matrix4, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Cell, Tube, curve, gold, mint, blue, ivory } from './Plate';

// Time is local to the site. Downstream nodes receive progressively delayed pulses.
export function voltage(t: number, strength: number) {
  if (t < 0.07) return -70;
  const input = Math.min(15, strength * 0.25);
  if (t < 0.15) return -70 + input * ease(ramp(t, 0.07, 0.15));
  if (strength < 60) return -70 + input * (1 - ease(ramp(t, 0.15, 0.34)));
  if (t < 0.21) return -55 + 85 * ease(ramp(t, 0.15, 0.21));
  if (t < 0.33) return 30 - 110 * ease(ramp(t, 0.21, 0.33));
  return -80 + 10 * ease(ramp(t, 0.33, 0.46));
}
export const release = (t: number, strength: number) => strength >= 60 && t >= 0.78 && t < 0.955;
const dendrites = [-1, 1].flatMap((d) =>
  [0, 1, 2].flatMap((i) => {
    const x = -2.4 + i * 0.36,
      y = d * (0.44 + i * 0.44);
    return [-1, 1].map((k) =>
      curve([-1.65, 0, 0], [-1.96, d * 0.32, 0.12], [x, y, 0.16 * k], [x + 0.22 * k, y + 0.25 * d, 0.35 * k]),
    );
  }),
);
const shaft = curve([-1.65, 0, 0], [1.67, 0, 0]);
const nodes = [-1.19, -0.55, 0.09, 0.73, 1.37];
const cleft = Array.from({ length: 7 }, (_, i) =>
  curve([1.84, (i - 3) * 0.062, 0.05], [2.25, (i - 3) * 0.123, 0.12]),
);
// The branches never change shape. Keep the original tessellation but submit
// them together, and don't reconcile static anatomy on every clock tick.
const Branches = memo(function Branches() {
  const geometry = useMemo(() => {
    const tubes = dendrites.map((path) => new TubeGeometry(path, 36, 0.034, 12, false));
    const merged = mergeGeometries(tubes);
    tubes.forEach((t) => t.dispose());
    return merged;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={ivory} roughness={0.45} />
    </mesh>
  );
});

// Maintain two stable instance buffers instead of mounting seven single-
// particle streams and their materials anew on every release.
function Synapse({ progress, active }: { progress: number; active: boolean }) {
  const stores = useRef<InstancedMesh>(null);
  const particles = useRef<InstancedMesh>(null);
  const point = useMemo(() => new Vector3(), []);
  const matrix = useMemo(() => new Matrix4(), []);
  useLayoutEffect(() => {
    cleft.forEach((_, i) =>
      stores.current!.setMatrixAt(i, matrix.makeTranslation(1.68, (i - 3) * 0.085, 0.155)),
    );
    stores.current!.instanceMatrix.needsUpdate = true;
  }, [matrix]);
  useLayoutEffect(() => {
    if (!active) return;
    cleft.forEach((path, i) => {
      path.getPointAt(progress, point);
      particles.current!.setMatrixAt(i, matrix.makeTranslation(point.x, point.y, point.z));
    });
    particles.current!.instanceMatrix.needsUpdate = true;
  }, [active, progress, matrix, point]);
  return (
    <>
      <instancedMesh ref={stores} args={[undefined, undefined, cleft.length]}>
        <sphereGeometry args={[0.04, 20, 14]} />
        <meshStandardMaterial color={ivory} roughness={0.36} />
      </instancedMesh>
      <instancedMesh
        ref={particles}
        args={[undefined, undefined, cleft.length]}
        visible={active}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.032, 12, 8]} />
        <meshBasicMaterial color={gold} />
      </instancedMesh>
    </>
  );
}
function Neuron({ view, t, rate, value }: Frame) {
  return (
    <group scale={view ? 2.75 : 1} position-x={view ? -5.1 : 0}>
      <Branches />
      <Cell at={[-1.68, 0, 0]} size={[0.48, 0.48, 0.4]} color={gold} opacity={0.62} />
      <Cell at={[-1.69, 0, 0.17]} size={[0.23, 0.23, 0.23]} color={value > -55 ? mint : '#ac583f'} />
      <Tube path={shaft} color={gold} r={0.063} />
      {nodes.map((x, i) => {
        const local = rate < 60 && i > 0 ? -70 : voltage(t - i * 0.125, rate);
        const size = 0.083 + 0.13 * ramp(local, -70, 30);
        return (
          <group key={x} position-x={x}>
            <Cell
              at={[0, 0, 0]}
              size={[size, size, size]}
              color={local > -55 ? mint : local < -72 ? blue : gold}
            />
            {i < 4 && (
              <mesh position-x={0.32} rotation-z={Math.PI / 2}>
                <capsuleGeometry args={[0.141, 0.21, 8, 24]} />
                <meshStandardMaterial color={blue} transparent opacity={0.62} />
              </mesh>
            )}
          </group>
        );
      })}
      <Cell
        at={[1.68, 0, 0]}
        size={[0.24, 0.36, 0.25]}
        color={release(t, rate) ? mint : gold}
        opacity={0.75}
      />
      <Cell at={[2.43, 0, 0]} size={[0.17, 0.71, 0.27]} color={mint} />
      <Synapse progress={ramp(t, 0.78, 0.955)} active={release(t, rate)} />
    </group>
  );
}
export default {
  title: 'Neural signaling',
  description: 'Neuron action potential',
  subtitle: 'Myelinated axon · slowed time',
  views: ['Neuron', 'Synaptic cleft'],
  legend: ['Gold · neuron / transmitter', 'Blue · myelin', 'Mint pulse · active node'],
  parameter: ['Stimulus', 'units', 0, 100, 80, 40],
  presets: ['Firing', 'Weak'],
  seconds: () => 6,
  trace: 'Initial segment · illustrative mV',
  range: [-85, 35],
  signal: voltage,
  phases: [
    [
      0,
      'Resting potential',
      'The initial segment rests near −70 mV in this example. Dendrites receive inputs that influence the soma.',
    ],
    [
      0.07,
      'Threshold',
      'Input depolarizes the initial segment. Here 60 arbitrary stimulus units reaches −55 mV; weaker inputs decay.',
    ],
    [
      0.15,
      'Depolarization',
      'If threshold is reached, voltage-gated sodium channels open. Inward Na⁺ current rapidly raises the membrane potential.',
    ],
    [
      0.21,
      'Repolarization',
      'After a spike, Na⁺ channels inactivate and outward K⁺ current repolarizes the membrane. A brief undershoot follows.',
    ],
    [
      0.36,
      'Saltatory conduction',
      'After firing, local currents under myelin bring successive nodes of Ranvier to threshold. The graph remains at the initial segment.',
    ],
    [
      0.78,
      'Synaptic release',
      'An arriving spike opens Ca²⁺ channels. Vesicles fuse with the presynaptic membrane and transmitter diffuses to receptors across the cleft.',
    ],
  ],
  status: ({ value, t, rate }) =>
    Math.round(value) +
    ' mV · ' +
    (rate < 60
      ? 'Subthreshold · no release'
      : release(t, rate)
        ? 'Transmitter release'
        : t < 0.15
          ? 'Awaiting spike'
          : t < 0.78
            ? 'Spike initiated'
            : 'Recovery'),
  key: 'brain',
  organ: 'brain',
  source: '12-4-the-action-potential',
  Scene: Neuron,
} satisfies Experiment;
