import { useState } from 'react';
import type { AnatomyStructure } from '../data/anatomyData';
import { zParts } from '../data/bodyAnatomy';

const ROW = 58;
const OVERSCAN = 5;

export function StructureResults({ rows, pick }: { rows: AnatomyStructure[]; pick: (key: string) => void }) {
  const [offset, setOffset] = useState(0);
  const [height, setHeight] = useState(480);
  const start = Math.max(0, Math.floor(offset / ROW) - OVERSCAN);
  const end = Math.ceil((offset + height) / ROW) + OVERSCAN;
  return (
    <div
      aria-label="Anatomical results"
      tabIndex={0}
      className="max-h-[55vh] overflow-y-auto dark-scroll"
      onScroll={event => {
        setOffset(event.currentTarget.scrollTop);
        setHeight(event.currentTarget.clientHeight);
      }}
    >
      <div style={{ height: rows.length * ROW, position: 'relative' }}>
        {rows.slice(start, end).map((entry, index) => (
          <button
            key={entry.key}
            type="button"
            onClick={() => pick(entry.key)}
            style={{ top: (start + index) * ROW, height: ROW }}
            className="absolute flex w-full items-center justify-between gap-2 overflow-hidden border-b border-white/8 px-4 text-left hover:bg-[#1C1F1F] focus-visible:bg-[#1C1F1F]"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm text-[#E8E5DE]" title={entry.label}>{entry.label}</span>
              <span className="block truncate font-mono-sci text-[9.5px] uppercase text-[#9A968E]">
                {entry.category} / {zParts[entry.key]?.[3] ?? entry.system}
              </span>
            </span>
            <span className="font-mono-sci text-[9px] uppercase text-[#D26868]">{entry.system}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
