import {GuideSlot} from '../guide/GuideSlot';
import {useGuideReturn} from '../../store/guideReturn';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { candidates, clue, explanation, grade, label, shuffle, type Question, type System } from '../../data/practical';
import { findLesson, levels, references, type Lesson } from '../../data/pathways';
import { zParts } from '../../data/bodyAnatomy';
import type { LayerKey } from '../../data/anatomyData';
import { useAtlasStore } from '../../store/useAtlasStore';
import { useLearningStore } from '../../store/useLearningStore';
import { Specimen } from '../exam/Specimen';
import { TopModuleNav } from '../TopModuleNav';
import { SaveLesson } from './Pathways';
import LessonCamera from './LessonCamera';
import '../exam/exam.css';
import './guide.css';

const ribs = Object.keys(zParts).filter(k => /^b_[a-z]+_rib_[lr]$|^b_(body|manubrium)_of_sternum$/.test(k));
export const context: Record<System, string[]> = {
  cardiovascular: ribs, respiratory: ribs, digestive: ribs,
  skeletal: ['b_upper_central_secondary_incisor_tooth_l', 'b_upper_central_secondary_incisor_tooth_r','b_lower_central_secondary_incisor_tooth_l','b_lower_central_secondary_incisor_tooth_r'],
  muscular: ['b_hip_bone_l', 'b_femur_l', 'b_patella_l'],
  nervous: ['b_frontal_bone','b_temporal_bone_l','b_temporal_bone_r','b_occipital_bone'],
};
const layers = ['Region', 'System', 'Lesson', 'Isolate'] as const;
type Layer = typeof layers[number];
const stages = ['Observe', 'Compare', 'Connect', 'Identify', 'Recall', 'Apply'];
const reviewLink = 'https://openstax.org/books/anatomy-and-physiology-2e/pages/';

export default function GuidedLesson({ lesson }: { lesson: Lesson }) {
  const { id, targets, system, level } = lesson;
  const open = useAtlasStore(s => s.setRoute);
  const { saveGuide, finishGuide } = useLearningStore.getState();
  const [saved] = useState(() => useLearningStore.getState().guides[id]);
  const [resume] = useState(()=>useGuideReturn.getState().resume?.lesson);
  const restored=resume?.id===id?resume:undefined;
  useEffect(()=>{if(resume)useGuideReturn.setState({resume:undefined})},[resume]);
  // Keep only a pointer to local evidence in browser history, never answers.
  const [completion] = useState(() => !saved && !restored
    ? useLearningStore.getState().guideHistory.find(entry =>
        entry.id === id && entry.date === window.history.state?.guideCompletion)
    : undefined);
  const [step, setStep] = useState(restored?.step ?? saved?.step ?? (completion ? stages.length : 0));
  const [answers, setAnswers] = useState<string[]>(restored?.answers??saved?.answers ?? []);
  const [selection, select] = useState('');
  const [playing, play] = useState(false);
  const [manual, setManual] = useState(false);
  const [replay, setReplay] = useState(0);
  const [ready, setReady] = useState(false);
  const [override, setLayer] = useState<Layer|undefined>(restored?.layer);
  const heading = useRef<HTMLHeadingElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const done = step === stages.length;
  const study = step < targets.length;
  const index = study ? step : done ? 2 : step - targets.length;
  const target = targets[index];
  const response = study || done ? undefined : answers[index];
  const locate = step === 3;
  const layer = override ?? (study ? layers[step] : 'System');
  const focus = study || response || done ? target : undefined;
  const highlight = focus ?? (locate ? selection : undefined);
  const options = useMemo(() => shuffle(targets), [targets, step]);
  const question: Question = { target, format: locate ? 'locate' : 'choice', options };
  const missed = done && completion && !answers.length ? completion.missed : targets.filter((key, i) => answers[i] !== key);
  const correct = response && grade(question, response).correct;
  const nextLevel = levels[levels.indexOf(level) + 1];
  const nextLesson = nextLevel && findLesson(system + '-' + nextLevel.toLowerCase());
  const onReady = useCallback(() => setReady(true), []);
  const explore = useCallback(() => { play(false); setManual(true); }, []);
  const move = useCallback((to: number) => {
    setStep(to);
    select('');
    setLayer(undefined);
    setManual(false);
    if (to >= 3) play(false);
  }, []);

  useEffect(() => {
    if (!done && ready) {
      if (window.history.state?.guideCompletion) window.history.replaceState(null, '');
      saveGuide(id, step, answers);
    }
  }, [answers, done, id, ready, saveGuide, step]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    if (!playing || !study || !ready) return;
    const timer = setTimeout(() => {
      if (document.hidden) play(false);
      else move(step + 1);
    }, 15000);
    return () => clearTimeout(timer);
  }, [move, playing, ready, step, study]);

  const next = () => {
    if (step === 5) {
      finishGuide(id, missed);
      window.history.replaceState({guideCompletion:useLearningStore.getState().guideHistory[0].date}, '');
    }
    move(step + 1);
  };
  const replayLesson = () => {
    setAnswers([]);
    play(false);
    setReplay(n => n + 1);
    move(0);
  };
  const recenter = () => { setManual(false); setReplay(n => n + 1); };
  const cycle = (dir: number) => {
    const from = options.indexOf(selection);
    const start = from < 0 && dir < 0 ? 0 : from;
    select(options[(start + dir + options.length) % options.length]);
  };
  const inspect = () => {
    const atlas = useAtlasStore.getState();
    if (atlas.sex !== 'male') atlas.setSex('male');
    atlas.enterAtlas({ selectedKey: target, layers: { [zParts[target][1] as LayerKey]: true } });
  };
  const visible = layer === 'Region' ? undefined : layer === 'System' ? candidates(system)
    : layer === 'Lesson' ? targets : [target];
  const title = done ? 'Lesson complete' : study ? label(target) : locate ? 'Locate ' + label(target) + '.'
    : step === 4 ? 'Which structure fits this clue?' : lesson.transfer;
  const source = id === 'digestive-beginner' ? '23-5-the-small-and-large-intestines' : references[system];

  return <div className="exam guide">
    <TopModuleNav activeRoute="learn" />
    <div className="exam-layout">
      <Specimen system={system} preview={false} context={context[system]} visibleIds={visible}
        highlight={highlight} onReady={onReady} onManual={explore}
        overlay={focus && <div className="guide-pin" ref={pin} aria-hidden="true"><span>{label(focus)}</span></div>}
        onPick={locate && !response && ready ? select : undefined}
        cameraGuide={(plate, controls) => <LessonCamera plate={plate} controls={controls} focus={focus}
          manual={manual} isolated={layer === 'Isolate'} region={layer === 'Region'} pin={pin} replay={replay} />} />
      <section className="exam-sheet" aria-label="Guided lesson">
        <div className="sheet-top micro">
          <button onClick={() => open('learn')}><ArrowLeft size={15} /> Exit lesson</button>
          <span>{system} · {level}</span><SaveLesson lesson={lesson} />
        </div>
        <p className="lesson-name">{lesson.title}</p>
        <p className="objective">{lesson.objective}</p>
        <nav aria-label="Lesson timeline" className="lesson-timeline">
          {stages.map((stage, i) => <button key={stage} disabled={done || i > Math.max(step, answers.length ? 3 + answers.length : 0)}
            aria-current={i === step ? 'step' : undefined} onClick={() => { play(false); move(i); }}>
            <span>0{i + 1}</span>{stage}
          </button>)}
        </nav>
        <div aria-live="polite">
          <h2 ref={heading} tabIndex={-1}>{title}</h2>
          {study && <>
            <p className="clue">{clue(target)}.</p>
            <p>{explanation(target)}</p>
            {step === 2 && <p className="relation">{lesson.relationship}</p>}
          </>}
        </div>
        {study ? <>
          <div role="group" aria-label="Anatomical layers" className="switch guide-layers">
            {layers.map(l => <button key={l} aria-pressed={layer === l} onClick={() => {
              play(false); setLayer(l); recenter();
            }}>{l}</button>)}
          </div>
          <div className="lesson-tools">
            <button onClick={() => { recenter(); play(!playing); }} disabled={!ready}>
              {playing ? <Pause size={15} /> : <Play size={15} />}{playing ? 'Pause' : 'Auto · 15s'}
            </button>
            <button onClick={recenter}>{manual ? 'Return to guide' : 'Refocus'}</button>
            {system !== 'skeletal' && <button onClick={() => open('lab', system)}>Physiology ↗</button>}
            <button onClick={inspect} disabled={!ready}>Inspect in Atlas <ArrowUpRight size={14} /></button>
          </div>
        </> : done ? <>
          <p className="clue">{3 - missed.length} of 3 correct</p>
          <p>{lesson.relationship}</p>
          <p className="relation">{missed.length ? 'Revisit ' + missed.map(label).join(' and ') + ' before moving on.' :
            'All checks correct. Try identifying the same structures without labels in the practical.'}</p>
          {missed.length > 0 ? <button className="primary" onClick={() => { setAnswers([]); move(targets.indexOf(missed[0])); }}>
            Review first miss <ArrowRight /></button> : nextLesson && <button className="primary" onClick={() => open('learn', nextLesson.id)}>
            Continue · {nextLesson.level} <ArrowRight /></button>}
          <button className="text-link" onClick={() => open('exam', system)}>Open 3D practical ↗</button>
        </> : <>
          {step === 4 && <p className="clue">{clue(target)}.</p>}
          {response ? <div className="feedback" role="status">
            <strong className={correct ? 'right' : 'wrong'}>
              {correct ? 'Correct' : 'Review'} · {label(target)}
            </strong>
            {response !== target && <p>You chose {label(response)}.</p>}
            <p>{step === 5 ? lesson.relationship : explanation(target)}</p>
          </div> : <>
            {locate ? <>
              <p>Tap the model or cycle through the three lesson structures. Confirm the red selection.</p>
              <div className="cycle">
                <button aria-label="Previous structure" disabled={!ready} onClick={() => cycle(-1)}><ChevronLeft /></button>
                <span aria-live="polite">{!selection ? 'No selection' : options.includes(selection) ?
                  'Structure ' + (options.indexOf(selection) + 1) + ' of 3' : 'Other structure selected'}</span>
                <button aria-label="Next structure" disabled={!ready} onClick={() => cycle(1)}><ChevronRight /></button>
              </div>
            </> : <fieldset className="choices"><legend className="sr-only">Select an answer</legend>
              {options.map(key => <label key={key}><input name="answer" type="radio" checked={selection === key}
                onChange={() => select(key)} />{label(key)}</label>)}
            </fieldset>}
            <button className="primary" disabled={!selection || !ready} onClick={() => {
              setAnswers([...answers, selection]); recenter();
            }}>Check answer <ArrowRight /></button>
          </>}
        </>}
        {(study||done||response)&&<GuideSlot running={playing} onOpen={()=>play(false)} context={()=>({
          key:target,sex:'male',detailed:true,specimen:'BodyParts3D · guided plate',layers:[layer],system,lesson:id,
          step:done?'Complete':stages[step],point:{lesson:{id,step,answers,layer}},
          review:done?{score:3-missed.length,total:3,missed}:undefined
        })}/>}
        <div className="guide-nav">
          {!done && <button disabled={!step} onClick={() => { play(false); move(step - 1); }}><ChevronLeft size={16} /> Previous</button>}
          <button onClick={replayLesson}><RotateCcw size={15} /> Replay</button>
          {!done && (study || response) && <button disabled={!ready} onClick={next}>
            {step === 5 ? 'Finish lesson' : step === 2 ? 'Start checks' : 'Next'} <ArrowRight size={16} />
          </button>}
        </div>
        <a className="source" href={reviewLink + source} target="_blank" rel="noreferrer">
          OpenStax · Anatomy &amp; Physiology 2e §{source.split('-').slice(0,2).join('.')} ↗
        </a>
      </section>
    </div>
  </div>;
}
