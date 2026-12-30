import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Pause, Play, ArrowRight } from 'lucide-react';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BioVerseMark } from './BioVerseMark';
import { GallerySpecimenCanvas } from './three/GallerySpecimenCanvas';
import { HeartShowcaseCanvas } from './three/HeartShowcaseCanvas';
import {
  ATLAS_SYSTEMS,
  ATTRIBUTION,
  type LayerKey,
} from '../data/anatomyData';
import { useAtlasStore } from '../store/useAtlasStore';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface LandingExhibitionProps {
  gltf: GLTF | null;
  loading: boolean;
  progress: number;
  error: string | null;
}

const REVEAL_STAGES: {
  id: string;
  index: string;
  title: string;
  latin: string;
  metric: string;
  description: string;
  layer: LayerKey;
  progressValue: number;
}[] = [
  {
    id: 'skin',
    index: '01',
    title: 'Human Form',
    latin: 'Homo sapiens · Stratum externum',
    metric: '128 Male / 133 Female Meshes',
    description:
      'A translucent outer envelope framing the osseous scaffold and central vascular axis beneath.',
    layer: 'skin',
    progressValue: 0.0,
  },
  {
    id: 'muscles',
    index: '02',
    title: 'Musculature',
    latin: 'Musculi skeletales',
    metric: '41 Muscle Mesh Groups',
    description:
      'Layered striated muscle groups arranged along lines of tension to produce posture, locomotion, and respiratory mechanics.',
    layer: 'muscles',
    progressValue: 0.25,
  },
  {
    id: 'skeleton',
    index: '03',
    title: 'Skeleton',
    latin: 'Systema skeletale',
    metric: '28 Osseous Assemblies · 12 Joints',
    description:
      'Twenty-eight grouped osseous assemblies and twelve joint centers establishing the load-bearing architecture of the frame.',
    layer: 'skeleton',
    progressValue: 0.5,
  },
  {
    id: 'organs',
    index: '04',
    title: 'Internal Organs',
    latin: 'Viscera et Encephalon',
    metric: '34 Male / 39 Female Organ Meshes',
    description:
      'Cranial, thoracic, abdominal, and pelvic organs nestled within protective cavities to sustain metabolic life.',
    layer: 'organs',
    progressValue: 0.75,
  },
  {
    id: 'vessels',
    index: '05',
    title: 'Circulatory System',
    latin: 'Vasa sanguinea',
    metric: '22 Vascular Conduits + Heart',
    description:
      'Major arterial and venous conduits radiating from the heart through every anatomical quadrant.',
    layer: 'vessels',
    progressValue: 1.0,
  },
];

const MICROSCOPIC_SCALES = [
  {
    index: 'A',
    scale: '10⁻¹ m',
    name: 'Heart Chambers',
    latin: 'Atria et Ventriculi',
    note: 'Interior myocardial trabeculae, papillary muscles, and four one-way valve planes driving pressure cycles.',
    status: 'Scheduled · Phase 3',
  },
  {
    index: 'B',
    scale: '10⁻³ m',
    name: 'Blood Vessels',
    latin: 'Arteriolae et Capillaria',
    note: 'Endothelial linings, smooth-muscle tunica media, and erythrocyte laminar flow across branching lumens.',
    status: 'Scheduled · Phase 3',
  },
  {
    index: 'C',
    scale: '10⁻⁴ m',
    name: 'Lung Alveoli',
    latin: 'Alveoli pulmonis',
    note: 'Thin gas-exchange sacs enveloped by capillary networks where oxygen diffuses into hemoglobin.',
    status: 'Scheduled · Phase 3',
  },
  {
    index: 'D',
    scale: '10⁻⁵ m',
    name: 'Neurons',
    latin: 'Neura et Synapses',
    note: 'Myelinated axons conducting saltatory action potentials across electrochemical synaptic clefts.',
    status: 'Scheduled · Phase 3',
  },
  {
    index: 'E',
    scale: '10⁻⁵ m',
    name: 'Muscle Fibers',
    latin: 'Myofibrillae · Sarcomera',
    note: 'Repeating actin-myosin filaments sliding inward during calcium-triggered cross-bridge cycling.',
    status: 'Scheduled · Phase 3',
  },
  {
    index: 'F',
    scale: '10⁻⁶ m',
    name: 'Cellular Structures',
    latin: 'Organella',
    note: 'Mitochondrial membranes, nuclear pores, and rough endoplasmic networks organizing protein synthesis.',
    status: 'Scheduled · Phase 3',
  },
];

export const LandingExhibition: React.FC<LandingExhibitionProps> = ({
  gltf,
  loading,
  progress,
  error,
}) => {
  const enterAtlas = useAtlasStore((s) => s.enterAtlas);
  const setRoute = useAtlasStore((s) => s.setRoute);
  const reducedMotion = useReducedMotion();

  const exhibitRef = useRef<HTMLDivElement>(null);
  const heartSectionRef = useRef<HTMLElement>(null);
  const layerProgressRef = useRef<number>(0);

  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [manualStage, setManualStage] = useState<number | null>(null);
  const [heartPlaying, setHeartPlaying] = useState(true);
  const [heartBpm, setHeartBpm] = useState(68);
  const [scrolledHeader, setScrolledHeader] = useState(false);
  const [heroInView, setHeroInView] = useState(true);
  const [heartInView, setHeartInView] = useState(false);

  // Pause offscreen WebGL canvases to avoid unnecessary GPU work across scrolled scenes
  useEffect(() => {
    const heroEl = exhibitRef.current;
    const heartEl = heartSectionRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === heroEl) setHeroInView(entry.isIntersecting);
          if (entry.target === heartEl) setHeartInView(entry.isIntersecting);
        }
      },
      { rootMargin: '120px 0px', threshold: 0.01 }
    );
    if (heroEl) observer.observe(heroEl);
    if (heartEl) observer.observe(heartEl);
    return () => observer.disconnect();
  }, []);

  // Subtle header solid surface after initial scroll
  useEffect(() => {
    const onScroll = () => setScrolledHeader(window.scrollY > 48);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // GSAP ScrollTrigger synchronizes Scene 01–02 layer peeling with scroll progress
  useEffect(() => {
    const el = exhibitRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.35,
        onUpdate: (self) => {
          setManualStage(null);
          const p = self.progress;
          layerProgressRef.current = p;

          let idx = 0;
          if (p >= 0.8) idx = 4;
          else if (p >= 0.6) idx = 3;
          else if (p >= 0.4) idx = 2;
          else if (p >= 0.2) idx = 1;
          setActiveStageIdx(idx);
        },
      });
    }, el);

    return () => ctx.revert();
  }, [reducedMotion]);

  const handleStageSelect = (idx: number) => {
    const stage = REVEAL_STAGES[idx];
    setActiveStageIdx(idx);
    setManualStage(stage.progressValue);
    layerProgressRef.current = stage.progressValue;
  };

  const activeStage = REVEAL_STAGES[activeStageIdx];

  return (
    <div className="min-h-screen w-full bg-[#F2EFE8] text-[#101010] selection:bg-[#B83232] selection:text-[#F2EFE8]">
      {/* Fixed Gallery Header */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-300 ${
          scrolledHeader
            ? 'bg-[#F2EFE8]/92 backdrop-blur-sm border-b border-[#101010]/12'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1480px] items-center justify-between px-5 md:px-10">
          <a href="#scene-01" className="hover:opacity-80 transition-opacity">
            <BioVerseMark tone="dark" />
          </a>

          <nav
            aria-label="Exhibition modules"
            className="hidden lg:flex items-center gap-6 font-mono-sci text-[10px] tracking-[0.15em] uppercase text-[#5E5951]"
          >
            <button type="button" onClick={() => setRoute('lab')} className="hover:text-[#101010] transition-colors cursor-pointer">
              Sim Lab
            </button>
            <button type="button" onClick={() => setRoute('beyond')} className="hover:text-[#101010] transition-colors cursor-pointer">
              Scale
            </button>
            <button type="button" onClick={() => setRoute('journeys')} className="hover:text-[#101010] transition-colors cursor-pointer">
              Journeys
            </button>
            <button type="button" onClick={() => setRoute('organs', 'heart')} className="hover:text-[#101010] transition-colors cursor-pointer">
              Organs
            </button>
            <button type="button" onClick={() => setRoute('disease')} className="hover:text-[#101010] transition-colors cursor-pointer">
              Compare
            </button>
            <button type="button" onClick={() => setRoute('learn')} className="hover:text-[#101010] transition-colors cursor-pointer">
              Learn
            </button>
            <button type="button" onClick={() => setRoute('exam')} className="hover:text-[#101010] transition-colors cursor-pointer">
              Practical
            </button>
          </nav>

          <button type="button" onClick={() => setRoute('exam')} className="lg:hidden font-mono-sci text-[10px] uppercase tracking-wider px-1 py-3 cursor-pointer">
            Practical
          </button>
          <button
            type="button"
            onClick={() => enterAtlas()}
            className="group inline-flex items-center gap-1 sm:gap-2 border border-[#101010] px-2 sm:px-4 py-2 font-mono-sci text-[10px] tracking-[0.1em] sm:tracking-[0.16em] uppercase text-[#101010] hover:bg-[#101010] hover:text-[#F2EFE8] transition-colors cursor-pointer"
          >
            <span>Enter Atlas</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>
      </header>

      {/* =================================================================
          SCENES 01 & 02 — Pinned Specimen Chamber (The Human → Beneath the Surface)
         ================================================================= */}
      <div
        ref={exhibitRef}
        id="scene-01"
        className={`relative w-full gallery-grain ${reducedMotion ? 'min-h-screen' : 'min-h-[340vh]'}`}
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          {/* Subtle architectural registration hairlines */}
          <div className="pointer-events-none absolute inset-x-0 top-16 h-px bg-[#101010]/8" />
          <div className="pointer-events-none absolute left-5 md:left-10 top-16 bottom-0 w-px bg-[#101010]/6" />
          <div className="pointer-events-none absolute right-5 md:right-10 top-16 bottom-0 w-px bg-[#101010]/6" />

          {/* Background Specimen 3D Viewport — full visual dominance */}
          <div className="absolute inset-0 top-12 bottom-[42%] md:top-0 md:bottom-0 md:left-[26%] flex items-center justify-center">
            {loading && !gltf && (
              <div role="status" className="flex flex-col items-center justify-center text-center px-6">
                <span className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#5E5951] mb-3">
                  Preparing Anatomical Specimen
                </span>
                <div className="w-48 h-px bg-[#101010]/15 relative overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#B83232] transition-all duration-200"
                    style={{ width: `${Math.max(4, progress)}%` }}
                  />
                </div>
                <span className="font-mono-sci text-[10px] text-[#5E5951] mt-2 tabular-nums">
                  {progress}%
                </span>
              </div>
            )}

            {error && (
              <div role="alert" className="max-w-sm border border-[#B83232]/30 bg-[#E6DFD2] p-6 text-center">
                <p className="font-mono-sci text-[10px] tracking-[0.18em] uppercase text-[#a52c2c] mb-2">
                  Specimen Load Error
                </p>
                <p className="text-xs text-[#5E5951]">{error}</p>
              </div>
            )}

            {gltf && (
              <div className="h-full w-full max-w-[980px]">
                <GallerySpecimenCanvas
                  gltf={gltf}
                  progressRef={layerProgressRef}
                  manualStage={manualStage}
                  reducedMotion={reducedMotion}
                  active={heroInView}
                />
              </div>
            )}
          </div>

          {/* Foreground Editorial Overlay — Left Aligned Asymmetric Composition */}
          <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1480px] flex-col justify-between px-5 md:px-10 pt-24 pb-8 md:pb-12">
            {/* Top-left museum plate metadata */}
            <div className="flex items-start justify-between">
              <div className="hidden md:flex items-center gap-3 font-mono-sci text-[10px] tracking-[0.18em] uppercase text-[#5E5951]">
                <span className="inline-block h-1.5 w-1.5 bg-[#B83232]" />
                <span>Specimen 01 · Homo sapiens</span>
              </div>

              <div className="hidden md:flex flex-col items-end font-mono-sci text-[10px] tracking-[0.14em] uppercase text-[#5E5951]">
                <span>128 Meshes (M) · 133 (F)</span>
                <span className="text-[#101010]/45">BodyParts3D · CC BY 4.0</span>
              </div>
            </div>

            {/* Middle/Bottom Asymmetric Content Switching cleanly between Hero & Layer Caption */}
            <div className="grid grid-cols-1 md:grid-cols-12 items-end md:items-center gap-4 md:gap-6 mt-auto md:my-0">
              <div className="md:col-span-6 lg:col-span-5 pointer-events-auto">
                {activeStageIdx === 0 && manualStage === null ? (
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="bg-[#F2EFE8]/94 md:bg-transparent border-t border-[#101010]/14 md:border-t-0 backdrop-blur-[4px] md:backdrop-blur-none p-5 pb-4 md:p-0 -mx-5 md:mx-0"
                  >
                    <p className="font-serif-editorial italic text-base md:text-lg lg:text-xl text-[#a52c2c] mb-2 max-w-[260px] lg:max-w-none">
                      An extraordinary journey inside the ordinary human.
                    </p>
                    <h1 className="font-display text-[clamp(3.1rem,8.2vw,6.8rem)] font-medium leading-[0.88] tracking-[-0.045em] uppercase text-[#101010]">
                      The Universe
                      <br />
                      Within.
                    </h1>
                    <p className="mt-5 max-w-sm text-sm md:text-[15px] leading-relaxed text-[#4E4942]">
                      Discover the remarkable systems that make you human — rendered directly from
                      verified open-access anatomical meshes.
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => enterAtlas()}
                        className="group inline-flex items-center gap-3 bg-[#101010] px-6 py-3.5 font-mono-sci text-[11px] tracking-[0.16em] uppercase text-[#F2EFE8] hover:bg-[#B83232] transition-colors cursor-pointer"
                      >
                        <span>Enter the Atlas</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                      </button>

                      <a
                        href="#scene-02"
                        className="inline-flex items-center gap-2 border-b border-[#101010]/35 pb-1 font-mono-sci text-[10px] tracking-[0.16em] uppercase text-[#101010] hover:border-[#B83232] hover:text-[#a52c2c] transition-colors"
                      >
                        Scroll to dissect
                      </a>
                    </div>
                  </motion.div>
                ) : (
                  <div
                    id="scene-02"
                    className="relative bg-[#F2EFE8]/85 md:bg-transparent backdrop-blur-[2px] md:backdrop-blur-none border-t border-[#101010]/22 pt-5 pr-4 pb-3 md:pb-2 md:pr-6"
                  >
                    <span
                      aria-hidden="true"
                      className="hidden md:block font-display text-[clamp(5.5rem,9vw,8.5rem)] font-medium leading-none tracking-[-0.05em] text-[#101010]/[0.06] select-none -mb-6"
                    >
                      {activeStage.index}
                    </span>
                    <div className="relative flex items-center gap-3 font-mono-sci text-[10px] tracking-[0.18em] uppercase text-[#a52c2c] mb-2">
                      <span>Scene 02 — Beneath the Surface</span>
                      <span className="text-[#101010]/35">/</span>
                      <span>Layer {activeStage.index} of 05</span>
                    </div>
                    <h2 className="relative font-display text-3xl md:text-5xl font-medium tracking-[-0.03em] uppercase text-[#101010]">
                      {activeStage.title}
                    </h2>
                    <p className="relative font-serif-editorial italic text-lg md:text-xl text-[#5E5951] mt-1">
                      {activeStage.latin}
                    </p>
                    <p className="relative mt-3 max-w-md text-xs md:text-sm leading-relaxed text-[#4E4942]">
                      {activeStage.description}
                    </p>
                    <div className="relative mt-4 pt-3 border-t border-[#101010]/12 flex flex-wrap items-center justify-between gap-4 max-w-md">
                      <span className="font-mono-sci text-[9.5px] tracking-[0.14em] uppercase text-[#5E5951]">
                        {activeStage.metric}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          enterAtlas({
                            layers: { [activeStage.layer]: true },
                          })
                        }
                        className="inline-flex items-center gap-2 border-b border-[#101010]/35 pb-0.5 font-mono-sci text-[10px] tracking-[0.15em] uppercase text-[#101010] hover:border-[#B83232] hover:text-[#a52c2c] transition-colors cursor-pointer"
                      >
                        <span>Isolate in Atlas</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Right-aligned minimal layer dissection strip (interactive & reduced-motion friendly) */}
              <div className="md:col-span-6 lg:col-span-7 flex md:justify-end pointer-events-auto">
                <div
                  role="tablist"
                  aria-label="Anatomical layers"
                  className="flex flex-wrap md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-3 md:gap-2 bg-[#F2EFE8]/92 md:bg-transparent border-t md:border-t-0 md:border-r border-[#101010]/16 px-5 md:px-0 py-2.5 md:py-0 md:pr-4 -mx-5 md:mx-0"
                >
                  {REVEAL_STAGES.map((stage, idx) => {
                    const isActive = idx === activeStageIdx;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => handleStageSelect(idx)}
                        className={`group flex items-center gap-2.5 font-mono-sci text-[10px] tracking-[0.15em] uppercase transition-colors cursor-pointer ${
                          isActive
                            ? 'text-[#101010] font-medium'
                            : 'text-[#5E5951]/75 hover:text-[#101010]'
                        }`}
                      >
                        <span className="hidden md:inline">{stage.title}</span>
                        <span
                          className={`tabular-nums ${
                            isActive ? 'text-[#a52c2c] font-semibold' : 'text-[#5E5951]/75'
                          }`}
                        >
                          {stage.index}
                        </span>
                        <span
                          className={`hidden md:inline-block h-px transition-all ${
                            isActive ? 'w-6 bg-[#B83232]' : 'w-2 bg-[#101010]/20 group-hover:w-4'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Anchor target for direct navigation to Scene 02 when reduced-motion is enabled */}
      {!reducedMotion && <div id="scene-02-anchor" className="sr-only" />}

      {/* =================================================================
          SCENE 03 — The Living Systems (Asymmetric Spatial Exhibition)
         ================================================================= */}
      <section
        id="scene-03"
        className="relative w-full bg-[#E6DFD2] border-t border-[#101010]/14 py-20 md:py-28"
      >
        <div className="mx-auto max-w-[1480px] px-5 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-[#101010]/16 items-end">
            <div className="lg:col-span-7">
              <p className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#a52c2c] mb-3">
                Scene 03 · Anatomical Index
              </p>
              <h2 className="font-display text-[clamp(2.4rem,5.4vw,4.6rem)] font-medium leading-[0.94] tracking-[-0.04em] uppercase">
                The Living
                <br />
                Systems
              </h2>
            </div>
            <div className="lg:col-span-5 lg:pb-1">
              <p className="text-sm md:text-[15px] leading-relaxed text-[#4E4942] max-w-md">
                Eleven canonical systems indexed against our verified{' '}
                <span className="font-mono-sci text-xs">open-anatomy-3d</span> dataset. Partial
                datasets are clearly noted rather than embellished.
              </p>
            </div>
          </div>

          {/* Asymmetric museum exhibition ledger (deliberately NOT a 3-column card grid) */}
          <div className="divide-y divide-[#101010]/14">
            {ATLAS_SYSTEMS.map((sys, i) => {
              const offsetClass =
                i % 3 === 1 ? 'lg:pl-16' : i % 3 === 2 ? 'lg:pl-32' : '';

              return (
                <article
                  key={sys.id}
                  className={`group grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 py-7 md:py-8 items-baseline transition-colors hover:bg-[#F2EFE8]/60 px-2 md:px-4 -mx-2 md:-mx-4 ${offsetClass}`}
                >
                  <div className="md:col-span-1 font-mono-sci text-xs tracking-[0.14em] text-[#a52c2c] tabular-nums">
                    {sys.index}
                  </div>

                  <div className="md:col-span-3">
                    <h3 className="font-display text-2xl md:text-[26px] font-medium tracking-[-0.025em] text-[#101010]">
                      {sys.name}
                    </h3>
                    <p className="font-serif-editorial italic text-base text-[#5E5951]">
                      {sys.latin}
                    </p>
                  </div>

                  <div className="md:col-span-5">
                    <p className="text-sm leading-relaxed text-[#4E4942]">{sys.summary}</p>
                    <p className="mt-2 font-mono-sci text-[9.5px] tracking-[0.1em] uppercase text-[#5E5951]">
                      {sys.status === 'partial' ? 'Partial coverage · ' : 'Verified · '}
                      {sys.statusNote}
                    </p>
                  </div>

                  <div className="md:col-span-3 flex md:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const layerMap: Partial<Record<LayerKey, boolean>> = {};
                        for (const lk of sys.defaultLayers) layerMap[lk] = true;
                        enterAtlas({ systemId: sys.id, layers: layerMap });
                      }}
                      className="inline-flex items-center gap-2 border-b border-[#101010]/25 pb-1 font-mono-sci text-[10px] tracking-[0.16em] uppercase text-[#101010] group-hover:border-[#B83232] group-hover:text-[#a52c2c] transition-colors cursor-pointer"
                    >
                      <span>Inspect System</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================
          SCENE 04 — Inside the Heart (Environment B: Dark Specimen Chamber)
         ================================================================= */}
      <section
        ref={heartSectionRef}
        id="scene-04"
        className="relative w-full bg-[#080909] text-[#E8E5DE] py-20 md:py-28 overflow-hidden"
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 52% 60% at 62% 50%, rgba(184, 50, 50, 0.08) 0%, rgba(8, 9, 9, 0) 72%)',
          }}
        />

        <div className="relative mx-auto max-w-[1480px] px-5 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center min-h-[72vh]">
            <div className="lg:col-span-5 space-y-6">
              <div className="flex items-center gap-3 font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#ff9386]">
                <span className="inline-block h-1.5 w-1.5 bg-[#B83232]" />
                <span>Scene 04 · Specimen Isolation</span>
              </div>

              <div>
                <h2 className="font-display text-[clamp(2.5rem,5.2vw,4.5rem)] font-medium leading-[0.92] tracking-[-0.04em] uppercase">
                  Inside the
                  <br />
                  Heart
                </h2>
                <p className="font-serif-editorial italic text-xl text-[#9A968E] mt-2">
                  Cor · Arteriae coronariae · Aorta
                </p>
              </div>

              <p className="text-sm md:text-[15px] leading-relaxed text-[#C4C0B8] max-w-md">
                Isolated directly from our verified human anatomy dataset: the myocardium draped in
                coronary vessels, anchored to the aortic arch, pulmonary trunk, and superior and
                inferior venae cavae.
              </p>

              {/* Honest Educational Controls */}
              <div className="border-t border-b border-[#E8E5DE]/14 py-5 space-y-4 max-w-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono-sci text-[10px] tracking-[0.16em] uppercase text-[#9A968E]">
                    Illustrative Pulse
                  </span>
                  <span className="font-mono-sci text-xs tracking-[0.1em] text-[#E8E5DE] tabular-nums">
                    {heartBpm} BPM
                  </span>
                </div>

                <input
                  type="range"
                  min={48}
                  max={120}
                  step={1}
                  value={heartBpm}
                  onChange={(e) => setHeartBpm(Number(e.target.value))}
                  aria-label="Illustrative heart rate in beats per minute"
                  className="bio-slider"
                />

                <div className="flex items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => setHeartPlaying((p) => !p)}
                    className="inline-flex items-center gap-2 border border-[#E8E5DE]/25 px-3.5 py-2 font-mono-sci text-[10px] tracking-[0.15em] uppercase text-[#E8E5DE] hover:border-[#B83232] hover:bg-[#B83232]/15 transition-colors cursor-pointer"
                  >
                    {heartPlaying ? (
                      <>
                        <Pause className="w-3 h-3" /> Pause Pulse
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" /> Resume Pulse
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      enterAtlas({
                        systemId: 'cardiovascular',
                        selectedKey: 'heart',
                        layers: { organs: true, vessels: true },
                      })
                    }
                    className="inline-flex items-center gap-2 font-mono-sci text-[10px] tracking-[0.15em] uppercase text-[#E8E5DE] border-b border-[#E8E5DE]/35 pb-0.5 hover:text-[#ff9386] hover:border-[#B83232] transition-colors cursor-pointer"
                  >
                    <span>Inspect in Atlas</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <p className="font-mono-sci text-[9.5px] leading-relaxed tracking-[0.08em] uppercase text-[#9A968E] max-w-sm">
                Limitation note: Simplified educational animation applied to the exterior cardiac
                mesh. Not clinically validated physiology. Chamber dissection &amp; directional
                circulation are scheduled for Phase 3.
              </p>
            </div>

            <div className="lg:col-span-7 relative h-[420px] sm:h-[520px] lg:h-[620px] w-full">
              {/* Hairline viewfinder ticks */}
              <div className="pointer-events-none absolute top-0 left-0 w-6 h-6 border-t border-l border-[#E8E5DE]/25" />
              <div className="pointer-events-none absolute top-0 right-0 w-6 h-6 border-t border-r border-[#E8E5DE]/25" />
              <div className="pointer-events-none absolute bottom-0 left-0 w-6 h-6 border-b border-l border-[#E8E5DE]/25" />
              <div className="pointer-events-none absolute bottom-0 right-0 w-6 h-6 border-b border-r border-[#E8E5DE]/25" />

              {gltf ? (
                <HeartShowcaseCanvas
                  gltf={gltf}
                  bpm={heartBpm}
                  playing={heartPlaying}
                  reducedMotion={reducedMotion}
                  active={heartInView}
                />
              ) : (
                <div className="flex h-full items-center justify-center font-mono-sci text-[10px] tracking-[0.18em] uppercase text-[#9A968E]">
                  Awaiting verified cardiac mesh...
                </div>
              )}

              <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between font-mono-sci text-[9.5px] tracking-[0.14em] uppercase text-[#9A968E]">
                <span>Drag to rotate specimen</span>
                <span>Key: heart + coronary_arteries + aorta</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          SCENE 05 — The Microscopic World (Honest Biological Scale Preview)
         ================================================================= */}
      <section
        id="scene-05"
        className="relative w-full bg-[#F2EFE8] text-[#101010] border-t border-[#101010]/14 py-20 md:py-28"
      >
        <div className="mx-auto max-w-[1480px] px-5 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-[#101010]/16 items-end">
            <div className="lg:col-span-7">
              <p className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#a52c2c] mb-3">
                Scene 05 · Environment C Preview · Beyond the Visible
              </p>
              <h2 className="font-display text-[clamp(2.3rem,5vw,4.3rem)] font-medium leading-[0.94] tracking-[-0.04em] uppercase">
                The Microscopic
                <br />
                World
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm leading-relaxed text-[#4E4942] max-w-md">
                Moving downward from macro anatomy across six orders of magnitude. To preserve
                scientific integrity, interactive cellular 3D scenes are held until verified
                microscopic assets and simulation solvers arrive in Phase 3.
              </p>
            </div>
          </div>

          {/* Typographic Scale Ruler */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-0 border-t border-[#101010]/14">
            {MICROSCOPIC_SCALES.map((item) => (
              <div
                key={item.name}
                className="border-b border-[#101010]/14 py-8 flex flex-col justify-between min-h-[210px]"
              >
                <div>
                  <div className="flex items-center justify-between font-mono-sci text-[10px] tracking-[0.16em] uppercase text-[#5E5951] mb-5">
                    <span>Plate {item.index}</span>
                    <span className="text-[#a52c2c] font-medium">{item.scale}</span>
                  </div>
                  <h3 className="font-display text-2xl font-medium tracking-[-0.02em] text-[#101010]">
                    {item.name}
                  </h3>
                  <p className="font-serif-editorial italic text-base text-[#5E5951] mb-3">
                    {item.latin}
                  </p>
                  <p className="text-xs leading-relaxed text-[#4E4942]">{item.note}</p>
                </div>

                <p className="mt-6 font-mono-sci text-[9.5px] tracking-[0.16em] uppercase text-[#5E5951]">
                  {item.status}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          SCENE 06 — Begin Exploration
         ================================================================= */}
      <section className="relative w-full bg-[#101010] text-[#F2EFE8] py-24 md:py-36">
        <div className="mx-auto max-w-[1480px] px-5 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
            <div className="lg:col-span-8">
              <p className="font-mono-sci text-[10px] tracking-[0.22em] uppercase text-[#ff9386] mb-5">
                Scene 06 · Interactive Workspace
              </p>
              <h2 className="font-display text-[clamp(2.8rem,7vw,6rem)] font-medium leading-[0.9] tracking-[-0.045em] uppercase">
                Step Inside
                <br />
                the Atlas.
              </h2>
            </div>

            <div className="lg:col-span-4 space-y-6">
              <p className="text-sm leading-relaxed text-[#C4C0B8]">
                Orbit, isolate, toggle anatomical layers, inspect male and female specimens, and
                compare the original catalog with 1,648 selectable groups in the detailed BodyParts3D male atlas. Coverage differs: use Original for lung surfaces and the organ studies for lobes.
              </p>
              <button
                type="button"
                onClick={() => enterAtlas()}
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-[#F2EFE8] text-[#101010] px-8 py-4 font-mono-sci text-[11px] tracking-[0.18em] uppercase hover:bg-[#B83232] hover:text-[#F2EFE8] transition-colors cursor-pointer"
              >
                <span>Open The Living Body</span>
                <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>

          <section aria-labelledby="about-title" className="mt-24 border-t border-[#F2EFE8]/20 pt-10 grid md:grid-cols-2 gap-7">
            <div>
              <p className="text-[#ef9989] font-mono-sci text-xs tracking-widest">04.1 / COLOPHON</p>
              <h2 id="about-title" className="font-display text-4xl tracking-tight mt-3">About BIOVERSE</h2>
            </div>
            <div className="max-w-xl space-y-4 leading-relaxed text-[#dedbd3]">
              <p>Shubham Sanjay Shewalkar built BIOVERSE to connect the structures you see with the processes they make possible. Explore an anatomical layer, trace a mechanism and return to the model to test your recall.</p>
              <p className="text-sm text-[#b4b1aa]">Application · React, TypeScript, Three.js, React Three Fiber and optional FastAPI. Anatomical models remain the work of their credited creators. Educational only, not clinical data or advice.</p>
            </div>
          </section>
          <footer className="mt-12 pt-8 border-t border-[#F2EFE8]/15 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <BioVerseMark tone="light" />
              <p className="font-mono-sci text-[10px] leading-relaxed text-[#9A968E] pt-2">
                {ATTRIBUTION}
              </p>
            </div>

            <div className="font-mono-sci text-[9.5px] tracking-[0.14em] uppercase text-[#9A968E] flex flex-col lg:items-end gap-1">
              <span className="font-display text-sm tracking-normal normal-case text-[#F2EFE8]">Designed &amp; Developed by Shubham Sanjay Shewalkar</span>
              <span>BIOVERSE 4.1 · Educational Visualization Only</span>
              <span>Not for medical diagnosis or clinical decision-making</span>
            </div>
          <p className="max-w-sm text-xs leading-relaxed">BodyParts3D © The Database Center for Life Science · CC BY 4.0 · adapted. Visible Human inputs: Courtesy of the U.S. National Library of Medicine. Not current NLM data; no endorsement. <a className="underline" href="/anatomy-credits.txt">Sources, licenses and changes</a></p></footer>
        </div>
      </section>
    </div>
  );
};
