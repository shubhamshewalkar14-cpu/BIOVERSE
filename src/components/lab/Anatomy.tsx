import { useEffect, useMemo, useLayoutEffect } from 'react';
import { Vector3 } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildSubsetClone } from '../../three/loadAnatomyModel';
import { beat } from './beat';
import type { Frame } from './engine';

const keys: Record<string, string[]> = {
  heart: [
    'heart',
    'coronary_arteries',
    'aorta',
    'pulmonary_vessels',
    'vena_cava_superior',
    'vena_cava_inferior',
  ],
  lungs: ['lung_l', 'lung_r', 'diaphragm', 'trachea', 'bronchi', 'larynx'],
  stomach: ['esophagus', 'stomach', 'liver', 'gallbladder', 'small_intestine', 'colon', 'pancreas'],
  kidneys: ['kidney_l', 'ureter_l', 'kidney_r', 'ureter_r', 'bladder'],
  brain: ['brain', 'cerebellum', 'brainstem', 'cranial_nerves'],
};
export default function Anatomy({ organ, frame, gltf }: { organ: string; frame: Frame; gltf: GLTF }) {
  const plate = useMemo(() => {
    if (!gltf) return;
    const s = buildSubsetClone(gltf, new Set(keys[organ]));
    const size = s.box.getSize(new Vector3());
    const scale = 2.95 / Math.max(size.y, size.z, size.x);
    s.root.position.copy(s.box.getCenter(new Vector3()).negate());
    const diaphragm = (s.structures.get('diaphragm') ?? []).map((mesh) => ({ mesh, y: mesh.position.y }));
    return { ...s, scale, diaphragm };
  }, [gltf, organ]);
  useEffect(() => () => plate?.materials.forEach((m) => m.dispose()), [plate]);
  useLayoutEffect(() => {
    if (plate && organ === 'lungs')
      for (const { mesh, y } of plate.diaphragm) mesh.position.y = y - (0.16 * frame.value) / plate.scale;
  }, [plate, organ, frame.value]);
  if (!plate) return null;
  const factor =
    organ === 'heart' ? 1 - 0.075 * beat(frame.t).ventricle : organ === 'lungs' ? 1 + 0.05 * frame.value : 1;
  return (
    <group scale={plate.scale * factor}>
      <primitive object={plate.root} dispose={null} />
    </group>
  );
}
