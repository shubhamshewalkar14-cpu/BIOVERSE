import { ANATOMY_BY_KEY } from '../data/anatomyData';
import { zIndex } from '../data/bodyAnatomy';
import { FLASHCARDS, GUIDED_LESSONS, QUIZ_BANK } from '../data/learningData';
import { findLesson, lessons } from '../data/pathways';
import {
  candidates,
  formats,
  grade,
  plates,
  seconds,
  systemOf,
  type System,
  type Attempt,
} from '../data/practical';
import type { PersistedLearningState as Profile } from './useLearningStore';

export const systems = Object.keys(plates) as System[];
export const targets = systems.flatMap(candidates);
export const concepts: Record<string, [string, string]> = {
  cardiovascular: ['Which phase sends blood from the ventricles into the great arteries?', 'Ejection'],
  respiratory: [
    'Which phase describes passive expiration after the inspiratory muscles relax?',
    'Elastic recoil',
  ],
  digestive: ['Which process moves the bolus toward the stomach?', 'Esophageal peristalsis'],
  muscular: [
    'Which phase involves repeated binding and pulling between actin and myosin?',
    'Cross-bridge cycling',
  ],
  nervous: ['Which event passes the signal to the next cell using neurotransmitter?', 'Synaptic release'],
  renal: ['Where does plasma water first enter the nephron from the blood?', 'Glomerular filtration'],
};
export const confidence = ['Unsure', 'Steady', 'Certain'] as const;
export type Confidence = (typeof confidence)[number];
export interface Review {
  target: string;
  correct: boolean;
  date: string;
  confidence: Confidence;
}
export function day(time: number) {
  const d = new Date(time);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export const storageKey = 'bioverse_41_learning_v1';
export const empty: Profile = {
  version: 2,
  guides: {},
  savedGuides: [],
  guideHistory: [],
  exams: [],
  archive: [],
  completedLessons: [],
  masteredCards: [],
  reviewCards: [],
  quizAttempts: [],
  missedQuestions: [],
  bookmarks: [],
  reviews: [],
  checks: [],
  activity: {},
  minutes: 15,
  goal: 3,
  priority: 'all',
};
const date = (v: string) =>
  typeof v === 'string' &&
  /^\d{4}-\d\d-\d\d(T\d\d:\d\d:\d\d\.\d{3}Z)?$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().startsWith(v);
const integer = (v: number, min: number, max: number) => Number.isInteger(v) && v >= min && v <= max;
const object = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
const only = (v: object, keys: string) =>
  object(v) && Object.keys(v).every((k) => keys.split(' ').includes(k));
const list = (v: string[], allowed: string[]) =>
  Array.isArray(v) && new Set(v).size === v.length && v.every((k) => allowed.includes(k));
const structure = (k: string) =>
  typeof k === 'string' && (Object.hasOwn(zIndex, k) || Object.hasOwn(ANATOMY_BY_KEY, k));
const stamps = (times: string[] | undefined, n: number) =>
  times === undefined || (Array.isArray(times) && times.length === n && times.every(date));
const validExam = (a: Attempt) => {
  const { settings: s, items } = a;
  return (
    only(a, 'settings date score items') &&
    date(a.date) &&
    only(s, 'system mode level format count strategy') &&
    (s.system === 'all' || systems.includes(s.system)) &&
    ['Practice', 'Exam'].includes(s.mode) &&
    typeof s.level === 'string' &&
    Object.hasOwn(seconds, s.level) &&
    typeof s.format === 'string' &&
    (s.format === 'mixed' || Object.hasOwn(formats, s.format)) &&
    (s.strategy === undefined || ['adaptive', 'missed', 'review', 'revision'].includes(s.strategy)) &&
    Array.isArray(items) &&
    integer(items.length, 1, 6) &&
    items.length === s.count &&
    a.score === items.filter((i) => i.correct).length &&
    list(
      items.map((i) => i.target),
      targets,
    ) &&
    items.every(
      (i) =>
        only(i, 'target format options response correct confidence') &&
        typeof i.format === 'string' &&
        Object.hasOwn(formats, i.format) &&
        (s.system === 'all' || systemOf(i.target) === s.system) &&
        list(i.options, candidates(systemOf(i.target))) &&
        i.options.includes(i.target) &&
        (i.response === null ||
          (typeof i.response === 'string' &&
            (i.format === 'name' ? i.response.length <= 100 : Object.hasOwn(zIndex, i.response)))) &&
        (i.confidence === undefined || confidence.includes(i.confidence)) &&
        grade(i, i.response).correct === i.correct,
    )
  );
};
const quizKeys = QUIZ_BANK.map((q) => q.targetKey);
const cards = FLASHCARDS.map((c) => c.id);
// Unknown properties must not be allowed to replace Zustand methods.
export function decode(raw: string, legacyBookmarks: string[] = []): Profile {
  const v = JSON.parse(raw);
  if (!only(v, Object.keys(empty).join(' ')) || ![undefined, 1, 2].includes(v.version))
    throw Error('Unsupported profile');
  const legacy = v.version !== 2;
  if (legacy && !('exams' in v || 'completedLessons' in v || 'guides' in v || 'quizAttempts' in v))
    throw Error('Missing learning records');
  const p: Profile = legacy ? { ...empty, ...v, version: 2, bookmarks: legacyBookmarks } : v;
  if (
    !integer(p.minutes, 1, 180) ||
    !integer(p.goal, 1, 36) ||
    !(p.priority === 'all' || systems.includes(p.priority)) ||
    !Array.isArray(p.bookmarks) ||
    !p.bookmarks.every(structure) ||
    new Set(p.bookmarks).size !== p.bookmarks.length ||
    !list(
      p.savedGuides,
      lessons.map((l) => l.id),
    ) ||
    !list(
      p.completedLessons,
      GUIDED_LESSONS.map((l) => l.id),
    ) ||
    !list(p.masteredCards, cards) ||
    !list(p.reviewCards, cards) ||
    !list(p.missedQuestions, quizKeys) ||
    !object(p.guides) ||
    !Object.entries(p.guides).every(
      ([id, g]) =>
        findLesson(id) &&
        only(g, 'step answers updated times') &&
        date(g.updated) &&
        integer(g.step, 0, 5) &&
        Array.isArray(g.answers) &&
        g.answers.length <= 3 &&
        stamps(g.times, g.answers.length) &&
        g.answers.every((k) => typeof k === 'string' && Object.hasOwn(zIndex, k)) &&
        g.step <= 3 + g.answers.length,
    ) ||
    !object(p.activity) ||
    !Object.entries(p.activity).every(([k, t]) => k.length === 10 && date(k) && integer(t, 0, 86400000)) ||
    !Array.isArray(p.guideHistory) ||
    !p.guideHistory.every(
      (h) =>
        only(h, 'id date missed times') &&
        date(h.date) &&
        stamps(h.times, 3) &&
        typeof h.id === 'string' &&
        findLesson(h.id) &&
        list(h.missed, findLesson(h.id)!.targets),
    ) ||
    !Array.isArray(p.exams) ||
    !Array.isArray(p.archive) ||
    ![...p.exams, ...p.archive].every(validExam) ||
    !Array.isArray(p.quizAttempts) ||
    !p.quizAttempts.every(
      (q) =>
        only(q, 'id date score total wrongKeys') &&
        integer(q.score, 0, q.total) &&
        typeof q.id === 'string' &&
        /^\d{1,20}$/.test(q.id) &&
        date(q.date) &&
        integer(q.total, 1, quizKeys.length) &&
        list(q.wrongKeys, quizKeys) &&
        q.score === q.total - q.wrongKeys.length &&
        q.score >= 0,
    ) ||
    !Array.isArray(p.reviews) ||
    !p.reviews.every(
      (r) =>
        only(r, 'target date confidence correct') &&
        targets.includes(r.target) &&
        date(r.date) &&
        confidence.includes(r.confidence) &&
        typeof r.correct === 'boolean',
    ) ||
    !Array.isArray(p.checks) ||
    !p.checks.every(
      (r) =>
        only(r, 'id date correct') &&
        typeof r.id === 'string' &&
        Object.hasOwn(concepts, r.id) &&
        date(r.date) &&
        typeof r.correct === 'boolean',
    )
  )
    throw Error('Invalid learning records');
  return p;
}
export function encode(state: Profile) {
  return JSON.stringify(Object.fromEntries(Object.keys(empty).map((k) => [k, state[k as keyof Profile]])));
}
export function recover(storage: Pick<Storage, 'getItem' | 'setItem'>) {
  const raw = storage.getItem(storageKey);
  let bookmarks: string[] = [];
  try {
    const old = JSON.parse(storage.getItem('bioverse_41_bookmarks_v1') ?? '[]');
    if (Array.isArray(old)) bookmarks = [...new Set(old.filter(structure))];
  } catch {
    /* Isolate legacy bookmark errors from assessment records. */
  }
  try {
    const data = raw ? decode(raw, bookmarks) : { ...empty, bookmarks };
    return { data, notice: '' };
  } catch {
    // Preserve the unreadable original before accepting new writes.
    storage.setItem(storageKey + '.recovery', raw!);
    return {
      data: { ...empty, bookmarks },
      notice: 'Unreadable progress was backed up locally. Import a valid backup or reset.',
    };
  }
}
