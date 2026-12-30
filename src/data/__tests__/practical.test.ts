import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { candidates, clue, explanation, grade, label, makeDeck, plates, systemOf, systems,
  type Level, type Settings, type System } from '../practical';
import { zParts } from '../bodyAnatomy';
import { useLearningStore } from '../../store/useLearningStore';

const base: Settings = { system: 'all', count: 6, mode: 'Practice', level: 'Beginner', format: 'mixed' };

describe('Anatomy practical', () => {
  it('matches every target to a mesh in its shipped overview layer and accepts its label', () => {
    const layers = new Map<string, Set<string>>();
    expect(systems).toHaveLength(6);
    for (const system of Object.keys(plates) as System[]) {
      const ids = candidates(system);
      expect(ids).toHaveLength(6);
      expect(new Set(ids.map(clue)).size).toBe(6);
      for (const id of ids) {
        const layer = zParts[id][1];
        if (!layers.has(layer)) {
          const bytes = readFileSync('public/models/bp-overview/' + layer + '.glb');
          const { nodes } = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12))) as {
            nodes: { name?: string; children?: number[]; mesh?: number }[];
          };
          layers.set(layer, new Set(nodes.filter(n => n.mesh != null || n.children?.some(i => nodes[i].mesh != null)).map(n => n.name!)));
        }
        expect(layers.get(layer)).toContain(id);
        expect(explanation(id).length).toBeGreaterThan(55);
        expect(grade({ target: id, format: 'name', options: [] }, label(id)).correct).toBe(true);
      }
    }
  });

  it('balances an all-system round across plates and formats without duplicates', () => {
    const deck = makeDeck(base);
    expect(new Set(deck.map(q => systemOf(q.target))).size).toBe(6);
    expect(deck.map(q => q.format).sort()).toEqual(['choice', 'choice', 'locate', 'locate', 'name', 'name']);
  });

  it.each([['Beginner', 3], ['Intermediate', 4], ['Advanced', 6]] as const)(
    'builds unambiguous %s options from one system', (level: Level, count) => {
      const deck = makeDeck({ ...base, system: 'digestive', level, format: 'choice' });
      expect(new Set(deck.map(q => q.target)).size).toBe(6);
      for (const q of deck) {
        expect(new Set(q.options).size).toBe(count);
        expect(q.options.every(id => systemOf(id) === 'digestive')).toBe(true);
        expect(q.options.filter(id => grade(q, id).correct)).toEqual([q.target]);
        expect(grade(q, null).correct).toBe(false);
      }
    });

  it('respects laterality, aliases, empty answers and real mesh keys', () => {
    const q = { target: 'b_temporal_bone_l', format: 'name' as const, options: [] };
    expect(grade(q, '  LEFT temporal bone ').correct).toBe(true);
    expect(grade(q, 'right temporal bone').correct).toBe(false);
    expect(grade(q, '').correct).toBe(false);
    expect(grade({ ...q, target: 'b_main_bronchus_l' }, 'left primary bronchus').correct).toBe(true);
    expect(grade({ ...q, format: 'locate' }, 'b_temporal_bone_r').correct).toBe(false);
    expect(grade({ ...q, format: 'locate' }, q.target).correct).toBe(true);
  });

  it('retries only the missed targets in their original formats without retaining answers', () => {
    const misses = makeDeck(base).slice(0, 2).map(q => grade(q, null));
    const retry = makeDeck(base, misses);
    expect(retry).toHaveLength(2);
    for (const q of retry) {
      expect(misses).toContainEqual(expect.objectContaining({ target: q.target, format: q.format }));
      expect(q).not.toHaveProperty('response');
    }
  });

  it('preserves practical history across legacy learning actions and clears it with local progress', () => {
    const store = useLearningStore.getState();
    store.resetProgress();
    const items = makeDeck(base).map(q => grade(q, null));
    for (let i = 0; i <= 20; i++) store.recordExam({ settings: base, date: String(i), items, score: 0 });
    store.toggleLessonComplete('lesson-cardio-01');
    store.markCard('fc-heart', true);
    store.recordQuizAttempt(1, 1, []);
    const saved = useLearningStore.getState();
    expect(saved.exams).toHaveLength(20);
    expect(saved.exams[0].date).toBe('20');
    expect(saved.quizAttempts).toHaveLength(1);
    store.resetProgress();
    expect(useLearningStore.getState().exams).toHaveLength(0);
  });
});
