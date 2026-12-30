import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildSubsetClone } from '../../three/loadAnatomyModel';
import { SpecimenLighting } from './SpecimenLighting';
import { WebGLErrorBoundary } from '../WebGLErrorBoundary';

const CARDIAC_KEYS = new Set([
  'heart',
  'coronary_arteries',
  'aorta',
  'pulmonary_vessels',
  'vena_cava_superior',
  'vena_cava_inferior',
]);

interface IsolatedHeartProps {
  gltf: GLTF;
  bpm: number;
  playing: boolean;
  reducedMotion: boolean;
}

const IsolatedHeartMesh: React.FC<IsolatedHeartProps> = ({
  gltf,
  bpm,
  playing,
  reducedMotion,
}) => {
  const pivotRef = useRef<THREE.Group>(null);
  const pulsePhase = useRef(0);

  // Extract ONLY the 6 cardiac meshes (~90%+ fewer triangles than cloning full body)
  const { subset, centerOffset, scale } = useMemo(() => {
    const s = buildSubsetClone(gltf, CARDIAC_KEYS, 'chamber');
    const heartMeshes = s.structures.get('heart') ?? [];
    const focusBox = new THREE.Box3();
    for (const hm of heartMeshes) {
      focusBox.expandByObject(hm);
      if (hm instanceof THREE.Mesh && hm.material instanceof THREE.MeshStandardMaterial) {
        hm.material.color.set('#9e292d');
        hm.material.roughness = 0.34;
        hm.material.metalness = 0.1;
      }
    }

    const aortaMeshes = s.structures.get('aorta') ?? [];
    for (const am of aortaMeshes) {
      if (am instanceof THREE.Mesh && am.material instanceof THREE.MeshStandardMaterial) {
        am.material.color.set('#a82e31');
        am.material.opacity = 0.72;
        am.material.transparent = true;
      }
    }

    const coronaryMeshes = s.structures.get('coronary_arteries') ?? [];
    for (const cm of coronaryMeshes) {
      if (cm instanceof THREE.Mesh && cm.material instanceof THREE.MeshStandardMaterial) {
        cm.material.color.set('#d23d3d');
        cm.material.roughness = 0.28;
      }
    }

    const box = focusBox.isEmpty() ? s.box : focusBox;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.08);
    // Frame heart heroically within the dark viewfinder
    const fitScale = 1.78 / maxDim;

    return {
      subset: s,
      centerOffset: center.clone().negate(),
      scale: fitScale,
    };
  }, [gltf]);

  useEffect(() => {
    return () => {
      for (const m of subset.materials) m.dispose();
    };
  }, [subset]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!pivotRef.current) return;

    if (playing && !reducedMotion) {
      const hz = bpm / 60;
      pulsePhase.current = (pulsePhase.current + dt * hz) % 1;
      const t = pulsePhase.current;

      // Simplified educational lub-dub systole/diastole envelope
      const lub = Math.exp(-Math.pow((t - 0.14) / 0.055, 2));
      const dub = 0.55 * Math.exp(-Math.pow((t - 0.32) / 0.048, 2));
      const beat = 1 + (lub + dub) * 0.045;

      pivotRef.current.scale.set(scale * beat, scale * (1 + (lub + dub) * 0.03), scale * beat);
      pivotRef.current.rotation.y += dt * 0.14;
    } else {
      pivotRef.current.scale.setScalar(scale);
    }
  });

  return (
    <group ref={pivotRef} scale={scale} position={[0, -0.1, 0]}>
      <group position={[centerOffset.x, centerOffset.y, centerOffset.z]}>
        <primitive object={subset.root} />
      </group>
    </group>
  );
};

interface HeartShowcaseCanvasProps {
  gltf: GLTF | null;
  bpm: number;
  playing: boolean;
  reducedMotion: boolean;
  active?: boolean;
}

export const HeartShowcaseCanvas: React.FC<HeartShowcaseCanvasProps> = ({
  gltf,
  bpm,
  playing,
  reducedMotion,
  active = true,
}) => {
  if (!gltf) return null;

  return (
    <WebGLErrorBoundary tone="dark" fallbackTitle="Cardiac Specimen Unavailable">
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={{ position: [0.3, 0.15, 3.85], fov: 36, near: 0.05, far: 24 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        className="h-full w-full"
      >
        <SpecimenLighting mode="chamber" />
        <IsolatedHeartMesh
          gltf={gltf}
          bpm={bpm}
          playing={playing}
          reducedMotion={reducedMotion}
        />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          enableDamping
          dampingFactor={0.06}
          autoRotate={false}
          minPolarAngle={0.4}
          maxPolarAngle={Math.PI - 0.35}
        />
      </Canvas>
    </WebGLErrorBoundary>
  );
};
