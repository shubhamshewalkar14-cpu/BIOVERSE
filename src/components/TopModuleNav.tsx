import React, { useEffect, useRef } from 'react';
import { BioVerseMark } from './BioVerseMark';
import { useAtlasStore, type AppRoute } from '../store/useAtlasStore';

interface TopModuleNavProps {
  tone?: 'light' | 'dark';
  activeRoute: AppRoute;
}

const NAV_ITEMS: { route: AppRoute; label: string }[] = [
  { route: 'gallery', label: 'Gallery' },
  { route: 'atlas', label: 'Atlas' },
  { route: 'lab', label: 'Sim Lab' },
  { route: 'beyond', label: 'Scale' },
  { route: 'journeys', label: 'Journeys' },
  { route: 'organs', label: 'Organs' },
  { route: 'disease', label: 'Compare' },
  { route: 'learn', label: 'Learn' },
  { route: 'exam', label: 'Practical' },
];

export const TopModuleNav: React.FC<TopModuleNavProps> = ({
  tone = 'light',
  activeRoute,
}) => {
  const setRoute = useAtlasStore((s) => s.setRoute);
  const rail = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = rail.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current]');
    if (nav && current) nav.scrollLeft = current.offsetLeft - nav.clientWidth/2 + current.offsetWidth/2;
  }, [activeRoute]);
  const isDark = tone === 'dark';

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-sm ${
        isDark
          ? 'bg-[#080909]/92 border-[#E8E5DE]/12 text-[#E8E5DE]'
          : 'bg-[#F2EFE8]/92 border-[#101010]/12 text-[#101010]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1480px] items-center justify-between gap-4 px-5 md:px-10">
        <button
          type="button"
          onClick={() => setRoute('gallery')}
          className="cursor-pointer hover:opacity-80 transition-opacity shrink-0"
        >
          <BioVerseMark tone={isDark ? 'light' : 'dark'} />
        </button>

        <nav
          ref={rail} aria-label="Primary BioVerse modules"
          className="relative flex items-center gap-4 md:gap-6 overflow-x-auto no-scrollbar font-mono-sci text-[11px] tracking-[0.14em] uppercase"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.route === activeRoute;
            return (
              <button
                key={item.route} aria-current={active ? "page" : undefined}
                type="button"
                onClick={() => setRoute(item.route)}
                className={`whitespace-nowrap py-2 border-b transition-colors cursor-pointer ${
                  active
                    ? isDark ? 'border-[#ff9686] text-[#ff9686] font-medium' : 'border-[#922f28] text-[#922f28] font-medium'
                    : isDark
                    ? 'border-transparent text-[#9A968E] hover:text-[#E8E5DE]'
                    : 'border-transparent text-[#5E5951] hover:text-[#101010]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
