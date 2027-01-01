import React, { Suspense, lazy, useEffect } from 'react';
import { useAtlasStore, type AppRoute } from './store/useAtlasStore';
import { LandingExhibition } from './components/LandingExhibition';
import { useGuideReturn } from './store/guideReturn';

// Lazy-load secondary workspaces for lean initial bundle size
const AnatomyWorkspace = lazy(() => import('./components/AnatomyWorkspace'));
const SimulationLab = lazy(() =>
  import('./components/SimulationLab').then((m) => ({ default: m.SimulationLab }))
);
const BeyondVisible = lazy(() =>
  import('./components/BeyondVisible').then((m) => ({ default: m.BeyondVisible }))
);
const JourneyWithin = lazy(() =>
  import('./components/JourneyWithin').then((m) => ({ default: m.JourneyWithin }))
);
const DiseaseLab = lazy(() =>
  import('./components/DiseaseLab').then((m) => ({ default: m.DiseaseLab }))
);
const LearningHub = lazy(() =>
  import('./components/LearningHub').then((m) => ({ default: m.LearningHub }))
);

const AnatomyExam = lazy(() => import('./components/exam/AnatomyExam'));

const VALID_ROUTES = new Set<AppRoute>([
  'exam',
  'gallery',
  'atlas',
  'lab',
  'beyond',
  'journeys',
  'organs',
  'disease',
  'learn',
]);

const DARK_ROUTES = new Set<AppRoute>(['atlas', 'lab', 'beyond', 'disease']);

const RouteFallback: React.FC<{ dark: boolean }> = ({ dark }) => (
  <div
    role="status" className={`flex h-screen w-screen items-center justify-center font-mono-sci text-[10px] tracking-[0.2em] uppercase ${
      dark ? 'bg-[#080909] text-[#9A968E]' : 'bg-[#F2EFE8] text-[#5E5951]'
    }`}
  >
    <span className="text-center leading-loose">Loading exhibition module…<br/>BIOVERSE 4.1 · Shubham Sanjay Shewalkar</span>
  </div>
);

export const App: React.FC = () => {
  const route = useAtlasStore((s) => s.route);
  const restore = useGuideReturn(s => s.restore);
  const setRoute = useAtlasStore((s) => s.setRoute);
  const studying = route !== 'gallery';
  useEffect(() => {
    if (!studying) return;
    let dispose: (() => void) | undefined;
    let active = true;
    void import('./store/studyTime').then(({ trackStudy }) => {
      if (active) dispose = trackStudy();
    });
    return () => {
      active = false;
      dispose?.();
    };
  }, [studying]);

  // Sync URL hash for deep links and browser back/forward
  useEffect(() => {
    const syncFromHash = () => {
      const raw = window.location.hash.replace(/^#\/?/, '').trim();
      if (!raw || /^scene-\d+$/.test(raw)) {
        // A history traversal to the initial URL must not push another entry.
        useAtlasStore.setState({ route: 'gallery', examId: undefined, labId: undefined, guideId: undefined });
        return;
      }
      if (raw.startsWith('exam/')) {
        setRoute('exam', raw.split('/')[1]);
        return;
      }
      if (raw.startsWith('lab/')) {
        setRoute('lab', raw.split('/')[1]);
        return;
      }
      if (raw.startsWith('learn/')) {
        setRoute('learn', raw.split('/')[1]);
        return;
      }
      if (raw.startsWith('organs/')) {
        const slug = raw.split('/')[1] || 'heart';
        setRoute('organs', slug);
        return;
      }
      if (VALID_ROUTES.has(raw as AppRoute)) {
        setRoute(raw as AppRoute);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [setRoute]);

  useEffect(() => {
    document.body.style.backgroundColor = DARK_ROUTES.has(route) ? '#080909' : '#F2EFE8';
    if (route !== 'gallery' || !/^#scene-\d+$/.test(window.location.hash)) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [route]);

  const isDark = DARK_ROUTES.has(route);

  return (
    <>
    {restore && <button type="button" onClick={restore}
      className="restore-guide fixed z-50 bottom-3 left-3 cursor-pointer bg-[#163736] text-[#f2eee5] border border-[#91c7bd] px-4 py-2 text-sm">↶ Restore previous view</button>}
      <main key={route} className={route === 'gallery' ? undefined : 'workspace-enter'}>
        <Suspense fallback={<RouteFallback dark={isDark} />}>
          {route === 'gallery' && <LandingExhibition />}
          {(route === 'atlas' || route === 'organs') && <AnatomyWorkspace route={route} />}
          {route === 'lab' && <SimulationLab />}
          {route === 'beyond' && <BeyondVisible />}
          {route === 'journeys' && <JourneyWithin />}
          {route === 'disease' && <DiseaseLab />}
          {route === 'learn' && <LearningHub />}
          {route === 'exam' && <AnatomyExam />}
        </Suspense>
      </main>
    </>
  );
};

export default App;
