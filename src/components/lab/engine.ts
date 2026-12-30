import type { ComponentType } from 'react';

export type Phase = [start: number, title: string, detail: string];
export interface Frame {
  t: number;
  rate: number;
  value: number;
  stage: number;
  view: number;
}
export interface Experiment {
  title: string;
  subtitle: string;
  views: string[];
  legend: string[];
  phases: Phase[];
  parameter?: [name: string, unit: string, min: number, max: number, initial: number, preset: number];
  presets?: [string, string];
  seconds: (rate: number) => number;
  trace: string;
  range: [number, number];
  signal: (t: number, rate: number) => number;
  status: (frame: Frame) => string;
  source: string;
  organ?: string;
  key: string;
  Scene: ComponentType<Frame>;
  diagram?: ComponentType<Frame>;
  description?: string;
}

export const clamp = (n: number, low = 0, high = 1) =>
  Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : low;
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
export const pulse = (t: number, center: number, width: number) => Math.exp(-(((t - center) / width) ** 2));
export function bound(exp: Experiment, rate: number) {
  const p = exp.parameter;
  return p ? Math.round(clamp(rate, p[2], p[3])) : 1;
}
export function sample(exp: Experiment, t: number, rate: number, view = 0): Frame {
  t = clamp(t);
  rate = bound(exp, rate);
  let stage = 0;
  while (stage + 1 < exp.phases.length && t >= exp.phases[stage + 1][0]) stage++;
  return { t, rate, stage, view, value: exp.signal(t, rate) };
}
export function advance(t: number, seconds: number, duration: number, speed: number) {
  if (!(duration > 0) || !Number.isFinite(seconds) || seconds <= 0) return clamp(t);
  return (clamp(t) + (seconds * clamp(speed, 0.125, 2)) / duration) % 1;
}
export function ordinate(exp: Experiment, value: number) {
  return 68 - 60 * ramp(value, ...exp.range);
}
