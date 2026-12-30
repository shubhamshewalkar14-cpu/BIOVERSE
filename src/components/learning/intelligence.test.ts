import { afterEach, it, expect, vi } from 'vitest';
import { mastery, schedule, adaptive, analyze } from './intelligence';
import {
  empty,
  day,
  targets,
  decode,
  encode,
  recover,
  storageKey,
  concepts,
  type Review,
} from '../../store/profile';
import { useLearningStore } from '../../store/useLearningStore';
import { activeGap } from '../../store/studyTime';
import { useAtlasStore } from '../../store/useAtlasStore';
import { makeDeck, systemOf, grade, type Attempt } from '../../data/practical';
import { lessons } from '../../data/pathways';
import cardiac from '../lab/heart';
import breath from '../lab/breath';
import neural from '../lab/neuron';
import muscle from '../lab/muscle';
import renal from '../lab/renal';
import gastric from '../lab/transit';
const at = (d = 0) => new Date(2026, 5, 1 + d, 12).getTime();
const stamp = (d = 0) => new Date(at(d)).toISOString();
const result = (d = 0, correct = true) => ({ at: at(d), correct });
const review = (target: string, d = 0, correct = true): Review => ({
  target,
  date: stamp(d),
  correct,
  confidence: 'Steady',
});
const store = useLearningStore.getState();
afterEach(() => {
  vi.useRealTimers();
  store.resetProgress();
});
it('starts empty and never upgrades bookmarks, reading or self-rated cards to mastery', () => {
  const a = analyze(
    { ...empty, bookmarks: ['heart'], completedLessons: ['lesson-cardio-01'], masteredCards: ['fc-heart'] },
    at(),
  );
  expect(a.due).toEqual([]);
  expect(a.daily.size).toBe(0);
  expect(a.rows).toHaveLength(36);
  expect(
    [...a.areas, ...a.rows, ...a.labs, ...a.objectives, a.exam].every((r) => r.status === 'Not started'),
  ).toBe(true);
});
it('requires separate successful days, decays over time and responds immediately to a miss', () => {
  const three = [result(), result(1), result(2)];
  expect(mastery([result(), result(), result()], at()).status).toBe('Learning');
  expect(mastery(three.slice(0, 2), at(1)).status).toBe('Proficient');
  expect(mastery(three, at(2)).status).toBe('Mastered');
  expect(mastery(three, at(62))).toMatchObject({ score: 50, status: 'Needs revision' });
  expect(mastery([...three, result(3, false)], at(3)).status).toBe('Needs revision');
  expect(mastery([result(0, false), result(30)], at(30)).score).toBe(67);
});
it('schedules by local calendar day and confidence without compounding same-day successes', () => {
  expect(schedule([]).due).toBe('');
  expect(schedule([result(), result()])).toEqual({ interval: 1, due: day(at(1)) });
  expect(schedule([result(), { ...result(1), confidence: 'Certain' }])).toEqual({
    interval: 3,
    due: day(at(4)),
  });
  expect(schedule([result(), result(1), { ...result(3), confidence: 'Unsure' }]).interval).toBe(1);
  expect(schedule([result(), result(1), result(3, false)])).toEqual({ interval: 0, due: day(at(3)) });
  expect(schedule(Array.from({ length: 10 }, (_, i) => result(i))).interval).toBe(60);
});
it('prioritizes misses before overdue correct, resumes a lesson and suggests a missed concept', () => {
  const a = analyze(
    {
      ...empty,
      reviews: [review('b_liver'), review('b_right_atrium', 2, false)],
      checks: [{ date: stamp(), id: 'renal', correct: false }],
      guides: { 'muscular-beginner': { updated: stamp(), answers: [], step: 0 } },
    },
    at(2),
  );
  expect(a.due.map((r) => r.key)).toEqual(['b_right_atrium', 'b_liver']);
  expect(a.next?.id).toBe('muscular-beginner');
  expect(a.lab?.id).toBe('renal');
  expect(adaptive(a, 'missed').questions.map((q) => q.target)).toEqual(['b_right_atrium']);
  expect(adaptive(a, 'adaptive').questions[0].target).toBe('b_right_atrium');
});
it('balances systems, respects scope, escalates difficulty and targets a single 3D review', () => {
  const a = analyze({ ...empty, priority: 'nervous' }, at());
  expect(a.next?.system).toBe('nervous');
  expect(new Set(adaptive(a, 'adaptive').questions.map((q) => systemOf(q.target))).size).toBe(6);
  expect(
    adaptive(a, 'adaptive', 'skeletal', 3).questions.every((q) => systemOf(q.target) === 'skeletal'),
  ).toBe(true);
  expect(adaptive(a, 'review', 'all', 6, 'b_liver').questions).toEqual([
    { target: 'b_liver', format: 'locate', options: [] },
  ]);
  for (const n of [2, 3]) {
    const reviews = targets.flatMap((k) => Array.from({ length: n }, (_, i) => review(k, i)));
    expect(adaptive(analyze({ ...empty, reviews }, at(n)), 'adaptive').settings.level).toBe(
      n === 2 ? 'Intermediate' : 'Advanced',
    );
  }
});
it('retains timestamps when reopening a checkpoint without double counting it on completion', () => {
  vi.useFakeTimers();
  vi.setSystemTime(at());
  const { id, targets } = lessons[0];
  store.saveGuide(id, 3, [targets[0]]);
  vi.setSystemTime(at(3));
  store.saveGuide(id, 5, targets);
  expect(analyze(useLearningStore.getState(), at(3)).daily.get(day(at()))).toBe(1);
  store.finishGuide(id, []);
  const a = analyze(decode(encode(useLearningStore.getState())), at(3));
  expect(a.daily.get(day(at(3)))).toBe(2);
  expect(a.objectives[0].count).toBe(3);
  expect(a.rows.find((r) => r.key === targets[0])?.count).toBe(1);
});
it('matches every simulation check against a unique real phase', () => {
  for (const [id, exp] of Object.entries({
    cardiovascular: cardiac,
    respiratory: breath,
    digestive: gastric,
    nervous: neural,
    muscular: muscle,
    renal,
  })) {
    expect(exp.phases.filter((p) => p[1] === concepts[id][1])).toHaveLength(1);
  }
});
it('migrates the unversioned store with separate bookmarks and round-trips version 2', () => {
  const old = {
    savedGuides: [lessons[0].id],
    completedLessons: ['lesson-cardio-01'],
    quizAttempts: [{ id: '123', score: 9, total: 10, date: '2026-02-01', wrongKeys: ['heart'] }],
  };
  const p = decode(JSON.stringify(old), ['heart']);
  expect(p).toMatchObject({ ...old, version: 2, bookmarks: ['heart'], minutes: 15 });
  expect(decode(encode(p))).toEqual(p);
  useAtlasStore.getState().toggleBookmark('b_liver');
  expect(decode(encode(useLearningStore.getState())).bookmarks).toEqual(['b_liver']);
});
it('preserves older graded attempts and validation rejects inflated scores', () => {
  const { settings } = adaptive(analyze(empty, at()), 'adaptive');
  const items = makeDeck(settings).map((q) => grade(q, null));
  const a: Attempt = { settings, date: stamp(), score: 0, items };
  for (let i = 0; i < 21; i++) store.recordExam({ ...a, date: stamp(i) });
  const data = decode(encode(useLearningStore.getState()));
  expect(data.exams).toHaveLength(20);
  expect(data.archive).toEqual([a]);
  expect(analyze(data, at(21)).exam.count).toBe(126);
  expect(() => decode(encode({ ...data, exams: [{ ...a, score: 5 }] }))).toThrow();
});
it('rejects unsafe, malformed or incompatible imports without mutating progress', () => {
  const original = useLearningStore.getState();
  for (const v of [
    { version: 99 },
    { resetProgress: 'malicious' },
    { minutes: -1 },
    { activity: { '2026-02-31': 200 } },
    { reviews: [review('constructor')] },
    { checks: [{ id: 'foo' }] },
    { bookmarks: ['__proto__'] },
    { guides: { bad: {} } },
    { exams: [{}] },
  ])
    expect(() => store.importProgress(JSON.stringify({ ...empty, ...v }))).toThrow();
  expect(useLearningStore.getState()).toBe(original);
});
it('preserves corrupt source data and salvages legacy bookmarks', () => {
  const db = new Map([
    [storageKey, 'invalid'],
    ['bioverse_41_bookmarks_v1', '["heart","other"]'],
  ]);
  const { data, notice } = recover({ getItem: (k) => db.get(k) ?? null, setItem: (k, v) => db.set(k, v) });
  expect(notice).toContain('backed up');
  expect(data.bookmarks).toEqual(['heart']);
  expect(db.get(storageKey + '.recovery')).toBe('invalid');
});
it('never counts an initial interaction, hidden reset, idle interval or clock reversal', () => {
  expect(activeGap(null, at())).toBe(0);
  expect(activeGap(at(), at() + 2400)).toBe(2400);
  expect(activeGap(at(), at() + 30001)).toBe(0);
  expect(activeGap(at(), at() - 1)).toBe(0);
});
