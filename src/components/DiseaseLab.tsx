import React, { useState } from 'react';
import { TopModuleNav } from './TopModuleNav';
import { DISEASE_COMPARISONS } from '../data/experiencesData';

const ComparisonSVG: React.FC<{ id: string; affected: boolean }> = ({ id, affected }) => {
  if (id === 'atherosclerosis') {
    return (
      <svg viewBox="0 0 260 220" className="w-full max-w-[260px]" role="img" aria-label={affected ? 'Atherosclerotic artery schematic' : 'Normal artery schematic'}>
        <circle cx="130" cy="110" r="82" fill="#6b2323" stroke="#9e3a3a" strokeWidth="6" />
        <circle cx="130" cy="110" r="64" fill="#9c3333" />
        {affected ? (
          <>
            <path d="M80 148 Q130 68 188 128 A64 64 0 0 1 80 148 Z" fill="#d9c27c" stroke="#b59b56" strokeWidth="2" />
            <ellipse cx="122" cy="86" rx="34" ry="22" fill="#2b0c0c" />
          </>
        ) : (
          <circle cx="130" cy="110" r="52" fill="#2b0c0c" />
        )}
        <text x="130" y="210" textAnchor="middle" fill="#9a968e" fontSize="9.5" fontFamily="IBM Plex Mono">
          {affected ? 'NARROWED LUMEN + PLAQUE' : 'OPEN ELASTIC LUMEN'}
        </text>
      </svg>
    );
  }
  if (id === 'osteoporosis') {
    const holes = affected ? [12, 16, 15, 18, 14, 17, 15, 13, 16] : [6, 7, 5, 6, 7, 5, 6, 7, 6];
    const pts = [
      [90, 75], [130, 75], [170, 75],
      [90, 110], [130, 110], [170, 110],
      [90, 145], [130, 145], [170, 145],
    ];
    return (
      <svg viewBox="0 0 260 220" className="w-full max-w-[260px]" role="img" aria-label={affected ? 'Osteoporotic bone schematic' : 'Healthy trabecular bone schematic'}>
        <circle cx="130" cy="110" r="80" fill="#d8cfbd" stroke="#a69c89" strokeWidth={affected ? 4 : 11} />
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={holes[i]} fill="#18191a" />
        ))}
        <text x="130" y="210" textAnchor="middle" fill="#9a968e" fontSize="9.5" fontFamily="IBM Plex Mono">
          {affected ? 'THINNED CORTEX · POROUS' : 'DENSE TRABECULAR MATRIX'}
        </text>
      </svg>
    );
  }
  if (id === 'arthritis') {
    return (
      <svg viewBox="0 0 260 220" className="w-full max-w-[260px]" role="img" aria-label={affected ? 'Osteoarthritis joint schematic' : 'Healthy synovial joint schematic'}>
        <rect x="65" y="30" width="130" height="58" rx="18" fill="#dfd5c3" />
        <rect x="65" y={affected ? 112 : 128} width="130" height="58" rx="18" fill="#dfd5c3" />
        <rect x="70" y="88" width="120" height={affected ? 6 : 18} fill={affected ? '#b8766f' : '#8fb3c9'} />
        <rect x="70" y={affected ? 106 : 110} width="120" height={affected ? 6 : 18} fill={affected ? '#b8766f' : '#8fb3c9'} />
        <text x="130" y="210" textAnchor="middle" fill="#9a968e" fontSize="9.5" fontFamily="IBM Plex Mono">
          {affected ? 'THINNED CARTILAGE · NARROWED' : 'EVEN CARTILAGE CUSHION'}
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 260 220" className="w-full max-w-[260px]" role="img" aria-label={affected ? 'Fatty liver schematic' : 'Healthy liver schematic'}>
      <path
        d="M52 108 Q62 52 145 55 Q215 62 208 118 Q185 168 122 156 Q62 144 52 108 Z"
        fill={affected ? '#b8945e' : '#73382c'}
        stroke={affected ? '#d1b077' : '#944a3c'}
        strokeWidth="3"
      />
      {affected &&
        [[105, 95], [140, 88], [168, 108], [122, 128], [150, 134], [90, 120]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="7" fill="#ecd59a" opacity="0.82" />
        ))}
      <text x="130" y="210" textAnchor="middle" fill="#9a968e" fontSize="9.5" fontFamily="IBM Plex Mono">
        {affected ? 'LIPID VACUOLE ACCUMULATION' : 'HEALTHY PARENCHYMA'}
      </text>
    </svg>
  );
};

export const DiseaseLab: React.FC = () => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const comp = DISEASE_COMPARISONS[selectedIdx];

  return (
    <div className="min-h-screen bg-[#080909] text-[#E8E5DE] flex flex-col">
      <TopModuleNav tone="dark" activeRoute="disease" />

      <div className="mx-auto w-full max-w-[1480px] flex-1 px-5 md:px-10 py-10 md:py-14 space-y-10">
        <div className="border-b border-[#E8E5DE]/12 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#ff9386] mb-2">
              Phase 4 · Educational Pathology Comparison
            </p>
            <h1 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.04em] uppercase">
              Healthy vs. Affected
            </h1>
          </div>
          <p className="font-mono-sci text-[9.5px] uppercase tracking-[0.12em] text-[#9A968E] max-w-sm">
            Illustrative educational schematics only — never for diagnosis or clinical assessment.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {DISEASE_COMPARISONS.map((d, i) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedIdx(i)}
              className={`border px-3.5 py-2 font-mono-sci text-[9.5px] tracking-[0.14em] uppercase cursor-pointer ${
                i === selectedIdx
                  ? 'border-[#B83232] bg-[#B83232] text-[#F2EFE8]'
                  : 'border-[#E8E5DE]/18 text-[#9A968E] hover:text-[#E8E5DE]'
              }`}
            >
              {d.index} {d.title}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-[#E8E5DE]/14 bg-[#0E1010] p-8 flex flex-col items-center">
            <p className="font-mono-sci text-[10px] tracking-[0.16em] uppercase text-[#9A968E] mb-4">
              Baseline · {comp.healthyLabel}
            </p>
            <ComparisonSVG id={comp.id} affected={false} />
          </div>

          <div className="border border-[#B83232]/40 bg-[#120D0D] p-8 flex flex-col items-center">
            <p className="font-mono-sci text-[10px] tracking-[0.16em] uppercase text-[#ff9386] mb-4">
              Affected · {comp.affectedLabel}
            </p>
            <ComparisonSVG id={comp.id} affected={true} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-[#E8E5DE]/12 pt-8">
          <div className="lg:col-span-6 space-y-2">
            <p className="font-mono-sci text-[9.5px] tracking-[0.16em] uppercase text-[#ff9386]">
              Mechanism
            </p>
            <p className="text-sm leading-relaxed text-[#C4C0B8]">{comp.mechanism}</p>
            <p className="font-mono-sci text-[9px] text-[#9A968E] pt-2">
              {comp.disclaimer} · Ref: {comp.reference}
            </p>
          </div>
          <div className="lg:col-span-6 space-y-2">
            <p className="font-mono-sci text-[9.5px] tracking-[0.16em] uppercase text-[#9A968E]">
              Key Structural Differences
            </p>
            <ul className="space-y-2 text-sm text-[#E8E5DE]">
              {comp.visualDifferences.map((v) => (
                <li key={v} className="border-l-2 border-[#B83232] pl-3 py-0.5">
                  {v}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
