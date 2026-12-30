import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { useLearningStore } from '../../store/useLearningStore';
import { useAtlasStore } from '../../store/useAtlasStore';
import { useGuideReturn } from '../../store/guideReturn';
import { concepts, confidence, day, decode, encode, systems, type Confidence } from '../../store/profile';
import { clue, explanation, grade, label, type System } from '../../data/practical';
import { zIndex } from '../../data/bodyAnatomy';
import { ANATOMY_BY_KEY } from '../../data/anatomyData';
import { FLASHCARDS, GUIDED_LESSONS } from '../../data/learningData';
import { GuideHistory } from './Pathways';
import { analyze, adaptive, type Analysis } from './intelligence';
import './progress.css';

const open = useAtlasStore.getState().setRoute;
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
const name = (k: string) => (zIndex[k] ?? ANATOMY_BY_KEY[k])?.label ?? k;
function inspect(k: string) {
  const atlas = useAtlasStore.getState();
  if (k.startsWith('b_') && atlas.sex !== 'male') atlas.setSex('male');
  const layer = (zIndex[k] ?? ANATOMY_BY_KEY[k]).system;
  atlas.enterAtlas({ selectedKey: k, bioGuide: true, layers: { [layer]: true } });
}
const percent = (n: number, total: number) => (total ? Math.round((100 * n) / total) + '%' : '—');
const short = (v: string) =>
  new Date(v.length === 10 ? v + 'T12:00:00' : v).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
const duration = (ms: number) =>
  ms < 60000
    ? Math.floor(ms / 1000) + 's'
    : Math.floor(ms / 60000) + 'm ' + Math.floor((ms / 1000) % 60) + 's';
function Meter({ value, total, caption }: { value: number; total: number; caption: string }) {
  return <progress value={Math.min(value, total)} max={total} aria-label={caption} />;
}

function Plan() {
  const { minutes, priority, goal } = useLearningStore.getState();
  return (
    <details className="plan">
      <summary>
        <SlidersHorizontal size={14} /> Edit daily plan
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          useLearningStore.setState({
            minutes: Number(data.get('minutes')),
            goal: Number(data.get('goal')),
            priority: data.get('priority') as System | 'all',
          });
          e.currentTarget.closest('details')!.open = false;
        }}
      >
        <label>
          Study minutes
          <input name="minutes" required type="number" min="1" max="180" defaultValue={minutes} />
        </label>
        <label>
          Graded answers
          <input name="goal" required type="number" min="1" max="36" defaultValue={goal} />
        </label>
        <label>
          Priority
          <select name="priority" defaultValue={priority}>
            <option value="all">All systems</option>
            {systems.map((s) => (
              <option key={s} value={s}>
                {title(s)}
              </option>
            ))}
          </select>
        </label>
        <button>Save plan</button>
      </form>
    </details>
  );
}
function DataControls() {
  const [message, say] = useState('');
  const notice = useLearningStore((s) => s.notice);
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([encode(useLearningStore.getState())], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bioverse-progress-' + day(Date.now()) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  return (
    <section>
      <h2>Data & privacy</h2>
      <p>
        On this device only. Backups include practical responses and bookmarks, not BioGuide conversations.
        Import replaces this profile. No automatic uploads.
      </p>
      <div className="line">
        <button onClick={download}>Export progress ↓</button>
        <label>
          Import progress{' '}
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                if (file.size > 5000000) throw Error();
                const raw = await file.text();
                decode(raw);
                if (!window.confirm('Replace all learning records and Atlas bookmarks with this backup?'))
                  return;
                useLearningStore.getState().importProgress(raw);
                useGuideReturn.setState({ restore: undefined, resume: undefined });
                say('Profile imported.');
              } catch {
                say(
                  'Import failed. Check the backup format, size (5 MB limit) and available storage. Current records were not replaced.',
                );
              }
            }}
          />
        </label>
        <button
          onClick={() => {
            if (
              window.confirm('Clear all local learning progress, plan, recovery copy and Atlas bookmarks?')
            ) {
              useLearningStore.getState().resetProgress();
              useGuideReturn.setState({ restore: undefined, resume: undefined });
              say('Learning profile reset.');
            }
          }}
        >
          Clear Local Progress
        </button>
      </div>
      <p role="status">{notice || message}</p>
    </section>
  );
}
type Row = Analysis['rows'][number];
function Card({ target, close, next }: { target: Row; close: () => void; next?: Row }) {
  const [answer, type] = useState(''),
    [rating, rate] = useState<Confidence>('Steady');
  const [done, show] = useState<boolean>();
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    input.current?.focus();
    return () => el.close();
  }, []);
  const k = target.key;
  return (
    <dialog ref={dialog} className="recall" aria-label="Anatomy flashcard" onCancel={close}>
      <div className="line">
        <small>Recall / {title(target.system)}</small>
        <button onClick={close}>Close card ×</button>
      </div>
      <h3>{clue(k)}. Which structure?</h3>
      {done === undefined ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!answer.trim()) return;
            const correct = grade({ target: k, options: [], format: 'name' }, answer.trim()).correct;
            useLearningStore
              .getState()
              .recordReview({ target: k, correct, date: new Date().toISOString(), confidence: rating });
            show(correct);
          }}
        >
          <label>
            Structure name
            <input
              ref={input}
              maxLength={100}
              required
              autoComplete="off"
              value={answer}
              onChange={(e) => type(e.target.value)}
            />
          </label>
          <label>
            Recall confidence
            <select value={rating} onChange={(e) => rate(e.target.value as Confidence)}>
              {confidence.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <button className="solid" disabled={!answer.trim()}>
            Check recall
          </button>
        </form>
      ) : (
        <>
          <p role="status">
            <strong>
              {done ? 'Correct' : 'Not quite'} · {label(k)}
            </strong>
            <br />
            {explanation(k)}
            <br />
            Next review: {target.interval ? target.due : 'today'}
          </p>
          {next && <button onClick={() => close()}>Back to revision queue →</button>}
          <button onClick={() => inspect(k)}>Inspect with BioGuide ↗</button>
        </>
      )}
    </dialog>
  );
}
// Keep old drill-down records out of the DOM until requested.
function Archive({ title, children }: { title: string; children: () => React.ReactNode }) {
  const [expanded, toggle] = useState(false);
  return (
    <details onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>{title}</summary>
      {expanded && children()}
    </details>
  );
}
function Journal({ plan }: { plan: Analysis }) {
  const p = useLearningStore.getState();
  const { attempts, exam, revisions, daily } = plan;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    return day(d.getTime());
  });
  const correct = revisions.filter((r) => r.correct).length;
  return (
    <section>
      <h2>Study record</h2>
      <h3>Last seven days · active study</h3>
      <div className="week" role="list" aria-label="Daily study time and graded answers">
        {week.map((d) => (
          <div
            key={d}
            role="listitem"
            aria-label={
              d +
              ' · ' +
              duration(p.activity[d] ?? 0) +
              ' active · ' +
              (daily.get(d) ?? 0) +
              ' graded answers'
            }
          >
            <small>{short(d)}</small>
            <Meter
              value={p.activity[d] ?? 0}
              total={p.minutes * 60000}
              caption={d + ' active time against daily goal'}
            />
            <b>{duration(p.activity[d] ?? 0)}</b>
            <span>{daily.get(d) ?? 0} Q</span>
          </div>
        ))}
      </div>
      <p>
        Q = graded answers. Active time estimates the gaps between interactions up to 30 seconds in a focused,
        visible study view. Longer pauses and autoplay alone do not count.
      </p>
      <h3>Practical accuracy · {exam.status}</h3>
      {!!attempts.length && <button onClick={() => open('exam')}>Open practical & recent history ↗</button>}
      {!attempts.length ? (
        <p>Your first completed practical starts the trend.</p>
      ) : (
        <>
          <p>
            {attempts.length === 1
              ? 'First round recorded. Future rounds will appear to the right.'
              : `Last ${Math.min(attempts.length, 10)} rounds, oldest first. Each bar is one round, including practice.`}
          </p>
          <div className="trend" role="list" aria-label="Recent practical accuracy by date">
            {attempts
              .slice(0, 10)
              .reverse()
              .map((a, i) => (
                <div
                  key={i}
                  role="listitem"
                  aria-label={a.date + ' ' + a.score + ' correct of ' + a.items.length}
                >
                  <span>{percent(a.score, a.items.length)}</span>
                  <div>
                    <i style={{ height: percent(a.score, a.items.length) }} />
                  </div>
                  <small>{short(a.date)}</small>
                </div>
              ))}
          </div>
          <Archive title={'Assessment history · ' + attempts.length}>
            {() =>
              attempts.map((a, i) => (
                <details key={i}>
                  <summary>
                    {new Date(a.date).toLocaleString()} · {a.settings.strategy ?? a.settings.mode} ·{' '}
                    {a.settings.level} · {a.score}/{a.items.length}
                  </summary>
                  {a.items.map((item) => (
                    <button key={item.target} onClick={() => inspect(item.target)}>
                      {label(item.target)} · {item.correct ? 'Correct' : 'Missed'} ↗
                    </button>
                  ))}
                </details>
              ))
            }
          </Archive>
        </>
      )}
      <h3>Revision · {revisions.length ? percent(correct, revisions.length) : 'No attempts yet'}</h3>
      {!!revisions.length && (
        <>
          <Meter value={correct} total={revisions.length} caption="Correct revision answers" />
          <Archive title={correct + ' correct of ' + revisions.length + ' · Review history'}>
            {() =>
              revisions.map((r, i) => (
                <div className="line" key={i}>
                  {short(r.date)} · {label(r.target)}
                  <span>
                    {r.correct ? 'Correct' : 'Missed'}
                    {r.confidence ? ' / ' + r.confidence : ''}
                  </span>
                </div>
              ))
            }
          </Archive>
        </>
      )}
      <h3>Companion materials</h3>
      <div className="line">
        <span>Readings complete</span>
        <b>
          {p.completedLessons.length} / {GUIDED_LESSONS.length}
        </b>
      </div>
      <div className="line">
        <span>Cards marked mastered · self-rated</span>
        <b>
          {p.masteredCards.length} / {FLASHCARDS.length}
        </b>
      </div>
      {(p.quizAttempts[0]?.wrongKeys ?? p.missedQuestions).map((k) => (
        <button key={k} onClick={() => inspect(k)}>
          Quiz revision · {name(k)} ↗
        </button>
      ))}
      {FLASHCARDS.filter((c) => p.reviewCards.includes(c.id)).map((c) => (
        <button key={c.id} onClick={() => inspect(c.targetKey)}>
          Review {c.term} ↗
        </button>
      ))}
      <Archive title={'Quiz history · ' + p.quizAttempts.length}>
        {() =>
          p.quizAttempts.map((q) => (
            <div key={q.id}>
              {short(q.date)} · {q.score}/{q.total}{' '}
              {q.wrongKeys.map((k) => (
                <button key={k} onClick={() => inspect(k)}>
                  {name(k)} ↗
                </button>
              ))}
            </div>
          ))
        }
      </Archive>
      <Archive title={'Atlas bookmarks · ' + p.bookmarks.length}>
        {() =>
          p.bookmarks.map((k) => (
            <button key={k} onClick={() => inspect(k)}>
              {name(k)} ↗
            </button>
          ))
        }
      </Archive>
      <GuideHistory />
    </section>
  );
}
export default function Progress() {
  const p = useLearningStore();
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const plan = useMemo(() => analyze(p, Math.max(now, Date.now())), [p, now]);
  const { today, rows, due, areas, objectives, focus, next, lab, labs } = plan;
  const [key, pick] = useState('');

  const card = rows.find((r) => r.key === key);
  const active = p.activity[today] ?? 0,
    answered = plan.daily.get(today) ?? 0;
  const complete = active >= p.minutes * 60000 && answered >= p.goal;
  const missed = rows.filter((r) => r.last?.correct === false);
  const strong = rows.filter((r) => r.status === 'Mastered' || r.status === 'Proficient');
  const upcoming = rows.filter((r) => r.due && !r.ready).sort((a, b) => a.due.localeCompare(b.due));
  const left = Math.max(0, p.goal - answered);
  const recommended = adaptive(plan, 'adaptive');
  const queue = due.length ? due : rows.filter((r) => !r.count).slice(0, 3);
  const prompt = focus ?? queue[0] ?? upcoming[0];
  const review = (r: Row) => (
    <div className="rev" key={r.key}>
      <div>
        <strong>{label(r.key)}</strong>
        <small>
          {r.last?.correct === false
            ? 'Last recall missed'
            : r.ready
              ? 'Due for recall'
              : r.count
                ? r.due
                : title(r.system)}
        </small>
      </div>
      <button aria-label={'Recall ' + label(r.key)} onClick={() => pick(r.key)}>
        Recall
      </button>
      <button
        aria-label={'Identify ' + label(r.key) + ' in 3D'}
        onClick={() => open('exam', 'review-' + r.key)}
      >
        3D ↗
      </button>
    </div>
  );
  return (
    <article className="study" aria-label="Personal study workspace">
      {p.notice && <p role="alert">{p.notice}</p>}
      <section className="slate">
        <div>
          <small>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} /{' '}
            {p.priority === 'all' ? 'All systems' : p.priority}
          </small>
          <h2>{complete ? 'Daily plan complete' : focus ? 'Return to recall' : 'Today’s study'}</h2>
          <p>
            {focus
              ? label(focus.key) +
                (focus.last?.correct ? ' is due for review.' : ' was missed on your last check.')
              : next
                ? p.guides[next.id]
                  ? 'Continue your unfinished lesson.'
                  : next.objective
                : 'All guided lessons completed. Keep practising across systems.'}
          </p>
          {focus ? (
            <button onClick={() => pick(focus.key)}>
              Review {label(focus.key)} <ArrowUpRight size={16} />
            </button>
          ) : next ? (
            <button onClick={() => open('learn', next.id)}>
              {p.guides[next.id] ? 'Resume' : 'Study'} · {next.title} ↗
            </button>
          ) : (
            <button onClick={() => open('exam', 'adaptive')}>Mixed recall ↗</button>
          )}
        </div>
        <div>
          <div className="line">
            Active study{' '}
            <b>
              {duration(active)} / {p.minutes} min
            </b>
          </div>
          <Meter value={active} total={p.minutes * 60000} caption="Daily study time" />
          <div className="line">
            Graded answers{' '}
            <b>
              {answered} of {p.goal}
            </b>
          </div>
          <Meter value={answered} total={p.goal} caption="Daily graded answers" />
          <Plan key={p.minutes + ':' + p.goal + p.priority} />
        </div>
      </section>
      <div className="columns">
        <div>
          <section>
            <small>01 / Anatomy · 36 assessed targets</small>
            <h2>Mastery by system</h2>
            <p>
              {rows.some((r) => r.count)
                ? 'Expand a system for structure scores and lesson objectives.'
                : 'No anatomical assessments yet. Complete a check, card or practical to begin. Viewing anatomy does not earn mastery.'}
            </p>
            {areas.map((a) => (
              <details key={a.id}>
                <summary className="area">
                  <span>
                    <b>{title(a.id)}</b>
                    <small>
                      {a.tested}/6 tested · {a.done}/3 lessons
                    </small>
                  </span>
                  <Meter value={a.score} total={100} caption={a.id + ' mastery'} />
                  <span>
                    {a.tested ? a.score + '%' : '—'}
                    <small>{a.status} +</small>
                  </span>
                </summary>
                {rows
                  .filter((r) => r.system === a.id)
                  .map((r) => (
                    <div key={r.key} className="line">
                      <button onClick={() => inspect(r.key)}>{label(r.key)} ↗</button>
                      <span>
                        {r.count ? r.score + '% · ' : ''}
                        {r.status}
                      </span>
                      <button onClick={() => pick(r.key)}>Recall</button>
                    </div>
                  ))}
                {objectives
                  .filter((o) => o.system === a.id)
                  .map((o) => (
                    <div key={o.id}>
                      <button onClick={() => open('learn', o.id)}>
                        {o.done ? '✓ ' : ''}
                        {o.title} ↗
                      </button>
                      <p>
                        {o.objective} · {o.status}
                        {o.count ? ' · ' + o.score + '%' : ''}
                      </p>
                    </div>
                  ))}
              </details>
            ))}
            <details>
              <summary>How scores work</summary>
              <p>
                Recent graded answers weigh more. Their weight halves every 30 days; the score also halves
                after 60 days without recall. Proficient requires 75% and two successful days; mastered
                requires 90% and three. A miss, score under 60% or 30 days away prompts revision. System
                scores average six targets, counting untested as zero. These are study signals, not
                credentials.
              </p>
            </details>
            <h3>Strengths</h3>
            <p>
              {strong.map((r) => label(r.key)).join(' · ') ||
                'Repeat successful recall on separate days to establish strengths.'}
            </p>
            <h3>Needs revision</h3>
            <p>
              {rows
                .filter((r) => r.status === 'Needs revision')
                .map((r) => label(r.key))
                .join(' · ') || 'No outstanding weak targets.'}
            </p>
          </section>
          <section>
            <small>03 / Simulation lab</small>
            <h2>Physiology checks</h2>
            <p>Each bench has a graded concept question. Playback alone is not evidence.</p>
            {labs.map((l) => (
              <details key={l.id}>
                <summary className="line">
                  <b>{title(l.id)}</b>
                  <span>
                    {l.count ? l.score + '% · ' : ''}
                    {l.status} +
                  </span>
                </summary>
                <p>
                  {concepts[l.id][0]}{' '}
                  {l.due && (l.due <= today ? 'Due for review.' : 'Next review: ' + l.due)}
                </p>
                <button onClick={() => open('lab', l.id)}>Explore & check ↗</button>
                {p.checks
                  .filter((c) => c.id === l.id)
                  .map((c, i) => (
                    <div key={i}>
                      {short(c.date)} · {c.correct ? 'Correct' : 'Missed'}
                    </div>
                  ))}
              </details>
            ))}
          </section>
        </div>
        <div>
          <section>
            <small>02 / Spaced recall</small>
            <h2>Due today · {due.length}</h2>
            {card && (
              <Card
                key={card.key}
                target={card}
                next={due.find((r) => r.key !== key)}
                close={() => pick('')}
              />
            )}
            <>
              <p>
                {due.length
                  ? 'Overdue included. Misses come first. Choose a typed flashcard or identify the structure on a 3D plate.'
                  : queue.length
                    ? 'Nothing due. Try a new target with a typed card or a 3D identification.'
                    : 'Nothing due. Your next dates are below.'}
              </p>
              {queue.map(review)}
            </>
            {!!upcoming.length && (
              <details>
                <summary>Upcoming reviews · {upcoming.length}</summary>
                {upcoming.map(review)}
              </details>
            )}
            <h3>Suggested session</h3>
            <p>
              {left} {left === 1 ? 'answer' : 'answers'} left ·{' '}
              {Math.max(0, p.minutes - Math.floor(active / 60000))} min remaining.{' '}
              {due.length
                ? 'Review due items first, then continue your pathway.'
                : 'Study a lesson and check recall in a practical.'}
            </p>
            {prompt && (
              <button onClick={() => inspect(prompt.key)}>Atlas + BioGuide · {label(prompt.key)} ↗</button>
            )}
            {next && (
              <>
                <button onClick={() => open('learn', next.id)}>
                  {p.guides[next.id] ? 'Resume' : 'Next lesson'} · {next.title} ↗
                </button>
                <p>
                  {p.guides[next.id]
                    ? 'Resume your most recent unfinished lesson.'
                    : focus && next.targets.includes(focus.key)
                      ? 'Includes ' + label(focus.key) + ', a review target.'
                      : 'An unfinished objective in ' + next.system + '.'}
                </p>
              </>
            )}
            {lab && (
              <button onClick={() => open('lab', lab.id)}>
                {lab.status === 'Needs revision'
                  ? 'Revisit missed concept'
                  : lab.due && lab.due <= today
                    ? 'Review concept'
                    : 'Explore physiology'}{' '}
                · {lab.id} ↗
              </button>
            )}
            <button onClick={() => open('exam', 'adaptive')}>
              Adaptive round · {recommended.settings.level} ↗
            </button>
            {!!missed.length && (
              <button onClick={() => open('exam', 'missed')}>
                Retry incorrect · {Math.min(missed.length, 6)} ↗
              </button>
            )}
            <p>
              Practice prioritizes misses, then due targets and coverage across systems. Stronger recall
              introduces harder formats.
            </p>
          </section>
          <Journal plan={plan} />
        </div>
      </div>
      <DataControls />
    </article>
  );
}
