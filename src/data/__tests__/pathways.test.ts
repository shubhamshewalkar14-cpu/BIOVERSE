import { beforeEach, describe, expect, it } from 'vitest';
import { findLesson, lessons, levels, references } from '../pathways';
import { candidates, clue, explanation, plates, systemOf, type System } from '../practical';
import { useLearningStore } from '../../store/useLearningStore';
import { JOURNEY_STORIES } from '../experiencesData';

describe('Guided anatomy curriculum', () => {
  it('maps all Journeys to real entry lessons', () => {
    for (const story of JOURNEY_STORIES) {
      expect(findLesson(story.simulationTarget + '-beginner')?.system).toBe(story.simulationTarget);
    }
  });

  it.each(Object.keys(plates) as System[])('covers three levels and six verified targets: %s', system => {
    const path = lessons.filter(l => l.system === system);
    expect(path.map(l => l.level)).toEqual(levels);
    expect(references[system]).toMatch(/^\d+-\d+-/);
    expect(new Set(path.flatMap(l => l.targets))).toEqual(new Set(candidates(system)));
    for (const lesson of path) {
      expect(findLesson(lesson.id)).toBe(lesson);
      expect(new Set(lesson.targets).size).toBe(3);
      expect(lesson.transfer.endsWith('?')).toBe(true);
      for (const id of lesson.targets) {
        expect(systemOf(id)).toBe(system);
        expect(explanation(id)).toBeTruthy();
        expect(clue(id)).toBeTruthy();
      }
    }
  });
});

describe('Learning history', () => {
  const store = useLearningStore.getState();
  beforeEach(() => store.resetProgress());

  it('keeps positions separate, retains submitted answers and counts only finished attempts', () => {
    store.saveGuide('a', 3, ['b_liver']);
    store.saveGuide('b', 1, []);
    expect(useLearningStore.getState().guideHistory).toHaveLength(0);
    store.finishGuide('b', ['b_mandible']);
    store.finishGuide('b', []);
    const state = useLearningStore.getState();
    expect(state.guides.a.answers).toEqual(['b_liver']);
    expect(state.guides.b).toBeUndefined();
    expect(state.guideHistory.map(h => h.missed)).toEqual([[], ['b_mandible']]);
  });

  it('toggles lesson bookmarks and resets only guided records', () => {
    store.bookmarkGuide('a');
    store.bookmarkGuide('a');
    expect(useLearningStore.getState().savedGuides).toEqual([]);
    store.bookmarkGuide('b');
    store.finishGuide('b', []);
    store.saveGuide('a', 2, []);
    store.toggleLessonComplete('reading');
    store.recordExam({ date: 'sample', items: [], score: 0,
      settings: { count: 3, system: 'all', level: 'Beginner', mode: 'Practice', format: 'mixed' } });
    store.resetGuides();
    const state = useLearningStore.getState();
    expect(state).toMatchObject({ savedGuides: [], guides: {}, guideHistory: [], completedLessons: ['reading'] });
    expect(state.exams).toHaveLength(1);
    store.resetProgress();
  });
});
