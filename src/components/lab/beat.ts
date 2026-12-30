import { ease, ramp } from './engine';
export function beat(t: number) {
  const av = t < 0.33 || t >= 0.77,
    out = t >= 0.41 && t < 0.69;
  const atrium = ease(ramp(t, 0.19, 0.32)) - ease(ramp(t, 0.33, 0.55));
  const ventricle =
    0.35 -
    0.23 * ease(ramp(t, 0, 0.19)) -
    0.12 * ease(ramp(t, 0.19, 0.33)) +
    ease(ramp(t, 0.41, 0.69)) -
    0.65 * ease(ramp(t, 0.77, 1));
  return { av, out, atrium, ventricle };
}
