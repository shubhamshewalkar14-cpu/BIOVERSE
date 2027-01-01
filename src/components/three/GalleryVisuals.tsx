import type { ComponentProps } from 'react';
import { useAtlasStore } from '../../store/useAtlasStore';
import { useAnatomyModel } from '../../three/loadAnatomyModel';
import { GallerySpecimenCanvas } from './GallerySpecimenCanvas';
import { HeartShowcaseCanvas } from './HeartShowcaseCanvas';

export function Specimen(props: Omit<ComponentProps<typeof GallerySpecimenCanvas>, 'gltf'>) {
  const sex = useAtlasStore(s => s.sex);
  const { gltf, loading, progress, error } = useAnatomyModel(sex);
  return (
    <>
      {loading && !gltf && (
        <div role="status" className="flex flex-col items-center justify-center text-center px-6">
          <span className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#5E5951] mb-3">
            Preparing Anatomical Specimen
          </span>
          <div className="w-48 h-px bg-[#101010]/15 relative overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-[#B83232] transition-all duration-200"
              style={{ width: `${Math.max(4, progress)}%` }}
            />
          </div>
          <span className="font-mono-sci text-[10px] text-[#5E5951] mt-2 tabular-nums">
            {progress}%
          </span>
        </div>
      )}

      {error && (
        <div role="alert" className="max-w-sm border border-[#B83232]/30 bg-[#E6DFD2] p-6 text-center">
          <p className="font-mono-sci text-[10px] tracking-[0.18em] uppercase text-[#a52c2c] mb-2">
            Specimen Load Error
          </p>
          <p className="text-xs text-[#5E5951]">{error}</p>
        </div>
      )}

      {gltf && (
        <div className="h-full w-full max-w-[980px]">
          <GallerySpecimenCanvas gltf={gltf} {...props} />
        </div>
      )}
    </>
  );
}

export function Heart(props: Omit<ComponentProps<typeof HeartShowcaseCanvas>, 'gltf'>) {
  const sex = useAtlasStore(s => s.sex);
  const { gltf } = useAnatomyModel(sex);
  return gltf ? <HeartShowcaseCanvas gltf={gltf} {...props} /> : (
    <div className="flex h-full items-center justify-center font-mono-sci text-[10px] tracking-[0.18em] uppercase text-[#9A968E]">
      Awaiting verified cardiac mesh...
    </div>
  );
}
