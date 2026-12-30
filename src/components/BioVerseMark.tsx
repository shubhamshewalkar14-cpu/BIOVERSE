import React from 'react';

interface BioVerseMarkProps {
  tone?: 'dark' | 'light';
  compact?: boolean;
  className?: string;
}

/**
 * Custom minimal BioVerse geometric wordmark.
 * Two orthogonal anatomical planes intersecting at a crimson sagittal origin.
 */
export const BioVerseMark: React.FC<BioVerseMarkProps> = ({
  tone = 'dark',
  compact = false,
  className = '',
}) => {
  const stroke = tone === 'dark' ? '#101010' : '#E8E5DE';
  const textClass = tone === 'dark' ? 'text-[#101010]' : 'text-[#E8E5DE]';
  const subClass = tone === 'dark' ? 'text-[#5E5951]' : 'text-[#9A968E]';
  const dividerClass = tone === 'dark' ? 'bg-[#101010]/20' : 'bg-[#E8E5DE]/20';

  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer anatomical meridian frame */}
        <circle cx="13" cy="13" r="11.25" stroke={stroke} strokeWidth="0.9" opacity="0.85" />
        {/* Sagittal axis ellipse */}
        <ellipse cx="13" cy="13" rx="4.75" ry="11.25" stroke={stroke} strokeWidth="0.8" opacity="0.7" />
        {/* Coronal hairline */}
        <line x1="1.75" y1="13" x2="24.25" y2="13" stroke={stroke} strokeWidth="0.75" opacity="0.55" />
        {/* Anatomical crimson origin point */}
        <circle cx="13" cy="13" r="2.1" fill="#B83232" />
      </svg>

      <span className="inline-flex items-center gap-2.5 leading-none">
        <span
          className={`font-display text-[13px] font-semibold tracking-[0.22em] uppercase ${textClass}`}
        >
          BioVerse
        </span>
        {!compact && (
          <>
            <span className={`hidden sm:inline-block h-3 w-px ${dividerClass}`} />
            <span
              className={`hidden sm:inline-block font-mono-sci text-[9px] tracking-[0.18em] uppercase ${subClass}`}
            >
              The Living Atlas
            </span>
          </>
        )}
      </span>
    </span>
  );
};
