import { Box3, MathUtils, Vector3 } from 'three';

// Fit all eight corners, including camera-side depth. Fractions reserve room
// for UI without stretching the model or changing the vertical field of view.
export function fitView(
  box: Box3,
  direction: Vector3,
  fov: number,
  aspect: number,
  width = 0.88,
  height = 0.81,
) {
  const target = box.getCenter(new Vector3());
  const z = direction.clone().normalize();
  if (!z.lengthSq()) z.set(0, 0, 1);
  const x = new Vector3().crossVectors(new Vector3(0, 1, 0), z).normalize();
  if (!x.lengthSq()) x.set(1, 0, 0);
  const y = new Vector3().crossVectors(z, x);
  const tan = Math.tan(MathUtils.degToRad(fov / 2));
  let distance = 0.025;
  for (const a of [box.min.x, box.max.x])
    for (const b of [box.min.y, box.max.y])
      for (const c of [box.min.z, box.max.z]) {
        const v = new Vector3(a, b, c).sub(target);
        distance = Math.max(
          distance,
          v.dot(z) +
            Math.max(0.01, Math.abs(v.dot(x)) / (tan * aspect * width), Math.abs(v.dot(y)) / (tan * height)),
        );
      }
  return { target, pos: target.clone().addScaledVector(z, distance) };
}
