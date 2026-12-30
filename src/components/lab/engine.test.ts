import { describe, it, expect } from 'vitest';
import { advance, bound, sample, ordinate } from './engine';
import heart, { beat, ecg } from './heart';

describe('Simulation clock', () => {
  it('is invariant to frame partition and respects playback speed', () => {
    const a = advance(0.12, 0.2, 0.8, 0.5);
    expect(advance(a, 0.2, 0.8, 0.5)).toBeCloseTo(advance(0.12, 0.4, 0.8, 0.5));
    expect(advance(0.99, 0.1, 1, 2)).toBeCloseTo(0.19);
    expect(advance(0.5, 0, 1, 2)).toBe(0.5);
  });
  it('bounds input and maps the graph to the sampled signal', () => {
    expect(bound(heart, NaN)).toBe(45);
    expect(bound(heart, 300)).toBe(140);
    expect(sample(heart, -1, 50).t).toBe(0);
    expect(ordinate(heart, 1.05)).toBe(8);
    expect(sample(heart, 0.304, 72).value).toBe(ecg(0.304));
  });
});
it('separates filling, closed-valve phases and ejection after QRS', () => {
  expect(beat(0.25).av).toBe(true);
  expect(beat(0.36)).toMatchObject({ av: false, out: false });
  expect(beat(0.5).out).toBe(true);
  expect(beat(0.72)).toMatchObject({ av: false, out: false });
  expect(beat(0.68).ventricle).toBeGreaterThan(beat(0.42).ventricle);
  expect(beat(1).ventricle).toBeCloseTo(beat(0).ventricle);
  expect(heart.seconds(120)).toBe(0.5);
});

import breath, { volume } from './breath';
it('reverses airflow at peak excursion and halves the period at double rate', () => {
  expect(volume(0)).toBe(0);
  expect(volume(0.4)).toBe(1);
  expect(volume(0.6)).toBeGreaterThan(volume(0.8));
  expect(sample(breath, 0.4, 14).stage).toBe(2);
  expect(breath.seconds(28)).toBe(breath.seconds(14) / 2);
});

import digestion, { transit } from './transit';
it('crosses tract boundaries continuously on the same clock as the chart', () => {
  [0, 0.2, 0.45, 0.82].forEach((t, i) => {
    expect(sample(digestion, t, 1)).toMatchObject({ stage: i, value: i });
    expect(transit(t + 1e-6)).toBeCloseTo(i, 4);
  });
  expect(transit(1)).toBe(4);
});

import { tension } from './muscle';
it('sums closely spaced twitches and relaxes after the train', () => {
  expect(tension(0.05, 35)).toBe(0);
  expect(tension(0.48, 35)).toBeGreaterThan(tension(0.48, 5));
  expect(tension(0.99, 35)).toBeLessThan(0.03);
  expect(tension(0.55, 50)).toBeLessThan(1);
});

import { voltage, release } from './neuron';
it('differentiates graded inputs from an all-or-none spike and delayed release', () => {
  expect(voltage(0, 80)).toBe(-70);
  expect(voltage(0.21, 59)).toBeLessThan(-55);
  expect(voltage(0.21, 60)).toBe(30);
  expect(voltage(0.33, 80)).toBe(-80);
  expect(voltage(0.46, 90)).toBe(-70);
  expect(release(0.8, 59)).toBe(false);
  expect(release(0.7, 80)).toBe(false);
  expect(release(0.8, 80)).toBe(true);
});

import { fluid } from './renal';
it('preserves water through the ascending limb and balances illustrative recovery', () => {
  expect(fluid(0.18)).toBe(1);
  expect(fluid(0.4)).toBeCloseTo(0.35);
  expect(fluid(0.52)).toBe(fluid(0.62));
  expect(fluid(1)).toBeCloseTo(0.01);
  for (let i = 1; i <= 100; i++) expect(fluid(i / 100)).toBeLessThanOrEqual(fluid((i - 1) / 100));
});
