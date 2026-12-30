import React, { useEffect, useMemo, useState } from 'react';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ArrowUpRight } from 'lucide-react';
import { TopModuleNav } from './TopModuleNav';
import { SpecimenLighting } from './three/SpecimenLighting';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { buildSubsetClone, useGenericGLTF } from '../three/loadAnatomyModel';
import { getHighDetailOrganAsset } from '../three/assetRegistry';
import { ORGAN_MONOGRAPHS } from '../data/organsData';
import { explainPart } from '../data/organParts';
import { QUIZ_BANK } from '../data/learningData';
import { useAtlasStore } from '../store/useAtlasStore';

const HRA_PART_LABELS: Record<string, string> = {
  VH_M_left_cardiac_atrium: 'Left Cardiac Atrium',
  VH_M_right_cardiac_atrium: 'Right Cardiac Atrium',
  VH_M_heart_left_ventricle: 'Left Ventricle',
  VH_M_heart_right_ventricle: 'Right Ventricle',
  VH_M_interventricular_septum: 'Interventricular Septum',
  VH_M_mitral_valve: 'Mitral (Bicuspid) Valve',
  VH_M_tricuspid_valve: 'Tricuspid Valve',
  VH_M_aortic_valve: 'Aortic Valve',
  VH_M_pulmonary_valve: 'Pulmonary Valve',
  VH_M_papillary_muscle_of_heart_anterior: 'Anterior Papillary Muscle',
  VH_M_papillary_muscle_of_heart_anterolateral: 'Anterolateral Papillary Muscle',
  VH_M_papillary_muscle_of_heart_medial: 'Medial Papillary Muscle',
  VH_M_papillary_muscle_of_heart_posterior: 'Posterior Papillary Muscle',
  VH_M_papillary_muscle_of_heart_posteromedial: 'Posteromedial Papillary Muscle',
};

function humanizeHraName(raw: string): string {
  if (raw.startsWith('b_')) return raw.slice(2).replace(/_l$/, ' (left)').replace(/_r$/, ' (right)').replace(/_/g, ' ').replace(/\b[ctl]\d+/g, s => s.toUpperCase()).replace(/^./, s => s.toUpperCase());
  if (HRA_PART_LABELS[raw]) return HRA_PART_LABELS[raw];
  return raw
    .replace(/^(VH_M_|Allen_)/, '')
    .replace('posetrior', 'posterior')
    .replace('hepataduodenal', 'hepatoduodenal')
    .replace(/_L$/, ' (left)').replace(/_R$/, ' (right)')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function colorForHraPart(name: string): string {
  if (name.startsWith('b_vertebral_artery')) return '#b33e32';
  if (name === 'b_pancreas') return '#d3a566';
  if (name === 'b_esophagus') return '#a46b69';
  if (name.startsWith('b_') && /gyrus|insula|thalamus|cerebellum|brain|pons|medulla|hippocampus|lobe|nucleus|commissure/.test(name)) return ['#c38b79','#d8a18f','#ba8982','#e0b18a'][name.length%4];
  if (name.startsWith('b_')) return name.includes('disk') ? '#9ba8b1' : name.includes('mucosa') ? '#bb604f' : name.includes('stomach') ? '#c48772' : '#ded1ba';
  if (/liver_capsule|diaphragmatic_surface/.test(name)) return '#804035';
  if (/kidney_capsule/.test(name)) return '#903f36';
  if (/sclera|cartilage/.test(name)) return '#d8c6ad';
  if (/pupil/.test(name)) return '#151313';
  if (/iris/.test(name)) return '#386363';
  if (/lens|cornea|humor/.test(name)) return '#a8cace';
  if (/bronchus/.test(name)) return '#e2cfad';
  if (/papilla/.test(name)) return '#e9b095';
  if (/pyramid/.test(name)) return '#933a32';
  if (/Allen_|bronchopulmonary|segment$/.test(name)) {
    const hash = [...name.replace(/_[LR]$/, '')].reduce((h,c) => (31*h+c.charCodeAt(0)) >>> 0, 0);
    return ['#af7261','#d39c83','#9b5448','#c58578','#835558','#d4ae9a','#a86a60'][hash % 7];
  }
  if (name.includes('valve')) return '#e2d7be';
  if (name.includes('septum')) return '#9e4742';
  if (name.includes('left_ventricle') || name.includes('left_cardiac_atrium')) return '#b83232';
  if (name.includes('right_ventricle') || name.includes('right_cardiac_atrium')) return '#415f87';
  if (name.includes('papillary')) return '#8d2f33';
  if (name.includes('right_')) return '#7d3a2c';
  if (name.includes('left_')) return '#8f4736';
  if (name.includes('ligament')) return '#c7ba9d';
  if (name.includes('caudate') || name.includes('quadrate')) return '#6a2e25';
  if (name.includes('liver')) return '#72352a';
  return '#a86a5e';
}

const IsolatedOrgan3D: React.FC<{ gltf: GLTF; keys: string[] }> = ({ gltf, keys }) => {
  const keySet = useMemo(() => new Set(keys), [keys]);
  const { subset, centerOffset, scale } = useMemo(() => {
    const s = buildSubsetClone(gltf, keySet, 'chamber');
    const primaryMeshes = s.structures.get(keys[0]) ?? [];
    const focusBox = new THREE.Box3();
    for (const pm of primaryMeshes) focusBox.expandByObject(pm);
    const frameBox = focusBox.isEmpty() ? s.box : focusBox;
    const c = frameBox.getCenter(new THREE.Vector3());
    const sz = frameBox.getSize(new THREE.Vector3());
    const sc = (keys[0] === 'heart' ? 1.65 : 1.95) / Math.max(sz.x, sz.y, sz.z, 0.08);
    return { subset: s, centerOffset: c.clone().negate(), scale: sc };
  }, [gltf, keySet, keys]);

  useEffect(() => {
    return () => {
      for (const m of subset.materials) m.dispose();
    };
  }, [subset]);

  return (
    <group scale={scale}>
      <group position={[centerOffset.x, centerOffset.y, centerOffset.z]}>
        <primitive object={subset.root} />
      </group>
    </group>
  );
};

const HighDetailHra3D: React.FC<{
  gltf: GLTF;
  selectedPart: string | null;
  onSelectPart: (name: string) => void;
  onPartsReady: (parts: string[]) => void;
}> = ({ gltf, selectedPart, onSelectPart, onPartsReady }) => {
  const invalidate = useThree(s => s.invalidate);
  const { root, centerOffset, scale, materials, partNames } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.updateMatrixWorld(true);
    const mats: THREE.MeshPhysicalMaterial[] = [];
    const names = new Set<string>();
    const box = new THREE.Box3();

    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const partName = obj.userData.name || obj.parent?.userData.name || obj.name || obj.parent?.name || 'structure';
      if (partName && partName !== 'structure') names.add(partName);
      obj.userData.hraPart = partName;

      const isValve = partName.includes('valve');

      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorForHraPart(partName)),
        roughness: isValve ? 0.36 : 0.44,
        metalness: 0.03,
        clearcoat: isValve ? 0.25 : 0.32,
        clearcoatRoughness: 0.32,
        side: THREE.DoubleSide,

      });
      obj.material = mat;
      mats.push(mat);
      box.expandByObject(obj);
    });

    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    return {
      root: cloned,
      centerOffset: center.clone().negate(),
      scale: 1.55 / maxDim,
      materials: mats,
      partNames: Array.from(names).sort(),
    };
  }, [gltf]);

  useEffect(() => {
    onPartsReady(partNames);
  }, [partNames, onPartsReady]);

  useEffect(() => {
    return () => {
      for (const m of materials) m.dispose();
    };
  }, [materials]);

  // Highlight selected internal chamber / valve / Couinaud segment
  useEffect(() => {
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mat = obj.material as THREE.MeshPhysicalMaterial;
      const isSelected = obj.userData.hraPart === selectedPart;
      if (isSelected) {
        mat.emissive.set('#9c2828');
        mat.emissiveIntensity = 0.38;
        mat.opacity = 1;
        mat.transparent = false;
      } else {
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        const optical = /cornea|humor|conjunctiva/.test(obj.userData.hraPart);
        const cover = /liver_capsule|diaphragmatic_surface|kidney_capsule/.test(obj.userData.hraPart);
        mat.opacity = selectedPart ? 0.035 : optical ? 0.12 : cover ? 0.22 : 1;
        mat.transparent = mat.opacity < 1;
      }
      mat.depthWrite = !mat.transparent;
      mat.forceSinglePass = true;
      mat.needsUpdate = true;
    });
    invalidate();
  }, [root, selectedPart, invalidate]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const part = String(e.object.userData.hraPart ?? '');
    if (part) onSelectPart(part);
  };

  return (
    <group scale={scale} onClick={handleClick}>
      <group position={[centerOffset.x, centerOffset.y, centerOffset.z]}>
        <primitive object={root} />
      </group>
    </group>
  );
};

interface OrganMonographProps {
  gltf: GLTF | null;
}

export const OrganMonograph: React.FC<OrganMonographProps> = ({ gltf }) => {
  const activeOrganSlug = useAtlasStore((s) => s.activeOrganSlug);
  const setRoute = useAtlasStore((s) => s.setRoute);
  const enterAtlas = useAtlasStore((s) => s.enterAtlas);

  const organ =
    ORGAN_MONOGRAPHS.find((o) => o.slug === activeOrganSlug) ?? ORGAN_MONOGRAPHS[0];

  const [side, setSide] = useState('left');

  const [filter, setFilter] = useState('');
  const hraAsset = getHighDetailOrganAsset(organ.slug, side);
  const source = hraAsset?.id.endsWith('-z') ? 'BodyParts3D' : 'HuBMAP HRA';
  const [detailMode, setDetailMode] = useState<'standard' | 'hra'>(hraAsset ? 'hra' : 'standard');
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [hraParts, setHraParts] = useState<string[]>([]);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  useEffect(() => {
    setDetailMode(hraAsset ? 'hra' : 'standard');
    setSelectedPart(null);
    setFilter('');
    setHraParts([]);
    setQuizChoice(null);
  }, [organ.slug, hraAsset]);

  const hraState = useGenericGLTF(hraAsset && detailMode === 'hra' ? hraAsset.url : null);

  useEffect(() => {
    window.scrollTo({top:0,behavior:'instant'});
  }, [organ.slug]);

  const relatedQuiz = QUIZ_BANK.find((q) => organ.primaryKeys.includes(q.targetKey));

  return (
    <div className="min-h-screen bg-[#F2EFE8] text-[#101010] flex flex-col">
      <TopModuleNav tone="light" activeRoute="organs" />

      <div className="mx-auto w-full max-w-[1480px] flex-1 px-5 md:px-10 py-10 md:py-14 space-y-8">
        {/* Organ Selector Ledger */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-[#101010]/14 pb-4">
          {ORGAN_MONOGRAPHS.map((o) => (
            <button
              key={o.slug}
              type="button"
              onClick={() => { setSide('left'); setRoute('organs', o.slug); }}
              className={`whitespace-nowrap px-3.5 py-2 font-mono-sci text-[10px] tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
                o.slug === organ.slug
                  ? 'border-[#101010] bg-[#101010] text-[#F2EFE8]'
                  : 'border-[#101010]/18 text-[#5E5951] hover:text-[#101010] hover:border-[#101010]'
              }`}
            >
              {o.index} {o.title}
            </button>
          ))}
        </div>

        {/* Distinct Split Monograph Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#a52c2c]">
                Organ Monograph {organ.index} · {organ.systemId}
              </p>
              <h1 className="font-display text-[clamp(3rem,6vw,5.2rem)] font-medium leading-[0.9] tracking-[-0.045em] uppercase mt-2">
                {organ.title}
              </h1>
              <p className="font-serif-editorial italic text-2xl text-[#5E5951] mt-1">
                {organ.latin}
              </p>
            </div>

            <p className="font-serif-editorial text-xl leading-snug text-[#2F2B26] max-w-xl">
              {organ.subtitle}
            </p>

            <div className="grid grid-cols-2 gap-4 border-t border-b border-[#101010]/14 py-4">
              {organ.facts.map((f) => (
                <div key={f.label}>
                  <p className="font-mono-sci text-[9px] tracking-[0.14em] uppercase text-[#5E5951]">
                    {f.label}
                  </p>
                  <p className="font-display text-sm font-medium mt-0.5">{f.value}</p>
                </div>
              ))}
            </div>

            <div className="space-y-4 text-sm leading-relaxed text-[#38342F]">
              <div>
                <h2 className="font-mono-sci text-[9.5px] tracking-[0.16em] uppercase text-[#101010] mb-1">
                  Overview
                </h2>
                <p>{organ.overview}</p>
              </div>
              <div>
                <h2 className="font-mono-sci text-[9.5px] tracking-[0.16em] uppercase text-[#101010] mb-1">
                  Architecture
                </h2>
                <p>{organ.architecture}</p>
              </div>
              <div>
                <h2 className="font-mono-sci text-[9.5px] tracking-[0.16em] uppercase text-[#101010] mb-1">
                  Physiology
                </h2>
                <p>{organ.physiology}</p>
              </div>
            </div>

            {/* Embedded Monograph Quiz Check */}
            {relatedQuiz && (
              <div className="border-t border-[#101010]/14 pt-4 space-y-2.5">
                <p className="font-mono-sci text-[9px] tracking-[0.18em] uppercase text-[#a52c2c]">
                  Knowledge Check
                </p>
                <p className="font-display text-sm font-medium">{relatedQuiz.prompt}</p>
                <div className="flex flex-wrap gap-1.5">
                  {relatedQuiz.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuizChoice(idx)}
                      className={`border px-3 py-1.5 text-xs cursor-pointer ${
                        quizChoice === null
                          ? 'border-[#101010]/20 hover:border-[#101010]'
                          : idx === relatedQuiz.answerIdx
                          ? 'border-[#2d6a4f] bg-[#2d6a4f]/12 font-medium'
                          : idx === quizChoice
                          ? 'border-[#B83232] bg-[#B83232]/12'
                          : 'border-[#101010]/14 opacity-60'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {quizChoice !== null && (
                  <p className="text-xs text-[#38342F]">{relatedQuiz.explanation}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  enterAtlas({
                    systemId: organ.systemId,
                    selectedKey: organ.primaryKeys[0],
                  })
                }
                className="inline-flex items-center gap-2 bg-[#101010] text-[#F2EFE8] px-5 py-3 font-mono-sci text-[10px] tracking-[0.15em] uppercase hover:bg-[#B83232] transition-colors cursor-pointer"
              >
                Inspect in Atlas <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              {organ.simulationId && (
                <button
                  type="button"
                  onClick={() => setRoute('lab', organ.simulationId)}
                  className="inline-flex items-center gap-2 border border-[#101010]/30 px-5 py-3 font-mono-sci text-[10px] tracking-[0.15em] uppercase hover:border-[#B83232] hover:text-[#a52c2c] cursor-pointer"
                >
                  Open Simulation
                </button>
              )}
            </div>

            <p className="font-mono-sci text-[9px] tracking-[0.08em] text-[#5E5951]">
              Reference: {organ.reference}
              {hraAsset ? ` · ${hraAsset.attribution}` : ''}
            </p>
          </div>

          {/* Isolated Dark Chamber 3D Plate */}
          <div className="lg:col-span-6 space-y-2 lg:sticky lg:top-4">
            {['eyes','kidneys'].includes(organ.slug) && (
              <select aria-label="Reference side" value={side} onChange={e => setSide(e.target.value)} className="text-xs p-1 border">
                <option value="left">Left · male</option><option value="right">Right · male</option>
              </select>
            )}
            {hraAsset && (
              <div className="flex items-center justify-between border border-[#101010]/16 bg-[#E6DFD2] px-3 py-2">
                <span className="font-mono-sci text-[9px] tracking-[0.14em] uppercase text-[#5E5951]">
                  Asset Variant
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailMode('hra');
                      setSelectedPart(null);
                    }}
                    className={`px-2.5 py-1 font-mono-sci text-[9px] uppercase border cursor-pointer ${
                      detailMode === 'hra'
                        ? 'border-[#B83232] bg-[#B83232] text-[#F2EFE8]'
                        : 'border-[#101010]/20 text-[#101010]'
                    }`}
                  >
                    {organ.slug === 'stomach' ? 'Region' : 'Detail'} · {source}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDetailMode('standard');
                      setSelectedPart(null);
                    }}
                    className={`px-2.5 py-1 font-mono-sci text-[9px] uppercase border cursor-pointer ${
                      detailMode === 'standard'
                        ? 'border-[#101010] bg-[#101010] text-[#F2EFE8]'
                        : 'border-[#101010]/20 text-[#101010]'
                    }`}
                  >
                    Exterior Whole-Body
                  </button>
                </div>
              </div>
            )}

            <div className="relative h-[340px] sm:h-[min(55vh,540px)] bg-[#080909] border border-[#101010]/20">
              <div className="pointer-events-none absolute top-3 left-4 right-4 z-10 flex justify-between font-mono-sci text-[9px] tracking-[0.14em] uppercase text-[#9A968E]">
                <span>
                  {selectedPart
                    ? humanizeHraName(selectedPart)
                    : detailMode === 'hra' && hraAsset
                    ? `${source} · ${hraAsset.meshes} Segmented Meshes`
                    : 'Isolated Real Specimen'}
                </span>
                <span>Click structure · Drag to rotate</span>
              </div>

              {detailMode === 'hra' && hraAsset ? (
                hraState.loading ? (
                  <div className="flex h-full items-center justify-center font-mono-sci text-[10px] uppercase text-[#9A968E]">
                    Loading {source} {organ.title} ({hraAsset.sizeMB} MB)...
                  </div>
                ) : hraState.gltf ? (
                  <WebGLErrorBoundary tone="dark" fallbackTitle="HRA Specimen Error">
                    <Canvas frameloop="demand" dpr={[1, 1.75]} camera={{ position: [0.25, 0.15, 3.2], fov: 36 }}>
                      <SpecimenLighting mode="chamber" />
                      <HighDetailHra3D
                        gltf={hraState.gltf}
                        selectedPart={selectedPart}
                        onSelectPart={(name) => setSelectedPart(name)}
                        onPartsReady={setHraParts}
                      />
                      <OrbitControls enableDamping dampingFactor={0.07} enablePan={false} />
                    </Canvas>
                  </WebGLErrorBoundary>
                ) : (
                  <div className="flex h-full items-center justify-center font-mono-sci text-[10px] uppercase text-[#a52c2c]">
                    {hraState.error ?? 'High-detail model unavailable.'}
                  </div>
                )
              ) : gltf ? (
                <WebGLErrorBoundary tone="dark" fallbackTitle="Organ Specimen Error">
                  <Canvas frameloop="demand" dpr={[1, 1.75]} camera={{ position: [0.25, 0.12, 3.3], fov: 36 }}>
                    <SpecimenLighting mode="chamber" />
                    <IsolatedOrgan3D gltf={gltf} keys={organ.primaryKeys} />
                    <OrbitControls enableDamping dampingFactor={0.07} enablePan={false} />
                  </Canvas>
                </WebGLErrorBoundary>
              ) : (
                <div className="flex h-full items-center justify-center font-mono-sci text-[10px] uppercase text-[#9A968E]">
                  Loading verified mesh...
                </div>
              )}
            </div>
            {detailMode === 'hra' && hraAsset && <a href="/anatomy-credits.txt" className="block text-xs underline">{hraAsset.attribution} · {hraAsset.license} · adapted{source === 'HuBMAP HRA' && ' · Courtesy of the U.S. National Library of Medicine. Not current NLM data; no endorsement.'}</a>}
            {selectedPart && <button type="button" onClick={() => setSelectedPart(null)} className="text-left text-sm bg-[#e6dfd2] p-3 w-full">
              <strong>{humanizeHraName(selectedPart)}</strong> · {explainPart(organ.slug, selectedPart)}
              <span className="block text-xs text-[#922323]">Return to whole organ</span>
            </button>}
            {/* Interactive Internal HRA Structure Selector */}
            {hraAsset && detailMode === 'hra' && hraParts.length > 0 && (
              <div className="bg-[#E6DFD2] border border-[#101010]/14 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-mono-sci text-[9.5px] tracking-[0.16em] uppercase text-[#a52c2c]">
                    {hraAsset.label}{organ.slug === 'kidneys' && ' · Treat papilla mesh names as unverified.'}
                  </p>
                  {selectedPart && (
                    <button
                      type="button"
                      onClick={() => setSelectedPart(null)}
                      className="font-mono-sci text-[9px] uppercase text-[#5E5951] hover:text-[#101010] cursor-pointer"
                    >
                      Show All
                    </button>
                  )}
                </div>
                <input aria-label="Filter internal structures" type="search" className="w-full border-b border-black/20 py-1 text-xs" value={filter} onChange={e => setFilter(e.target.value)} placeholder={`Search all ${hraParts.length} structures`} />
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                  {hraParts.filter(p => humanizeHraName(p).toLowerCase().includes(filter.toLowerCase())).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSelectedPart(selectedPart === p ? null : p)}
                      className={`border px-2.5 py-1 font-mono-sci text-[9px] transition-colors cursor-pointer ${
                        selectedPart === p
                          ? 'border-[#B83232] bg-[#B83232] text-[#F2EFE8]'
                          : 'border-[#101010]/18 text-[#2F2B26] hover:border-[#101010]'
                      }`}
                    >
                      {humanizeHraName(p)}
                    </button>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};
