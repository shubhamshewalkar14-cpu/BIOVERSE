import { StructureResults } from './StructureResults';
import { useLearningStore } from '../store/useLearningStore';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Bookmark,
  Camera,
  Eye,
  Focus,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  Redo2,
  RotateCcw,
  Scissors,
  Search,
  Tag,
  Undo2,
  X,
} from 'lucide-react';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { zCoverage, zGroups, zIndex, zParts } from '../data/bodyAnatomy';
import { BioVerseMark } from './BioVerseMark';
import { AtlasViewport } from './three/AtlasViewport';
const BioGuidePanel = React.lazy(() => import('./BioGuidePanel'));
import {
  ANATOMY_BY_KEY,
  ATLAS_SYSTEMS,
  ATTRIBUTION,
  LAYER_META,
  LAYER_ORDER,
  VERIFIED_COUNTS,
  type LayerKey,
} from '../data/anatomyData';
import {
  getRichStructureDetails,
  searchStructuresWithAliases,
} from '../data/anatomyExtended';
import {
  useAtlasStore,
  type CameraPreset,
  type ClipPlaneAxis,
} from '../store/useAtlasStore';
import type { GraphicsQuality, RenderMode } from '../three/assetRegistry';

interface AtlasWorkspaceProps {
  gltf: GLTF | null;
  loading: boolean;
  progress: number;
  error: string | null;
}

const CAMERA_PRESETS: { id: CameraPreset; label: string; short: string }[] = [
  { id: 'fit', label: 'Fit', short: 'Fit' },
  { id: 'front', label: 'Front', short: 'F' },
  { id: 'back', label: 'Back', short: 'B' },
  { id: 'left', label: 'Left', short: 'L' },
  { id: 'right', label: 'Right', short: 'R' },
];

const CLIP_AXES: { id: ClipPlaneAxis; label: string }[] = [
  { id: 'none', label: 'Off' },
  { id: 'sagittal', label: 'Sagittal' },
  { id: 'coronal', label: 'Coronal' },
  { id: 'transverse', label: 'Transverse' },
];

export const AtlasWorkspace: React.FC<AtlasWorkspaceProps> = ({
  gltf,
  loading,
  progress,
  error,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const sex = useAtlasStore((s) => s.sex);
  const detailed = useAtlasStore(s => s.detailed) && sex === 'male';
  const setDetailed = useAtlasStore(s => s.setDetailed);
  const [branch, setBranch] = useState('');
  const layers = useAtlasStore((s) => s.layers);
  const selectedKey = useAtlasStore((s) => s.selectedKey);
  const multiSelectedKeys = useAtlasStore((s) => s.multiSelectedKeys);
  const hoveredKey = useAtlasStore((s) => s.hoveredKey);
  const isolatedKey = useAtlasStore((s) => s.isolatedKey);
  const activeSystemId = useAtlasStore((s) => s.activeSystemId);
  const opacity = useAtlasStore((s) => s.opacity);
  const xray = useAtlasStore((s) => s.xray);
  const renderMode = useAtlasStore((s) => s.renderMode);
  const graphicsQuality = useAtlasStore((s) => s.graphicsQuality);
  const recommendedQuality = useAtlasStore(s => s.recommendedQuality);
  const savedViewpoints = useAtlasStore((s) => s.savedViewpoints);
  const showLabels = useAtlasStore((s) => s.showLabels);
  const explodeAmount = useAtlasStore((s) => s.explodeAmount);
  const clipAxis = useAtlasStore((s) => s.clipAxis);
  const clipPosition = useAtlasStore((s) => s.clipPosition);
  const showClipHelper = useAtlasStore((s) => s.showClipHelper);
  const searchOpen = useAtlasStore((s) => s.searchOpen);
  const indexOpen = useAtlasStore((s) => s.indexOpen);
  const infoOpen = useAtlasStore((s) => s.infoOpen);
  const dissectOpen = useAtlasStore((s) => s.dissectOpen);
  const attributionOpen = useAtlasStore((s) => s.attributionOpen);
  const bookmarks = useLearningStore((s) => s.bookmarks);
  const historyPast = useAtlasStore((s) => s.historyPast);
  const historyFuture = useAtlasStore((s) => s.historyFuture);

  const setRoute = useAtlasStore((s) => s.setRoute);
  const setSex = useAtlasStore((s) => s.setSex);
  const toggleLayer = useAtlasStore((s) => s.toggleLayer);
  const setLayers = useAtlasStore((s) => s.setLayers);
  const selectStructure = useAtlasStore((s) => s.selectStructure);
  const toggleIsolate = useAtlasStore((s) => s.toggleIsolate);
  const setActiveSystem = useAtlasStore((s) => s.setActiveSystem);
  const setOpacity = useAtlasStore((s) => s.setOpacity);
  const toggleXray = useAtlasStore((s) => s.toggleXray);
  const setRenderMode = useAtlasStore((s) => s.setRenderMode);
  const setGraphicsQuality = useAtlasStore((s) => s.setGraphicsQuality);
  const saveViewpoint = useAtlasStore((s) => s.saveViewpoint);
  const restoreViewpoint = useAtlasStore((s) => s.restoreViewpoint);
  const toggleLabels = useAtlasStore((s) => s.toggleLabels);
  const setExplodeAmount = useAtlasStore((s) => s.setExplodeAmount);
  const setClipAxis = useAtlasStore((s) => s.setClipAxis);
  const setClipPosition = useAtlasStore((s) => s.setClipPosition);
  const toggleClipHelper = useAtlasStore((s) => s.toggleClipHelper);
  const triggerCameraPreset = useAtlasStore((s) => s.triggerCameraPreset);
  const triggerScreenshot = useAtlasStore((s) => s.triggerScreenshot);
  const resetView = useAtlasStore((s) => s.resetView);
  const undo = useAtlasStore((s) => s.undo);
  const redo = useAtlasStore((s) => s.redo);
  const toggleBookmark = useLearningStore((s) => s.toggleBookmark);
  const setSearchOpen = useAtlasStore((s) => s.setSearchOpen);
  const setIndexOpen = useAtlasStore((s) => s.setIndexOpen);
  const setInfoOpen = useAtlasStore((s) => s.setInfoOpen);
  const setDissectOpen = useAtlasStore((s) => s.setDissectOpen);
  const setAttributionOpen = useAtlasStore((s) => s.setAttributionOpen);

  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    if (selectedKey) setRecent(keys => [selectedKey, ...keys.filter(key => key !== selectedKey)].slice(0, 6));
  }, [selectedKey]);
  const [query, setQuery] = useState('');
  const [mobileLayersOpen, setMobileLayersOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'overview' | 'bioguide'>('overview');

  const searchResults = useMemo(
    () => searchStructuresWithAliases(query, sex, detailed, detailed ? branch : ''),
    [query, sex, detailed, branch]
  );

  const selectedDetails = useMemo(
    () => (selectedKey ? getRichStructureDetails(selectedKey) : null),
    [selectedKey]
  );

  const structure = selectedDetails?.structure;
  const selectedSystem = structure && (zParts[structure.key]?.[2] ??
    (structure.system === 'muscles' ? 'muscular' :
      ATLAS_SYSTEMS.find(s => s.categories.includes(structure.category))?.id));
  const labTarget = selectedSystem === 'urinary' ? 'renal' : selectedSystem;

  const hoveredDetails = useMemo(
    () => (hoveredKey ? getRichStructureDetails(hoveredKey) : null),
    [hoveredKey]
  );

  const activeSystem = useMemo(
    () => ATLAS_SYSTEMS.find((s) => s.id === activeSystemId) ?? null,
    [activeSystemId]
  );

  const isBookmarked = selectedKey ? bookmarks.includes(selectedKey) : false;

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target?.matches('input, textarea, select, [contenteditable]') ?? false;
      if ((searchOpen || indexOpen || attributionOpen) && e.key !== 'Escape') return;

      if ((e.key === '/' && !inInput) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else if (attributionOpen) setAttributionOpen(false);
        else if (indexOpen) setIndexOpen(false);
        else if (dissectOpen) setDissectOpen(false);
        else if (isolatedKey) toggleIsolate(null);
        else if (infoOpen) setInfoOpen(false);
        return;
      }

      if (!inInput) {
        const key = e.key.toLowerCase();
        if (key === 'r') resetView();
        if (key === 'x') toggleXray();
        if (key === 'l') toggleLabels();
        if (key === 'z' && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    searchOpen,
    attributionOpen,
    indexOpen,
    dissectOpen,
    isolatedKey,
    infoOpen,
    setSearchOpen,
    setAttributionOpen,
    setIndexOpen,
    setDissectOpen,
    toggleIsolate,
    setInfoOpen,
    resetView,
    toggleXray,
    toggleLabels,
    undo,
    redo,
  ]);

  useEffect(() => {
    if (!searchOpen && !indexOpen && !attributionOpen) return;
    const dialog = document.getElementById(searchOpen ? 'atlas-search' : indexOpen ? 'atlas-index' : 'atlas-credits');
    if (!dialog) return;
    const previous = document.activeElement;
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'input:not(:disabled),button:not(:disabled),select:not(:disabled),a[href]'
    )).filter(el => el.getClientRects().length);
    controls()[0]?.focus();
    function trap(event: KeyboardEvent) {
      if (event.key !== 'Tab') return;
      const items = controls();
      if (!items.length) return;
      event.preventDefault();
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = current < 0 ? 0 : (current + (event.shiftKey ? -1 : 1) + items.length) % items.length;
      items[next].focus();
    }
    document.addEventListener('keydown', trap);
    return () => {
      document.removeEventListener('keydown', trap);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true});
    };
  }, [searchOpen, indexOpen, attributionOpen]);

  useEffect(() => {
    if (!searchOpen) {
      setQuery('');
      setBranch('');
    }
  }, [searchOpen]);

  useEffect(() => {
    const { bioGuideKey } = useAtlasStore.getState();
    setInspectorTab(bioGuideKey && bioGuideKey === selectedKey ? 'bioguide' : 'overview');
    if (bioGuideKey !== selectedKey) useAtlasStore.setState({ bioGuideKey: undefined });
  }, [selectedKey]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await rootRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // blocked by browser
    }
  };

  const handlePickStructure = (key: string) => {
    if (isolatedKey) toggleIsolate(null);
    setActiveSystem(null);
    if (key.startsWith('b_') && !detailed) {
      setSex('male'); setDetailed(true);
    } else if (detailed && !zGroups[key] && !zIndex[key]) setDetailed(false);
    const details = getRichStructureDetails(key);
    if (details && details.structure.system !== 'joints') {
      const layer = details.structure.system as LayerKey;
      // Reveal deep internal organs/vessels/nerves cleanly instead of zooming into chest muscles
      if (layer === 'organs' || layer === 'vessels' || layer === 'nerves') {
        setLayers({ skin: false, muscles: false, [layer]: true });
      } else if (!layers[layer]) {
        setLayers({ [layer]: true });
      }
    }
    selectStructure(key, true);
    setSearchOpen(false);
    setIndexOpen(false);
  };

  const handleSelectSystem = (systemId: string) => {
    if (isolatedKey) toggleIsolate(null);
    if (activeSystemId === systemId) {
      setActiveSystem(null);
      return;
    }
    const sys = ATLAS_SYSTEMS.find((s) => s.id === systemId);
    if (!sys) return;
    setLayers({
      skin: sys.id === 'integumentary',
      muscles: sys.defaultLayers.includes('muscles'),
      skeleton: sys.defaultLayers.includes('skeleton'),
      organs: sys.defaultLayers.includes('organs'),
      vessels: sys.defaultLayers.includes('vessels'),
      nerves: sys.defaultLayers.includes('nerves'),
    });
    setActiveSystem(systemId);
    triggerCameraPreset(sys.cameraHint);
    setIndexOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className="relative h-screen w-screen overflow-hidden bg-[#080909] text-[#E8E5DE] select-none"
    >
      {detailed && error && <button type="button" onClick={() => setDetailed(false)}
        className="fixed z-40 top-[58%] left-1/2 -translate-x-1/2 bg-[#922e29] text-white p-3">
        Load original specimen
      </button>}
      <AtlasViewport
        gltf={gltf}
        sex={sex}
        loading={loading}
        progress={progress}
        error={error}
      />

      <div className="fixed left-3 md:left-6 top-15 z-20 flex flex-col items-start gap-1 text-[#E8E5DE] font-mono-sci text-[9px] tracking-widest uppercase">
        {sex === 'male' ? <div className="flex border border-white/20 bg-[#101212]/90" role="group" aria-label="Compare male geometry">
          {['Original','Detailed'].map((label,i) => <button key={label} type="button"
            aria-pressed={detailed === Boolean(i)} onClick={() => setDetailed(Boolean(i))}
            className="px-2.5 py-2 uppercase cursor-pointer aria-pressed:bg-[#942f30]">{label}</button>)}
        </div> : <span>Original · Female</span>}
        <button type="button" className="cursor-pointer bg-[#101212]/80 px-2 py-1 border border-white/20 uppercase" onClick={() => triggerCameraPreset('face')}>Face study</button>
        {detailed && <span className="hidden sm:block text-[#bcb6ac]">{Object.keys(zIndex).length} structures · CC BY 4.0</span>}
      </div>
      {/* Top Floating Instrument Bar */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-3 md:px-6 py-3.5 gap-2">
        <div className="pointer-events-auto flex items-center gap-2 md:gap-4">
          <button
            type="button"
            aria-label="Gallery" onClick={() => setRoute('gallery')}
            className="inline-flex items-center gap-1.5 border border-[#E8E5DE]/16 bg-[#171919]/84 px-2.5 md:px-3 py-2 font-mono-sci text-[9.5px] tracking-[0.14em] uppercase text-[#E8E5DE] hover:border-[#E8E5DE]/45 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Gallery</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute('gallery')}
            className="hidden xl:inline-flex cursor-pointer hover:opacity-80 transition-opacity"
          >
            <BioVerseMark tone="light" compact />
          </button>

          <div
            role="group"
            aria-label="Anatomical specimen"
            className="inline-flex border border-[#E8E5DE]/16 bg-[#171919]/84"
          >
            {(['male', 'female'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setSex(option)}
                className={`px-2.5 py-2 font-mono-sci text-[9px] tracking-[0.13em] uppercase transition-colors cursor-pointer ${
                  sex === option
                    ? 'bg-[#E8E5DE] text-[#080909] font-medium'
                    : 'text-[#9A968E] hover:text-[#E8E5DE]'
                }`}
              >
                {option}
              </button>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-3 border border-[#E8E5DE]/12 bg-[#171919]/80 px-3 py-2 font-mono-sci text-[9px] tracking-[0.14em] uppercase text-[#C4C0B8]">
            <button type="button" onClick={() => setRoute('lab')} className="hover:text-[#E8E5DE] cursor-pointer">
              Sim Lab
            </button>
            <button type="button" onClick={() => setRoute('beyond')} className="hover:text-[#E8E5DE] cursor-pointer">
              Scale
            </button>
            <button type="button" onClick={() => setRoute('learn')} className="hover:text-[#E8E5DE] cursor-pointer">
              Learn
            </button>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 md:gap-2">
          <button
            type="button"
            onClick={() => {
              setIndexOpen(!indexOpen);
              setDissectOpen(false);
            }}
            className={`inline-flex items-center gap-1.5 border px-2.5 md:px-3 py-2 font-mono-sci text-[9.5px] tracking-[0.14em] uppercase transition-colors cursor-pointer ${
              indexOpen || activeSystem
                ? 'border-[#B83232] bg-[#B83232]/20 text-[#E8E5DE]'
                : 'border-[#E8E5DE]/16 bg-[#171919]/84 text-[#E8E5DE] hover:border-[#E8E5DE]/45'
            }`}
          >
            <span className="hidden sm:inline">
              {activeSystem ? `${activeSystem.index} ${activeSystem.name}` : 'Index'}
            </span>
            <span className="sm:hidden">01–11</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDissectOpen(!dissectOpen);
              setIndexOpen(false);
            }}
            title="Cross-section & Exploded View tools"
            className={`inline-flex items-center gap-1.5 border px-2.5 md:px-3 py-2 font-mono-sci text-[9.5px] tracking-[0.14em] uppercase transition-colors cursor-pointer ${
              dissectOpen || clipAxis !== 'none' || explodeAmount > 0
                ? 'border-[#B83232] bg-[#B83232]/20 text-[#E8E5DE]'
                : 'border-[#E8E5DE]/16 bg-[#171919]/84 text-[#E8E5DE] hover:border-[#E8E5DE]/45'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Dissect</span>
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search anatomical structures"
            className="inline-flex items-center gap-1.5 border border-[#E8E5DE]/16 bg-[#171919]/84 px-2.5 md:px-3 py-2 font-mono-sci text-[9.5px] tracking-[0.14em] uppercase text-[#E8E5DE] hover:border-[#E8E5DE]/45 transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={triggerScreenshot}
            title="Export PNG snapshot"
            aria-label="Export screenshot"
            className="hidden sm:inline-flex items-center justify-center border border-[#E8E5DE]/16 bg-[#171919]/84 p-2 text-[#9A968E] hover:text-[#E8E5DE] hover:border-[#E8E5DE]/45 transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setAttributionOpen(true)}
            aria-label="Model attribution and license"
            className="inline-flex items-center justify-center border border-[#E8E5DE]/16 bg-[#171919]/84 p-2 text-[#9A968E] hover:text-[#E8E5DE] hover:border-[#E8E5DE]/45 transition-colors cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Active Filter Status Indicators */}
      {(activeSystem || isolatedKey || multiSelectedKeys.length > 1) && (
        <div className="pointer-events-auto fixed top-36 left-4 md:left-6 z-20 flex flex-wrap items-center gap-2">
          {activeSystem && (
            <button
              type="button"
              onClick={() => setActiveSystem(null)}
              className="inline-flex items-center gap-2 border border-[#B83232]/50 bg-[#171919]/90 px-2.5 py-1 font-mono-sci text-[9px] tracking-[0.14em] uppercase text-[#E8E5DE] hover:bg-[#B83232]/25 cursor-pointer"
            >
              <span className="h-1.5 w-1.5 bg-[#B83232]" />
              <span>System: {activeSystem.name}</span>
              <X className="w-3 h-3 text-[#9A968E]" />
            </button>
          )}
          {isolatedKey && (
            <button
              type="button"
              onClick={() => toggleIsolate(null)}
              className="inline-flex items-center gap-2 border border-[#E8E5DE]/35 bg-[#171919]/90 px-2.5 py-1 font-mono-sci text-[9px] tracking-[0.14em] uppercase text-[#E8E5DE] hover:border-[#B83232] cursor-pointer"
            >
              <Focus className="w-3 h-3 text-[#ff9386]" />
              <span>Isolated · Restore</span>
              <X className="w-3 h-3 text-[#9A968E]" />
            </button>
          )}
          {multiSelectedKeys.length > 1 && (
            <span className="border border-[#E8E5DE]/20 bg-[#171919]/90 px-2.5 py-1 font-mono-sci text-[9px] tracking-[0.12em] uppercase text-[#E8E5DE]">
              {multiSelectedKeys.length} Selected (Shift+Click)
            </span>
          )}
        </div>
      )}

      {/* Virtual Dissection Floating Instrument Drawer (Cross-sections + Exploded View + Undo/Redo) */}
      <AnimatePresence>
        {dissectOpen && (
          <motion.aside
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.22 }}
            aria-label="Virtual dissection tools"
            className="fixed left-3 md:left-6 top-18 z-30 max-h-[calc(100dvh-150px)] overflow-y-auto w-[calc(100vw-24px)] max-w-[300px] border border-[#E8E5DE]/18 bg-[#121414]/94 backdrop-blur-md p-4 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#E8E5DE]/12 pb-3">
              <div>
                <p className="font-mono-sci text-[9px] tracking-[0.18em] uppercase text-[#ff9386]">
                  Dissection Lab
                </p>
                <h2 className="font-display text-sm font-medium text-[#E8E5DE]">
                  Cross-Sections &amp; Separation
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDissectOpen(false)}
                aria-label="Close dissection panel"
                className="text-[#9A968E] hover:text-[#E8E5DE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clipping Plane Selector */}
            <div className="space-y-2.5">
              <p className="font-mono-sci text-[9px] tracking-[0.16em] uppercase text-[#9A968E]">
                Clipping Plane
              </p>
              <div className="grid grid-cols-4 border border-[#E8E5DE]/16">
                {CLIP_AXES.map((axis) => (
                  <button
                    key={axis.id}
                    type="button"
                    onClick={() => setClipAxis(axis.id)}
                    className={`py-1.5 font-mono-sci text-[8.5px] tracking-[0.08em] uppercase transition-colors cursor-pointer ${
                      clipAxis === axis.id
                        ? 'bg-[#B83232] text-[#F2EFE8]'
                        : 'text-[#9A968E] hover:text-[#E8E5DE]'
                    }`}
                  >
                    {axis.label}
                  </button>
                ))}
              </div>

              {clipAxis !== 'none' && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between font-mono-sci text-[9px] text-[#9A968E]">
                    <span>Plane Position</span>
                    <span className="tabular-nums text-[#E8E5DE]">
                      {Math.round(clipPosition * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={clipPosition}
                    onChange={(e) => setClipPosition(Number(e.target.value))}
                    aria-label="Clipping plane position"
                    className="bio-slider"
                  />
                  <label className="flex items-center gap-2 font-mono-sci text-[9px] text-[#9A968E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showClipHelper}
                      onChange={toggleClipHelper}
                      className="accent-[#B83232]"
                    />
                    Show guide plane
                  </label>
                </div>
              )}
            </div>

            {/* Exploded View Slider */}
            <div className="space-y-2.5 pt-2 border-t border-[#E8E5DE]/12">
              <div className="flex items-center justify-between font-mono-sci text-[9px] tracking-[0.14em] uppercase">
                <span className="text-[#9A968E]">Exploded Separation</span>
                <span className="tabular-nums text-[#E8E5DE]">
                  {Math.round(explodeAmount * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={explodeAmount}
                onChange={(e) => setExplodeAmount(Number(e.target.value))}
                aria-label="Exploded view separation"
                className="bio-slider"
              />
            </div>

            {/* Undo / Redo */}
            <div className="flex items-center gap-2 pt-2 border-t border-[#E8E5DE]/12">
              <button
                type="button"
                disabled={historyPast.length === 0}
                onClick={undo}
                className="flex-1 inline-flex items-center justify-center gap-1.5 border border-[#E8E5DE]/18 py-1.5 font-mono-sci text-[9px] uppercase tracking-[0.12em] text-[#E8E5DE] disabled:opacity-35 hover:border-[#B83232] cursor-pointer"
              >
                <Undo2 className="w-3 h-3" /> Undo
              </button>
              <button
                type="button"
                disabled={historyFuture.length === 0}
                onClick={redo}
                className="flex-1 inline-flex items-center justify-center gap-1.5 border border-[#E8E5DE]/18 py-1.5 font-mono-sci text-[9px] uppercase tracking-[0.12em] text-[#E8E5DE] disabled:opacity-35 hover:border-[#B83232] cursor-pointer"
              >
                <Redo2 className="w-3 h-3" /> Redo
              </button>
            </div>

            {/* Phase 9: Rendering Mode */}
            <div className="space-y-2 pt-2 border-t border-[#E8E5DE]/12">
              <p className="font-mono-sci text-[9px] tracking-[0.16em] uppercase text-[#9A968E]">
                Rendering Mode
              </p>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    ['museum', 'Museum'],
                    ['clinical', 'Clinical'],
                    ['xray', 'X-Ray'],
                    ['illustration', 'Illustration'],
                    ['high-contrast', 'High Contrast'],
                  ] as [RenderMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRenderMode(mode)}
                    className={`border py-1.5 font-mono-sci text-[8.5px] uppercase tracking-[0.1em] cursor-pointer ${
                      renderMode === mode
                        ? 'border-[#B83232] bg-[#B83232] text-[#F2EFE8]'
                        : 'border-[#E8E5DE]/16 text-[#9A968E] hover:text-[#E8E5DE]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Phase 18: Graphics Quality */}
            <div className="space-y-2 pt-2 border-t border-[#E8E5DE]/12">
              <p className="font-mono-sci text-[9px] tracking-[0.16em] uppercase text-[#9A968E]">
                Graphics Quality
              </p>
              {recommendedQuality && <p className="text-[11px] text-[#BEBAB2]">Recommended after orbiting: {recommendedQuality === 'low' ? 'Performance' : recommendedQuality}</p>}
              <div className="grid grid-cols-2 border border-[#E8E5DE]/16">
                {(['low', 'balanced', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={graphicsQuality === q}
                    onClick={() => setGraphicsQuality(q)}
                    className={`py-1.5 font-mono-sci text-[8.5px] uppercase cursor-pointer ${
                      graphicsQuality === q
                        ? 'bg-[#E8E5DE] text-[#080909] font-medium'
                        : 'text-[#9A968E] hover:text-[#E8E5DE]'
                    }`}
                  >
                    {q === 'low' ? 'Performance' : q}
                  </button>
                ))}
              </div>
            </div>

            {/* Phase 11: Saved Viewpoints */}
            <div className="space-y-2 pt-2 border-t border-[#E8E5DE]/12">
              <div className="flex items-center justify-between">
                <span className="font-mono-sci text-[9px] tracking-[0.16em] uppercase text-[#9A968E]">
                  Viewpoints
                </span>
                <button
                  type="button"
                  onClick={() => saveViewpoint(activeSystem?.name ?? selectedDetails?.structure.label ?? `View ${savedViewpoints.length + 1}`)}
                  className="border border-[#E8E5DE]/20 px-2 py-0.5 font-mono-sci text-[8.5px] uppercase text-[#E8E5DE] hover:border-[#B83232] cursor-pointer"
                >
                  + Save
                </button>
              </div>
              {savedViewpoints.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {savedViewpoints.map((vp) => (
                    <button
                      key={vp.id}
                      type="button"
                      onClick={() => restoreViewpoint(vp.id)}
                      className="border border-[#E8E5DE]/16 px-2 py-0.5 font-mono-sci text-[8.5px] text-[#C4C0B8] hover:border-[#B83232] hover:text-[#E8E5DE] cursor-pointer"
                    >
                      {vp.name}
                    </button>
                  ))}
                </div>
              )}
              <p className="font-mono-sci text-[8px] tracking-[0.06em] text-[#9A968E]">
                Scale note: source coordinates are metres (Y-up); clinical caliper measurements disabled for decimated meshes.
              </p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Hover Reticle Caption */}
      <AnimatePresence>
        {hoveredDetails && hoveredKey !== selectedKey && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.14 }}
            className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-20 border border-[#E8E5DE]/20 bg-[#080909]/88 px-3.5 py-1.5 backdrop-blur-sm"
          >
            <span className="font-mono-sci text-[10px] tracking-[0.15em] uppercase text-[#E8E5DE] whitespace-nowrap">
              {hoveredDetails.structure.label}
              <span className="text-[#9A968E] ml-2">· {hoveredDetails.structure.system}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contextual Specimen Inspection Plate + Embedded BioGuide */}
      <AnimatePresence>
        {infoOpen && selectedDetails && (
          <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Selected anatomical structure details"
            className="fixed right-3 md:right-6 top-auto max-h-[39dvh] md:top-18 bottom-20 md:bottom-auto md:max-h-[calc(100vh-150px)] w-[calc(100vw-24px)] max-w-[348px] z-30 overflow-y-auto dark-scroll border border-[#E8E5DE]/16 bg-[#171919]/94 backdrop-blur-md p-5"
            style={inspectorTab==='bioguide'?{maxWidth:412,padding:14}:undefined}
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E8E5DE]/12">
              <div className="min-w-0">
                <p className="font-mono-sci text-[9px] tracking-[0.16em] uppercase text-[#ff9386] truncate">
                  {selectedDetails.structure.category} · {zParts[selectedDetails.structure.key]?.[3] ?? selectedDetails.structure.key}
                </p>
                <h2 className="font-display text-xl font-medium tracking-[-0.02em] text-[#E8E5DE] mt-0.5">
                  {selectedDetails.structure.label}
                </h2>
                {selectedDetails.latin && (
                  <p className="font-serif-editorial italic text-base text-[#9A968E]">
                    {selectedDetails.latin}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleBookmark(selectedDetails.structure.key)}
                  aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark structure'}
                  className={`p-1.5 cursor-pointer ${
                    isBookmarked ? 'text-[#ff9386]' : 'text-[#9A968E] hover:text-[#E8E5DE]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  onClick={() => setInfoOpen(false)}
                  aria-label="Close inspection panel"
                  className="text-[#9A968E] hover:text-[#E8E5DE] p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {labTarget && ['cardiovascular','respiratory','digestive','muscular','nervous','renal'].includes(labTarget) &&
              <button className="mt-3 cursor-pointer text-sm text-[#ffa980]" onClick={() => setRoute('lab', labTarget)}>
                Explore physiology ↗
              </button>}
            {/* Plate Tabs: Overview vs Integrated BioGuide */}
            <div className="grid grid-cols-2 border-b border-[#E8E5DE]/12 my-3">
              {(['overview', 'bioguide'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInspectorTab(tab)}
                  className={`py-2 font-mono-sci text-[9.5px] tracking-[0.15em] uppercase border-b-2 transition-colors cursor-pointer ${
                    inspectorTab === tab
                      ? 'border-[#B83232] text-[#E8E5DE]'
                      : 'border-transparent text-[#9A968E] hover:text-[#E8E5DE]'
                  }`}
                >
                  {tab === 'overview' ? 'Overview' : 'BioGuide AI'}
                </button>
              ))}
            </div>

            {inspectorTab === 'overview' ? (
              <div className="space-y-4">
                <div>
                  <p className="font-mono-sci text-[9px] tracking-[0.16em] uppercase text-[#9A968E] mb-1">
                    Anatomical Region
                  </p>
                  <p className="text-xs text-[#E8E5DE]">{selectedDetails.region}</p>
                </div>

                <div>
                  <p className="font-mono-sci text-[9px] tracking-[0.16em] uppercase text-[#9A968E] mb-1">
                    Biological Function
                  </p>
                  <p className="text-xs leading-relaxed text-[#C4C0B8]">
                    {selectedDetails.function}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleIsolate(selectedDetails.structure.key)}
                    className={`flex-1 inline-flex items-center justify-center gap-2 border px-3 py-2 font-mono-sci text-[9.5px] tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                      isolatedKey === selectedDetails.structure.key
                        ? 'border-[#B83232] bg-[#B83232] text-[#F2EFE8]'
                        : 'border-[#E8E5DE]/25 text-[#E8E5DE] hover:border-[#B83232]'
                    }`}
                  >
                    <Focus className="w-3.5 h-3.5" />
                    <span>
                      {isolatedKey === selectedDetails.structure.key ? 'Restore Body' : 'Isolate'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectStructure(selectedDetails.structure.key, true)}
                    className="border border-[#E8E5DE]/20 px-3 py-2 font-mono-sci text-[9.5px] tracking-[0.14em] uppercase text-[#9A968E] hover:text-[#E8E5DE] cursor-pointer"
                  >
                    Refocus
                  </button>
                </div>

                {selectedDetails.related.length > 0 && (
                  <div className="pt-3 border-t border-[#E8E5DE]/12">
                    <p className="font-mono-sci text-[9px] tracking-[0.16em] uppercase text-[#9A968E] mb-2">
                      Related Structures
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedDetails.related.map((relKey) => {
                        const rel = getRichStructureDetails(relKey);
                        if (!rel) return null;
                        return (
                          <button
                            key={relKey}
                            type="button"
                            onClick={() => handlePickStructure(relKey)}
                            className="border border-[#E8E5DE]/16 px-2.5 py-1 font-mono-sci text-[9px] text-[#C4C0B8] hover:border-[#B83232] hover:text-[#E8E5DE] cursor-pointer"
                          >
                            {rel.structure.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="pt-2 border-t border-[#E8E5DE]/10 font-mono-sci text-[8.5px] tracking-[0.08em] text-[#9A968E]">
                  Ref: {selectedDetails.reference}
                </p>
              </div>
            ) : (
              <React.Suspense fallback="Opening BioGuide…">
                <BioGuidePanel key={selectedDetails.structure.key} structureKey={selectedDetails.structure.key} />
              </React.Suspense>
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Slide-Over Atlas System Index (01–11) + Bookmarks */}
      <AnimatePresence>
        {indexOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIndexOpen(false)}
              className="fixed inset-0 z-30 bg-[#080909]/55"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              id="atlas-index" role="dialog" aria-modal="true" aria-label="Anatomical system index"
              className="fixed left-0 top-0 bottom-0 z-40 w-[92vw] max-w-[380px] border-r border-[#E8E5DE]/14 bg-[#0D0F0F] overflow-y-auto dark-scroll flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-5 border-b border-[#E8E5DE]/12">
                <div>
                  <p className="font-mono-sci text-[9.5px] tracking-[0.2em] uppercase text-[#ff9386]">
                    Atlas Index
                  </p>
                  <h2 className="font-display text-lg font-medium text-[#E8E5DE]">
                    Systems 01 — 11
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIndexOpen(false)}
                  aria-label="Close system index"
                  className="text-[#9A968E] hover:text-[#E8E5DE] p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {bookmarks.length > 0 && (
                <div className="px-6 py-3 border-b border-[#E8E5DE]/12 bg-[#141616]">
                  <p className="font-mono-sci text-[9px] tracking-[0.16em] uppercase text-[#ff9386] mb-2">
                    Bookmarked ({bookmarks.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {bookmarks.map((bk) => {
                      const d = getRichStructureDetails(bk);
                      if (!d) return null;
                      return (
                        <button
                          key={bk}
                          type="button"
                          onClick={() => handlePickStructure(bk)}
                          className="border border-[#E8E5DE]/20 px-2 py-0.5 font-mono-sci text-[9px] text-[#E8E5DE] hover:border-[#B83232] cursor-pointer"
                        >
                          {d.structure.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="divide-y divide-[#E8E5DE]/10 flex-1">
                {ATLAS_SYSTEMS.map((sys) => {
                  const isActive = activeSystemId === sys.id;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => handleSelectSystem(sys.id)}
                      className={`w-full text-left px-6 py-3.5 transition-colors cursor-pointer ${
                        isActive ? 'bg-[#B83232]/16' : 'hover:bg-[#171919]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-3">
                          <span
                            className={`font-mono-sci text-[10px] tabular-nums ${
                              isActive ? 'text-[#ff9386]' : 'text-[#9A968E]'
                            }`}
                          >
                            {sys.index}
                          </span>
                          <span className="font-display text-base font-medium text-[#E8E5DE]">
                            {sys.name}
                          </span>
                        </div>
                        <span className="font-mono-sci text-[8.5px] tracking-[0.12em] uppercase text-[#9A968E]">
                          {detailed ? zCoverage[sys.id] + ' parts' : sys.status === 'partial' ? 'Partial' : 'Verified'}
                        </span>
                      </div>
                      <p className="font-serif-editorial italic text-sm text-[#9A968E] ml-7">
                        {sys.latin}
                      </p>
                      <p className="text-[11px] leading-relaxed text-[#9A968E] ml-7 mt-0.5">
                        {detailed ? (sys.id === 'urinary' ? 'Partial · kidneys available in HRA monographs' : sys.summary) : sys.statusNote}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="px-6 py-4 border-t border-[#E8E5DE]/12 font-mono-sci text-[9px] text-[#9A968E]">
                {detailed ? 'BodyParts3D · male · partial systems · bronchial trees, no lung surfaces or facial muscle layer' : sex === 'male'
                  ? `Male: 128 meshes + 12 joints (${VERIFIED_COUNTS.maleCount})`
                  : `Female: 133 meshes + 12 joints (${VERIFIED_COUNTS.femaleCount})`}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Bottom Floating Instrument Dock */}
      <div className="pointer-events-none fixed bottom-4 left-0 right-0 z-30 flex flex-col items-center px-3 md:px-6 gap-2">
        <AnimatePresence>
          {mobileLayersOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="pointer-events-auto lg:hidden w-full max-w-md max-h-[90dvh] overflow-y-auto border border-[#E8E5DE]/18 bg-[#171919]/95 backdrop-blur-md p-3 space-y-3"
            >
              <div className="flex flex-wrap gap-1.5">
                {LAYER_ORDER.map((lk) => {
                  const active = layers[lk];
                  return (
                    <button
                      key={lk}
                      type="button"
                      onClick={() => toggleLayer(lk)}
                      className={`px-2.5 py-1.5 font-mono-sci text-[9.5px] tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#E8E5DE] bg-[#E8E5DE] text-[#080909]'
                          : 'border-[#E8E5DE]/20 text-[#9A968E]'
                      }`}
                    >
                      {detailed && lk === 'nerves' ? 'Central & peripheral nerves' : LAYER_META[lk].label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3 pt-1">
                <span className="font-mono-sci text-[9px] tracking-[0.14em] uppercase text-[#9A968E]">
                  Opacity
                </span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.02}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  aria-label="Model opacity"
                  className="bio-slider flex-1"
                />
                <span className="font-mono-sci text-[9px] text-[#E8E5DE] w-8 text-right tabular-nums">
                  {Math.round(opacity * 100)}%
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pointer-events-auto flex items-center border border-[#E8E5DE]/16 bg-[#171919]/88 backdrop-blur-md divide-x divide-[#E8E5DE]/12 max-w-full overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setMobileLayersOpen((v) => !v)}
            className={`lg:hidden inline-flex items-center gap-1.5 px-2.5 py-2.5 font-mono-sci text-[9px] tracking-[0.12em] uppercase cursor-pointer ${
              mobileLayersOpen ? 'text-[#ff9386]' : 'text-[#E8E5DE]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Layers</span>
          </button>

          <div className="hidden lg:flex items-center px-1.5 py-1 gap-0.5">
            {LAYER_ORDER.map((lk) => {
              const active = layers[lk];
              return (
                <button
                  key={lk}
                  type="button"
                  onClick={() => toggleLayer(lk)}
                  className={`px-2 py-1.5 font-mono-sci text-[9px] tracking-[0.11em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-[#E8E5DE] bg-[#E8E5DE]/12'
                      : 'text-[#9A968E]/65 hover:text-[#E8E5DE]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`h-1 w-1 ${active ? 'bg-[#B83232]' : 'bg-[#9A968E]/30'}`} />
                    {detailed && lk === 'nerves' ? 'Neural' : LAYER_META[lk].label.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center px-1 py-1">
            {CAMERA_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => triggerCameraPreset(p.id)}
                aria-label={p.id === 'fit' ? 'Fit to view' : `${p.label} view`}
                title={`${p.label} view`}
                className="px-2 py-1.5 font-mono-sci text-[9px] tracking-[0.1em] uppercase text-[#9A968E] hover:text-[#E8E5DE] cursor-pointer"
              >
                <span className="hidden sm:inline">{p.label}</span>
                <span className="sm:hidden">{p.short}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 px-2 py-1">
            <button
              type="button"
              onClick={toggleLabels}
              aria-pressed={showLabels} title="Toggle anatomical pins (L)"
              className={`inline-flex items-center gap-1 px-1.5 py-1.5 font-mono-sci text-[9px] uppercase cursor-pointer ${
                showLabels ? 'text-[#ff9386]' : 'text-[#9A968E] hover:text-[#E8E5DE]'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Pins</span>
            </button>

            <button
              type="button"
              onClick={toggleXray}
              aria-pressed={xray} title="Toggle X-Ray mode (X)"
              className={`inline-flex items-center gap-1 px-1.5 py-1.5 font-mono-sci text-[9px] uppercase cursor-pointer ${
                xray ? 'text-[#ff9386]' : 'text-[#9A968E] hover:text-[#E8E5DE]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">X-Ray</span>
            </button>

            <div className="hidden md:flex items-center w-20 pl-1">
              <input
                type="range"
                min={0.12}
                max={1}
                step={0.02}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                aria-label="Anatomical opacity"
                className="bio-slider"
              />
            </div>
          </div>

          <div className="flex items-center px-1 py-1">
            <button
              type="button"
              onClick={resetView}
              title="Reset view (R)"
              aria-label="Reset camera and layers"
              className="p-2 text-[#9A968E] hover:text-[#E8E5DE] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              title="Toggle fullscreen"
              aria-label="Toggle fullscreen"
              className="p-2 text-[#9A968E] hover:text-[#E8E5DE] cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Search Palette with Aliases */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 z-50 flex items-start justify-center bg-[#080909]/70 pt-20 px-4 backdrop-blur-sm"
          >
            <motion.div
              id="atlas-search" role="dialog" aria-modal="true" aria-label="Structure search"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg border border-[#E8E5DE]/20 bg-[#121414]"
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E8E5DE]/12">
                <Search className="w-4 h-4 text-[#9A968E]" />
                <input
                  ref={searchInputRef} aria-label="Structure name"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search heart, windpipe, collarbone, femur, uterus..."
                  className="flex-1 bg-transparent text-sm text-[#E8E5DE] placeholder:text-[#9A968E]/60 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="text-[#9A968E] hover:text-[#E8E5DE] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {detailed && <select aria-label="Filter by system" className="w-full bg-[#171919] text-sm text-[#E8E5DE] p-3" value={branch} onChange={e => setBranch(e.target.value)}>
                <option value="">All anatomical systems</option>
                {ATLAS_SYSTEMS.map(s => <option key={s.id} value={s.id}>{s.name} · {zCoverage[s.id]}</option>)}
              </select>}
              {!query && !branch && recent.some(key => detailed ? Boolean(zIndex[key] || zGroups[key]) : !zIndex[key]) && (
                <div className="flex flex-wrap gap-2 border-b border-white/10 px-4 py-2 text-xs text-[#C7BFB3]">
                  <span>Recent:</span>
                  {recent.filter(key => detailed ? Boolean(zIndex[key] || zGroups[key]) : !zIndex[key]).map(key => (
                    <button key={key} type="button" className="underline" onClick={() => handlePickStructure(key)}>
                      {(zIndex[key] ?? ANATOMY_BY_KEY[key])?.label ?? key}
                    </button>
                  ))}
                </div>
              )}
              {searchResults.length ? (
                <StructureResults key={branch + ':' + query} rows={searchResults} pick={handlePickStructure} />
              ) : (
                <p className="px-4 py-8 text-center text-xs text-[#9A968E]">
                  No matching structure in {sex} specimen
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attribution & License Modal */}
      <AnimatePresence>
        {attributionOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAttributionOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080909]/72 p-4 backdrop-blur-sm"
          >
            <motion.div
              id="atlas-credits" role="dialog" aria-modal="true" aria-label="Provenance and licensing"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md border border-[#E8E5DE]/20 bg-[#121414] p-6 space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono-sci text-[9.5px] tracking-[0.18em] uppercase text-[#ff9386]">
                    Provenance &amp; Licensing
                  </p>
                  <h2 className="font-display text-lg font-medium text-[#E8E5DE] mt-1">
                    Verified Anatomical Assets
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAttributionOpen(false)}
                  aria-label="Close attribution modal"
                  className="text-[#9A968E] hover:text-[#E8E5DE] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs leading-relaxed text-[#C4C0B8]">{ATTRIBUTION}</p>
              <p className="text-xs text-[#E8E5DE]">BodyParts3D © The Database Center for Life Science · adapted under CC BY 4.0. Visible Human inputs: Courtesy of the U.S. National Library of Medicine. Not current NLM data; no endorsement. <a className="underline" href="/anatomy-credits.txt">Full credits and changes</a></p>
              <div className="border-t border-[#E8E5DE]/12 pt-3 space-y-1 font-mono-sci text-[9.5px] text-[#9A968E]">
                <p>Package: open-anatomy-3d v0.1.0 (MIT AND CC-BY-4.0)</p>
                <p>BodyParts3D male: 16.14 MB · 1,648 selectable meshes</p>
                <p>Original male GLB: 7.61 MB · 128 meshes + 12 joints</p>
                <p>Female GLB: 8.13 MB · 133 meshes + 12 joints</p>
                <p className="pt-2 text-[#E8E5DE]/70">
                  Educational visualization only — not for diagnosis or clinical use.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
