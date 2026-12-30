import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { fitView } from './fit';
import { AdaptiveDpr, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  buildAnatomyClone,
  disposeAnatomyClone,
} from '../../three/loadAnatomyModel';
import {
  ANATOMY_BY_KEY,
  getSystemStructureKeys,
  type AnatomySex,
  type LayerKey,
} from '../../data/anatomyData';
import { makeAtlasBatches, updateAtlasBatches } from '../../three/atlasBatches';
import { zParts, zGroups } from '../../data/bodyAnatomy';
import { LANDMARK_PIN_KEYS } from '../../data/anatomyExtended';
import { useAtlasStore, type ClipPlaneAxis } from '../../store/useAtlasStore';
import { getDprRangeForQuality } from '../../three/proceduralTextures';
import { SpecimenLighting } from './SpecimenLighting';
import { WebGLErrorBoundary } from '../WebGLErrorBoundary';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { atlasCamera, comparisonColors, comparisonPeer, useGuideReturn } from '../../store/guideReturn';

interface ProjectedPin {
  key: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
}

interface AtlasSceneProps {
  gltf: GLTF;
  sex: AnatomySex;
  onPinsUpdate: (pins: ProjectedPin[]) => void;
}

const pickTrees = new WeakMap<THREE.BufferGeometry, MeshBVH>();

const DEFAULT_CAM_DISTANCE = 3.26;

const LAYER_EXPLODE_BIAS: Record<LayerKey, THREE.Vector3> = {
  skin: new THREE.Vector3(0, 0, 0.42),
  muscles: new THREE.Vector3(0.28, 0, 0.16),
  skeleton: new THREE.Vector3(-0.28, 0, 0),
  organs: new THREE.Vector3(0, 0, -0.05),
  vessels: new THREE.Vector3(0.2, 0.04, -0.22),
  nerves: new THREE.Vector3(-0.2, 0.05, -0.28),
};

const AtlasScene: React.FC<AtlasSceneProps> = ({ gltf, sex, onPinsUpdate }) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, gl, scene, size, invalidate } = useThree();
  const reducedMotion = useReducedMotion();

  const layers = useAtlasStore((s) => s.layers);
  const selectedKey = useAtlasStore((s) => s.selectedKey);
  const multiSelectedKeys = useAtlasStore((s) => s.multiSelectedKeys);
  const peer = useAtlasStore(comparisonPeer);
  const hoveredKey = useAtlasStore((s) => s.hoveredKey);
  const isolatedKey = useAtlasStore((s) => s.isolatedKey);
  const activeSystemId = useAtlasStore((s) => s.activeSystemId);
  const opacity = useAtlasStore((s) => s.opacity);
  const xray = useAtlasStore((s) => s.xray);
  const renderMode = useAtlasStore((s) => s.renderMode);
  const graphicsQuality = useAtlasStore((s) => s.graphicsQuality);
  const showLabels = useAtlasStore((s) => s.showLabels);
  const explodeAmount = useAtlasStore((s) => s.explodeAmount);
  const clipAxis = useAtlasStore((s) => s.clipAxis);
  const clipPosition = useAtlasStore((s) => s.clipPosition);
  const showClipHelper = useAtlasStore((s) => s.showClipHelper);
  const cameraPreset = useAtlasStore((s) => s.cameraPreset);
  const focusRequest = useAtlasStore((s) => s.focusRequest);
  const screenshotNonce = useAtlasStore((s) => s.screenshotNonce);
  const selectStructure = useAtlasStore((s) => s.selectStructure);
  const setHoveredKey = useAtlasStore((s) => s.setHoveredKey);

  const bundle = useMemo(() => buildAnatomyClone(gltf, 'chamber'), [gltf]);

  const batches = useMemo(() => makeAtlasBatches(bundle), [bundle]);
  useEffect(() => {
    batches.forEach(b => bundle.root.add(b.draw));
    return () => batches.forEach(({draw}) => {
      draw.removeFromParent();
      draw.geometry.dispose();
    });
  }, [bundle, batches]);

  // Preserve original transforms for exact restoration after Exploded View
  const basePositions = useMemo(() => {
    const map = new Map<THREE.Mesh, THREE.Vector3>();
    for (const mesh of bundle.meshes) {
      map.set(mesh, mesh.position.clone());
    }
    return map;
  }, [bundle]);

  const baseColors = useMemo(() => {
    const map = new Map<THREE.Mesh, THREE.Color>();
    for (const mesh of bundle.meshes) {
      if (mesh.material instanceof THREE.MeshStandardMaterial) {
        map.set(mesh, mesh.material.color.clone());
      }
    }
    return map;
  }, [bundle]);

  const bodyOffsetY = useMemo(
    () => -bundle.fullBox.min.y - bundle.height * 0.5,
    [bundle]
  );

  // Active clipping plane instance
  const clipPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), []);
  const activeClippingPlanes = useMemo(() => {
    if (clipAxis === 'none') return [];
    if (clipAxis === 'sagittal') {
      clipPlane.set(new THREE.Vector3(-1, 0, 0), clipPosition * 0.36);
    } else if (clipAxis === 'coronal') {
      clipPlane.set(new THREE.Vector3(0, 0, -1), clipPosition * 0.24);
    } else {
      clipPlane.set(new THREE.Vector3(0, -1, 0), clipPosition * 0.92);
    }
    return [clipPlane];
  }, [clipAxis, clipPosition, clipPlane]);

  // Enable local clipping on the WebGL renderer
  useEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);

  // Screenshot export handler
  const lastShotNonce = useRef(screenshotNonce);
  useEffect(() => {
    if (screenshotNonce === lastShotNonce.current) return;
    lastShotNonce.current = screenshotNonce;
    gl.render(scene, camera);
    try {
      const dataUrl = gl.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `bioverse-${sex}-${selectedKey ?? 'atlas'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // ignore readback errors in restricted contexts
    }
  }, [screenshotNonce, gl, scene, camera, sex, selectedKey]);

  const camGoal = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(0, 0.08, DEFAULT_CAM_DISTANCE),
    target: new THREE.Vector3(0, 0, 0),
    active: false,
  });

  const dragging = useRef(false);
  useEffect(() => {
    const canvas = gl.domElement;
    const move = (e: PointerEvent) => { dragging.current = Boolean(e.buttons); };
    const release = () => { dragging.current = false; };
    canvas.addEventListener('pointermove', move, true);
    canvas.addEventListener('pointerup', release, true);
    canvas.addEventListener('pointercancel', release, true);
    canvas.addEventListener('pointerdown', release, true);
    return () => {
      canvas.removeEventListener('pointermove', move, true);
      canvas.removeEventListener('pointerup', release, true);
      canvas.removeEventListener('pointercancel', release, true);
      canvas.removeEventListener('pointerdown', release, true);
    };
  }, [gl]);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const highlightColor = useMemo(() => new THREE.Color('#c84444'), []);
  const hoverColor = useMemo(() => new THREE.Color('#704848'), []);
  const xrayColor = useMemo(() => new THREE.Color('#9db1c4'), []);

  useEffect(() => {
    return () => {
      disposeAnatomyClone(bundle);
    };
  }, [bundle]);

  const detailed = bundle.meshes.some(mesh => mesh.userData.structureKey in zParts);
  const activeSystemKeys = useMemo(() => {
    if (!activeSystemId) return null;
    if (detailed) return new Set(Object.keys(zParts).filter(k => zParts[k][2] === activeSystemId));
    return new Set(getSystemStructureKeys(activeSystemId, sex));
  }, [activeSystemId, sex, detailed]);

  useEffect(() => {
    const candidates: THREE.Intersection[] = [];
    const inverse = new THREE.Matrix4();
    const localRay = new THREE.Ray();
    for (const mesh of bundle.meshes) {
      mesh.raycast = function(ray, hits) {
        if (dragging.current || (!this.visible && !this.userData.batched)) return;
        const geometry = this.geometry;
        const material = this.material as THREE.MeshStandardMaterial;
        const box = geometry.boundingBox;
        if (!box || !localRay.copy(ray.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert()).intersectsBox(box)) return;
        if ((geometry.index?.count ?? 0) >= 1500) {
          let tree = pickTrees.get(geometry);
          if (!tree) {
            tree = new MeshBVH(geometry);
            pickTrees.set(geometry, tree);
          }
          geometry.boundsTree = tree;
          acceleratedRaycast.call(this, ray, candidates);
        } else {
          THREE.Mesh.prototype.raycast.call(this, ray, candidates);
        }
        for (const hit of candidates) {
          if (!material.clippingPlanes?.some(plane => plane.distanceToPoint(hit.point) < 0)) hits.push(hit);
        }
        candidates.length = 0;
      };
    }
  }, [bundle]);

  const visibleBounds = useRef(new THREE.Box3());
  const inspector = useAtlasStore(s => s.infoOpen && !!s.selectedKey);
  // Update visibility, explode transform, clipping planes, highlight, opacity & X-ray
  useEffect(() => {
    const layerKeys = Object.keys(layers) as LayerKey[];
    for (const lk of layerKeys) {
      const visible = isolatedKey ? true : layers[lk];
      for (const g of bundle.layerGroups[lk]) {
        g.visible = visible;
      }
    }

    invalidate();
    const expand = (key: string) => detailed ? zGroups[key] ?? [key] : [key];
    const multiSet = new Set(multiSelectedKeys.flatMap(expand));
    const peerParts = peer ? new Set(expand(peer)) : null;
    const focalParts = peer && selectedKey ? new Set(expand(selectedKey)) : null;
    if (isolatedKey) expand(isolatedKey).forEach(k => multiSet.add(k));
    const fullCenter = bundle.fullCenter;
    const shown = new Set<string>();
    visibleBounds.current.makeEmpty();

    for (const mesh of bundle.meshes) {
      const mat = mesh.material;
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

      const sKey = String(mesh.userData.structureKey ?? '');
      const lKey = mesh.userData.layerKey as LayerKey;
      const baseColor = baseColors.get(mesh);
      const basePos = basePositions.get(mesh);

      // Apply exploded view offset smoothly in local space
      if (basePos) {
        if (explodeAmount > 0.001 && !isolatedKey) {
          const node = bundle.structures.get(sKey);
          const dir = node
            ? node.center.clone().sub(fullCenter)
            : new THREE.Vector3(0, 0, 0);
          dir.y *= 0.25;
          if (dir.lengthSq() < 0.0001) dir.set(0, 0, 0.1);
          dir.normalize();
          const bias = LAYER_EXPLODE_BIAS[lKey];
          const offset = dir.multiplyScalar(0.18).add(bias).multiplyScalar(explodeAmount);
          mesh.position.copy(basePos).add(offset);
        } else {
          mesh.position.copy(basePos);
        }
      }

      if (isolatedKey) {
        const isTarget = sKey === isolatedKey || multiSet.has(sKey);
        mesh.visible = isTarget;
        if (!isTarget) continue;
      } else {
        mesh.visible = layers[lKey];
        if (!mesh.visible) continue;
      }

      const tissue = zParts[sKey]?.[3];
      const selected = multiSet.has(sKey) || sKey === selectedKey;
      if (detailed && !isolatedKey && !selected) {
        // Investing fascia obscures the muscle surface. Keep it inspectable by search.
        if (tissue === 'Fascia' || /^b_(cornea|anterior_chamber_of_eyeball|vitreous_body|anterior_segment_of_eyeball)_/.test(sKey)
          || (activeSystemKeys && !activeSystemKeys.has(sKey) && !(activeSystemId === 'muscular' && lKey === 'skeleton'))) {
          mesh.visible = false;
          continue;
        }
      }
      // Batching hides source meshes, so accumulate the logical bounds here.
      if (!shown.has(sKey)) {
        shown.add(sKey);
        const bounds = bundle.structures.get(sKey)?.box;
        if (bounds) visibleBounds.current.union(basePos && explodeAmount > .001 && !isolatedKey
          ? bounds.clone().translate(mesh.position.clone().sub(basePos)) : bounds);
      }
      const wasTransparent = mat.transparent;
      const hadVertexColors = mat.vertexColors;
      mat.vertexColors = !!mesh.geometry.attributes.color && tissue === 'Muscle' && (renderMode === 'museum' || renderMode === 'clinical') && !xray;
      mat.clippingPlanes = activeClippingPlanes;
      mat.clipShadows = true;

      const isSelected = selectedKey === sKey || multiSet.has(sKey);
      const isHovered = hoveredKey === sKey && !isSelected;
      const inSystem = activeSystemKeys ? activeSystemKeys.has(sKey) : true;

      if (renderMode === 'xray' || xray) {
        mat.color.copy(isSelected ? new THREE.Color('#d84a4a') : xrayColor);
        mat.emissive.copy(isSelected ? highlightColor : new THREE.Color('#27394d'));
        mat.emissiveIntensity = isSelected ? 0.35 : isHovered ? 0.25 : 0.14;
        mat.transparent = true;
        mat.opacity = isSelected ? 0.92 : inSystem ? Math.min(opacity * 0.42, 0.42) : 0.09;
        mat.depthWrite = isSelected;
        mat.roughness = 0.25;
      } else if (renderMode === 'illustration') {
        // Classic anatomical etching plate: ivory bone, crimson arteries, stone muscles
        if (lKey === 'skeleton') mat.color.set('#ebe3d2');
        else if (lKey === 'vessels') mat.color.set(sKey.includes('vein') || sKey.includes('vena') ? '#2d4054' : '#b83232');
        else if (lKey === 'muscles') mat.color.set('#756960');
        else if (lKey === 'nerves') mat.color.set('#c4a44e');
        else if (lKey === 'organs') mat.color.set(sKey === 'heart' ? '#b83232' : '#9c8a7c');
        else mat.color.set('#d2cab9');
        mat.emissive.copy(isSelected ? highlightColor : new THREE.Color('#000000'));
        mat.emissiveIntensity = isSelected ? 0.28 : isHovered ? 0.12 : 0;
        const targetOpacity = lKey === 'skin' && !isolatedKey && !isSelected ? Math.min(opacity, 0.18) : opacity;
        mat.transparent = targetOpacity < 0.99;
        mat.opacity = targetOpacity;
        mat.depthWrite = targetOpacity > 0.65;
        mat.roughness = 0.85;
      } else if (renderMode === 'high-contrast') {
        // WCAG-friendly categorical separation for accessibility
        if (lKey === 'skeleton') mat.color.set('#fff9d6');
        else if (lKey === 'vessels') mat.color.set(sKey.includes('vein') || sKey.includes('vena') ? '#3b82f6' : '#ef4444');
        else if (lKey === 'muscles') mat.color.set('#f97316');
        else if (lKey === 'nerves') mat.color.set('#facc15');
        else if (lKey === 'organs') mat.color.set('#14b8a6');
        else mat.color.set('#e5e7eb');
        mat.emissive.copy(isSelected ? new THREE.Color('#ffffff') : new THREE.Color('#000000'));
        mat.emissiveIntensity = isSelected ? 0.35 : isHovered ? 0.18 : 0;
        const targetOpacity = lKey === 'skin' && !isolatedKey && !isSelected ? Math.min(opacity, 0.18) : opacity;
        mat.transparent = targetOpacity < 0.99;
        mat.opacity = targetOpacity;
        mat.depthWrite = targetOpacity > 0.65;
        mat.roughness = 0.55;
      } else {
        if (baseColor) mat.color.copy(baseColor);

        if (isSelected) {
          mat.emissive.copy(highlightColor);
          mat.emissiveIntensity = 0.28;
        } else if (isHovered) {
          mat.emissive.copy(hoverColor);
          mat.emissiveIntensity = 0.18;
        } else {
          mat.emissive.set('#000000');
          mat.emissiveIntensity = 0;
        }

        let targetOpacity = opacity;
        if (lKey === 'skin' && !isolatedKey && !isSelected) {
          targetOpacity = Object.entries(layers).some(([key,on]) => key !== 'skin' && on) ? Math.min(opacity, 0.16) : opacity;
        } else if (activeSystemKeys && !inSystem && !isSelected) {
          targetOpacity = Math.min(opacity, 0.12);
        }

        mat.transparent = targetOpacity < 0.99;
        mat.opacity = targetOpacity;
        mat.depthWrite = targetOpacity > 0.65;
        mat.roughness =
          renderMode === 'clinical'
            ? 0.44
            : lKey === 'skeleton'
            ? 0.6
            : lKey === 'vessels'
            ? 0.38
            : 0.48;
      }

      if (peerParts && focalParts && isSelected) {
        // In an organ / component pair, the smaller region wins shared meshes.
        const first = peerParts.has(sKey) && (!focalParts.has(sKey) || peerParts.size < focalParts.size);
        mat.vertexColors = false;
        mat.color.set(comparisonColors[first ? 0 : 1]);
        mat.emissive.copy(mat.color);
        mat.emissiveIntensity = 0.14;
      }
      if (mat.transparent) mat.depthWrite = false;
      if (wasTransparent !== mat.transparent || hadVertexColors !== mat.vertexColors) mat.needsUpdate = true;
    }
    updateAtlasBatches(batches, explodeAmount > 0.001);
  }, [
    bundle, batches,
    baseColors,
    basePositions,
    layers,
    selectedKey,
    multiSelectedKeys,
    peer,
    hoveredKey,
    isolatedKey,
    activeSystemKeys,
    opacity,
    xray,
    renderMode,
    explodeAmount,
    activeClippingPlanes,
    highlightColor,
    hoverColor,
    xrayColor,
  ]);

  useEffect(() => { invalidate(); }, [cameraPreset, focusRequest, graphicsQuality, showClipHelper, invalidate]);
  useEffect(() => {
    if (!location.search.includes('benchmark')) return;
    const previous = scene.onAfterRender;
    scene.onAfterRender = (renderer, _scene, view) => {
      if (view !== camera) return;
      const { calls, triangles, frame } = renderer.info.render;
      gl.domElement.dataset.frame = JSON.stringify([calls, triangles, frame]);
    };
    return () => { scene.onAfterRender = previous; };
  }, [scene, camera, gl]);
  // A crop offset centers rotation in the unobstructed viewport. Raycasting
  // and projected pins use this same camera projection.
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || !size.height || !size.width) return;
    const { width, height } = size;
    const side = inspector && width >= 768 ? Math.min(430, width * .52) : 0;
    const bottom = inspector && width < 768 ? height * .46 : 0;
    camera.setViewOffset(width, height, side / 2, bottom / 2, width, height);
    const preset = cameraPreset.preset;
    const focus = !isolatedKey && focusRequest ? bundle.structures.get(focusRequest.key) : null;
    const box = (focus?.box ?? (visibleBounds.current.isEmpty() ? bundle.fullBox : visibleBounds.current)).clone();
    box.translate(new THREE.Vector3(0, bodyOffsetY, 0));
    const dir = new THREE.Vector3(0, 0, 1);
    if (focus || preset === 'fit') dir.copy(camera.position).sub(controlsRef.current?.target ?? box.getCenter(new THREE.Vector3()));
    else if (preset === 'back') dir.z = -1;
    else if (preset === 'left' || preset === 'right') dir.set(preset === 'left' ? 1 : -1, 0, 0);
    const { target, pos } = fitView(box, dir, camera.fov, width / height,
      .88 * (1 - side / width), .81 - bottom / height);
    if (preset === 'face' && !focus && !isolatedKey) {
      target.set(0, .735, 0);
      pos.set(0, .735, width / height < .7 ? .88 : .59);
    }
    if (location.search.includes('benchmark')) gl.domElement.dataset.fit = String(pos.distanceTo(target));
    if (reducedMotion && controlsRef.current) {
      camera.position.copy(pos);
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
      camGoal.current.active = false;
    } else {
      camGoal.current = { pos, target, active: true };
    }
    invalidate();
  }, [cameraPreset, focusRequest, bundle, layers, isolatedKey, activeSystemId, inspector,
    bodyOffsetY, camera, reducedMotion, size.width, size.height, gl, invalidate]);

  const restorePose = useGuideReturn(s => s.pose);
  useEffect(() => {
    atlasCamera.read = () => controlsRef.current ? {
      position: camera.position.toArray(), target: controlsRef.current.target.toArray()
    } : undefined;
    return () => { delete atlasCamera.read; };
  }, [camera]);
  useEffect(() => {
    if (!restorePose || !controlsRef.current) return;
    camGoal.current.active = false;
    camera.position.fromArray(restorePose.position);
    controlsRef.current.target.fromArray(restorePose.target);
    controlsRef.current.update();
    invalidate();
    useGuideReturn.setState({pose:undefined});
  }, [restorePose, camera, invalidate]);

  useEffect(() => {
    document.body.style.cursor = hoveredKey ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredKey]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      camGoal.current.active = false;
    };
    controls.addEventListener('start', onStart);
    return () => {
      controls.removeEventListener('start', onStart);
    };
  }, []);

  // Project collision-aware 2D annotation pins periodically (light DOM!)
  const pinTimer = useRef(0);
  const scratchVec = useMemo(() => new THREE.Vector3(), []);

  const orbitFrames = useRef<number[]>([]);
  const lastOrbitFrame = useRef(0);
  useFrame((_, delta) => {
    if (dragging.current && document.visibilityState === 'visible') {
      const now = performance.now();
      if (lastOrbitFrame.current && now - lastOrbitFrame.current < 500) {
        orbitFrames.current.push(now - lastOrbitFrame.current);
      }
      lastOrbitFrame.current = now;
      if (orbitFrames.current.length >= 24) {
        const samples = orbitFrames.current.sort((a, b) => a - b);
        const p75 = samples[17];
        const { graphicsQuality, setRecommendedQuality } = useAtlasStore.getState();
        setRecommendedQuality(p75 > 34 ? 'low' : p75 > 22 || graphicsQuality === 'low' ? 'balanced' : 'high');
        orbitFrames.current = [];
      }
    } else {
      lastOrbitFrame.current = 0;
    }
    const dt = Math.min(delta, 0.3);

    if (camGoal.current.active && controlsRef.current) {
      invalidate();
      const factor = 1 - Math.exp(-6.2 * dt);
      camera.position.lerp(camGoal.current.pos, factor);
      controlsRef.current.target.lerp(camGoal.current.target, factor);
      controlsRef.current.update();

      if (
        camera.position.distanceTo(camGoal.current.pos) < 0.008 &&
        controlsRef.current.target.distanceTo(camGoal.current.target) < 0.008
      ) {
        camera.position.copy(camGoal.current.pos);
        controlsRef.current.target.copy(camGoal.current.target);
        controlsRef.current.update();
        camGoal.current.active = false;
      }
    }

    if (showLabels) {
      pinTimer.current += dt;
      if (pinTimer.current >= 0.08 || !camGoal.current.active) {
        pinTimer.current = 0;
        const projected: ProjectedPin[] = [];
        const minGap = 24;

        for (const key of LANDMARK_PIN_KEYS) {
          const node = bundle.structures.get(key);
          if (!node) continue;
          const entry = ANATOMY_BY_KEY[key];
          if (!entry) continue;
          const isLayerOn = isolatedKey ? isolatedKey === key : layers[node.layer];
          if (!isLayerOn) continue;

          scratchVec.copy(node.center);
          if (explodeAmount && !isolatedKey) {
            const anchor = node.meshes[0];
            scratchVec.add(anchor.position).sub(basePositions.get(anchor)!);
          }
          scratchVec.y += bodyOffsetY;
          scratchVec.project(camera);

          const x = (scratchVec.x * 0.5 + 0.5) * size.width;
          const y = (-scratchVec.y * 0.5 + 0.5) * size.height;
          const inFront = scratchVec.z > -1 && scratchVec.z < 1;

          projected.push({
            key,
            label: entry.label,
            x,
            y,
            visible: inFront && x > 32 && x < size.width - 32 && y > 64 && y < size.height - 96,
          });
        }

        // Collision avoidance pass (vertical separation of overlapping pins)
        projected.sort((a, b) => a.y - b.y);
        for (let i = 1; i < projected.length; i++) {
          const prev = projected[i - 1];
          const curr = projected[i];
          if (
            prev.visible &&
            curr.visible &&
            Math.abs(curr.x - prev.x) < 110 &&
            curr.y - prev.y < minGap
          ) {
            curr.y = prev.y + minGap;
          }
        }

        onPinsUpdate(projected.filter(pin => pin.y < size.height - 72));
      }
    }
  });

  useEffect(() => {
    invalidate();
    if (!showLabels) onPinsUpdate([]);
  }, [showLabels, onPinsUpdate]);

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!e.object.visible && !e.object.userData.batched) return;
      e.stopPropagation();
      const key = String(e.object.userData.structureKey ?? '');
      if (key && key !== 'skin') {
        setHoveredKey(key);
      }
    },
    [setHoveredKey]
  );

  const handlePointerOut = useCallback(() => {
    setHoveredKey(null);
  }, [setHoveredKey]);

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (!e.object.visible && !e.object.userData.batched) return;
      if (pointerDownRef.current) {
        const dx = e.clientX - pointerDownRef.current.x;
        const dy = e.clientY - pointerDownRef.current.y;
        if (Math.hypot(dx, dy) > 6) return;
      }
      e.stopPropagation();
      const key = String(e.object.userData.structureKey ?? '');
      if (key) {
        selectStructure(key, !e.shiftKey, e.shiftKey);
      }
    },
    [selectStructure]
  );

  // Subtle clipping plane indicator wireframe
  const clipHelperProps = useMemo((): {
    position: [number, number, number];
    rotation: [number, number, number];
    args: [number, number];
  } | null => {
    if (clipAxis === 'none' || !showClipHelper) return null;
    if (clipAxis === 'sagittal') {
      return {
        position: [clipPosition * 0.36, 0, 0],
        rotation: [0, Math.PI / 2, 0],
        args: [0.95, 1.95],
      };
    }
    if (clipAxis === 'coronal') {
      return {
        position: [0, 0, clipPosition * 0.24],
        rotation: [0, 0, 0],
        args: [1.1, 1.95],
      };
    }
    return {
      position: [0, clipPosition * 0.92, 0],
      rotation: [Math.PI / 2, 0, 0],
      args: [1.1, 0.9],
    };
  }, [clipAxis, clipPosition, showClipHelper]);

  return (
    <>
      <SpecimenLighting
        mode={renderMode === 'clinical' ? 'clinical' : 'chamber'}
        shadows={(graphicsQuality === 'high' || graphicsQuality === 'ultra') && !isolatedKey && !explodeAmount && clipAxis === 'none'}
        shadowY={-bundle.height * 0.5 - 0.008}
      />

      {/* Architectural plinth rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -bundle.height * 0.5 - 0.01, 0]}>
        <ringGeometry args={[0.42, 0.424, 96]} />
        <meshBasicMaterial color="#e8e5de" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -bundle.height * 0.5 - 0.01, 0]}>
        <ringGeometry args={[0.68, 0.682, 96]} />
        <meshBasicMaterial color="#e8e5de" transparent opacity={0.07} side={THREE.DoubleSide} />
      </mesh>

      {/* Clipping Plane Guide */}
      {clipHelperProps && (
        <mesh position={clipHelperProps.position} rotation={clipHelperProps.rotation}>
          <planeGeometry args={clipHelperProps.args} />
          <meshBasicMaterial
            color="#b83232"
            transparent
            opacity={0.08}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      <group
        position={[0, bodyOffsetY, 0]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
      >
        <primitive object={bundle.root} />
      </group>

      {(graphicsQuality === 'balanced' || graphicsQuality === 'high') && <AdaptiveDpr />}
      <OrbitControls
        regress
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={0.025}
        maxDistance={12}
        maxPolarAngle={Math.PI - 0.12}
        minPolarAngle={0.12}
        rotateSpeed={0.72}
        zoomSpeed={0.9}
        panSpeed={0.65}
      />
    </>
  );
};

interface AtlasViewportProps {
  gltf: GLTF | null;
  sex: AnatomySex;
  loading: boolean;
  progress: number;
  error: string | null;
}

export const AtlasViewport: React.FC<AtlasViewportProps> = ({
  gltf,
  sex,
  loading,
  progress,
  error,
}) => {
  const selectStructure = useAtlasStore((s) => s.selectStructure);
  const showLabels = useAtlasStore((s) => s.showLabels);
  const clipAxis = useAtlasStore((s) => s.clipAxis);
  const graphicsQuality = useAtlasStore((s) => s.graphicsQuality);
  const renderMode = useAtlasStore((s) => s.renderMode);
  const triggerCameraPreset = useAtlasStore((s) => s.triggerCameraPreset);
  const [pins, setPins] = useState<ProjectedPin[]>([]);
  const dpr = getDprRangeForQuality(graphicsQuality);

  const clipMeta: Record<Exclude<ClipPlaneAxis, 'none'>, string> = {
    sagittal: 'Sagittal plane — divides Left / Right',
    coronal: 'Coronal plane — divides Anterior / Posterior',
    transverse: 'Transverse plane — divides Superior / Inferior',
  };

  return (
    <div className="relative h-full w-full bg-[#080909]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 70% at 50% 48%, rgba(28, 30, 32, 0.55) 0%, rgba(8, 9, 9, 0.96) 100%)',
        }}
      />

      {loading && !gltf && (
        <div role="status" className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#080909] text-[#E8E5DE]">
          <p className="font-mono-sci text-[10px] tracking-[0.22em] uppercase text-[#9A968E] mb-4">
            Loading specimen · {sex.toUpperCase()}
          </p>
          <div className="w-56 h-px bg-[#E8E5DE]/15 relative overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-[#B83232] transition-all duration-200"
              style={{ width: `${Math.max(4, progress)}%` }}
            />
          </div>
          <p className="font-mono-sci text-[10px] tracking-[0.16em] text-[#9A968E] mt-3 tabular-nums">
            {progress}%
          </p>
          <small className="mt-6 text-[#aaa69d]">BIOVERSE 4.1 · Shubham Sanjay Shewalkar</small>
        </div>
      )}

      {loading && gltf && <p role="status" className="absolute left-1/2 top-20 z-20 -translate-x-1/2 bg-[#080909]/90 px-3 py-2 text-xs text-[#E8E5DE]">Loading anatomy layers · {progress}%</p>}

      {error && (
        <div role="alert" className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#080909] p-8 text-center">
          <p className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#B83232] mb-2">
            Asset Error
          </p>
          <p className="text-sm text-[#E8E5DE] max-w-md">{error}</p>
        </div>
      )}

      {gltf && (
        <WebGLErrorBoundary tone="dark" fallbackTitle="Atlas 3D Viewport Interrupted">
          <Canvas
            frameloop={new URLSearchParams(location.search).has('benchmark') ? 'always' : 'demand'}
            dpr={dpr}
            camera={{ position: [0, 0.08, DEFAULT_CAM_DISTANCE], fov: 36, near: 0.003, far: 40 }}
            gl={{
              antialias: graphicsQuality !== 'low',
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: renderMode === 'clinical' ? 1.12 : renderMode === 'illustration' ? 1.0 : 1.06,
              localClippingEnabled: true,
            }}
            onPointerMissed={() => selectStructure(null, false)}
            className="h-full w-full"
          >
            <color
              attach="background"
              args={[renderMode === 'illustration' ? '#1c1916' : renderMode === 'clinical' ? '#0e1318' : '#080909']}
            />
            <AtlasScene gltf={gltf} sex={sex} onPinsUpdate={setPins} />
          </Canvas>
        </WebGLErrorBoundary>
      )}

      {/* Collision-Aware 2D Projected Anatomical Pins */}
      {showLabels && pins.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {pins
            .filter((p) => p.visible)
            .map((pin) => (
              <button
                key={pin.key}
                type="button"
                onClick={() => selectStructure(pin.key, true)}
                style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                className="pointer-events-auto absolute -translate-y-1/2 flex items-center gap-1.5 group cursor-pointer"
              >
                <span className="h-1.5 w-1.5 bg-[#B83232] shrink-0" />
                <span className="border border-[#E8E5DE]/22 bg-[#080909]/86 px-1.5 py-0.5 font-mono-sci text-[8.5px] tracking-[0.1em] uppercase text-[#E8E5DE] whitespace-nowrap group-hover:border-[#B83232]">
                  {pin.label}
                </span>
              </button>
            ))}
        </div>
      )}

      {/* Active Clipping Orientation Readout */}
      {clipAxis !== 'none' && (
        <div className="pointer-events-none fixed bottom-20 left-4 md:left-7 z-20 border-l-2 border-[#B83232] bg-[#080909]/84 px-3 py-1.5">
          <p className="font-mono-sci text-[9px] tracking-[0.14em] uppercase text-[#E8E5DE]">
            {clipMeta[clipAxis]}
          </p>
          <p className="font-mono-sci text-[8px] tracking-[0.08em] uppercase text-[#9A968E]">
            Hollow surface shell clip — internal cut textures not in source GLB
          </p>
        </div>
      )}

      {/* Anatomical Orientation Compass (Phase 11) */}
      <div
        aria-label="Anatomical view orientation"
        className="hidden sm:flex fixed bottom-20 right-4 md:right-7 z-20 flex-col items-center gap-0.5 border border-[#E8E5DE]/16 bg-[#121414]/82 p-1.5 font-mono-sci text-[8px] tracking-[0.12em] text-[#9A968E]"
      >
        <span className="text-[#E8E5DE]">SUP</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => triggerCameraPreset('right')}
            className="px-1 py-0.5 hover:text-[#B83232] cursor-pointer"
            title="Right lateral view"
          >
            R
          </button>
          <button
            type="button"
            onClick={() => triggerCameraPreset('front')}
            className="border border-[#E8E5DE]/25 px-1.5 py-0.5 text-[#E8E5DE] hover:border-[#B83232] cursor-pointer"
            title="Anterior view"
          >
            ANT
          </button>
          <button
            type="button"
            onClick={() => triggerCameraPreset('left')}
            className="px-1 py-0.5 hover:text-[#B83232] cursor-pointer"
            title="Left lateral view"
          >
            L
          </button>
        </div>
        <button
          type="button"
          onClick={() => triggerCameraPreset('back')}
          className="px-1 py-0.5 hover:text-[#B83232] cursor-pointer"
          title="Posterior view"
        >
          POST
        </button>
      </div>
    </div>
  );
};
