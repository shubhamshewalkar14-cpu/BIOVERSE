import { useRef, useLayoutEffect } from 'react';
import { Color, InstancedMesh, Object3D } from 'three';
import { Cell, gold, mint, red, ivory } from './Plate';
import { type Experiment, type Frame } from './engine';
import { MuscleLeverSchematic } from './Movement';

// A 0.42 s train, viewed over a stretched 0.8 s window.
// Sum causal twitch kernels then compress the response to a unit interval.
export function tension(t: number, hz: number) {
  let drive = 0;
  for (let i = 0; i / hz < 0.42; i++) {
    const age = (t * 0.8 - 0.08 - i / hz) / 0.046;
    if (age > 0) drive += age * Math.exp(1 - age);
  }
  return 1 - Math.exp(-drive * 0.55);
}
const sides = [-1, 1];
const heads = Array.from({ length: 8 }, (_, i) => 0.23 + i * 0.159);
// One instanced draw for actin beads, bridge stems and heads on both sides.
function Filaments({ half, f }: { half: number; f: number }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!,
      m = new Object3D(),
      color = new Color();
    let n = 0;
    function put(x: number, y: number, a: number, w: number, h: number, c: string) {
      m.position.set(x, y, 0.025);
      m.rotation.z = a;
      m.scale.set(w, h, w);
      m.updateMatrix();
      mesh.setMatrixAt(n, m.matrix);
      mesh.setColorAt(n++, color.set(c));
    }
    for (const d of sides) {
      for (const y of [-0.84, 0, 0.84]) {
        for (let i = 0; i < 11; i++)
          put(d * (half - 0.75) + (i - 5) * 0.136, y + 0.037 * (i % 2), 0, 0.07, 0.065, mint);
      }
      for (const y of [-0.42, 0.42])
        for (const x of heads)
          for (const k of sides) {
            const engaged = x > half - 1.5;
            const a = d * k * (engaged ? (f - 0.5) * 0.9 : -0.66);
            const dx = -k * Math.sin(a),
              dy = k * Math.cos(a);
            put(d * x + 0.12 * dx, y + 0.08 * k + 0.12 * dy, a, 0.025, 0.14, red);
            put(
              d * x + 0.24 * dx,
              y + 0.08 * k + 0.24 * dy,
              a,
              0.062,
              0.047,
              engaged && f > 0.1 ? gold : red,
            );
          }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }, [half, f]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, 2 * 3 * 11 + 2 * 2 * heads.length * 2 * 2]}
      frustumCulled={false}
    >
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial roughness={0.38} />
    </instancedMesh>
  );
}
function Sarcomere({ value: f, view }: Frame) {
  const half = 2.22 - 0.64 * f;
  if (view === 1)
    return (
      <group rotation={[0.16, -0.47, 0.06]}>
        <Cell
          at={[0, 0, 0]}
          color={red}
          size={[half * 1.15, 0.7 + f * 0.22, 0.7 + f * 0.22]}
          opacity={0.25}
        />
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2;
          return (
            <Cell
              key={i}
              at={[0, Math.cos(a) * 0.37, Math.sin(a) * 0.37]}
              size={[half, 0.13 + 0.06 * f, 0.13 + 0.06 * f]}
              color={i === 2 ? gold : '#d85c53'}
            />
          );
        })}
        {Array.from({ length: 13 }, (_, i) => (
          <mesh
            key={i}
            position-x={((i - 6) * half) / 7}
            rotation-y={Math.PI / 2}
            scale={(0.71 + f * 0.2) * Math.sqrt(1 - ((i - 6) / 8) ** 2)}
          >
            <torusGeometry args={[1, 0.024, 6, 32]} />
            <meshStandardMaterial color={ivory} />
          </mesh>
        ))}
      </group>
    );
  return (
    <group rotation={[-0.12, 0.1, 0]}>
      {sides.map((d) => (
        <group key={d}>
          <mesh position-x={half * d}>
            <boxGeometry args={[0.08, 2.28, 0.54]} />
            <meshStandardMaterial color={ivory} />
          </mesh>
          {[-0.84, 0, 0.84].map((y) => (
            <group key={y} position={[d * (half - 0.75), y, 0]}>
              <mesh rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.05, 0.05, 1.5, 14]} />
                <meshStandardMaterial color={mint} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {[-0.42, 0.42].map((y) => (
        <group position-y={y} key={y}>
          <Cell at={[0, 0, 0]} color={red} size={[1.48, 0.13, 0.12]} />
        </group>
      ))}
      <Filaments half={half} f={f} />
    </group>
  );
}
export default {
  title: 'Muscle contraction',
  subtitle: 'Sliding filaments · slowed train',
  description: 'Biceps and triceps · muscle mechanism',
  views: ['Sarcomere', 'Fiber', 'Elbow lever'],
  legend: ['Mint · actin', 'Coral · myosin', 'Gold · active heads', 'Ivory · Z discs'],
  parameter: ['Stimulation', 'Hz', 2, 50, 5, 35],
  presets: ['Spaced', 'Summation'],
  seconds: () => 7,
  trace: 'Relative tension · model units',
  range: [0, 1],
  signal: tension,
  phases: [
    [
      0,
      'Resting fiber',
      'Low cytosolic calcium allows tropomyosin to obstruct myosin binding sites on actin.',
    ],
    [
      0.1,
      'Calcium release',
      'Excitation releases Ca²⁺ from the sarcoplasmic reticulum. Calcium binds troponin, shifting tropomyosin.',
    ],
    [
      0.21,
      'Cross-bridge cycling',
      'Myosin pulls thin filaments toward the center. ATP binding releases the head; hydrolysis primes it again. Neither filament shortens.',
    ],
    [
      0.39,
      'Twitch summation',
      'Compare stimulation frequencies. Closely spaced twitches overlap and can sustain tension; the lever shows flexion against a simplified load.',
    ],
    [
      0.63,
      'Relaxation',
      'After the train, ATP-powered pumps return Ca²⁺ to storage. Binding sites become blocked and tension decays.',
    ],
  ],
  status: ({ value }) => Math.round(value * 100) + '% relative tension · illustrative shortening',
  key: 'upper_arm_muscles_l',
  source: '10-3-muscle-fiber-contraction-and-relaxation',
  Scene: Sarcomere,
  diagram: ({ value }) => <MuscleLeverSchematic phase={value} />,
} satisfies Experiment;
