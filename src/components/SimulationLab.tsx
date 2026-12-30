import { lazy, Suspense, use } from 'react';
import { TopModuleNav } from './TopModuleNav';
import { useAtlasStore } from '../store/useAtlasStore';
import { Bench } from './lab/Bench';
import type { Experiment } from './lab/engine';

const names = {
  cardiovascular: 'Cardiovascular',
  respiratory: 'Respiratory',
  digestive: 'Digestive',
  muscular: 'Muscular Pair',
  nervous: 'Nervous System',
  renal: 'Renal',
  joints: 'Movement Lab',
};
export type SimId = keyof typeof names;
const Joints = lazy(() => import('./lab/Joints'));
// Cache module promises, not mounted scenes. One Bench keeps the same WebGL
// context while Suspense resolves the selected mechanism.
function experiment(load: () => Promise<{ default: Experiment }>) {
  let pending: ReturnType<typeof load> | undefined;
  return () => (pending ??= load());
}
const modules = {
  respiratory: experiment(() => import('./lab/breath')),
  digestive: experiment(() => import('./lab/transit')),
  muscular: experiment(() => import('./lab/muscle')),
  nervous: experiment(() => import('./lab/neuron')),
  renal: experiment(() => import('./lab/renal')),
  cardiovascular: experiment(() => import('./lab/heart')),
};
function Active({ id }: { id: keyof typeof modules }) {
  const { default: exp } = use(modules[id]());
  return <Bench id={id} exp={exp} />;
}

export function SimulationLab() {
  const open = useAtlasStore((s) => s.setRoute);
  const slug = useAtlasStore((s) => s.labId);
  const ids = Object.keys(names) as SimId[];
  const id = ids.find((k) => k === slug) ?? 'cardiovascular';
  return (
    <div className="laboratory">
      <TopModuleNav tone="dark" activeRoute="lab" />
      <div className="lab-page">
        <header>
          <h1>
            Living <em>Mechanics</em>
          </h1>
          <nav aria-label="Physiology systems">
            {ids.map((k, i) => (
              <button key={k} aria-pressed={id === k} onClick={() => open('lab', k)}>
                <span>0{i + 1}</span>
                {names[k]}
              </button>
            ))}
          </nav>
        </header>
        <Suspense fallback={<p>Preparing experiment…</p>}>
          {id === 'joints' ? <Joints /> : <Active id={id} />}
        </Suspense>
      </div>
    </div>
  );
}
