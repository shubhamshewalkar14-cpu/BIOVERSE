import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Send, Square, Trash2 } from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import { useAtlasStore } from '../store/useAtlasStore';
import { comparisonColors } from '../store/guideReturn';
import {
  atlasContext,
  canPractice,
  execute,
  simFor,
  supported,
  validAction,
  type Action,
  type GuideContext,
} from './guide/context';
import { matches, reading, resources, retrieve, titleOf, type Level, type Reply } from './guide/knowledge';
import { api, compose, hasAI } from './guide/provider';
import { lessons } from '../data/pathways';
import './guide/guide.css';

const levels: Level[] = ['beginner', 'intermediate', 'advanced'];
const prompts = [
  'What does this structure do?',
  'Where is it located?',
  'What structures are related?',
  'Quiz me on this structure',
  'Explain step by step',
  'Revision summary',
  'What should I study next?',
];
type Turn = { subject: string; question: string; reply: Reply };
const storage = 'bioverse.41.bioguide.session.v1';
function load(): Turn[] {
  try {
    const data = JSON.parse(sessionStorage.getItem(storage) ?? '[]');
    return Array.isArray(data)
      ? data
          .filter((t) =>
            [
              t?.subject,
              t?.question,
              t?.reply?.text,
              t?.reply?.title,
              t?.reply?.reference,
              t?.reply?.source ?? '',
            ].every((s) => typeof s === 'string' && s.length < 5000),
          )
          .slice(-16)
      : [];
  } catch {
    return [];
  }
}
function save(turns: Turn[]) {
  try {
    sessionStorage.setItem(
      storage,
      JSON.stringify(
        turns.map(({ subject, question, reply }) => ({
          subject,
          question,
          reply: { title: reply.title, text: reply.text, reference: reply.reference, source: reply.source },
        })),
      ),
    );
  } catch {
    /* Storage can be disabled. */
  }
}
const verbs = {
  locate: 'Locate',
  highlight: 'Highlight',
  focus: 'Focus',
  isolate: 'Isolate',
  compare: 'Compare',
  lab: 'Open simulation',
  lesson: 'Open lesson',
  practice: 'Start practice',
};
export default function BioGuidePanel({
  context,
  structureKey,
}: {
  context?: GuideContext;
  structureKey?: string;
}) {
  const c = context ?? atlasContext(structureKey!, useAtlasStore.getState());
  const { d, related, lesson, source } = resources(c);
  const [level, depth] = useState<Level>('beginner');
  const [q, type] = useState('');
  const [turns, history] = useState(load);
  const [answer, setAnswer] = useState<Reply>();
  const [pending, confirm] = useState<Action>();
  const [peer, compare] = useState('');
  const [search, find] = useState('');
  const [partial, stream] = useState<string>();
  const [ai, enableAI] = useState(false);
  const request = useRef<AbortController | null>(null);
  const output = useRef<HTMLDivElement>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  const busy = partial !== undefined;
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (answer) output.current?.focus();
  }, [answer]);
  useEffect(() => {
    if (pending) confirmation.current?.focus();
  }, [pending]);
  if (!d) return <p>Choose a catalogue structure to begin.</p>;
  const name = titleOf(c.key);
  const title = c.lab?.title ?? lesson?.title;
  const candidates = search.trim() ? matches(search, c) : related;
  const picked = peer || c.compared || related[0];
  const comparison = c.compared ? retrieve('compare', c, level, c.compared) : undefined;
  const sim = simFor(c.system);
  const followUp =
    c.lab && answer?.title !== 'Study sequence'
      ? ['Explain step by step', 'Trace the sequence']
      : answer?.answer
        ? ['Revision summary', 'Review this topic']
        : ['Quiz me on this structure', 'Check recall'];
  const subject = [name, c.lab?.phase, c.step].filter(Boolean).join(' · ');
  const options = lessons.filter((l) => l.system === c.system);
  const propose = (kind: Action['kind'], target: string) => {
    if (validAction({ kind, target }, c)) confirm({ kind, target });
  };
  const describe = ({ kind, target }: Action) =>
    verbs[kind] +
    ' · ' +
    (kind === 'lesson'
      ? lessons.find((l) => l.id === target)?.title
      : kind === 'practice' || kind === 'lab'
        ? target
        : titleOf(target));
  const ask = async (input: string) => {
    const question = input.trim();
    if (!question || busy) return;
    confirm(undefined);
    type('');
    if (/^what should i study next\??$/i.test(question)) {
      const { analyze } = await import('./learning/intelligence');
      const profile = useLearningStore.getState();
      const plan = analyze(profile, Date.now());
      const due = plan.due.find((r) => r.key === c.key) ?? plan.due.find((r) => r.system === c.system);
      const lesson = plan.objectives.find((l) => l.system === c.system && !l.done && l.id !== c.lesson);
      const check = plan.labs.find((l) => l.id === sim && l.status === 'Needs revision');
      const reference = 'On-device study record · graded recall only';
      if (due)
        setAnswer({
          title: 'Recall · ' + titleOf(due.key),
          text:
            (due.last?.correct ? 'Due again today.' : 'Missed on the last graded check.') +
            ' In My Progress, try the card without labels or select it in 3D.',
          reference,
          links: [due.key],
          proposal: canPractice(c.system) ? { kind: 'practice', target: c.system } : undefined,
        });
      else if (check && !c.lab)
        setAnswer({
          title: 'Revisit physiology',
          text: 'Your concept check needs revision. Explore the mechanism again, then choose Check my understanding.',
          reference,
          proposal: { kind: 'lab', target: sim },
        });
      else if (lesson)
        setAnswer({
          title: lesson.title,
          text:
            (profile.guides[lesson.id]
              ? 'Resume this lesson. '
              : 'Next unfinished objective in this system. ') + lesson.objective,
          reference,
          proposal: { kind: 'lesson', target: lesson.id },
        });
      else
        setAnswer({
          title: 'Independent recall',
          text: 'No matching due anatomy cards. Try describing the mechanism without labels, then check your explanation.',
          reference,
          proposal: canPractice(c.system) ? { kind: 'practice', target: c.system } : undefined,
        });
      return;
    }
    const local = retrieve(question, c, level, picked);
    let reply = local;
    const standardized = prompts.find((p) => p.toLowerCase() === question.toLowerCase());
    if (
      ai &&
      hasAI(c.key) &&
      standardized &&
      [0, 1, 4, 5].includes(prompts.indexOf(standardized)) &&
      !c.lab &&
      !c.review &&
      !c.lesson
    ) {
      const ac = new AbortController();
      request.current = ac;
      stream('');
      reply = await compose(api, c.key, level, standardized, local, ac.signal, stream);
      if (ac.signal.aborted) return;
      request.current = null;
      stream(undefined);
    }
    setAnswer(reply);
    if (reply.proposal && supported(reply.proposal.target, c)) compare(reply.proposal.target);
    if (!reply.blocked) {
      const next = [...turns, { subject, question: standardized ?? reply.title, reply }].slice(-16);
      history(next);
      save(next);
    }
  };
  return (
    <section
      className="tutor"
      aria-label="BioGuide study companion"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && (pending || busy)) {
          e.stopPropagation();
          confirm(undefined);
          request.current?.abort();
          stream(undefined);
        }
      }}
    >
      <div className="bg-eyebrow">
        <span>BioGuide / {c.system || d.structure.category}</span>
        <span>{ai ? 'AI enabled' : 'Local curated'}</span>
      </div>
      <h3>{name}</h3>
      {comparison && c.compared && (
        <details className="bg-pair">
          <summary aria-label="Compare functions">
            <span style={{ color: comparisonColors[0] }}>A · {titleOf(c.compared)}</span>
            <span style={{ color: comparisonColors[1] }}>B · {name}</span>
            <ChevronDown size={14} />
          </summary>
          <div>{comparison.text}</div>
          <small>Study colors · {comparison.reference}</small>
        </details>
      )}
      <div className="bg-context">
        {c.specimen} · {c.layers.join(' / ') || 'No visible layers'}
        {c.branch ? ' · Filter: ' + c.branch : ''}
      </div>
      {(c.lab || c.lesson || c.review) && (
        <div className="bg-context">
          {c.review ? 'Assessment review' : title} · {c.lab?.phase ?? c.step}
        </div>
      )}
      <div className="bg-depth" role="group" aria-label="Explanation depth">
        {levels.map((l) => (
          <button key={l} aria-pressed={l === level} disabled={busy} onClick={() => depth(l)}>
            {l}
          </button>
        ))}
      </div>
      {hasAI(c.key) && !context && (
        <label className="bg-toggle">
          <input type="checkbox" checked={ai} onChange={(e) => enableAI(e.target.checked)} disabled={busy} />{' '}
          Gemini · arrange supported study prompts
        </label>
      )}
      <div className="bg-questions">
        {[...(c.lab ? ['Explain this phase'] : c.lesson ? ['Lesson objective'] : []), ...prompts].map((p) => (
          <button key={p} disabled={busy} onClick={() => void ask(p)}>
            {p}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(q);
        }}
      >
        <input
          aria-label="Question for BioGuide"
          type="text"
          maxLength={600}
          placeholder="Ask, or try “locate aorta”"
          value={q}
          onChange={(e) => type(e.target.value)}
          disabled={busy}
        />
        {busy ? (
          <button
            type="button"
            aria-label="Cancel request"
            onClick={() => {
              request.current?.abort();
              stream(undefined);
            }}
          >
            <Square size={15} />
          </button>
        ) : (
          <button aria-label="Send question to BioGuide" disabled={!q.trim()}>
            <Send size={16} />
          </button>
        )}
      </form>
      {busy ? (
        <div role="status" className="bg-answer">
          Gemini · {partial || 'Arranging references…'}
        </div>
      ) : (
        answer && (
          <div ref={output} tabIndex={-1} className="bg-answer" role="status">
            <strong>{answer.title}</strong>
            <div>{answer.text}</div>
            {answer.answer && (
              <details>
                <summary>Reveal answer</summary>
                {answer.answer}
              </details>
            )}
            <small>
              {answer.source ?? 'Local curated'} · {answer.reference}
            </small>
            {answer.proposal && (
              <button onClick={() => propose(answer.proposal!.kind, answer.proposal!.target)}>
                {describe(answer.proposal)} <ArrowRight size={12} />
              </button>
            )}
            {answer.links?.map(
              (k) =>
                supported(k, c) && (
                  <button key={k} onClick={() => propose('locate', k)}>
                    {titleOf(k)} ↗
                  </button>
                ),
            )}
            {!answer.blocked && <button onClick={() => void ask(followUp[0])}>{followUp[1]} →</button>}
          </div>
        )
      )}
      <details className="bg-tools">
        <summary>
          Explore in 3D <ChevronDown size={14} />
        </summary>
        <div className="bg-row">
          {(['highlight', 'focus', 'isolate'] as const).map((k) => (
            <button key={k} onClick={() => propose(k, c.key)}>
              {verbs[k]}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Find structure in specimen"
          placeholder="Find a structure…"
          value={search}
          onChange={(e) => {
            find(e.target.value);
            compare('');
          }}
        />
        <div className="bg-row">
          {candidates.map((k) => (
            <button key={k} aria-pressed={peer === k} onClick={() => compare(k)}>
              {titleOf(k)}
            </button>
          ))}
        </div>
        {!candidates.length && <small>No matches in this specimen. Try a different anatomical name.</small>}
        {peer && <button onClick={() => propose('locate', peer)}>Locate {titleOf(peer)}</button>}
        {picked && picked !== c.key && (
          <button onClick={() => void ask('compare')}>Compare with {titleOf(picked)}</button>
        )}
      </details>
      <details>
        <summary>
          Continue studying <ChevronDown size={14} />
        </summary>
        {sim && !c.lab && <button onClick={() => propose('lab', sim)}>Open simulation · {sim}</button>}
        {options
          .filter((l) => l.id !== c.lesson)
          .map((l) => (
            <button key={l.id} onClick={() => propose('lesson', l.id)}>
              {l.level} · {l.title}
            </button>
          ))}
        {canPractice(c.system) && (
          <button onClick={() => propose('practice', c.system)}>Start practice · {c.system}</button>
        )}
        {source && (
          <a target="_blank" rel="noreferrer" href={reading + source}>
            OpenStax · {source.split('-').slice(0, 2).join('.')} ↗
          </a>
        )}
        <small>{d.reference}</small>
      </details>
      {pending && (
        <div
          className="bg-confirm"
          ref={confirmation}
          tabIndex={-1}
          role="group"
          aria-label="Confirm view change"
        >
          <strong>{describe(pending)}?</strong>
          <div>Changes your current view. You can restore it afterwards.</div>
          <button
            onClick={() => {
              if (!execute(pending, c))
                setAnswer({
                  title: 'View changed',
                  text: 'Select the structure again.',
                  reference: 'Local validation',
                });
              confirm(undefined);
            }}
          >
            Confirm change
          </button>
          <button onClick={() => confirm(undefined)}>Cancel</button>
        </div>
      )}
      <details>
        <summary>
          Session history · {turns.length} <ChevronDown size={14} />
        </summary>
        {!!turns.length && (
          <button
            onClick={() => {
              history([]);
              save([]);
              setAnswer(undefined);
            }}
          >
            <Trash2 size={12} /> Clear history
          </button>
        )}
        {turns
          .slice()
          .reverse()
          .map(({ subject, question, reply }, i) => (
            <details key={i}>
              <summary>
                {subject} / {question}
              </summary>
              <div className="bg-answer">
                {reply.text}
                <small>
                  {reply.source ?? 'Local curated'} · {reply.reference}
                </small>
              </div>
            </details>
          ))}
      </details>
      <small>
        Educational only · not medical advice. Keep personal details out. Summaries stay in this tab.
      </small>
    </section>
  );
}
