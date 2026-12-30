import { describe, expect, it, beforeEach } from 'vitest';
import {
  ATLAS_SYSTEMS,
  ATTRIBUTION,
  VERIFIED_COUNTS,
  getStructureDetails,
  getSystemStructureKeys,
  structuresFor,
} from '../anatomyData';
import { useAtlasStore } from '../../store/useAtlasStore';

describe('BIOVERSE verified anatomy dataset', () => {
  it('matches verified open-anatomy-3d catalog counts', () => {
    expect(VERIFIED_COUNTS.totalCatalog).toBe(147);
    expect(VERIFIED_COUNTS.meshStructures).toBe(135);
    expect(VERIFIED_COUNTS.jointHotspots).toBe(12);
    expect(VERIFIED_COUNTS.maleCount).toBe(140);
    expect(VERIFIED_COUNTS.femaleCount).toBe(145);
  });

  it('indexes all 11 canonical anatomical systems with non-empty verified mappings', () => {
    expect(ATLAS_SYSTEMS).toHaveLength(11);
    for (const sys of ATLAS_SYSTEMS) {
      const maleKeys = getSystemStructureKeys(sys.id, 'male');
      const femaleKeys = getSystemStructureKeys(sys.id, 'female');
      expect(maleKeys.length + femaleKeys.length).toBeGreaterThan(0);
    }
  });

  it('includes sex-specific structures correctly', () => {
    const maleKeys = new Set(structuresFor('male').map((s) => s.key));
    const femaleKeys = new Set(structuresFor('female').map((s) => s.key));
    expect(maleKeys.has('prostate')).toBe(true);
    expect(maleKeys.has('uterus')).toBe(false);
    expect(femaleKeys.has('uterus')).toBe(true);
    expect(femaleKeys.has('prostate')).toBe(false);
  });

  it('returns detailed scientific metadata for known structures and null for unknown keys', () => {
    const heart = getStructureDetails('heart');
    expect(heart).not.toBeNull();
    expect(heart?.latin).toBe('Cor');
    expect(heart?.related).toContain('aorta');
    expect(getStructureDetails('non_existent_organ')).toBeNull();
  });

  it('exports mandatory CC BY 4.0 attribution string', () => {
    expect(ATTRIBUTION).toContain('BodyParts3D');
    expect(ATTRIBUTION).toContain('CC BY 4.0');
  });
});

describe('useAtlasStore interactions', () => {
  beforeEach(() => {
    useAtlasStore.getState().resetView();
    useAtlasStore.getState().setSex('male');
    useAtlasStore.getState().setView('gallery');
  });

  it('enters atlas view with requested system and layers', () => {
    useAtlasStore.getState().enterAtlas({
      systemId: 'cardiovascular',
      selectedKey: 'heart',
      layers: { organs: true, vessels: true },
    });

    const state = useAtlasStore.getState();
    expect(state.route).toBe('atlas');
    expect(state.activeSystemId).toBe('cardiovascular');
    expect(state.selectedKey).toBe('heart');
    expect(state.layers.organs).toBe(true);
    expect(state.layers.vessels).toBe(true);
    expect(state.layers.skin).toBe(false);
  });

  it('toggles isolation and clamps opacity cleanly', () => {
    const store = useAtlasStore.getState();
    store.selectStructure('lung_l');
    store.toggleIsolate();
    expect(useAtlasStore.getState().isolatedKey).toBe('lung_l');

    store.toggleIsolate();
    expect(useAtlasStore.getState().isolatedKey).toBeNull();

    store.setOpacity(5);
    expect(useAtlasStore.getState().opacity).toBe(1);
    store.setOpacity(-2);
    expect(useAtlasStore.getState().opacity).toBe(0.08);
  });
});
