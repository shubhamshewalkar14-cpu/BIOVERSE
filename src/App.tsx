import React, { Suspense, lazy, useEffect } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useAtlasStore, type AppRoute } from './store/useAtlasStore';
import { useAnatomyModel } from './three/loadAnatomyModel';
import { useProgressiveAnatomy } from './three/useProgressiveAnatomy';
import { LandingExhibition } from './components/LandingExhibition';
import { trackStudy } from './store/studyTime';
import { useGuideReturn } from './store/guideReturn';

// Lazy-load secondary workspaces for lean initial bundle size
const AtlasWorkspace = lazy(() =>
  import('./components/AtlasWorkspace').then((m) => ({ default: m.AtlasWorkspace }))
);
const SimulationLab = lazy(() =>
  import('./components/SimulationLab').then((m) => ({ default: m.SimulationLab }))
);
const BeyondVisible = lazy(() =>
  import('./components/BeyondVisible').then((m) => ({ default: m.BeyondVisible }))
);
const JourneyWithin = lazy(() =>
  import('./components/JourneyWithin').then((m) => ({ default: m.JourneyWithin }))
);
const OrganMonograph = lazy(() =>
  import('./components/OrganMonograph').then((m) => ({ default: m.OrganMonograph }))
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
  useEffect(trackStudy, []);
  const route = useAtlasStore((s) => s.route);
  const restore = useGuideReturn(s => s.restore);
  const sex = useAtlasStore((s) => s.sex);
  const setRoute = useAtlasStore((s) => s.setRoute);

  const detailed = useAtlasStore(s => s.detailed);
  const needsModel =
    route === 'gallery' || route === 'atlas' || route === 'organs';
  const quality = useAtlasStore(s => s.graphicsQuality);
  const useZ = route === 'atlas' && detailed && sex === 'male';
  const progressive = useZ && (quality === 'low' || quality === 'balanced');
  const fullModel = useAnatomyModel(useZ ? 'z' : sex, needsModel && !progressive);
  const overview = useProgressiveAnatomy(progressive);
  const modelState = progressive ? overview : fullModel;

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
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  const isDark = DARK_ROUTES.has(route);

  return (
    <>
    {restore && <button type="button" onClick={restore}
      className="restore-guide fixed z-50 bottom-3 left-3 cursor-pointer bg-[#163736] text-[#f2eee5] border border-[#91c7bd] px-4 py-2 text-sm">↶ Restore previous view</button>}
    <MotionConfig reducedMotion="user"><AnimatePresence mode="wait">
      <motion.main
        key={route}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <Suspense fallback={<RouteFallback dark={isDark} />}>
          {route === 'gallery' && (
            <LandingExhibition
              gltf={modelState.gltf}
              loading={modelState.loading}
              progress={modelState.progress}
              error={modelState.error}
            />
          )}
          {route === 'atlas' && (
            <AtlasWorkspace
              gltf={modelState.gltf}
              loading={modelState.loading}
              progress={modelState.progress}
              error={modelState.error}
            />
          )}
          {route === 'lab' && <SimulationLab />}
          {route === 'beyond' && <BeyondVisible />}
          {route === 'journeys' && <JourneyWithin />}
          {route === 'organs' && <OrganMonograph gltf={modelState.gltf} />}
          {route === 'disease' && <DiseaseLab />}
          {route === 'learn' && <LearningHub />}
          {route === 'exam' && <AnatomyExam />}
        </Suspense>
      </motion.main>
    </AnimatePresence></MotionConfig>
    </>
  );
};

export default App;
