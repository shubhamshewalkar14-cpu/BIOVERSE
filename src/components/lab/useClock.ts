import { useState, useEffect } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { advance } from './engine';

export function useClock(duration: number, speed: number, initial = 0.5, system = '', restored?: number) {
  const reduced = useReducedMotion();
  const [playing, play] = useState(restored === undefined && !reduced);
  const [t, seek] = useState(restored ?? initial);
  const [previous, remember] = useState(system);
  if (previous !== system) {
    remember(system);
    seek(initial);
    play(!reduced);
  }
  useEffect(() => {
    if (reduced) play(false);
  }, [reduced]);
  useEffect(() => {
    if (!playing) return;
    let raf = 0,
      last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      seek((prev) => advance(prev, dt, duration, speed));
      raf = requestAnimationFrame(tick);
    };
    const resume = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };
    resume();
    document.addEventListener('visibilitychange', resume);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [playing, duration, speed, system]);
  return { playing, play, t, seek };
}
