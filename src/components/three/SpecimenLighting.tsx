import React from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';

interface SpecimenLightingProps {
  mode: 'gallery' | 'chamber' | 'clinical';
  shadows?: boolean;
  shadowY?: number;
}

/**
 * BIOVERSE 2.0 Museum & Clinical Studio Lighting Rig.
 * Key / Fill / Rim separation + procedural softbox reflections + optional soft contact shadow.
 */
export const SpecimenLighting: React.FC<SpecimenLightingProps> = ({
  mode,
  shadows = false,
  shadowY = -0.9,
}) => {
  const isGallery = mode === 'gallery';
  const isClinical = mode === 'clinical';

  return (
    <>
      <ambientLight
        intensity={isClinical ? 0.55 : isGallery ? 0.36 : 0.28}
        color={isClinical ? '#ffffff' : isGallery ? '#f6f2ea' : '#d8d5ce'}
      />
      <hemisphereLight
        args={[
          isClinical ? '#ffffff' : isGallery ? '#fffcf5' : '#e6e2da',
          isClinical ? '#b4bcc4' : isGallery ? '#a99f8f' : '#181a1c',
          isClinical ? 0.65 : isGallery ? 0.54 : 0.44,
        ]}
      />

      {/* Primary anatomical key light (upper anterior-right chiaroscuro) */}
      <directionalLight
        position={[3.4, 4.2, 3.6]}
        intensity={isClinical ? 2.4 : isGallery ? 2.3 : 2.35}
        color={isClinical ? '#fdfeff' : isGallery ? '#fff7eb' : '#f4efe6'}
      />

      {/* Cool sculptural fill light (anterior-left) */}
      <directionalLight
        position={[-3.6, 1.6, 2.0]}
        intensity={isClinical ? 0.9 : isGallery ? 0.62 : 0.86}
        color={isClinical ? '#dbe7f5' : isGallery ? '#d5e0eb' : '#bcc7d6'}
      />

      {/* Crisp rim light separating specimen silhouette */}
      <directionalLight
        position={[-1.2, 3.0, -3.6]}
        intensity={isClinical ? 1.05 : isGallery ? 1.35 : 1.62}
        color={isClinical ? '#eef3f7' : '#ffffff'}
      />

      {shadows && (
        <ContactShadows
          frames={1}
          position={[0, shadowY, 0]}
          opacity={isGallery ? 0.22 : 0.45}
          scale={2.4}
          blur={2.4}
          far={1.8}
          color={isGallery ? '#40392f' : '#000000'}
        />
      )}

      {/* Procedural softbox reflections (zero external HDR fetch) */}
      <Environment resolution={128} frames={1} environmentIntensity={isGallery ? 0.5 : 0.42}>
        <Lightformer
          form="rect"
          intensity={isClinical ? 2.5 : isGallery ? 2.3 : 1.9}
          color="#fffaf2"
          position={[4, 4, 4]}
          scale={[6, 6, 1]}
          target={[0, 1, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.25}
          color="#cfd8e3"
          position={[-4, 2, 1]}
          scale={[5, 6, 1]}
          target={[0, 1, 0]}
        />
        <Lightformer
          form="ring"
          intensity={isGallery ? 0.95 : 1.3}
          color="#f2efe8"
          position={[0, 5, -3]}
          scale={5}
          target={[0, 1, 0]}
        />
      </Environment>
    </>
  );
};
