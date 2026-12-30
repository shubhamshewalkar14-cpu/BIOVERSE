import {useLearningStore} from './useLearningStore';
import { create } from 'zustand';
import type { AnatomySex, LayerKey } from '../data/anatomyData';
import type { GraphicsQuality, RenderMode } from '../three/assetRegistry';

export type AppRoute =
  | 'gallery'
  | 'atlas'
  | 'lab'
  | 'beyond'
  | 'journeys'
  | 'organs'
  | 'disease'
  | 'learn'
  | 'exam';

export type CameraPreset = 'front' | 'back' | 'left' | 'right' | 'face' | 'fit' | 'reset';
export type ClipPlaneAxis = 'none' | 'sagittal' | 'coronal' | 'transverse';

interface DissectionSnapshot {
  layers: Record<LayerKey, boolean>;
  isolatedKey: string | null;
  opacity: number;
  xray: boolean;
  explodeAmount: number;
  clipAxis: ClipPlaneAxis;
  clipPosition: number;
}

const DEFAULT_LAYERS: Record<LayerKey, boolean> = {
  skin: false,
  muscles: true,
  skeleton: true,
  organs: true,
  vessels: true,
  nerves: true,
};

interface AtlasState {
  route: AppRoute;
  activeOrganSlug: string;
  labId?: string;
  examId?: string;
  bioGuideKey?: string;
  guideId?: string;
  detailed: boolean;
  setDetailed: (value: boolean) => void;
  sex: AnatomySex;
  layers: Record<LayerKey, boolean>;
  selectedKey: string | null;
  multiSelectedKeys: string[];
  hoveredKey: string | null;
  isolatedKey: string | null;
  activeSystemId: string | null;
  opacity: number;
  xray: boolean;
  renderMode: RenderMode;
  graphicsQuality: GraphicsQuality;
  recommendedQuality: GraphicsQuality | null;
  setRecommendedQuality: (quality: GraphicsQuality) => void;
  showLabels: boolean;
  savedViewpoints: { id: string; name: string; sex: AnatomySex; detailed: boolean; preset: CameraPreset; layers: Record<LayerKey, boolean>; renderMode: RenderMode }[];
  explodeAmount: number; // 0..1
  clipAxis: ClipPlaneAxis;
  clipPosition: number; // -1..1
  showClipHelper: boolean;
  cameraPreset: { preset: CameraPreset; nonce: number };
  focusRequest: { key: string; nonce: number } | null;
  screenshotNonce: number;
  searchOpen: boolean;
  indexOpen: boolean;
  infoOpen: boolean;
  dissectOpen: boolean;
  attributionOpen: boolean;
  bookmarks: string[];
  historyPast: DissectionSnapshot[];
  historyFuture: DissectionSnapshot[];

  setRoute: (route: AppRoute, slug?: string) => void;
  setView: (view: 'gallery' | 'atlas') => void;
  enterAtlas: (options?: {
    bioGuide?: boolean;
    systemId?: string | null;
    selectedKey?: string | null;
    layers?: Partial<Record<LayerKey, boolean>>;
  }) => void;
  setSex: (sex: AnatomySex) => void;
  toggleLayer: (layer: LayerKey) => void;
  setLayers: (layers: Partial<Record<LayerKey, boolean>>) => void;
  selectStructure: (key: string | null, focus?: boolean, additive?: boolean) => void;
  setHoveredKey: (key: string | null) => void;
  toggleIsolate: (key?: string | null) => void;
  setActiveSystem: (systemId: string | null) => void;
  setOpacity: (opacity: number) => void;
  toggleXray: () => void;
  setRenderMode: (mode: RenderMode) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  saveViewpoint: (name: string) => void;
  restoreViewpoint: (id: string) => void;
  toggleLabels: () => void;
  setExplodeAmount: (amount: number) => void;
  setClipAxis: (axis: ClipPlaneAxis) => void;
  setClipPosition: (pos: number) => void;
  toggleClipHelper: () => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  triggerScreenshot: () => void;
  resetView: () => void;
  undo: () => void;
  redo: () => void;
  toggleBookmark: (key: string) => void;
  setSearchOpen: (open: boolean) => void;
  setIndexOpen: (open: boolean) => void;
  setInfoOpen: (open: boolean) => void;
  setDissectOpen: (open: boolean) => void;
  setAttributionOpen: (open: boolean) => void;
}

const takeSnapshot = (s: AtlasState): DissectionSnapshot => ({
  layers: { ...s.layers },
  isolatedKey: s.isolatedKey,
  opacity: s.opacity,
  xray: s.xray,
  explodeAmount: s.explodeAmount,
  clipAxis: s.clipAxis,
  clipPosition: s.clipPosition,
});

export const useAtlasStore = create<AtlasState>((set, get) => ({
  route: typeof location !== 'undefined' && /^#lab(\/|$)/.test(location.hash) ? 'lab'
    : typeof location !== 'undefined' && /^#learn(\/|$)/.test(location.hash) ? 'learn'
    : typeof location !== 'undefined' && /^#exam(\/|$)/.test(location.hash) ? 'exam'
    : typeof location !== 'undefined' && location.hash === '#atlas' ? 'atlas' : 'gallery',
  activeOrganSlug: 'heart',
  sex: 'male',
  detailed: typeof location === 'undefined' || new URLSearchParams(location.search).get('model') !== 'original',
  setDetailed: (detailed) => set({
    detailed, selectedKey:null, multiSelectedKeys:[], hoveredKey:null, isolatedKey:null,
    focusRequest:null, infoOpen:false, historyPast:[], historyFuture:[],
  }),
  layers: { ...DEFAULT_LAYERS },
  selectedKey: null,
  multiSelectedKeys: [],
  hoveredKey: null,
  isolatedKey: null,
  activeSystemId: null,
  opacity: 1,
  xray: false,
  renderMode: 'museum',
  graphicsQuality: 'balanced',
  recommendedQuality: null,
  setRecommendedQuality: (quality) => {
    if (get().recommendedQuality !== quality) set({ recommendedQuality: quality });
  },
  showLabels: false,
  savedViewpoints: [],
  explodeAmount: 0,
  clipAxis: 'none',
  clipPosition: 0,
  showClipHelper: true,
  cameraPreset: { preset: 'front', nonce: 0 },
  focusRequest: null,
  screenshotNonce: 0,
  searchOpen: false,
  indexOpen: false,
  infoOpen: false,
  dissectOpen: false,
  attributionOpen: false,
  bookmarks: useLearningStore.getState().bookmarks,
  historyPast: [],
  historyFuture: [],

  setRoute: (route, slug) => {
    if (typeof window !== 'undefined') {
      const hash = (route === 'organs' || route === 'learn' || route === 'lab' || route === 'exam') && slug ? `#${route}/${slug}` : `#${route}`;
      if (window.location.hash !== hash) {
        window.history.pushState(null, '', hash);
      }
    }
    set((s) => ({
      route,
      examId: route === 'exam' ? slug : undefined,
      labId: route === 'lab' ? slug : undefined,
      guideId: route === 'learn' ? slug : undefined,
      activeOrganSlug: route === 'organs' && slug ? slug : s.activeOrganSlug,
    }));
  },

  setView: (view) => get().setRoute(view),

  enterAtlas: (options) => {
    const nextLayers: Record<LayerKey, boolean> = options?.layers
      ? {
          skin: false,
          muscles: false,
          skeleton: false,
          organs: false,
          vessels: false,
          nerves: false,
          ...options.layers,
        }
      : { ...DEFAULT_LAYERS };

    if (typeof window !== 'undefined' && window.location.hash !== '#atlas') {
      window.history.pushState(null, '', '#atlas');
    }

    set((state) => ({
      route: 'atlas',
      bioGuideKey: options?.bioGuide ? options.selectedKey ?? undefined : undefined,
      // Legacy quizzes, saved curriculum targets and hotspots use the original catalog.
      detailed: options?.selectedKey ? options.selectedKey.startsWith('b_') : state.detailed,
      layers: nextLayers,
      activeSystemId: options?.systemId ?? null,
      selectedKey: options?.selectedKey ?? null,
      multiSelectedKeys: options?.selectedKey ? [options.selectedKey] : [],
      isolatedKey: null,
      xray: false,
      opacity: 1,
      explodeAmount: 0,
      clipAxis: 'none',
      clipPosition: 0,
      infoOpen: Boolean(options?.selectedKey),
      focusRequest: options?.selectedKey
        ? { key: options.selectedKey, nonce: (state.focusRequest?.nonce ?? 0) + 1 }
        : null,
      cameraPreset: { preset: 'front', nonce: state.cameraPreset.nonce + 1 },
    }));
  },

  setSex: (sex) =>
    set((state) => ({
      sex, focusRequest:null, historyPast:[], historyFuture:[],
      selectedKey: null,
      multiSelectedKeys: [],
      isolatedKey: null,
      infoOpen: false,
      hoveredKey: null,
      cameraPreset: { preset: 'front', nonce: state.cameraPreset.nonce + 1 },
    })),

  toggleLayer: (layer) =>
    set((state) => ({
      historyPast: [...state.historyPast.slice(-19), takeSnapshot(state)],
      historyFuture: [],
      layers: { ...state.layers, [layer]: !state.layers[layer] },
      activeSystemId: null,
    })),

  setLayers: (partial) =>
    set((state) => ({
      historyPast: [...state.historyPast.slice(-19), takeSnapshot(state)],
      historyFuture: [],
      layers: { ...state.layers, ...partial },
    })),

  selectStructure: (key, focus = true, additive = false) =>
    set((state) => {
      if (!key) {
        return { selectedKey: null, multiSelectedKeys: [], infoOpen: false };
      }
      const nextMulti = additive
        ? state.multiSelectedKeys.includes(key)
          ? state.multiSelectedKeys.filter((k) => k !== key)
          : [...state.multiSelectedKeys, key]
        : [key];
      return {
        selectedKey: key,
        multiSelectedKeys: nextMulti,
        infoOpen: true,
        focusRequest:
          focus ? { key, nonce: (state.focusRequest?.nonce ?? 0) + 1 } : state.focusRequest,
      };
    }),

  setHoveredKey: (hoveredKey) => set({ hoveredKey }),

  toggleIsolate: (targetKey) => {
    const state = get();
    const key = targetKey !== undefined ? targetKey : state.selectedKey;
    const snap = takeSnapshot(state);
    if (!key) {
      set({
        historyPast: [...state.historyPast.slice(-19), snap],
        historyFuture: [],
        focusRequest: null,
        isolatedKey: null,
      });
      return;
    }
    set({
      historyPast: [...state.historyPast.slice(-19), snap],
      historyFuture: [],
      focusRequest: null,
      isolatedKey: state.isolatedKey === key ? null : key,
      selectedKey: key,
      multiSelectedKeys: state.multiSelectedKeys.includes(key) ? state.multiSelectedKeys : [key],
      infoOpen: true,
    });
  },

  setActiveSystem: (systemId) => set({ activeSystemId: systemId }),

  setOpacity: (opacity) => set({ opacity: Math.max(0.08, Math.min(1, opacity)) }),

  toggleXray: () =>
    set((state) => ({
      historyPast: [...state.historyPast.slice(-19), takeSnapshot(state)],
      historyFuture: [],
      xray: !state.xray,
      renderMode: !state.xray ? 'xray' : 'museum',
    })),

  setRenderMode: (renderMode) =>
    set((state) => ({
      historyPast: [...state.historyPast.slice(-19), takeSnapshot(state)],
      historyFuture: [],
      renderMode,
      xray: renderMode === 'xray',
    })),

  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),

  saveViewpoint: (name) =>
    set((state) => ({
      savedViewpoints: [
        {
          id: `${Date.now()}`,
          name: name.trim() || `View ${state.savedViewpoints.length + 1}`,
          preset: state.cameraPreset.preset, sex: state.sex, detailed: state.detailed,
          layers: { ...state.layers },
          renderMode: state.renderMode,
        },
        ...state.savedViewpoints.slice(0, 7),
      ],
    })),

  restoreViewpoint: (id) =>
    set((state) => {
      const vp = state.savedViewpoints.find((v) => v.id === id);
      if (!vp) return state;
      return {
        sex:vp.sex, detailed:vp.detailed, isolatedKey:null, selectedKey:null,
        multiSelectedKeys:[], focusRequest:null, infoOpen:false, activeSystemId:null,
        layers: { ...vp.layers },
        renderMode: vp.renderMode,
        xray: vp.renderMode === 'xray',
        cameraPreset: { preset: vp.preset, nonce: state.cameraPreset.nonce + 1 },
      };
    }),

  toggleLabels: () => set((state) => ({ showLabels: !state.showLabels })),

  setExplodeAmount: (explodeAmount) =>
    set({ explodeAmount: Math.max(0, Math.min(1, explodeAmount)) }),

  setClipAxis: (clipAxis) =>
    set((state) => ({
      historyPast: [...state.historyPast.slice(-19), takeSnapshot(state)],
      historyFuture: [],
      clipAxis,
      clipPosition: 0,
    })),

  setClipPosition: (clipPosition) =>
    set({ clipPosition: Math.max(-1, Math.min(1, clipPosition)) }),

  toggleClipHelper: () => set((state) => ({ showClipHelper: !state.showClipHelper })),

  triggerCameraPreset: (preset) =>
    set((state) => ({
      focusRequest: null,
      cameraPreset: { preset, nonce: state.cameraPreset.nonce + 1 },
    })),

  triggerScreenshot: () => set((state) => ({ screenshotNonce: state.screenshotNonce + 1 })),

  resetView: () =>
    set((state) => ({
      historyPast: [...state.historyPast.slice(-19), takeSnapshot(state)],
      historyFuture: [],
      layers: { ...DEFAULT_LAYERS },
      selectedKey: null,
      multiSelectedKeys: [],
      hoveredKey: null,
      isolatedKey: null,
      activeSystemId: null,
      opacity: 1,
      xray: false,
      showLabels: false,
      explodeAmount: 0,
      clipAxis: 'none',
      clipPosition: 0,
      infoOpen: false,
      searchOpen: false,
      focusRequest:null, renderMode:'museum',
      cameraPreset: { preset: 'reset', nonce: state.cameraPreset.nonce + 1 },
    })),

  undo: () =>
    set((state) => {
      if (state.historyPast.length === 0) return state;
      const previous = state.historyPast[state.historyPast.length - 1];
      return {
        ...previous,
        historyPast: state.historyPast.slice(0, -1),
        historyFuture: [takeSnapshot(state), ...state.historyFuture.slice(0, 19)],
      };
    }),

  redo: () =>
    set((state) => {
      if (state.historyFuture.length === 0) return state;
      const next = state.historyFuture[0];
      return {
        ...next,
        historyPast: [...state.historyPast.slice(-19), takeSnapshot(state)],
        historyFuture: state.historyFuture.slice(1),
      };
    }),

  toggleBookmark: (key) => useLearningStore.setState(({bookmarks}) => ({
    bookmarks: bookmarks.includes(key) ? bookmarks.filter(k=>k!==key) : [...bookmarks,key],
  })),

  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setIndexOpen: (indexOpen) => set({ indexOpen }),
  setInfoOpen: (infoOpen) => set({ infoOpen }),
  setDissectOpen: (dissectOpen) => set({ dissectOpen }),
  setAttributionOpen: (attributionOpen) => set({ attributionOpen }),
}));

// The Atlas keeps its existing selector; only the learning profile persists bookmarks.
useLearningStore.subscribe((next,prev)=>{
 if(next.bookmarks!==prev.bookmarks)useAtlasStore.setState({bookmarks:next.bookmarks});
});
