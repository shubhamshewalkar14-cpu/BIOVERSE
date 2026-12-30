import { adaptive, analyze } from '../learning/intelligence';
import { confidence, targets, type Confidence } from '../../store/profile';
import {GuideSlot} from '../guide/GuideSlot';
import {useGuideReturn} from '../../store/guideReturn';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, History, Timer } from 'lucide-react';
import { candidates, clue, explanation, formats, grade, label, makeDeck, plates, seconds, systemOf, systems,
  type Attempt, type Level, type Question, type Result, type Settings } from '../../data/practical';
import { useLearningStore } from '../../store/useLearningStore';
import { TopModuleNav } from '../TopModuleNav';
import { useAtlasStore } from '../../store/useAtlasStore';
import { Specimen } from './Specimen';
import './exam.css';

const initial: Settings = { mode: 'Practice', system: 'all', format: 'mixed', level: 'Beginner', count: 6 };
const scope = (s: Settings) => s.system === 'all' ? 'All systems' : plates[s.system];
const displayAnswer = (item: Result) => item.response === null ? 'Time expired'
  : item.format === 'name' ? item.response : label(item.response);

function Switch<T extends string | number>({ title, values, value, change }: {
  title: string; values: T[]; value: T; change: (v: T) => void;
}) {
  return <fieldset><legend className="micro">{title}</legend><div className="switch">
    {values.map(v => <button key={v} aria-pressed={value === v} onClick={() => change(v)}>{v}</button>)}
  </div></fieldset>;
}

function Setup({ settings: s, update, start, history,personal }: {
  settings: Settings; update: (s: Settings) => void; start: () => void; history: () => void; personal:(mode:"adaptive"|"missed")=>void;
}) {
  const plan=analyze(useLearningStore.getState(),Date.now());
  const weak=adaptive(plan,'missed',s.system,s.count);
  const tailored=adaptive(plan,'adaptive',s.system,s.count);
  const preview = s.system === 'all' ? 'skeletal' : s.system;
  return <>
    <Specimen system={preview} preview highlight={candidates(preview)[2]} />
    <section className="exam-sheet">
      <div className="sheet-top micro"><span>Learning studio &nbsp; / &nbsp; 3D</span>
        <button onClick={history}><History size={15} /> History</button></div>
      <h1>Anatomy <em>practical</em></h1>
      <p>Find structures on the model, name a highlighted part or match a clue to its anatomy.</p>
      <Switch title="Mode" values={['Practice', 'Exam']} value={s.mode} change={mode => update({ ...s, mode })} />
      <p className="mode-note">{s.mode === 'Practice' ? 'Untimed · Feedback after each answer'
        : `${seconds[s.level]} seconds per question · Feedback at the end`}</p>
      <label><span className="micro">Anatomical system</span>
        <select value={s.system} onChange={e => update({ ...s, system: e.target.value as Settings['system'] })}>
          <option value="all">All systems · Mixed plates</option>
          {systems.map(({ id, name }) => <option key={id} value={id}>{name} · {plates[id as keyof typeof plates]}</option>)}
        </select>
      </label>
      <Switch title="Difficulty" values={Object.keys(seconds) as Level[]} value={s.level} change={level => update({ ...s, level })} />
      <div className="setup-pair">
        <label><span className="micro">Question type</span>
          <select value={s.format} onChange={e => update({ ...s, format: e.target.value as Settings['format'] })}>
            <option value="mixed">Mixed</option>
            {Object.entries(formats).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <Switch title="Questions" values={[3, 6]} value={s.count} change={count => update({ ...s, count })} />
      </div>
      <button className="primary" onClick={start}>Start {s.mode.toLowerCase()} <ArrowRight /></button>
      <details style={{marginTop:16}}>
        <summary className="cursor-pointer">Personalized practice</summary>
        <p>Uses your chosen system and round size. Errors and due targets first, then balanced coverage. Difficulty and formats adapt to recall.</p>
        <button className="text-link" onClick={()=>personal('adaptive')}>Adaptive round · {tailored.settings.level} ↗</button>
        {!!weak.questions.length && <button className="text-link" onClick={()=>personal('missed')}>Retry incorrect · {weak.questions.length} ↗</button>}
      </details>
    </section>
  </>;
}

function Feedback({ item }: { item: Result }) {
  return <div className="feedback" role="status">
    <strong className={item.correct ? 'right' : 'wrong'}>{item.correct ? 'Correct' : 'Incorrect'}</strong>
    {!item.correct && <p>Your answer: {displayAnswer(item)}</p>}
    <h3>{label(item.target)}</h3>
    <p>{explanation(item.target)}</p>
  </div>;
}

interface Round { settings: Settings; deck: Question[] }

function Session({ round, finish, exit }: { round: Round; finish: (a: Attempt) => void; exit: () => void }) {
  const { settings: s, deck } = round;
  const [items, setItems] = useState<Result[]>([]);
  const index = items.length;
  const q = deck[index];
  const [rating,rate]=useState<Confidence>('Steady');
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<Result>();
  const [ready, setReady] = useState(false);
  const [left, setLeft] = useState(seconds[s.level]);
  const deadline = useRef(0);
  const locked = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const timed = s.mode === 'Exam';
  const system = systemOf(q.target);
  const locate = q.format === 'locate';
  const advanced = s.level === 'Advanced';
  const side = q.target.endsWith('_l') ? ' on the anatomical left' : '';
  const prompt = locate ? (advanced ? 'Locate the structure' + side + ' that fits this clue.' : 'Locate ' + label(q.target) + '.')
    : q.format === 'name' ? 'Name the highlighted structure.' : 'Which structure fits this clue?';
  const showClue = q.format === 'choice' || s.level === 'Beginner' || (locate && advanced);

  const onReady = useCallback(() => {
    if (timed && !deadline.current) deadline.current = Date.now() + seconds[s.level] * 1000;
    setReady(true);
  }, [timed, s.level, index]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [index]);

  const next = useCallback((item: Result) => {
    const results = [...items, item];
    if (results.length === deck.length) {
      finish({ settings: s, items: results, date: new Date().toISOString(), score: results.filter(r => r.correct).length });
      return;
    }
    deadline.current = 0;
    locked.current = false;
    setLeft(seconds[s.level]);
    setReady(false);
    rate('Steady');
    setAnswer('');
    setFeedback(undefined);
    setItems(results);
  }, [items, deck, s, finish]);

  const submit = useCallback(() => {
    if (!ready || locked.current) return;
    const expired = timed && Date.now() >= deadline.current;
    if (!expired && !answer.trim()) return;
    locked.current = true;
    const item = grade(q, expired ? null : answer.trim());
    if(s.strategy==='review')item.confidence=rating;
    if (timed) next(item);
    else setFeedback(item);
  }, [ready, timed, answer, q, next,s.strategy,rating]);

  useEffect(() => {
    if (!timed || !ready) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setLeft(remaining);
      if (!remaining) submit();
    };
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [timed, ready, submit]);

  const keys = q.options;
  const cycle = (direction: number) => {
    const pos = keys.indexOf(answer);
    setAnswer(keys[pos < 0 ? (direction === 1 ? 0 : keys.length - 1) : (pos + direction + keys.length) % keys.length]);
  };

  return <>
    <Specimen system={system} preview={false} onReady={onReady}
      highlight={feedback || q.format === 'name' ? q.target : locate ? answer : undefined}
      onPick={locate && !feedback && ready ? setAnswer : undefined} />
    <section className="exam-sheet">
      <div className="sheet-top micro">
        <span>{s.mode} &nbsp; / &nbsp; {index + 1} of {deck.length}</span>
        {timed ? <span role="timer"><Timer size={15} /> {left}s</span>
          : <span>{items.filter(i => i.correct).length + Number(!!feedback?.correct)} correct</span>}
      </div>
      <div className="exam-track">{deck.map((item, i) => <i key={item.target} className={i <= index ? 'filled' : ''} />)}</div>
      <div className="micro">{s.level} · {formats[q.format]}</div>
      <h2 tabIndex={-1} ref={heading}>{prompt}</h2>
      {showClue && <p className="clue">{clue(q.target)}.</p>}
      {feedback ? <>
        <Feedback item={feedback} />
        <button autoFocus className="primary" onClick={() => next(feedback)}>
          {index + 1 === deck.length ? 'View summary' : 'Next question'} <ArrowRight />
        </button>
      </> : <form onSubmit={event => { event.preventDefault(); submit(); }}>
        {locate && <>
          <p>Tap the model or use the arrows to select a structure. Your selection turns red.</p>
          <div className="cycle" onKeyDown={event => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              cycle(event.key === 'ArrowRight' ? 1 : -1);
            }
          }}>
            <button type="button" disabled={!ready} aria-label="Previous structure" onClick={() => cycle(-1)}><ChevronLeft /></button>
            <span aria-live="polite">{!answer ? 'No selection' : keys.includes(answer) ? 'Structure ' + (keys.indexOf(answer) + 1) + ' / 6' : 'Other structure selected'}</span>
            <button type="button" disabled={!ready} aria-label="Next structure" onClick={() => cycle(1)}><ChevronRight /></button>
          </div>
        </>}
        {q.format === 'name' && <label><span className="micro">Structure name</span>
          <input value={answer} maxLength={100} autoComplete="off" spellCheck={false} placeholder="Type your answer" onChange={e => setAnswer(e.target.value)} />
        </label>}
        {q.format === 'choice' && <fieldset className="choices"><legend className="sr-only">Choose one answer</legend>
          {q.options.map((id, i) => <label key={id}>
            <input type="radio" name="choice" checked={answer === id} onChange={() => setAnswer(id)} />
            <span className="micro">{String.fromCharCode(65 + i)}</span>{label(id)}
          </label>)}
        </fieldset>}
        {s.strategy==='review'&&<label>Recall confidence<select value={rating} onChange={e=>rate(e.target.value as Confidence)}>{confidence.map(v=><option key={v}>{v}</option>)}</select></label>}
        <button className="primary" disabled={!ready || !answer.trim()}>{timed ? 'Submit answer' : 'Check answer'} <ArrowRight /></button>
      </form>}
      <button className="text-link" onClick={() => { if (window.confirm('Leave this round? Unfinished attempts are not saved.')) exit(); }}>End round</button>
    </section>
  </>;
}

export default function AnatomyExam() {
  const [settings, update] = useState<Settings>(() => {
    const id = useAtlasStore.getState().examId;
    return id && Object.hasOwn(plates, id) ? { ...initial, system: id as Settings['system'] } : initial;
  });
  const [resume] = useState(()=>useGuideReturn.getState().resume?.exam);
  const [round, setRound] = useState<Round|undefined>(() => {
    const slug=useAtlasStore.getState().examId??'';
    const key=slug.startsWith('review-')?slug.slice(7):'';
    if(!targets.includes(key)&&slug!=='adaptive'&&slug!=='missed')return;
    const {settings,questions}=adaptive(analyze(useLearningStore.getState(),Date.now()),key?'review':slug==='missed'?'missed':'adaptive','all',6,key);
    if(questions.length)return {settings,deck:makeDeck(settings,questions)};
  });
  const practice=useGuideReturn(s=>s.practice);
  const restored=useGuideReturn(s=>s.resume?.exam);
  useEffect(()=>{
    if(practice&&Object.hasOwn(plates,practice)&&!round){
      const s={...initial,system:practice as Settings['system']};
      update(s);setSummary(undefined);setHistory(false);
      setRound({settings:s,deck:makeDeck(s)});
    }
    if(restored){
      setRound(undefined);setSummary(restored.summary);setReview(restored.review);
    }
    useGuideReturn.setState({practice:undefined,resume:undefined});
  },[practice,restored]);
  const [summary, setSummary] = useState<Attempt|undefined>(resume?.summary);
  const [history, setHistory] = useState(false);
  const [review, setReview] = useState(resume?.review??0);
  const attempts = useLearningStore(s => s.exams);
  const record = useLearningStore(s => s.recordExam);
  const reset = () => {
    setSummary(undefined);
    setHistory(false);
    setRound(undefined);
    setReview(0);
  };
  const start = (s: Settings, revision?: Question[]) => {
    reset();
    setRound({ settings: s, deck: makeDeck(s, revision) });
  };
  const show = (a: Attempt) => {
    setRound(undefined);
    setReview(Math.max(0, a.items.findIndex(i => !i.correct)));
    setSummary(a);
  };
  const missed = summary?.items.filter(i => !i.correct) ?? [];
  const item = summary?.items[review];

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [summary, history, round]);

  return <div className="exam">
    <TopModuleNav activeRoute="exam" />
    <div className="exam-layout">
      {round ? <Session round={round} finish={a => { record(a); show(a); }} exit={reset} />
        : summary && item ? <>
          <Specimen system={systemOf(item.target)} preview={false} highlight={item.target} />
          <section className="exam-sheet">
            <div className="sheet-top micro"><span>{summary.settings.mode} summary</span><button onClick={() => { setSummary(undefined); setHistory(true); }}><History size={15} /> History</button></div>
            <h1>{summary.score} / {summary.items.length} <em>{Math.round(100 * summary.score / summary.items.length)}%</em></h1>
            <p>{scope(summary.settings)} · {summary.settings.level} · {new Date(summary.date).toLocaleDateString()}</p>
            <div className="review-list" aria-label="Review answers">
              {summary.items.map((result, i) => <button key={result.target} aria-pressed={i === review} onClick={() => setReview(i)}
                aria-label={`Review question ${i + 1}, ${result.correct ? 'correct' : 'incorrect'}`}>
                {i + 1} {result.correct ? '✓' : '×'}
              </button>)}
            </div>
            <p className="micro">{formats[item.format]} · {clue(item.target)}</p>
            <Feedback item={item} />
            <GuideSlot context={()=>({
              key:item.target,system:systemOf(item.target),sex:'male',detailed:true,specimen:'BodyParts3D · practical',layers:[plates[systemOf(item.target)]],
              step:summary.settings.level+' · '+summary.settings.mode+' · item '+(review+1),
              review:{score:summary.score,total:summary.items.length,missed:missed.map(r=>r.target)},point:{exam:{summary,review}}
            })}>Review with BioGuide</GuideSlot>
            {!!missed.length && <button className="primary" onClick={() => start({ ...summary.settings, mode: 'Practice', strategy:'revision', count: missed.length }, missed)}>
              Revise missed ({missed.length}) <ArrowRight /></button>}
            <button className="text-link" onClick={()=>useAtlasStore.getState().setRoute('learn','progress')}>My progress ↗</button>
            <button className="text-link" onClick={reset}>New practical</button>
          </section>
        </> : history ? <>
          <Specimen system="skeletal" preview highlight="b_temporal_bone_l" />
          <section className="exam-sheet">
            <div className="sheet-top micro">Learning studio</div>
            <h1>Exam <em>history</em></h1>
            <p>{attempts.length ? 'Your last 20 completed rounds on this device. Select a result to review.' : 'No completed rounds on this device yet.'}</p>
            {attempts.map(a => <button className="history-row" key={a.date} onClick={() => show(a)}>
              <span>{scope(a.settings)} · {a.settings.mode}<small>{new Date(a.date).toLocaleString()} · {a.settings.level}</small></span>
              <b>{a.score} / {a.items.length}</b><ChevronRight size={17} />
            </button>)}
            <button className="text-link" onClick={reset}>Back to setup</button>
          </section>
        </> : <Setup personal={mode=>{
          const next=adaptive(analyze(useLearningStore.getState(),Date.now()),mode,settings.system,settings.count);
          if(next.questions.length)start(next.settings,next.questions);
        }} settings={settings} update={update} start={() => start(settings)} history={() => setHistory(true)} />}
    </div>
  </div>;
}
