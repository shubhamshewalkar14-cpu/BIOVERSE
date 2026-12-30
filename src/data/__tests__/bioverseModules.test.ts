import { describe, expect, it, beforeEach } from 'vitest';
import {
  buildLocalBioGuideReply,
  getRichStructureDetails,
  searchStructuresWithAliases,
} from '../anatomyExtended';
import { ANATOMY_BY_KEY } from '../anatomyData';
import { ORGAN_MONOGRAPHS } from '../organsData';
import { BEYOND_SCALES, DISEASE_COMPARISONS, JOURNEY_STORIES } from '../experiencesData';
import { FLASHCARDS, GUIDED_LESSONS, QUIZ_BANK } from '../learningData';
import { useAtlasStore } from '../../store/useAtlasStore';
import { useLearningStore } from '../../store/useLearningStore';
import { ASSET_REGISTRY, getHighDetailOrganAsset, getWholeBodyAsset } from '../../three/assetRegistry';
import { getDprRangeForQuality } from '../../three/proceduralTextures';

describe('Phase 2–5 data integrity & verified catalog grounding', () => {
  it('resolves everyday anatomical search aliases accurately', () => {
    expect(searchStructuresWithAliases('windpipe', 'male').map((s) => s.key)).toContain('trachea');
    expect(searchStructuresWithAliases('breastbone', 'male').map((s) => s.key)).toContain('sternum');
    expect(searchStructuresWithAliases('kneecap', 'female').map((s) => s.key)).toContain('patella_l');
  });

  it('grounds all 8 organ monographs strictly in verified catalog keys', () => {
    expect(ORGAN_MONOGRAPHS).toHaveLength(8);
    for (const organ of ORGAN_MONOGRAPHS) {
      for (const key of organ.primaryKeys) {
        expect(ANATOMY_BY_KEY[key], `Missing key ${key} in ${organ.slug}`).toBeDefined();
      }
    }
  });

  it('verifies all quiz questions and flashcards reference existing structures', () => {
    for (const q of QUIZ_BANK) {
      expect(ANATOMY_BY_KEY[q.targetKey], `Quiz ${q.id} targets missing key ${q.targetKey}`).toBeDefined();
      expect(q.answerIdx).toBeGreaterThanOrEqual(0);
      expect(q.answerIdx).toBeLessThan(q.options.length);
    }
    for (const card of FLASHCARDS) {
      expect(ANATOMY_BY_KEY[card.targetKey]).toBeDefined();
    }
  });

  it('provides complete Phase 4 stories, scale explorer, and disease comparisons', () => {
    expect(BEYOND_SCALES).toHaveLength(6);
    expect(JOURNEY_STORIES).toHaveLength(5);
    expect(DISEASE_COMPARISONS).toHaveLength(4);
    expect(GUIDED_LESSONS).toHaveLength(5);
  });

  it('builds grounded BioGuide local replies without diagnosis', () => {
    const reply = buildLocalBioGuideReply('What does this do?', 'heart', 'advanced');
    expect(reply.source).toBe('local-curated');
    expect(reply.answer).toContain('Heart');
    expect(reply.reference).toBeTruthy();

    const rich = getRichStructureDetails('trachea');
    expect(rich?.latin).toBe('Trachea');
    expect(rich?.aliases).toContain('windpipe');
  });
});

describe('Phase 2 dissection undo/redo & Phase 5 learning store', () => {
  beforeEach(() => {
    useAtlasStore.getState().resetView();
    useLearningStore.getState().resetProgress();
  });

  it('tracks undo/redo history for layer & clipping changes', () => {
    const store = useAtlasStore.getState();
    store.setClipAxis('sagittal');
    expect(useAtlasStore.getState().clipAxis).toBe('sagittal');

    useAtlasStore.getState().undo();
    expect(useAtlasStore.getState().clipAxis).toBe('none');

    useAtlasStore.getState().redo();
    expect(useAtlasStore.getState().clipAxis).toBe('sagittal');
  });

  it('records lessons, flashcards, and quiz attempts honestly', () => {
    const l = useLearningStore.getState();
    l.toggleLessonComplete('lesson-cardio-01');
    l.markCard('fc-heart', true);
    l.recordQuizAttempt(8, 10, ['lung_l', 'kidney_r']);

    const next = useLearningStore.getState();
    expect(next.completedLessons).toContain('lesson-cardio-01');
    expect(next.masteredCards).toContain('fc-heart');
    expect(next.quizAttempts).toHaveLength(1);
    expect(next.quizAttempts[0].score).toBe(8);
    expect(next.missedQuestions).toEqual(expect.arrayContaining(['lung_l', 'kidney_r']));
  });

  it('registers verified whole-body and high-detail HRA organ assets', () => {
    expect(getWholeBodyAsset('male').selfHosted).toBe(true);
    expect(getWholeBodyAsset('female').selfHosted).toBe(true);
    expect(getHighDetailOrganAsset('heart')?.id).toBe('organ-heart-hra');
    expect(getHighDetailOrganAsset('liver')?.id).toBe('organ-liver-hra');
    expect(Object.keys(ASSET_REGISTRY).length).toBeGreaterThanOrEqual(6);
  });

  it('switches render modes, graphics quality DPR, and saved viewpoints', () => {
    const store = useAtlasStore.getState();
    store.setRenderMode('illustration');
    expect(useAtlasStore.getState().renderMode).toBe('illustration');
    store.setRenderMode('high-contrast');
    expect(useAtlasStore.getState().renderMode).toBe('high-contrast');
    expect(getDprRangeForQuality('low')).toEqual([0.7, 0.85]);
    expect(getDprRangeForQuality('balanced')).toEqual([1, 1.5]);
    expect(getDprRangeForQuality('high')).toEqual([1, 1.5]);
    expect(getDprRangeForQuality('ultra')).toEqual([1, 2.25]);

    store.saveViewpoint('Thorax Plate');
    const saved = useAtlasStore.getState().savedViewpoints;
    expect(saved).toHaveLength(1);
    expect(saved[0].name).toBe('Thorax Plate');
    store.setRenderMode('clinical');
    store.restoreViewpoint(saved[0].id);
    expect(useAtlasStore.getState().renderMode).toBe('high-contrast');
  });
});
