import { create } from 'zustand';
import { useAtlasStore } from './useAtlasStore';
import type { Attempt } from '../data/practical';

type Pose = { position: number[]; target: number[] };
export const atlasCamera: { read?: () => Pose | undefined } = {};
// Shared by the inspector and the existing mesh material pass. Do not recolor
// ordinary shift-click multi-selections or change the specimen's base colors.
export const comparisonColors = ['#49bea9', '#f68455'] as const;
export function comparisonPeer(s: ReturnType<typeof useAtlasStore.getState>) {
  const [first, second] = s.multiSelectedKeys;
  return s.multiSelectedKeys.length === 2 &&
    s.isolatedKey === second &&
    s.selectedKey === second &&
    s.bioGuideKey === second
    ? first
    : undefined;
}
export type StudyPoint = {
  lab?: { id: string; t: number; view: number; rate: number; speed: number };
  exam?: { summary: Attempt; review: number };
  lesson?: { id: string; step: number; answers: string[]; layer: 'Region' | 'System' | 'Lesson' | 'Isolate' };
};
interface State {
  restore?: () => void;
  pose?: Pose;
  resume?: StudyPoint;
  practice?: string;
}
export const useGuideReturn = create<State>(() => ({}));

// Only view state is reversible; never roll back bookmarks, answers or history.
export function rememberView(point?: StudyPoint) {
  const {
    route,
    labId,
    guideId,
    examId,
    sex,
    detailed,
    layers,
    isolatedKey,
    selectedKey,
    multiSelectedKeys,
    activeSystemId,
    opacity,
    xray,
    explodeAmount,
    clipAxis,
    clipPosition,
    cameraPreset,
    renderMode,
    infoOpen,
    showLabels,
    historyPast,
    historyFuture,
  } = useAtlasStore.getState();
  const pose = route === 'atlas' ? atlasCamera.read?.() : undefined;
  const slug = route === 'lab' ? labId : route === 'learn' ? guideId : examId;
  useGuideReturn.setState({
    resume: undefined,
    practice: undefined,
    pose: undefined,
    restore: () => {
      useGuideReturn.setState({ restore: undefined, pose, resume: point, practice: undefined });
      useAtlasStore.getState().setRoute(route, slug);
      useAtlasStore.setState({
        sex,
        detailed,
        layers,
        isolatedKey,
        selectedKey,
        multiSelectedKeys,
        activeSystemId,
        opacity,
        xray,
        explodeAmount,
        clipAxis,
        clipPosition,
        cameraPreset,
        renderMode,
        infoOpen,
        showLabels,
        historyPast,
        historyFuture,
        bioGuideKey: selectedKey ?? undefined,
        focusRequest: null,
        hoveredKey: null,
      });
    },
  });
}
