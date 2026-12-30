import { day } from './profile';
import { useLearningStore } from './useLearningStore';
import { useAtlasStore } from './useAtlasStore';
// Credit intervals bracketed by intentional input, never a running tab or autoplay.
export const activeGap = (previous: number | null, now: number) =>
  previous !== null && now > previous && now - previous <= 30000 && day(now) === day(previous)
    ? now - previous
    : 0;
export function trackStudy() {
  let last: number | null = null;
  const stop = () => {
    last = null;
  };
  function input(e: Event) {
    const route = useAtlasStore.getState().route;
    if (
      !e.isTrusted ||
      document.hidden ||
      !document.hasFocus() ||
      !['learn', 'atlas', 'exam', 'lab', 'organs', 'journeys'].includes(route)
    ) {
      stop();
      return;
    }
    if (e instanceof KeyboardEvent && e.repeat) return;
    const now = Date.now();
    if (last !== null && now - last < 1000) return;
    const ms = activeGap(last, now);
    last = now;
    if (ms) useLearningStore.getState().study(day(now), ms);
  }
  const types = ['pointerdown', 'keydown', 'wheel'];
  types.forEach((t) => window.addEventListener(t, input, { capture: true, passive: true }));
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', stop);
  const off = useAtlasStore.subscribe((n, p) => {
    if (n.route !== p.route) stop();
  });
  return () => {
    off();
    types.forEach((t) => window.removeEventListener(t, input, true));
    window.removeEventListener('blur', stop);
    document.removeEventListener('visibilitychange', stop);
  };
}
