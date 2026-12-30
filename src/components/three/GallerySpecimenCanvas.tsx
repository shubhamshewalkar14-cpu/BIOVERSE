import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  buildAnatomyClone,
  disposeAnatomyClone,
  type AnatomyCloneBundle,
} from '../../three/loadAnatomyModel';
import type { LayerKey } from '../../data/anatomyData';
import { SpecimenLighting } from './SpecimenLighting';
import { WebGLErrorBoundary } from '../WebGLErrorBoundary';

interface SpecimenProps {
  gltf: GLTF;
  stageRef: React.MutableRefObject<number>; // 0..1 continuous scroll progress
  manualStage: number | null;
  reducedMotion: boolean;
}

function setLayerAppearance(
  bundle: AnatomyCloneBundle,
  layer: LayerKey,
  opacity: number,
  colorShift?: THREE.Color
) {
  const groups = bundle.layerGroups[layer];
  const visible = opacity > 0.02;
  for (const g of groups) {
    g.visible = visible;
  }

  for (const mesh of bundle.meshes) {
    if (mesh.userData.layerKey !== layer) continue;
    mesh.visible = visible;
    if (!visible) continue;
    const mat = mesh.material;
    if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

    const isGhost = opacity < 0.96;
    if (mat.transparent !== isGhost) {
      mat.transparent = isGhost;
      mat.needsUpdate = true;
    }
    mat.opacity = opacity;
    mat.depthWrite = !isGhost;

    if (colorShift) {
      mat.emissive.copy(colorShift);
      mat.emissiveIntensity = 0.06;
    } else if (mat.emissiveIntensity !== 0) {
      mat.emissiveIntensity = 0;
    }
  }
}

const tent = (x: number, center: number, halfWidth: number) => {
  const d = Math.abs(x - center);
  if (d >= halfWidth) return 0;
  const t = 1 - d / halfWidth;
  return t * t * (3 - 2 * t);
};

const smoothRange = (value: number, start: number, end: number) => {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
};

const AnimatedExhibitionBody: React.FC<SpecimenProps> = ({
  gltf,
  stageRef,
  manualStage,
  reducedMotion,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const smoothedProgress = useRef(manualStage ?? stageRef.current);
  const crimsonEmissive = useMemo(() => new THREE.Color('#5c1212'), []);

  const bundle = useMemo(() => buildAnatomyClone(gltf, 'gallery'), [gltf]);

  useEffect(() => {
    return () => {
      disposeAnatomyClone(bundle);
    };
  }, [bundle]);

  const offsetY = -bundle.fullBox.min.y - bundle.height * 0.5;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = manualStage !== null ? manualStage : stageRef.current;

    if (reducedMotion || manualStage !== null) {
      // Snap fast when clicking explicit exhibition tabs so layers change immediately
      smoothedProgress.current = THREE.MathUtils.lerp(
        smoothedProgress.current,
        target,
        reducedMotion ? 1 : 0.48
      );
      if (Math.abs(smoothedProgress.current - target) < 0.004) {
        smoothedProgress.current = target;
      }
    } else {
      smoothedProgress.current = THREE.MathUtils.lerp(
        smoothedProgress.current,
        target,
        1 - Math.exp(-10 * dt)
      );
    }

    const p = smoothedProgress.current;

    /**
     * Five pure, non-clashing anatomical exhibition states across [0..1]:
     * 0.00 — Hero Translucent Cast: delicate outer shell over Skeleton + ruby Heart
     * 0.25 — Musculature: pure opaque striated muscle groups (zero skin z-fighting)
     * 0.50 — Skeleton: pure opaque osseous architecture
     * 0.75 — Internal Organs: vivid viscera + CNS inside faint ghosted skeleton
     * 1.00 — Circulatory System: full vascular tree + solid heart inside faint skeleton
     */
    const skinOpacity = (1 - smoothRange(p, 0.04, 0.16)) * 0.16;
    const muscleOpacity = tent(p, 0.25, 0.18);
    const heroSkeleton = 1 - smoothRange(p, 0.08, 0.19);
    const mainSkeleton = tent(p, 0.5, 0.18);
    const ghostSkeleton = smoothRange(p, 0.62, 0.72) * 0.13;
    const skeletonOpacity = Math.max(heroSkeleton, mainSkeleton, ghostSkeleton);

    const organsOpacity = tent(p, 0.75, 0.19);
    const nervesOpacity = tent(p, 0.75, 0.16) * 0.9;

    const heroVessels = (1 - smoothRange(p, 0.08, 0.18)) * 0.92;
    const mainVessels = smoothRange(p, 0.84, 0.96);
    const organsVessels = tent(p, 0.75, 0.14) * 0.28;
    const vesselsOpacity = Math.max(heroVessels, mainVessels, organsVessels);

    setLayerAppearance(bundle, 'skin', skinOpacity);
    setLayerAppearance(bundle, 'muscles', muscleOpacity);
    setLayerAppearance(bundle, 'skeleton', skeletonOpacity);
    setLayerAppearance(bundle, 'organs', organsOpacity);
    setLayerAppearance(bundle, 'nerves', nervesOpacity);
    setLayerAppearance(
      bundle,
      'vessels',
      vesselsOpacity,
      vesselsOpacity > 0.6 ? crimsonEmissive : undefined
    );

    // Keep the real heart solid and prominent during both Hero (0.00) and Vascular (1.00) stages
    const heartNode = bundle.structures.get('heart');
    const heroHeart = 1 - smoothRange(p, 0.08, 0.18);
    const vascularHeart = smoothRange(p, 0.82, 0.94);
    const heartOp = Math.max(organsOpacity, heroHeart, vascularHeart);

    if (heartNode && heartOp > 0.04) {
      for (const g of bundle.layerGroups.organs) {
        g.visible = true;
      }
      // Hide other organs cleanly when only the heart should show
      if (organsOpacity <= 0.02) {
        for (const m of bundle.meshes) {
          if (m.userData.layerKey === 'organs' && m.userData.structureKey !== 'heart') {
            m.visible = false;
          }
        }
      }
      for (const m of heartNode.meshes) {
        m.visible = true;
        if (m.material instanceof THREE.MeshStandardMaterial) {
          const isGhost = heartOp < 0.96;
          if (m.material.transparent !== isGhost) {
            m.material.transparent = isGhost;
            m.material.needsUpdate = true;
          }
          m.material.opacity = heartOp;
          m.material.depthWrite = !isGhost;
          m.material.emissive.copy(crimsonEmissive);
          m.material.emissiveIntensity = 0.08;
        }
      }
    }

    // Restrained sculptural rotation & subtle camera framing
    if (groupRef.current) {
      const idleSpin = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.32) * 0.06;
      const targetRot = -0.18 + Math.sin(p * Math.PI) * 0.22 + idleSpin;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRot, 0.12);
    }

    const cam = state.camera;
    const isClose = smoothRange(p, 0.65, 1.0);
    const targetZ = THREE.MathUtils.lerp(3.05, 2.28, isClose);
    const targetY = THREE.MathUtils.lerp(0.06, 0.22, isClose);

    cam.position.z = THREE.MathUtils.lerp(cam.position.z, targetZ, 0.1);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, targetY, 0.1);
    cam.lookAt(0, THREE.MathUtils.lerp(0.03, 0.18, isClose), 0);
  });

  return (
    <group ref={groupRef} position={[0, offsetY, 0]}>
      <primitive object={bundle.root} />
    </group>
  );
};

interface GallerySpecimenCanvasProps {
  gltf: GLTF | null;
  progressRef: React.MutableRefObject<number>;
  manualStage: number | null;
  reducedMotion: boolean;
  active?: boolean;
}

export const GallerySpecimenCanvas: React.FC<GallerySpecimenCanvasProps> = ({
  gltf,
  progressRef,
  manualStage,
  reducedMotion,
  active = true,
}) => {
  if (!gltf) return null;

  return (
    <WebGLErrorBoundary tone="light" fallbackTitle="Exhibition Specimen Unavailable">
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.06, 3.05], fov: 35, near: 0.05, far: 30 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
        }}
        className="h-full w-full"
      >
        <SpecimenLighting mode="gallery" />
        <AnimatedExhibitionBody
          gltf={gltf}
          stageRef={progressRef}
          manualStage={manualStage}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </WebGLErrorBoundary>
  );
};
