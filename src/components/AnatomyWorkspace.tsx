import { lazy } from 'react';
import { useAtlasStore } from '../store/useAtlasStore';
import { useAnatomyModel } from '../three/loadAnatomyModel';
import { useProgressiveAnatomy } from '../three/useProgressiveAnatomy';

const Atlas = lazy(() => import('./AtlasWorkspace').then(m => ({ default: m.AtlasWorkspace })));
const Organs = lazy(() => import('./OrganMonograph').then(m => ({ default: m.OrganMonograph })));

export default function AnatomyWorkspace({ route }: { route: 'atlas' | 'organs' }) {
  const sex = useAtlasStore(s => s.sex);
  const detailed = useAtlasStore(s => s.detailed);
  const quality = useAtlasStore(s => s.graphicsQuality);
  const useDetailedBody = route === 'atlas' && detailed && sex === 'male';
  const progressive = useDetailedBody && (quality === 'low' || quality === 'balanced');
  const fullModel = useAnatomyModel(useDetailedBody ? 'z' : sex, !progressive);
  const overview = useProgressiveAnatomy(progressive);
  const model = progressive ? overview : fullModel;

  return route === 'atlas' ? <Atlas {...model} /> : <Organs gltf={model.gltf} />;
}
