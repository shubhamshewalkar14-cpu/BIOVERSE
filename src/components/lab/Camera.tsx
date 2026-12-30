import { useEffect, useMemo, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';
import type { Frame } from './engine';

type Label = [string, number, number, number];
const markers: Record<string, Label[]> = {
  cardiovascular: [
    ['Tricuspid valve', -0.47, 0.16, 0.33],
    ['Left atrium', 0.47, 0.58, 0],
    ['Mitral valve', 0.47, 0.16, 0.33],
    ['Left ventricle', 0.46, -0.5, 0.28],
    ['Right ventricle', -0.47, -0.48, 0.28],
    ['Right atrium', -0.47, 0.59, 0],
  ],
  respiratory: [
    ['Diaphragm', -1.72, -1.04, 0],
    ['Trachea', -0.98, 0.9, 0],
    ['Bronchus', -0.52, 0.11, 0],
    ['Alveolus', 1.6, 0.14, 0],
  ],
  digestive: [
    ['Esophagus', -0.24, 1.25, 0],
    ['Stomach', 0.76, 0.81, 0.22],
    ['Small intestine', 0.52, -0.67, 0.1],
    ['Colon', 1.28, -0.31, 0],
  ],
  muscular: [
    ['Z disc', 2.22, 0, 0],
    ['Actin', 1.32, 0.84, 0],
    ['Myosin', -0.62, 0.42, 0.1],
    ['Myosin', 0.65, -0.42, 0],
    ['Z disc', 2.22, 0, 0],
  ],
  nervous: [
    ['Soma', -1.68, 0, 0],
    ['Initial segment', -1.19, 0, 0],
    ['Na⁺ influx', -1.19, 0, 0],
    ['K⁺ efflux', -1.19, 0, 0],
    ['Node of Ranvier', 0.73, 0, 0],
    ['Synaptic cleft', 2.07, 0, 0],
  ],
  renal: [
    ['Glomerulus', -1.76, 1.08, 0],
    ['Proximal tubule', -0.62, 1.38, 0],
    ['Loop of Henle', 0.11, -1.44, 0],
    ['Distal tubule', 1.15, 1.36, 0],
    ['Collecting duct', 1.83, -0.67, 0],
  ],
};
export function Camera({
  stage,
  pin,
  id,
  f,
}: {
  stage: RefObject<HTMLDivElement | null>;
  pin: RefObject<HTMLSpanElement | null>;
  id: string;
  f: Frame;
}) {
  const { size, camera, invalidate } = useThree();
  const point = useMemo(() => new Vector3(), []);
  useEffect(() => {
    const el = stage.current;
    const zoom = Math.min(size.width / 5.55, size.height / 3.65);
    const reset = () => {
      camera.position.set(0, 0, 8);
      camera.lookAt(0, 0, 0);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      invalidate();
    };
    function key(e: KeyboardEvent) {
      if (e.key === 'Home') reset();
      else if (['ArrowLeft', 'ArrowRight', '+', '=', '-'].includes(e.key)) {
        if (e.key.startsWith('Arrow'))
          camera.position.applyAxisAngle(new Vector3(0, 1, 0), e.key === 'ArrowLeft' ? -0.25 : 0.25);
        else camera.zoom = Math.max(25, Math.min(600, camera.zoom * (e.key === '-' ? 0.8 : 1.25)));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        invalidate();
      } else return;
      e.preventDefault();
    }
    reset();
    el?.addEventListener('keydown', key);
    return () => el?.removeEventListener('keydown', key);
  }, [camera, size, stage, invalidate]);
  useFrame(() => {
    const el = pin.current,
      marker = markers[id]?.[f.stage];
    if (!el || !marker) return;
    const [label, x, y, z] = marker;
    camera.updateMatrixWorld();
    point.set(x, y, z);
    if (id === 'muscular' && label === 'Z disc') point.x -= 0.64 * f.value;
    if (label === 'Diaphragm') point.y = -0.94 * (1 + 0.22 * f.value);
    point.project(camera);
    const left = ((1 + point.x) * size.width) / 2,
      top = ((1 - point.y) * size.height) / 2;
    const name = id === 'nervous' && f.rate < 60 ? 'Subthreshold' : label;
    if (el.textContent !== name) el.textContent = name;
    el.style.visibility = Math.abs(point.x) > 0.96 || Math.abs(point.y) > 0.96 ? 'hidden' : 'visible';
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.classList.toggle('west', point.x > 0 ? left > size.width - 140 : left >= 140);
    el.classList.toggle('north', point.y > 0 ? top > 54 : top > size.height - 54);
  });
  return <OrbitControls enablePan={false} enableDamping={false} minZoom={25} maxZoom={600} />;
}
