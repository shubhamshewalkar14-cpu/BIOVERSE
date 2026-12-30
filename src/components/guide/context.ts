import {
  ANATOMY_BY_KEY,
  ATLAS_SYSTEMS,
  structuresFor,
  type AnatomySex,
  type LayerKey,
} from '../../data/anatomyData';
import { zParts, zGroups, zIndex } from '../../data/bodyAnatomy';
import { lessons } from '../../data/pathways';
import { plates } from '../../data/practical';
import { useAtlasStore } from '../../store/useAtlasStore';
import { comparisonPeer, rememberView, useGuideReturn, type StudyPoint } from '../../store/guideReturn';

export interface GuideContext {
  key: string;
  system: string;
  specimen: string;
  sex: AnatomySex;
  detailed: boolean;
  layers: string[];
  branch?: string | null;
  compared?: string;
  lesson?: string;
  step?: string;
  review?: { score: number; total: number; missed: string[] };
  lab?: {
    id: string;
    title: string;
    phase: string;
    detail: string;
    status: string;
    source: string;
    sequence: string[];
  };
  point?: StudyPoint;
}
export function validKey(k: unknown): k is string {
  return (
    typeof k === 'string' &&
    (Object.hasOwn(zIndex, k) || (Object.hasOwn(ANATOMY_BY_KEY, k) && ANATOMY_BY_KEY[k].system !== 'joints'))
  );
}
export function systemFor(key: string) {
  if (!validKey(key)) return '';
  const part = ANATOMY_BY_KEY[key];
  return (
    zParts[key]?.[2] ??
    (part.system === 'muscles'
      ? 'muscular'
      : (ATLAS_SYSTEMS.find((s) => s.categories.includes(part.category))?.id ?? ''))
  );
}
export const atlasContext = (key: string, state = useAtlasStore.getState()): GuideContext => ({
  key,
  system: systemFor(key),
  branch: state.activeSystemId,
  compared: comparisonPeer(state),
  sex: state.sex,
  detailed: state.detailed && state.sex === 'male',
  specimen: (state.detailed && state.sex === 'male' ? 'BodyParts3D' : 'Original') + ' · ' + state.sex,
  layers: state.isolatedKey
    ? [
        'Isolated',
        ...state.multiSelectedKeys.map((k) => (zIndex[k] ?? ANATOMY_BY_KEY[k])?.label).filter(Boolean),
      ]
    : Object.keys(state.layers).filter((k) => state.layers[k as LayerKey]),
});
export const simFor = (system: string) =>
  system === 'urinary'
    ? 'renal'
    : ['cardiovascular', 'respiratory', 'digestive', 'nervous', 'muscular', 'renal'].includes(system)
      ? system
      : '';
export const canPractice = (system: string) => Object.hasOwn(plates, system);
export const primitives = [
  'locate',
  'highlight',
  'focus',
  'isolate',
  'compare',
  'lab',
  'lesson',
  'practice',
] as const;
export type Action = { kind: (typeof primitives)[number]; target: string };
export function supported(key: string, c: GuideContext) {
  if (!validKey(key)) return false;
  return c.detailed
    ? Object.hasOwn(zIndex, key) || Object.hasOwn(zGroups, key)
    : structuresFor(c.sex).some((s) => s.key === key);
}
export function validAction(raw: unknown, c: GuideContext): raw is Action {
  if (
    !raw ||
    typeof raw !== 'object' ||
    Object.getPrototypeOf(raw) !== Object.prototype ||
    Object.keys(raw).length !== 2 ||
    !Object.hasOwn(raw, 'kind') ||
    !Object.hasOwn(raw, 'target')
  )
    return false;
  const { kind, target } = raw as Action;
  if (!primitives.includes(kind) || typeof target !== 'string' || !target || !validKey(c.key)) return false;
  if (kind === 'lab') return target !== c.lab?.id && target === simFor(c.system);
  if (kind === 'practice') return target === c.system && canPractice(target);
  if (kind === 'lesson')
    return target !== c.lesson && lessons.some((l) => l.system === c.system && l.id === target);
  if (kind === 'compare' && c.detailed && supported(target, c)) {
    const a = zGroups[c.key] ?? [c.key],
      b = zGroups[target] ?? [target];
    if (a.length === b.length && a.every((k) => b.includes(k))) return false;
  }
  return supported(target, c) && (kind !== 'compare' || (target !== c.key && supported(c.key, c)));
}
export function execute(action: unknown, c: GuideContext) {
  if (!validAction(action, c)) return false;
  const { kind, target } = action,
    s = useAtlasStore.getState();
  if (
    s.route === 'atlas' &&
    (s.selectedKey !== c.key || s.sex !== c.sex || (s.detailed && s.sex === 'male') !== c.detailed)
  )
    return false;
  rememberView(c.point);
  if (kind === 'lesson' || kind === 'lab' || kind === 'practice') {
    if (kind === 'practice') useGuideReturn.setState({ practice: target });
    s.setRoute(kind === 'lesson' ? 'learn' : kind === 'practice' ? 'exam' : 'lab', target);
    return true;
  }
  const ids = kind === 'compare' ? [c.key, target] : [target];
  const layers = { ...s.layers };
  if (s.route !== 'atlas' || kind === 'locate' || kind === 'focus')
    for (const k of Object.keys(layers)) layers[k as LayerKey] = false;
  for (const k of ids)
    for (const id of c.detailed ? (zGroups[k] ?? [k]) : [k]) {
      const layer = (zIndex[id] ?? ANATOMY_BY_KEY[id]).system as LayerKey;
      layers[layer] = true;
    }
  if (s.route !== 'atlas') s.setRoute('atlas');
  useAtlasStore.setState({
    sex: c.sex,
    detailed: c.detailed,
    selectedKey: target,
    multiSelectedKeys: ids,
    infoOpen: true,
    isolatedKey: kind === 'isolate' || kind === 'compare' ? target : null,
    activeSystemId: null,
    layers,
    ...(kind === 'highlight' ? { xray: true, renderMode: 'xray' as const } : {}),
    clipAxis: 'none',
    explodeAmount: 0,
    opacity: 1,
    hoveredKey: null,
    bioGuideKey: target,
    focusRequest: kind === 'highlight' ? null : { key: target, nonce: (s.focusRequest?.nonce ?? 0) + 1 },
  });
  return true;
}
