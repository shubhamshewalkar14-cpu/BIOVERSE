import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { TopModuleNav } from './TopModuleNav';
import { BEYOND_SCALES } from '../data/experiencesData';
import { useAtlasStore } from '../store/useAtlasStore';

const ScaleVisual: React.FC<{ id: string }> = ({ id }) => {
  if (id === 'tissue') {
    return (
      <svg viewBox="0 0 420 300" className="w-full max-w-md" role="img" aria-label="Illustrative alveolar sac cross-section">
        <circle cx="150" cy="145" r="68" fill="#2c1d1f" stroke="#c88d8a" strokeWidth="2.5" />
        <circle cx="245" cy="120" r="56" fill="#2c1d1f" stroke="#c88d8a" strokeWidth="2.5" />
        <circle cx="240" cy="210" r="46" fill="#2c1d1f" stroke="#c88d8a" strokeWidth="2.5" />
        <path d="M60 190 Q150 265 320 245 Q375 170 330 70" stroke="#4f6b8a" strokeWidth="8" fill="none" opacity="0.7" />
        <path d="M120 140 L180 140 M150 110 L150 170" stroke="#e8e5de" strokeWidth="1" opacity="0.3" />
        <text x="210" y="286" textAnchor="middle" fill="#9a968e" fontSize="10" fontFamily="IBM Plex Mono">
          ILLUSTRATIVE SCHEMATIC · ALVEOLAR-CAPILLARY INTERFACE
        </text>
      </svg>
    );
  }
  if (id === 'cell') {
    return (
      <svg viewBox="0 0 420 300" className="w-full max-w-md" role="img" aria-label="Illustrative erythrocyte and neuron diagram">
        <ellipse cx="145" cy="150" rx="68" ry="44" fill="#8e2828" stroke="#cc4e4e" strokeWidth="2" />
        <ellipse cx="145" cy="150" rx="28" ry="15" fill="#541717" opacity="0.7" />
        <circle cx="295" cy="150" r="38" fill="#3a301e" stroke="#d4bc7c" strokeWidth="2" />
        <path d="M295 112 L270 68 M333 150 L395 150 M295 188 L272 232 M324 126 L362 88" stroke="#d4bc7c" strokeWidth="2" fill="none" />
        <text x="145" y="220" textAnchor="middle" fill="#9a968e" fontSize="9.5" fontFamily="IBM Plex Mono">ERYTHROCYTE (~7.5 µm)</text>
        <text x="295" y="220" textAnchor="middle" fill="#9a968e" fontSize="9.5" fontFamily="IBM Plex Mono">NEURON SOMA</text>
      </svg>
    );
  }
  if (id === 'organelle') {
    return (
      <svg viewBox="0 0 420 300" className="w-full max-w-md" role="img" aria-label="Illustrative mitochondrion schematic">
        <rect x="75" y="88" width="270" height="124" rx="62" fill="#231917" stroke="#c87d5b" strokeWidth="3" />
        <path
          d="M110 150 C125 108, 145 108, 160 150 C175 192, 195 192, 210 150 C225 108, 245 108, 260 150 C275 192, 295 192, 310 150"
          stroke="#e2a585"
          strokeWidth="4"
          fill="none"
        />
        <text x="210" y="250" textAnchor="middle" fill="#9a968e" fontSize="10" fontFamily="IBM Plex Mono">
          ILLUSTRATIVE SCHEMATIC · MITOCHONDRIAL CRISTAE
        </text>
      </svg>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center text-center p-8 border border-[#E8E5DE]/16 max-w-sm">
      <p className="font-mono-sci text-[9.5px] tracking-[0.2em] uppercase text-[#ff9386] mb-2">
        Verified 3D Asset Scale
      </p>
      <p className="font-display text-6xl font-medium tracking-[-0.04em] text-[#E8E5DE]">
        {id === 'macro' ? '10⁰' : id === 'system' ? '10⁻¹' : '10⁻²'}
        <span className="text-xl text-[#9A968E] ml-2">m</span>
      </p>
      <p className="text-xs text-[#9A968E] mt-4 leading-relaxed">
        Backed directly by open-anatomy-3d GLB meshes. Inspect interactively inside The Living Body
        workspace.
      </p>
    </div>
  );
};

export const BeyondVisible: React.FC = () => {
  const enterAtlas = useAtlasStore((s) => s.enterAtlas);
  const [idx, setIdx] = useState(0);
  const level = BEYOND_SCALES[idx];

  return (
    <div className="min-h-screen bg-[#080909] text-[#E8E5DE] flex flex-col">
      <TopModuleNav tone="dark" activeRoute="beyond" />

      <div className="mx-auto w-full max-w-[1480px] flex-1 px-5 md:px-10 py-10 md:py-14 flex flex-col justify-between gap-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E8E5DE]/12 pb-6">
          <div>
            <p className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#ff9386] mb-2">
              Signature Experience · Biological Scale Explorer
            </p>
            <h1 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.04em] uppercase">
              Beyond the Visible
            </h1>
          </div>

          <div className="flex items-center gap-2 font-mono-sci text-[10px] text-[#9A968E]">
            <span>{level.power}</span>
            <span className="text-[#E8E5DE]/30">/</span>
            <span className="text-[#E8E5DE]">{level.unitLabel}</span>
          </div>
        </div>

        {/* Central Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 border border-[#E8E5DE]/20 px-3 py-1 font-mono-sci text-[9px] tracking-[0.14em] uppercase">
              <span
                className={`h-1.5 w-1.5 ${
                  level.sourceType === 'verified-3d' ? 'bg-[#B83232]' : 'bg-[#d4bc7c]'
                }`}
              />
              {level.sourceType === 'verified-3d'
                ? 'Verified 3D Dataset'
                : 'Illustrative Educational Schematic'}
            </div>

            <div>
              <span className="font-mono-sci text-xs tracking-[0.18em] text-[#9A968E]">
                Scale {level.index} of 06
              </span>
              <h2 className="font-display text-4xl md:text-5xl font-medium tracking-[-0.03em] mt-1">
                {level.name}
              </h2>
              <p className="font-serif-editorial italic text-xl text-[#9A968E] mt-1">
                {level.latin}
              </p>
            </div>

            <p className="text-sm md:text-[15px] leading-relaxed text-[#C4C0B8] max-w-lg">
              {level.description}
            </p>

            <ul className="space-y-2 border-t border-[#E8E5DE]/12 pt-4 max-w-md">
              {level.highlights.map((h) => (
                <li key={h} className="font-mono-sci text-[10px] tracking-[0.08em] text-[#9A968E] flex items-center gap-2">
                  <span className="h-1 w-1 bg-[#B83232]" />
                  {h}
                </li>
              ))}
            </ul>

            <p className="font-mono-sci text-[9px] tracking-[0.08em] uppercase text-[#9A968E]">
              {level.sourceNote}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-2 border border-[#E8E5DE]/20 px-4 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] disabled:opacity-35 hover:border-[#E8E5DE] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Zoom Out
              </button>
              <button
                type="button"
                disabled={idx === BEYOND_SCALES.length - 1}
                onClick={() => setIdx((i) => Math.min(BEYOND_SCALES.length - 1, i + 1))}
                className="inline-flex items-center gap-2 bg-[#E8E5DE] text-[#080909] px-5 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] disabled:opacity-35 hover:bg-[#B83232] hover:text-[#F2EFE8] transition-colors cursor-pointer"
              >
                Zoom Deeper <ArrowRight className="w-3.5 h-3.5" />
              </button>
              {level.sourceType === 'verified-3d' && (
                <button
                  type="button"
                  onClick={() =>
                    enterAtlas({
                      selectedKey: level.organKey ?? null,
                      systemId: level.id === 'system' ? 'cardiovascular' : null,
                    })
                  }
                  className="inline-flex items-center gap-1.5 border-b border-[#E8E5DE]/35 pb-1 font-mono-sci text-[10px] uppercase tracking-[0.14em] text-[#E8E5DE] hover:border-[#B83232] hover:text-[#ff9386] cursor-pointer"
                >
                  Open in Atlas <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 flex items-center justify-center min-h-[340px] border border-[#E8E5DE]/12 bg-[#0D0F0F] p-8">
            <ScaleVisual id={level.id} />
          </div>
        </div>

        {/* Scale Ruler Navigation */}
        <div className="border-t border-[#E8E5DE]/14 pt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {BEYOND_SCALES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIdx(i)}
              className={`text-left border-t-2 pt-3 transition-colors cursor-pointer ${
                i === idx
                  ? 'border-[#B83232] text-[#E8E5DE]'
                  : 'border-[#E8E5DE]/12 text-[#9A968E] hover:text-[#E8E5DE]'
              }`}
            >
              <p className="font-mono-sci text-[10px] tabular-nums">{s.power}</p>
              <p className="font-display text-sm font-medium mt-0.5">{s.name}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
