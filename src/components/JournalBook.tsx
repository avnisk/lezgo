import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export interface JournalPageDef {
  id: string;
  label: string;
  pageNumber: string;
  content: ReactNode;
}

interface JournalBookProps {
  pages: JournalPageDef[];
}

function useIsDesktopSpread() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

export function JournalBook({ pages }: JournalBookProps) {
  const { visualTheme, mode } = useTheme();
  const isDesktop = useIsDesktopSpread();
  const [pageIndex, setPageIndex] = useState(0);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const step = isDesktop ? 2 : 1;
  const maxStartIndex = isDesktop
    ? Math.max(0, pages.length - (pages.length % 2 === 0 ? 2 : 1))
    : Math.max(0, pages.length - 1);

  const currentStart = isDesktop ? pageIndex - (pageIndex % 2) : pageIndex;
  const leftPage = pages[currentStart];
  const rightPage = isDesktop ? pages[currentStart + 1] : undefined;

  const triggerFlip = (dir: 'next' | 'prev', targetIdx: number) => {
    const clamped = Math.max(0, Math.min(maxStartIndex, targetIdx));
    if (clamped === currentStart) return;
    setFlipDirection(dir);
    setPageIndex(clamped);
    window.setTimeout(() => setFlipDirection(null), 380);
  };

  const goNext = () => triggerFlip('next', currentStart + step);
  const goPrev = () => triggerFlip('prev', currentStart - step);

  const jumpToPage = (idx: number) => {
    const target = isDesktop ? idx - (idx % 2) : idx;
    if (target === currentStart) return;
    triggerFlip(target > currentStart ? 'next' : 'prev', target);
  };

  // Keyboard ArrowLeft / ArrowRight navigation (ignored inside inputs/textareas/selects)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Theme-specific Leather Cover, Ribbon, & Paper Tokens
  let leatherBg = '#5c3a21';
  let leatherBorder = '#3d2514';
  let stitchColor = 'rgba(245, 222, 179, 0.35)';
  let ribbonColor = '#8b2635';
  let paperBg = mode === 'dark' ? '#161b26' : '#fcfaf2';
  let ruledColor = mode === 'dark' ? 'rgba(148, 163, 184, 0.08)' : 'rgba(120, 90, 50, 0.07)';

  if (visualTheme === 'simple' || visualTheme === 'starry') {
    if (mode === 'dark') {
      leatherBg = '#2b1d14';
      leatherBorder = '#1a110b';
      stitchColor = 'rgba(203, 213, 225, 0.25)';
      ribbonColor = visualTheme === 'starry' ? '#a78bfa' : '#818cf8';
    }
  } else if (visualTheme === 'spiderman') {
    if (mode === 'light') {
      leatherBg = '#8b0000';
      leatherBorder = '#0d1b3e';
      stitchColor = 'rgba(255, 255, 255, 0.45)';
      ribbonColor = '#0d1b3e';
      paperBg = '#ffffff';
      ruledColor = 'rgba(13, 27, 62, 0.06)';
    } else {
      leatherBg = '#09090b';
      leatherBorder = 'rgba(226, 232, 240, 0.4)';
      stitchColor = 'rgba(226, 232, 240, 0.3)';
      ribbonColor = '#cbd5e1';
      paperBg = '#111115';
      ruledColor = 'rgba(226, 232, 240, 0.06)';
    }
  }

  const ruledPattern = `repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, ${ruledColor} 27px, ${ruledColor} 28px)`;

  const isPageActive = (idx: number) =>
    idx === currentStart || (isDesktop && idx === currentStart + 1);

  return (
    <div className="space-y-4">
      {/* Compact Index Tab Strip */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full"
          data-lenis-prevent
        >
          {pages.map((p, idx) => {
            const active = isPageActive(idx);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => jumpToPage(idx)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-accent text-white border-accent shadow-xs'
                    : 'bg-surface text-secondary border-subtle hover:text-primary hover:bg-surface-hover'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <span className="hidden lg:inline text-[11px] text-secondary mr-1 tabular-nums">
            ← / → to flip
          </span>
          <button
            type="button"
            onClick={goPrev}
            disabled={currentStart === 0}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-subtle bg-surface hover:bg-surface-hover text-xs font-medium text-primary disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={currentStart >= maxStartIndex}
            aria-label="Next page"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-subtle bg-surface hover:bg-surface-hover text-xs font-medium text-primary disabled:opacity-40 transition-colors"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Realistic Leather-Bound Journal Cover & Spread */}
      <div
        onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          if (touchStartX === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX;
          const delta = endX - touchStartX;
          if (delta < -48) goNext();
          if (delta > 48) goPrev();
          setTouchStartX(null);
        }}
        style={{
          backgroundColor: leatherBg,
          borderColor: leatherBorder,
          boxShadow:
            '0 22px 45px -18px rgba(0,0,0,0.45), 0 8px 16px -8px rgba(0,0,0,0.3)',
        }}
        className="relative rounded-[22px] border-2 p-2.5 sm:p-4 transition-colors duration-200"
      >
        {/* Stitched Leather Inner Bevel */}
        <div
          style={{ borderColor: stitchColor }}
          className="relative rounded-[16px] border border-dashed p-1.5 sm:p-2"
        >
          {/* Ribbon Bookmark */}
          <div
            aria-hidden="true"
            style={{
              backgroundColor: ribbonColor,
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)',
            }}
            className="hidden sm:block absolute -top-2.5 right-10 w-4 h-12 z-20 shadow-md"
          />

          {/* Stacked Paper Edges + Open Two-Page Spread */}
          <div
            style={{
              boxShadow:
                '0 3px 0 0 rgba(0,0,0,0.12), 0 6px 0 -1px rgba(255,255,255,0.22), 0 9px 0 -2px rgba(0,0,0,0.15)',
            }}
            className={`relative rounded-xl overflow-hidden grid ${
              isDesktop ? 'grid-cols-2' : 'grid-cols-1'
            } min-h-[430px] sm:min-h-[470px] ${
              flipDirection === 'next'
                ? 'journal-flip-next'
                : flipDirection === 'prev'
                ? 'journal-flip-prev'
                : ''
            }`}
          >
            {/* Left Page (or Active Single Page on Mobile) */}
            <div
              data-lenis-prevent
              style={{
                backgroundColor: paperBg,
                backgroundImage: ruledPattern,
              }}
              className="relative p-5 sm:p-7 flex flex-col justify-between overflow-y-auto border-b md:border-b-0 border-subtle/60"
            >
              {/* Center Gutter Shadow on Right Edge (Desktop) */}
              {isDesktop && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 bottom-0 w-8"
                  style={{
                    background:
                      'linear-gradient(to left, rgba(0,0,0,0.12), transparent)',
                  }}
                />
              )}

              {/* Clickable Left Corner to Turn Back */}
              {currentStart > 0 && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Turn to previous page"
                  title="Previous page"
                  className="absolute bottom-2 left-2 w-7 h-7 rounded-lg opacity-40 hover:opacity-100 hover:bg-surface-hover flex items-center justify-center text-secondary transition-opacity"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}

              <div className="relative z-10 flex-1">{leftPage?.content}</div>

              <div className="relative z-10 pt-4 mt-4 border-t border-subtle/40 flex items-center justify-between text-[11px] text-secondary tabular-nums">
                <span className="font-medium">{leftPage?.label}</span>
                <span className="font-mono">p. {leftPage?.pageNumber}</span>
              </div>
            </div>

            {/* Right Page (Desktop Two-Page Spread) */}
            {isDesktop && (
              <div
                data-lenis-prevent
                style={{
                  backgroundColor: paperBg,
                  backgroundImage: ruledPattern,
                }}
                className="relative p-5 sm:p-7 flex flex-col justify-between overflow-y-auto border-l border-subtle/70"
              >
                {/* Center Gutter Shadow on Left Edge */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 bottom-0 w-8"
                  style={{
                    background:
                      'linear-gradient(to right, rgba(0,0,0,0.14), transparent)',
                  }}
                />

                {/* Clickable Right Corner to Turn Forward */}
                {currentStart < maxStartIndex && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Turn to next page"
                    title="Next page"
                    className="absolute bottom-2 right-2 w-7 h-7 rounded-lg opacity-40 hover:opacity-100 hover:bg-surface-hover flex items-center justify-center text-secondary transition-opacity"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}

                <div className="relative z-10 flex-1">
                  {rightPage ? (
                    rightPage.content
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-secondary italic">
                      End of today&apos;s spread
                    </div>
                  )}
                </div>

                {rightPage && (
                  <div className="relative z-10 pt-4 mt-4 border-t border-subtle/40 flex items-center justify-between text-[11px] text-secondary tabular-nums">
                    <span className="font-medium">{rightPage.label}</span>
                    <span className="font-mono">p. {rightPage.pageNumber}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
