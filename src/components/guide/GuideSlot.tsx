import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { BookOpen } from 'lucide-react';
import type { GuideContext } from './context';
const Panel = lazy(() => import('../BioGuidePanel'));
export function GuideSlot({
  context,
  onOpen,
  running,
  children = 'Ask BioGuide',
}: {
  context: () => GuideContext;
  onOpen?: () => void;
  running?: boolean;
  children?: ReactNode;
}) {
  const [visible, show] = useState(false);
  useEffect(() => {
    if (running) show(false);
  }, [running]);
  const c = visible && !running ? context() : undefined;
  return (
    <>
      <button
        type="button"
        aria-expanded={visible}
        onClick={() => {
          if (!visible) onOpen?.();
          show(!visible);
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 14,
          minHeight: 38,
          cursor: 'pointer',
        }}
      >
        <BookOpen size={15} />
        {visible ? 'Close BioGuide' : children}
      </button>
      {c && (
        <div style={{ width: '100%', flexBasis: '100%', minWidth: 0 }}>
          <Suspense fallback="Opening BioGuide…">
            <Panel key={c.key + ':' + c.step + ':' + c.lab?.phase} context={c} />
          </Suspense>
        </div>
      )}
    </>
  );
}
