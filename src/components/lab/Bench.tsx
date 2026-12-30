import { ANATOMY_BY_KEY } from '../../data/anatomyData';
import ConceptCheck from './ConceptCheck';
import { GuideSlot } from '../guide/GuideSlot';
import { useGuideReturn } from '../../store/guideReturn';
import { Suspense, useEffect, useRef, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Camera } from './Camera';
import { useAnatomyModel } from '../../three/loadAnatomyModel';
import { Pause, Play, RotateCcw, StepForward, SkipBack, SkipForward } from 'lucide-react';
import { useClock } from './useClock';
import { useAtlasStore } from '../../store/useAtlasStore';
import { WebGLErrorBoundary } from '../WebGLErrorBoundary';
import { bound, ordinate, sample, type Experiment, type Frame } from './engine';
import Anatomy from './Anatomy';
import './lab.css';

function Chart({ exp, f }: { exp: Experiment; f: Frame }) {
  const data = useMemo(
    () =>
      Array.from(
        { length: 301 },
        (_, i) => i * 2 + ',' + ordinate(exp, sample(exp, i / 300, f.rate).value),
      ).join(' '),
    [exp, f.rate],
  );
  const x = f.t * 600,
    y = ordinate(exp, f.value);
  return (
    <div className="trace">
      <div>
        <span>{exp.trace}</span>
        <span>{Math.round(f.t * 100)}% · cycle</span>
      </div>
      <svg viewBox="0 0 600 76" preserveAspectRatio="none" role="img" aria-label={exp.trace}>
        {[8, 28, 48, 68].map((a) => (
          <path key={a} d={'M0 ' + a + 'h600'} stroke="#ffffff18" />
        ))}
        {exp.phases.map(([t]) => (
          <path key={t} d={'M' + t * 600 + ' 0v76'} stroke="#ffffff27" strokeDasharray="3 3" />
        ))}
        <polyline points={data} fill="none" stroke="#8be2cc" strokeWidth="1.7" />
        <path d={'M' + x + ' 0v76'} stroke="#ffc290" />
        <circle cx={x} cy={y} r="4.5" fill="#ffb88d" />
      </svg>
      <p>{exp.status(f)}</p>
    </div>
  );
}
const speeds = [0.125, 0.25, 0.5, 1, 1.5, 2];
export function Bench({ exp, id }: { exp: Experiment; id: string }) {
  const [resume] = useState(() => useGuideReturn.getState().resume?.lab);
  const saved = resume?.id === id ? resume : undefined;
  const [view, show] = useState(saved?.view ?? 0);
  const [rate, adjust] = useState<number>(saved?.rate ?? exp.parameter?.[4] ?? 1);
  const [speed, setSpeed] = useState<number>(saved?.speed ?? (id === 'cardiovascular' ? 0.25 : 1));
  const open = useAtlasStore((s) => s.setRoute);
  const duration = exp.seconds(rate);
  const { t, seek, playing, play } = useClock(duration, speed, 0.5, id, saved?.t);
  const [previous, remember] = useState(id);
  if (previous !== id) {
    remember(id);
    show(0);
    adjust(exp.parameter?.[4] ?? 1);
    setSpeed(id === 'cardiovascular' ? 0.25 : 1);
  }
  useEffect(() => {
    if (resume) useGuideReturn.setState({ resume: undefined });
  }, [resume]);
  const f = sample(exp, t, rate, view);
  const p = exp.parameter;
  const go = (u: number) => {
    play(false);
    seek(u);
  };
  const visit = (i: number) => {
    const a = exp.phases[i][0],
      b = exp.phases[i + 1]?.[0] ?? 1;
    go((a + b) / 2);
  };
  const anatomical = view === exp.views.length && !!exp.organ;
  const stage = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLSpanElement>(null);
  const anatomy = useAnatomyModel('male', anatomical);
  const Diagram = exp.diagram;
  const views = exp.organ ? [...exp.views, 'Anatomy'] : exp.views;
  const belowThreshold = id === 'nervous' && rate < 60;
  const weak = belowThreshold && f.stage >= 2;
  const phaseNames = belowThreshold
    ? ['Resting potential', 'Weak input', 'Below threshold', 'Return to rest', 'No propagation', 'No synaptic release']
    : exp.phases.map((p) => p[1]);
  const detail = weak
    ? 'The input stays below threshold. No action potential propagates and no transmitter is released. Increase the stimulus to compare.'
    : exp.phases[f.stage][2];
  return (
    <div className="lab-grid">
      <section className="scope" aria-label={exp.title + ' workspace'}>
        <div className="scope-bar">
          <span>
            FIG. {String(view + 1).padStart(2, '0')} / {anatomical ? 'Atlas reference' : '3D model'}
          </span>
          {views.map((v, i) => (
            <button key={v} aria-pressed={view === i} onClick={() => show(i)}>
              {v}
            </button>
          ))}
        </div>
        <div
          className="lab-stage"
          ref={stage}
          tabIndex={0}
          aria-description="Drag or use left and right arrows to orbit, plus and minus to zoom, Home to reset."
          role={Diagram && view === views.length - 1 ? 'group' : 'img'}
          aria-label={(exp.description ?? exp.title) + ' · ' + views[view]}
          data-system={id}
          data-phase={f.stage}
        >
          {Diagram && view === views.length - 1 ? (
            <Diagram {...f} />
          ) : (
            <WebGLErrorBoundary tone="dark">
              <Canvas
                orthographic
                camera={{ position: [0, 0, 8], near: 0.01, far: 30 }}
                frameloop="demand"
                dpr={[1, 1.5]}
              >
                <hemisphereLight args={['#fff2dd', '#697794', 1.5]} />
                <directionalLight position={[3, 4, 5]} intensity={2.35} />
                <directionalLight position={[-3, 1, -2]} intensity={2} color="#a7caff" />
                <Suspense fallback={null}>
                  {anatomical ? (
                    anatomy.gltf && <Anatomy organ={exp.organ!} frame={f} gltf={anatomy.gltf} />
                  ) : (
                    <exp.Scene {...f} />
                  )}
                </Suspense>
                <Camera key={id + view} id={id} f={f} stage={stage} pin={pin} />
              </Canvas>
            </WebGLErrorBoundary>
          )}
          {view === 0 && !playing && <span ref={pin} aria-hidden="true" className="lab-pin" />}
          {anatomical && !anatomy.gltf && (
            <span className="atlas-loading">
              {anatomy.error ? 'Anatomy unavailable · select a model view' : 'Loading anatomy…'}
            </span>
          )}
        </div>
        <div className="lab-key">
          {(anatomical
            ? ['Reference mesh', 'Drag to rotate', 'Scroll to zoom']
            : id === 'muscular' && view === 1
              ? ['Fiber bundle', 'Gold · myofibril']
              : Diagram && view === views.length - 1
                ? ['Coral · biceps', 'Blue · triceps']
                : exp.legend
          ).map((v) => (
            <span key={v}>{v}</span>
          ))}
        </div>
        <Chart exp={exp} f={f} />
        <div className="transport">
          <button onClick={() => play(!playing)}>
            {playing ? <Pause /> : <Play />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button aria-label="Reset simulation" onClick={() => go(0)}>
            <RotateCcw />
          </button>
          <button
            aria-label="Previous step"
            onClick={() => visit((f.stage + exp.phases.length - 1) % exp.phases.length)}
          >
            <SkipBack />
          </button>
          <button aria-label="Single frame" onClick={() => go((t + 0.01) % 1)}>
            <StepForward />
          </button>
          <button aria-label="Next step" onClick={() => visit((f.stage + 1) % exp.phases.length)}>
            <SkipForward />
          </button>
          <input
            aria-label="Simulation timeline scrubber"
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={t}
            onChange={(e) => go(+e.target.value)}
          />
          <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(+e.target.value)}>
            {speeds.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </div>
      </section>
      <aside>
        <span className="lab-kicker">{exp.subtitle}</span>
        <h2>{exp.title}</h2>
        {p && (
          <div className="parameter">
            <label>
              {p[0]}{' '}
              <b>
                {rate} {p[1]}
              </b>
              <input
                type="range"
                aria-label={p[0]}
                min={p[2]}
                max={p[3]}
                value={rate}
                onChange={(e) => adjust(bound(exp, +e.target.value))}
              />
            </label>
            {id === 'nervous' && (
              <button
                className="fire"
                onClick={() => {
                  seek(0.07);
                  play(true);
                }}
              >
                Stimulate
              </button>
            )}
            {exp.presets?.map((v, i) => (
              <button key={v} aria-pressed={rate === p[i + 4]} onClick={() => adjust(Number(p[i + 4]))}>
                {v}
              </button>
            ))}
          </div>
        )}
        <div className="phase-list">
          {phaseNames.map((title, i) => (
            <button key={title} aria-current={i === f.stage ? 'step' : undefined} onClick={() => visit(i)}>
              <span>0{i + 1} </span>
              {title}
            </button>
          ))}
        </div>
        <p className="lab-detail" aria-live={playing ? 'off' : 'polite'}>
          {detail}
        </p>
        <ConceptCheck key={'check-' + id} id={id} phases={exp.phases} play={play} />
        <GuideSlot
          key={id}
          running={playing}
          onOpen={() => play(false)}
          context={() => ({
            key: exp.key,
            system: id === 'renal' ? 'urinary' : id,
            sex: 'male',
            detailed: false,
            specimen: anatomical ? 'Reference mesh · male' : 'Illustrative model',
            layers: [views[view]],
            lab: {
              id,
              title: exp.title,
              phase: phaseNames[f.stage],
              detail,
              status: exp.status(f),
              source: exp.source,
              sequence: phaseNames,
            },
            point: { lab: { id, t, rate, speed, view } },
          })}
        >
          Discuss this phase
        </GuideSlot>
        <div className="lab-links">
          <button
            onClick={() =>
              useAtlasStore.getState().enterAtlas({
                selectedKey: exp.key,
                bioGuide: true,
                layers: { [ANATOMY_BY_KEY[exp.key].system]: true },
              })
            }
          >
            Atlas + BioGuide ↗
          </button>
          {exp.organ && <button onClick={() => open('organs', exp.organ)}>Monograph ↗</button>}
          <button onClick={() => open('learn', id === 'renal' ? undefined : id + '-beginner')}>
            {id === 'renal' ? 'Learn' : 'Guided lesson'} ↗
          </button>
          <button onClick={() => open('exam', id === 'renal' ? undefined : id)}>Practical ↗</button>
        </div>
        <p className="lab-note">
          Illustrative model · not clinical data.{' '}
          <a
            href={'https://openstax.org/books/anatomy-and-physiology-2e/pages/' + exp.source}
            target="_blank"
            rel="noreferrer"
          >
            OpenStax A&amp;P §{exp.source.split('-').slice(0, 2).join('.')} ↗
          </a>
        </p>
      </aside>
    </div>
  );
}
