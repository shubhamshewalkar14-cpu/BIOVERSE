import { findLesson, lessons } from '../../data/pathways';
import { systemOf, type Settings, type Level, type Question, type System } from '../../data/practical';
import { targets, systems, day, concepts, type Confidence } from '../../store/profile';
import type { PersistedLearningState as Profile } from '../../store/useLearningStore';

export interface Evidence {
  at: number;
  correct: boolean;
  confidence?: Confidence;
}
const DAY = 86400000;
export function mastery(input: Evidence[], now: number) {
  const rows = [...input].sort((a, b) => a.at - b.at || Number(b.correct) - Number(a.correct));
  const last = rows.at(-1);
  const age = last ? Math.max(0, now - last.at) / DAY : 0;
  let sum = 0,
    weight = 0;
  const days = new Set<string>();
  for (const r of rows) {
    const w = Math.pow(0.5, Math.min(300, Math.max(0, now - r.at) / DAY) / 30);
    weight += w;
    if (r.correct) {
      sum += w;
      days.add(day(r.at));
    }
  }
  const score = last ? Math.round(((100 * sum) / weight) * Math.pow(0.5, age / 60)) : 0;
  const status = !last
    ? 'Not started'
    : !last.correct || score < 60 || age >= 30
      ? 'Needs revision'
      : days.size >= 3 && score >= 90
        ? 'Mastered'
        : days.size >= 2 && score >= 75
          ? 'Proficient'
          : 'Learning';
  return { score, status, count: rows.length, last };
}
export function schedule(input: Evidence[]) {
  let interval = 0,
    previous = '';
  let due = '';
  for (const r of [...input].sort((a, b) => a.at - b.at || Number(b.correct) - Number(a.correct))) {
    const date = day(r.at);
    if (!r.correct) interval = 0;
    else if (r.confidence === 'Unsure') interval = 1;
    else if (!interval || date !== previous)
      interval = interval
        ? Math.min(60, Math.round(interval * (r.confidence === 'Certain' ? 3 : 2)))
        : r.confidence === 'Certain'
          ? 2
          : 1;
    const d = new Date(r.at);
    d.setDate(d.getDate() + interval);
    due = day(d.getTime());
    previous = date;
  }
  return { due, interval };
}
export function analyze(p: Profile, now: number) {
  const today = day(now);
  const by = new Map<string, Evidence[]>();
  function add(id: string, date: string, correct: boolean, confidence?: Confidence) {
    const a = by.get(id) ?? [];
    a.push({ at: Date.parse(date), correct, confidence });
    by.set(id, a);
  }
  const attempts = [...p.exams, ...p.archive];
  const revisions: { date: string; correct: boolean; target: string; confidence?: Confidence }[] = [
    ...p.reviews,
  ];
  for (const a of attempts)
    for (const i of a.items) {
      add(i.target, a.date, i.correct, i.confidence);
      if (a.settings.strategy)
        revisions.push({ target: i.target, date: a.date, correct: i.correct, confidence: i.confidence });
    }
  for (const r of p.reviews) add(r.target, r.date, r.correct, r.confidence);
  for (const h of p.guideHistory)
    findLesson(h.id)!.targets.forEach((k, i) => {
      const date = h.times?.[i] ?? h.date;
      add(k, date, !h.missed.includes(k));
      add(h.id, date, !h.missed.includes(k));
    });
  for (const [id, g] of Object.entries(p.guides))
    g.answers.forEach((v, i) => {
      const k = findLesson(id)!.targets[i];
      const date = g.times?.[i] ?? g.updated;
      add(k, date, v === k);
      add(id, date, v === k);
    });
  for (const h of p.checks) add(h.id, h.date, h.correct);
  const rows = targets.map((key) => {
    const records = by.get(key) ?? [];
    const spaced = schedule(records);
    return {
      key,
      system: systemOf(key),
      ...mastery(records, now),
      ...spaced,
      ready: !!spaced.due && spaced.due <= today,
    };
  });
  const priority = (s: string) => Number(p.priority === s);
  rows.sort(
    (a, b) =>
      Number(b.ready) - Number(a.ready) ||
      Number(b.last?.correct === false) - Number(a.last?.correct === false) ||
      priority(b.system) - priority(a.system) ||
      a.score - b.score ||
      a.due.localeCompare(b.due) ||
      a.count - b.count,
  );
  const due = rows.filter((r) => r.ready);
  const completed = new Set(p.guideHistory.map((h) => h.id));
  const objectives = lessons.map((l) => ({
    ...l,
    ...mastery(by.get(l.id) ?? [], now),
    done: completed.has(l.id),
  }));
  const areas = systems.map((id) => {
    const members = rows.filter((r) => r.system === id);
    const tested = members.filter((m) => m.count);
    const score = Math.round(members.reduce((s, m) => s + m.score, 0) / members.length);
    const status = !tested.length
      ? 'Not started'
      : members.some((m) => m.status === 'Needs revision')
        ? 'Needs revision'
        : members.every((m) => m.status === 'Mastered')
          ? 'Mastered'
          : members.every((m) => ['Proficient', 'Mastered'].includes(m.status))
            ? 'Proficient'
            : 'Learning';
    return {
      id,
      score,
      status,
      tested: tested.length,
      done: objectives.filter((l) => l.system === id && l.done).length,
    };
  });
  const focus = due[0];
  const remaining = objectives.filter((l) => !l.done);
  const resume = remaining
    .filter((l) => p.guides[l.id])
    .sort((a, b) => p.guides[b.id].updated.localeCompare(p.guides[a.id].updated))[0];
  const next =
    resume ??
    remaining.find(
      (l) => focus && l.targets.includes(focus.key) && (p.priority === 'all' || p.priority === l.system),
    ) ??
    remaining.find((l) => l.system === (p.priority === 'all' ? focus?.system : p.priority)) ??
    remaining.find((l) => p.savedGuides.includes(l.id)) ??
    remaining[0];
  const labs = Object.keys(concepts).map((id) => ({
    id,
    ...mastery(by.get(id) ?? [], now),
    ...schedule(by.get(id) ?? []),
  }));
  const lab =
    labs.find((l) => l.status === 'Needs revision') ??
    labs.find((l) => l.due && l.due <= today) ??
    labs.find((l) => l.id === (focus?.system ?? next?.system)) ??
    labs.find((l) => l.id === p.priority);
  const studyEvidence = rows
    .flatMap((r) => by.get(r.key) ?? [])
    .concat(labs.flatMap((l) => by.get(l.id) ?? []));
  const daily = new Map<string, number>();
  for (const r of studyEvidence) daily.set(day(r.at), (daily.get(day(r.at)) ?? 0) + 1);
  for (const q of p.quizAttempts) {
    const d = q.date.length === 10 ? q.date : day(Date.parse(q.date));
    daily.set(d, (daily.get(d) ?? 0) + q.total);
  }
  const exams = attempts.flatMap((a) => a.items.map((i) => ({ at: Date.parse(a.date), correct: i.correct })));
  return {
    today,
    rows,
    due,
    areas,
    next,
    focus,
    objectives,
    lab,
    labs,
    daily,
    attempts,
    exam: mastery(exams, now),
    revisions: revisions.sort((a, b) => b.date.localeCompare(a.date)),
  };
}
export type Analysis = ReturnType<typeof analyze>;
export function adaptive(
  plan: Analysis,
  mode: 'adaptive' | 'missed' | 'review',
  system: System | 'all' = 'all',
  count = 6,
  key?: string,
) {
  const pool = plan.rows.filter(
    (r) =>
      (system === 'all' || system === r.system) &&
      (mode === 'review' ? r.key === key : mode === 'missed' ? r.last?.correct === false : true),
  );
  const selected: typeof pool = [];
  // Take outstanding errors, then due cards, then coverage. Round-robin inside each band.
  for (const band of [
    pool.filter((r) => r.last?.correct === false),
    pool.filter((r) => r.ready && r.last?.correct),
    pool.filter((r) => !r.ready),
  ]) {
    const groups = Array.from(new Set(band.map((r) => r.system))).map((s) =>
      band.filter((r) => r.system === s),
    );
    for (let i = 0; i < 6; i++)
      for (const g of groups) if (g[i] && selected.length < count) selected.push(g[i]);
  }
  const level: Level =
    selected.length && selected.every((r) => r.status === 'Mastered')
      ? 'Advanced'
      : selected.length && selected.every((r) => r.status === 'Proficient' || r.status === 'Mastered')
        ? 'Intermediate'
        : 'Beginner';
  const questions: Question[] = selected.map((r, i) => ({
    target: r.key,
    options: [],
    format:
      mode === 'review'
        ? 'locate'
        : mode === 'missed'
          ? (plan.attempts.flatMap((a) => a.items).find((item) => item.target === r.key && !item.correct)
              ?.format ?? 'locate')
          : r.status === 'Mastered'
            ? 'name'
            : r.status === 'Proficient'
              ? 'locate'
              : i % 2
                ? 'locate'
                : 'choice',
  }));
  const settings: Settings = {
    mode: 'Practice',
    system: mode === 'review' && selected.length ? selected[0].system : system,
    format: mode === 'review' ? 'locate' : 'mixed',
    count: questions.length,
    level,
    strategy: mode,
  };
  return { questions, settings };
}
