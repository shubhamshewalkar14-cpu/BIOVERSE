import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Box3, MathUtils, Spherical, Vector3 } from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { OrbitRef, Plate } from '../exam/Specimen';

// Azimuth and elevation in degrees, from anterior toward the specimen's left.
const views: Record<string, [number, number]> = {
  b_mandible: [46, -12], b_frontal_bone: [18, 15], b_temporal_bone_l: [90, -8],
  b_zygomatic_bone_l: [57, 4], b_parietal_bone_l: [105, 30], b_occipital_bone: [169, -24],
  b_superior_vena_cava: [-24, 12], b_right_atrium: [-56, 7], b_right_ventricle: [-12, -12],
  b_pulmonary_trunk: [25, 14], b_left_atrium: [151, 16], b_left_ventricle: [62, -8],
  b_main_bronchus_l: [14, 10], b_main_bronchus_proper_r: [-14, 10], b_cricoid_cartilage: [28, 5],
  b_gallbladder: [-25, -50], b_pancreas: [140, 4],
  b_duodenum: [-20, -16], b_ascending_colon: [-36, 6], b_stomach: [27, 6],
  b_midbrain: [72, 5], b_cerebellum: [165, -15], b_corpus_callosum: [90, 20], b_thalamus_l: [85, 0],
  b_vastus_lateralis_l: [62, 2], b_vastus_medialis_l: [-41, 3],
  b_adductor_longus_l: [-42, 10], b_gracilis_l: [-60, -3],
};

function frame(plate: Plate, id?: string) {
  const mesh = plate.meshes.find(m => m.name === id);
  if (!mesh) return { center: new Vector3(), span: plate.size, anchor: new Vector3() };
  // Use the local mesh transform, not matrixWorld: the shared parent already recentres the plate.
  mesh.updateMatrix();
  const geometry = mesh.geometry;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const box = new Box3().copy(geometry.boundingBox!).applyMatrix4(mesh.matrix);
  const center = box.getCenter(new Vector3()).sub(plate.center);
  const point = new Vector3();
  const anchor = new Vector3();
  let best = Infinity;
  const vertices = geometry.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrix).sub(plate.center);
    const distance = point.distanceToSquared(center);
    if (distance < best) { best = distance; anchor.copy(point); }
  }
  return { center, span: box.getSize(new Vector3()), anchor };
}

interface Props {
  plate: Plate;
  controls: OrbitRef;
  focus?: string;
  isolated: boolean;
  region: boolean;
  pin: React.RefObject<HTMLDivElement | null>;
  manual: boolean;
  replay: number;
}

export default function LessonCamera({ plate, controls, focus, isolated, region, pin, manual, replay }: Props) {
  const { camera, size, invalidate } = useThree();
  const reduced = useReducedMotion();
  const subject = useMemo(() => frame(plate, focus), [plate, focus]);
  const flight = useRef<((time: number) => boolean) | null>(null);
  const projected = useMemo(() => new Vector3(), []);

  useEffect(() => {
    if (manual) return;
    const orbit = controls.current!;
    const start = new Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    const [yaw, pitch] = focus ? views[focus] ?? [0, 4] : [plate.system === 'skeletal' ? 50 : 0, 2];
    const delta = MathUtils.degToRad(yaw) - start.theta;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const origin = orbit.target.clone();
    const initial = camera.zoom;
    const base = Math.min(size.width * .8 / Math.hypot(plate.size.x, plate.size.z), size.height * .76 / plate.size.y);
    const fit = Math.min(size.width, size.height) * (isolated ? .73 : .56) / subject.span.length();
    const zoom = region ? base * .87 : focus ? MathUtils.clamp(fit, base * .92, base * (isolated ? 5 : 2)) : base;
    const destination = subject.center.clone().multiplyScalar(region ? .38 : 1);
    const started = performance.now();
    const move = (time: number) => {
      const t = reduced ? 1 : MathUtils.smoothstep(time - started, 0, 900);
      orbit.target.lerpVectors(origin, destination, t);
      camera.position.setFromSphericalCoords(3, MathUtils.lerp(start.phi, MathUtils.degToRad(90 - pitch), t),
        start.theta + turn * t).add(orbit.target);
      camera.zoom = MathUtils.lerp(initial, zoom, t);
      camera.updateProjectionMatrix();
      orbit.update();
      return t < 1;
    };
    flight.current = move(started) ? move : null;
    invalidate();
    return () => { flight.current = null; };
  }, [camera, controls, focus, invalidate, isolated, manual, plate, reduced, region, replay, size, subject]);

  useFrame(() => {
    if (flight.current?.(performance.now())) invalidate();
    else flight.current = null;
    if (!pin.current || !focus) return;
    camera.updateMatrixWorld();
    projected.copy(subject.anchor).project(camera);
    const x = (1 + projected.x) * size.width / 2;
    const y = (1 - projected.y) * size.height / 2;
    const el = pin.current;
    el.style.transform = `translate3d(${x - 6}px,${y - 6}px,0)`;
    el.style.visibility = x < 8 || x > size.width - 8 || y < 18 || y > size.height - 30 ? 'hidden' : 'visible';
    el.classList.toggle('pin-left', x > size.width / 2);
    el.classList.toggle('pin-below', y < 110);
  });

  return null;
}
