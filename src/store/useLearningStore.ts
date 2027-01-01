import { create } from 'zustand';
import type { Attempt, System } from '../data/practical';
import { empty, encode, decode, recover, storageKey, type Review } from './profile';

export interface GuidePosition {
  step: number;
  answers: string[];
  updated: string;
  times?: string[];
}
export interface GuideCompletion {
  id: string;
  date: string;
  missed: string[];
  times?: string[];
}

export interface QuizAttempt {
  id: string;
  date: string;
  score: number;
  total: number;
  wrongKeys: string[];
}

export interface PersistedLearningState {
  version: 2;
  bookmarks: string[];
  archive: Attempt[];
  reviews: Review[];
  checks: { id: string; date: string; correct: boolean }[];
  activity: Record<string, number>;
  minutes: number;
  goal: number;
  priority: System | 'all';
  guides: Record<string, GuidePosition>;
  savedGuides: string[];
  guideHistory: GuideCompletion[];
  exams: Attempt[];
  completedLessons: string[];
  masteredCards: string[];
  reviewCards: string[];
  quizAttempts: QuizAttempt[];
  missedQuestions: string[];
}

let writable = true;
function load() {
  if (typeof window === 'undefined') return { ...empty, notice: '' };
  try {
    const { data, notice } = recover(window.localStorage);
    return { ...data, notice };
  } catch {
    writable = false;
    return { ...empty, notice: 'Storage unavailable. Export your changes before leaving.' };
  }
}
interface LearningStore extends PersistedLearningState {
  notice: string;
  toggleBookmark: (key: string) => void;
  importProgress: (raw: string) => void;
  recordReview: (r: Review) => void;
  checkConcept: (id: string, correct: boolean) => void;
  study: (date: string, ms: number) => void;
  saveGuide: (id: string, step: number, answers: string[]) => void;
  finishGuide: (id: string, missed: string[]) => void;
  bookmarkGuide: (id: string) => void;
  resetGuides: () => void;
  recordExam: (attempt: Attempt) => void;
  toggleLessonComplete: (lessonId: string) => void;
  markCard: (cardId: string, mastered: boolean) => void;
  recordQuizAttempt: (score: number, total: number, wrongKeys: string[]) => void;
  resetProgress: () => void;
}

export const useLearningStore = create<LearningStore>((set) => ({
  ...load(),
  toggleBookmark: (key) => set(({ bookmarks }) => ({
    bookmarks: bookmarks.includes(key) ? bookmarks.filter(k => k !== key) : [...bookmarks, key],
  })),
  importProgress: (raw) => {
    const data = decode(raw);
    localStorage.setItem(storageKey, encode(data));
    writable = true;
    set({ ...data, notice: '' });
  },
  recordReview: (r) => set((s) => ({ reviews: [r, ...s.reviews] })),
  checkConcept: (id, correct) =>
    set((s) => ({ checks: [{ id, correct, date: new Date().toISOString() }, ...s.checks] })),
  study: (date, ms) =>
    set((s) => ({ activity: { ...s.activity, [date]: Math.min(86400000, (s.activity[date] ?? 0) + ms) } })),

  saveGuide: (id, step, answers) =>
    set((s) => {
      const old = s.guides[id],
        updated = new Date().toISOString();
      const times = answers.map((value, i) =>
        old?.answers[i] === value ? (old.times?.[i] ?? old.updated) : updated,
      );
      return { guides: { ...s.guides, [id]: { step, answers, updated, times } } };
    }),
  finishGuide: (id, missed) =>
    set((s) => {
      const guides = { ...s.guides };
      delete guides[id];
      return {
        guides,
        guideHistory: [
          {
            id,
            missed,
            date: new Date().toISOString(),
            times: s.guides[id]?.times?.length === 3 ? s.guides[id].times : undefined,
          },
          ...s.guideHistory,
        ],
      };
    }),
  bookmarkGuide: (id) =>
    set((s) => ({
      savedGuides: s.savedGuides.includes(id)
        ? s.savedGuides.filter((k) => k !== id)
        : [...s.savedGuides, id],
    })),
  resetGuides: () => set({ guides: {}, savedGuides: [], guideHistory: [] }),

  recordExam: (attempt) =>
    set((s) => {
      const exams = [attempt, ...s.exams].slice(0, 20);
      return { exams, archive: [...s.exams.slice(19), ...s.archive] };
    }),

  toggleLessonComplete: (lessonId) =>
    set((s) => {
      const completedLessons = s.completedLessons.includes(lessonId)
        ? s.completedLessons.filter((id) => id !== lessonId)
        : [...s.completedLessons, lessonId];
      return { completedLessons };
    }),

  markCard: (cardId, mastered) =>
    set((s) => {
      const masteredCards = mastered
        ? Array.from(new Set([...s.masteredCards, cardId]))
        : s.masteredCards.filter((id) => id !== cardId);
      const reviewCards = mastered
        ? s.reviewCards.filter((id) => id !== cardId)
        : Array.from(new Set([...s.reviewCards, cardId]));
      return { masteredCards, reviewCards };
    }),

  recordQuizAttempt: (score, total, wrongKeys) =>
    set((s) => {
      const attempt: QuizAttempt = {
        id: `${Date.now()}`,
        date: new Date().toISOString(),
        score,
        total,
        wrongKeys,
      };
      const quizAttempts = [attempt, ...s.quizAttempts];
      const missedQuestions = Array.from(new Set([...wrongKeys, ...s.missedQuestions])).slice(0, 30);
      return { quizAttempts, missedQuestions };
    }),

  resetProgress: () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(storageKey + '.recovery');
        localStorage.removeItem('bioverse_41_bookmarks_v1');
        localStorage.removeItem(storageKey);
        writable = true;
      }
    } catch {
      writable = false;
    }
    set({ ...empty, notice: writable ? '' : 'Storage unavailable; reset is in memory only.' });
  },
}));

useLearningStore.subscribe((state) => {
  if (typeof window === 'undefined' || !writable) return;
  try {
    localStorage.setItem(storageKey, encode(state));
    localStorage.removeItem('bioverse_41_bookmarks_v1');
  } catch {
    if (state.notice !== 'Save failed. Export before leaving.')
      useLearningStore.setState({ notice: 'Save failed. Export before leaving.' });
  }
});
