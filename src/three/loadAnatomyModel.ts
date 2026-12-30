import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ANATOMY_BY_KEY, type AnatomySex, type LayerKey } from '../data/anatomyData';
import { getWholeBodyAsset } from './assetRegistry';
import { zGroups, zIndex, zParts } from '../data/bodyAnatomy';
import overview from '../data/bodyOverview.json';
import { getProceduralMicroMaps } from './proceduralTextures';

export interface LoadedStructureNode {
  key: string;
  layer: LayerKey;
  object: THREE.Object3D;
  meshes: THREE.Mesh[];
  box: THREE.Box3;
  center: THREE.Vector3;
}

export interface AnatomyCloneBundle {
  root: THREE.Group;
  layerGroups: Record<LayerKey, THREE.Object3D[]>;
  structures: Map<string, LoadedStructureNode>;
  meshes: THREE.Mesh[];
  originalMaterials: Map<THREE.Mesh, THREE.Material>;
  fullBox: THREE.Box3;
  fullCenter: THREE.Vector3;
  fullSize: THREE.Vector3;
  height: number;
}

const VALID_LAYERS = new Set<LayerKey>([
  'skin',
  'muscles',
  'skeleton',
  'organs',
  'vessels',
  'nerves',
]);

type Model = AnatomySex | 'z';
const MODEL_PATHS: Record<Model, string> = {
  z: getWholeBodyAsset('male',true).url,
  male: '/models/anatomy-male.glb',
  female: '/models/anatomy-female.glb',
};

const gltfCache = new Map<Model, Promise<GLTF>>();

export function createLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  return loader;
}

export function preloadAnatomyModel(sex: AnatomySex): Promise<GLTF> {
  const cached = gltfCache.get(sex);
  if (cached) return cached;

  const loader = createLoader();
  const promise = new Promise<GLTF>((resolve, reject) => {
    loader.load(
      MODEL_PATHS[sex],
      (gltf) => resolve(gltf),
      undefined,
      (error) => {
        gltfCache.delete(sex);
        reject(error);
      }
    );
  });

  gltfCache.set(sex, promise);
  return promise;
}

export interface AnatomyLoadState {
  gltf: GLTF | null;
  progress: number;
  loading: boolean;
  error: string | null;
}

export function useAnatomyModel(sex: Model, enabled = true): AnatomyLoadState {
  const [state, setState] = useState<AnatomyLoadState>({
    gltf: null,
    progress: 0,
    loading: enabled,
    error: null,
  });

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    const existing = gltfCache.get(sex);
    if (existing) {
      setState({ gltf:null, progress: 2, loading:true, error:null });
      existing
        .then((gltf) => {
          if (active) setState({ gltf, progress: 100, loading: false, error: null });
        })
        .catch((err) => {
          if (active) {
            setState({
              gltf: null,
              progress: 0,
              loading: false,
              error: err instanceof Error ? err.message : 'Failed to load anatomical model.',
            });
          }
        });
      return () => {
        active = false;
      };
    }

    setState({ gltf: null, progress: 2, loading: true, error: null });
    const loader = createLoader();

    const promise = new Promise<GLTF>((resolve, reject) => {
      loader.load(
        MODEL_PATHS[sex],
        (gltf) => {
          resolve(gltf);
        },
        (evt) => {
          if (!active) return;
          if (evt.total > 0) {
            setState((prev) => ({
              ...prev,
              progress: Math.min(99, Math.round((evt.loaded / evt.total) * 100)),
            }));
          }
        },
        (error) => {
          gltfCache.delete(sex);
          reject(error);
        }
      );
    });

    gltfCache.set(sex, promise);

    promise
      .then((gltf) => {
        if (active) setState({ gltf, progress: 100, loading: false, error: null });
      })
      .catch((err) => {
        if (active) {
          setState({
            gltf: null,
            progress: 0,
            loading: false,
            error: err instanceof Error ? err.message : 'Failed to load anatomical model.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [sex, enabled]);

  return state;
}

function resolveLayer(object: THREE.Object3D): LayerKey {
  let curr: THREE.Object3D | null = object;
  while (curr) {
    const name = curr.name;
    const entry = zIndex[name] ?? ANATOMY_BY_KEY[name];
    if (entry && entry.system !== 'joints' && VALID_LAYERS.has(entry.system as LayerKey)) {
      return entry.system as LayerKey;
    }
    if (VALID_LAYERS.has(name as LayerKey)) {
      return name as LayerKey;
    }
    curr = curr.parent;
  }
  return 'organs';
}

function resolveStructureKey(object: THREE.Object3D): string | null {
  let curr: THREE.Object3D | null = object;
  while (curr) {
    if (zIndex[curr.name]) return curr.name;
    if (ANATOMY_BY_KEY[curr.name] && ANATOMY_BY_KEY[curr.name].system !== 'joints') {
      return curr.name;
    }
    curr = curr.parent;
  }
  return null;
}

/**
 * BIOVERSE 2.0 Physically Based Material Calibration.
 * Uses MeshPhysicalMaterial with distinct tissue profiles (skin, muscles, bones,
 * arteries, veins, nerves, cartilage, visceral organs) and subtle procedural
 * canvas micro-bump maps so untextured BodyParts3D meshes read with organic depth.
 */
function calibrateMaterial(
  base: THREE.Material,
  layer: LayerKey,
  structureKey: string | null,
  theme: 'gallery' | 'chamber'
): THREE.MeshPhysicalMaterial {
  const catalogColor = structureKey ? ANATOMY_BY_KEY[structureKey]?.color : undefined;
  const fallbackHex =
    catalogColor ??
    (base instanceof THREE.MeshStandardMaterial ? '#' + base.color.getHexString() : '#c8bfb2');

  const maps = getProceduralMicroMaps();
  const isCartilage =
    structureKey === 'trachea' || structureKey === 'bronchi' || structureKey === 'larynx';

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(fallbackHex),
    roughness: 0.54,
    metalness: 0.03,
    clearcoat: 0,
    clearcoatRoughness: 0.5,
    sheen: 0,
    sheenRoughness: 0.65,
  });

  const hsl = { h: 0, s: 0, l: 0 };
  mat.color.getHSL(hsl);

  mat.side = layer === 'skin' ? THREE.FrontSide : THREE.DoubleSide;
  mat.transparent = layer === 'skin';
  mat.depthWrite = layer !== 'skin';

  if (layer === 'skin') {
    mat.color.set(theme === 'gallery' ? '#c9b7a2' : '#baa692');
    mat.roughness = 0.78;
    mat.metalness = 0.01;
    mat.sheen = 0.25;
    mat.sheenColor = new THREE.Color('#e8d9c8');
    mat.sheenRoughness = 0.72;
    mat.bumpMap = maps?.skinBump ?? null;
    mat.bumpScale = 0.002;
    mat.opacity = 1;
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = 1;
    mat.polygonOffsetUnits = 1;
  } else if (layer === 'skeleton') {
    // Natural ivory osteology with cortical micro-grain
    mat.color.set(theme === 'gallery' ? '#d9cdb7' : '#e6dcc9');
    mat.roughness = 0.62;
    mat.metalness = 0.02;
    mat.sheen = 0.08;
    mat.sheenColor = new THREE.Color('#f4ede0');
    mat.bumpMap = maps?.boneBump ?? null;
    mat.bumpScale = 0.003;
  } else if (layer === 'muscles') {
    // Striated muscle tissue depth (myofibril grain + soft wet tissue sheen)
    mat.color.setHSL(hsl.h, Math.min(hsl.s, 0.52), Math.max(0.24, Math.min(hsl.l, 0.35)));
    mat.color.lerp(new THREE.Color('#7c2c29'), 0.44);
    mat.roughness = 0.48;
    mat.metalness = 0.03;
    mat.sheen = 0.28;
    mat.sheenColor = new THREE.Color('#c87670');
    mat.sheenRoughness = 0.55;
    mat.clearcoat = 0.1;
    mat.clearcoatRoughness = 0.45;
    mat.bumpMap = maps?.muscleBump ?? null;
    mat.bumpScale = 0.0045;
  } else if (layer === 'vessels') {
    const isVein =
      structureKey?.includes('vein') || structureKey?.includes('vena_cava');
    if (isVein) {
      mat.color.set('#304f76');
    } else if (structureKey?.includes('pulmonary')) {
      mat.color.set('#67466e');
    } else {
      mat.color.set('#ab2424');
    }
    mat.roughness = 0.36;
    mat.metalness = 0.05;
    mat.clearcoat = 0.36;
    mat.clearcoatRoughness = 0.28;
    mat.bumpMap = maps?.organBump ?? null;
    mat.bumpScale = 0.0018;
  } else if (layer === 'nerves') {
    mat.color.set('#c9ad64');
    mat.roughness = 0.42;
    mat.metalness = 0.04;
    mat.sheen = 0.18;
    mat.sheenColor = new THREE.Color('#e8d49c');
    mat.bumpMap = maps?.boneBump ?? null;
    mat.bumpScale = 0.0015;
  } else if (isCartilage) {
    mat.color.set('#bfc7cd');
    mat.roughness = 0.44;
    mat.metalness = 0.02;
    mat.clearcoat = 0.18;
    mat.clearcoatRoughness = 0.38;
    mat.sheen = 0.12;
  } else {
    // Differentiated visceral organs with serous membrane optical sheen
    mat.bumpMap = maps?.organBump ?? null;
    mat.bumpScale = 0.0028;
    mat.clearcoat = 0.26;
    mat.clearcoatRoughness = 0.36;
    if (structureKey === 'heart') {
      mat.color.set('#a32a2e');
      mat.roughness = 0.34;
      mat.clearcoat = 0.42;
      mat.clearcoatRoughness = 0.26;
      mat.sheen = 0.22;
      mat.sheenColor = new THREE.Color('#d46c6a');
    } else if (structureKey === 'lung_l' || structureKey === 'lung_r') {
      mat.color.set('#be8986');
      mat.roughness = 0.66;
      mat.clearcoat = 0.08;
      mat.sheen = 0.16;
      mat.sheenColor = new THREE.Color('#dbb8b4');
    } else if (structureKey === 'liver') {
      mat.color.set('#6e3328');
      mat.roughness = 0.34;
      mat.clearcoat = 0.45;
      mat.clearcoatRoughness = 0.24;
    } else if (structureKey === 'stomach') {
      mat.color.set('#b66c5f');
      mat.roughness = 0.44;
    } else if (structureKey === 'small_intestine') {
      mat.color.set('#c48b78');
      mat.roughness = 0.48;
    } else if (structureKey === 'colon') {
      mat.color.set('#ad7461');
      mat.roughness = 0.5;
    } else if (structureKey === 'kidney_l' || structureKey === 'kidney_r') {
      mat.color.set('#7d3538');
      mat.roughness = 0.36;
      mat.clearcoat = 0.4;
    } else if (structureKey === 'spleen') {
      mat.color.set('#6a334b');
      mat.roughness = 0.38;
      mat.clearcoat = 0.38;
    } else if (structureKey === 'gallbladder') {
      mat.color.set('#50704a');
      mat.roughness = 0.38;
    } else if (
      structureKey === 'brain' ||
      structureKey === 'cerebellum' ||
      structureKey === 'brainstem'
    ) {
      mat.color.set('#d2b7aa');
      mat.roughness = 0.54;
      mat.clearcoat = 0.16;
      mat.clearcoatRoughness = 0.42;
      mat.sheen = 0.14;
    } else {
      mat.color.setHSL(hsl.h, Math.min(hsl.s, 0.48), Math.max(0.32, Math.min(hsl.l, 0.62)));
      mat.roughness = 0.46;
      mat.metalness = 0.03;
    }
  }

  mat.needsUpdate = true;
  return mat;
}

/**
 * Clones the cached GLTF scene with independent materials and indexed structure map.
 */
export function buildAnatomyClone(
  gltf: GLTF,
  theme: 'gallery' | 'chamber' = 'chamber'
): AnatomyCloneBundle {
  const root = gltf.scene.clone(true);
  root.updateMatrixWorld(true);

  const layerGroups: Record<LayerKey, THREE.Object3D[]> = {
    skin: [],
    muscles: [],
    skeleton: [],
    organs: [],
    vessels: [],
    nerves: [],
  };

  for (const child of root.children) {
    if (VALID_LAYERS.has(child.name as LayerKey)) {
      layerGroups[child.name as LayerKey].push(child);
    }
  }

  const structures = new Map<string, LoadedStructureNode>();
  const meshes: THREE.Mesh[] = [];
  const originalMaterials = new Map<THREE.Mesh, THREE.Material>();

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const structureKey = resolveStructureKey(obj);
    const layer = resolveLayer(obj);

    const sourceMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const calibrated = calibrateMaterial(sourceMat, layer, structureKey, theme);
    if (!obj.geometry.attributes.uv) calibrated.bumpMap = null;
    if (structureKey && zIndex[structureKey]) {
      const tissue = zParts[structureKey][3];
      calibrated.color.set(zIndex[structureKey].color);
      if (tissue === 'Muscle') {
        // The DBCLS OBJ extraction has no painted vertex attributes.
        calibrated.vertexColors = false;
        calibrated.bumpScale = 0.00032;
        calibrated.sheen = 0.15;
      }
      if (/^b_(lens|posterior_segment_of_eyeball)_/.test(structureKey)) calibrated.color.set('#211914');
      if (/^b_iris_/.test(structureKey)) calibrated.color.set('#5f4936');
      if (/lobe_of_.*lung/.test(structureKey)) calibrated.color.set('#bf8881');
      if (/liver/.test(structureKey)) calibrated.color.set('#7c392b');
      calibrated.forceSinglePass = true;
    }
    obj.material = calibrated;
    obj.castShadow = false;
    obj.receiveShadow = false;

    obj.userData.structureKey = structureKey ?? obj.name;
    obj.userData.layerKey = layer;

    meshes.push(obj);
    originalMaterials.set(obj, calibrated);

    const mapKey = structureKey ?? obj.name;
    if (mapKey) {
      const existing = structures.get(mapKey);
      if (existing) {
        existing.meshes.push(obj);
      } else {
        structures.set(mapKey, {
          key: mapKey,
          layer,
          object: obj.parent && obj.parent.name === mapKey ? obj.parent : obj,
          meshes: [obj],
          box: new THREE.Box3(),
          center: new THREE.Vector3(),
        });
      }
    }
  });

  for (const [key, children] of Object.entries(zGroups)) {
    const nodes = children.map(id => structures.get(id)).filter((s): s is LoadedStructureNode => !!s);
    if (nodes.length) structures.set(key, {
      ...nodes[0], key, box:new THREE.Box3(), center:new THREE.Vector3(),
      meshes:nodes.flatMap(n => n.meshes),
    });
  }

  // Compute bounding boxes per structure & full body
  const fullBox = gltf.scene.userData.bodyOverview
    ? new THREE.Box3(new THREE.Vector3().fromArray(overview.min), new THREE.Vector3().fromArray(overview.max))
    : new THREE.Box3().setFromObject(root);
  const fullCenter = fullBox.getCenter(new THREE.Vector3());
  const fullSize = fullBox.getSize(new THREE.Vector3());

  for (const node of structures.values()) {
    node.box.makeEmpty();
    for (const mesh of node.meshes) {
      node.box.expandByObject(mesh);
    }
    node.box.getCenter(node.center);
  }

  return {
    root,
    layerGroups,
    structures,
    meshes,
    originalMaterials,
    fullBox,
    fullCenter,
    fullSize,
    height: Math.max(fullSize.y, 1.5),
  };
}

/**
 * Lightweight subset clone for isolated showcases (e.g. Heart chamber).
 * Avoids cloning and traversing 120+ hidden body meshes.
 */
export function buildSubsetClone(
  gltf: GLTF,
  keys: Set<string>,
  theme: 'gallery' | 'chamber' = 'chamber'
): {
  root: THREE.Group;
  structures: Map<string, THREE.Object3D[]>;
  materials: THREE.Material[];
  box: THREE.Box3;
} {
  const root = new THREE.Group();
  const structures = new Map<string, THREE.Object3D[]>();
  const materials: THREE.Material[] = [];
  const box = new THREE.Box3();

  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const structureKey = resolveStructureKey(obj);
    if (!structureKey || !keys.has(structureKey)) return;

    const layer = resolveLayer(obj);
    const sourceMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const calibrated = calibrateMaterial(sourceMat, layer, structureKey, theme);

    const mesh = new THREE.Mesh(obj.geometry, calibrated);
    mesh.applyMatrix4(obj.matrixWorld);
    mesh.userData.structureKey = structureKey;
    mesh.userData.layerKey = layer;
    mesh.name = structureKey;

    root.add(mesh);
    materials.push(calibrated);
    box.expandByObject(mesh);

    const list = structures.get(structureKey);
    if (list) list.push(mesh);
    else structures.set(structureKey, [mesh]);
  });

  return { root, structures, materials, box };
}

const genericGltfCache = new Map<string, Promise<GLTF>>();

/**
 * Loads optional high-detail standalone organ GLBs (e.g., HuBMAP HRA heart/liver).
 */
export function useGenericGLTF(url: string | null): {
  gltf: GLTF | null;
  loading: boolean;
  error: string | null;
} {
  const [state, setState] = useState<{
    gltf: GLTF | null;
    loading: boolean;
    error: string | null;
  }>({ gltf: null, loading: Boolean(url), error: null });

  useEffect(() => {
    if (!url) {
      setState({ gltf: null, loading: false, error: null });
      return;
    }
    let active = true;
    setState({ gltf: null, loading: true, error: null });

    let promise = genericGltfCache.get(url);
    if (!promise) {
      const loader = createLoader();
      promise = new Promise<GLTF>((resolve, reject) => {
        loader.load(url, resolve, undefined, (err) => {
          genericGltfCache.delete(url);
          reject(err);
        });
      });
      // Bound retained CPU geometry when touring all ten references.
      if (genericGltfCache.size >= 3) genericGltfCache.delete(genericGltfCache.keys().next().value!);
      genericGltfCache.set(url, promise);
    }

    promise
      .then((gltf) => {
        if (active) setState({ gltf, loading: false, error: null });
      })
      .catch((err) => {
        if (active) {
          setState({
            gltf: null,
            loading: false,
            error: err instanceof Error ? err.message : 'Failed to load high-detail organ GLB.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [url]);

  return state;
}

/**
 * Properly disposes all cloned materials created for a scene instance.
 * Geometries are shared with the cached GLTF so they are NOT disposed per-instance.
 */
export function disposeAnatomyClone(bundle: AnatomyCloneBundle): void {
  const disposed = new Set<THREE.Material>();
  for (const mat of bundle.originalMaterials.values()) {
    if (!disposed.has(mat)) {
      mat.dispose();
      disposed.add(mat);
    }
  }
}
