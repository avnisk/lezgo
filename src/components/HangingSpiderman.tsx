import { useState } from 'react';
import { Eye, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const VISIBLE_STORAGE_KEY = 'lezgo_spidey_visible';

const CLASSIC_QUIPS = [
  'THWIP!',
  'Need backup?',
  'Friendly check-in!',
  'Keep the streak!',
];

const SYMBIOTE_QUIPS = [
  'THWIP!',
  'Darkness suits us.',
  'Stay locked in.',
  'Eyes on 2027.',
];

function readVisible(): boolean {
  try {
    return localStorage.getItem(VISIBLE_STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function HangingSpiderman() {
  const { visualTheme, mode } = useTheme();
  const [visible, setVisible] = useState<boolean>(readVisible);
  const [hovered, setHovered] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [quipIndex, setQuipIndex] = useState(0);

  if (visualTheme !== 'spiderman') {
    return null;
  }

  const isSymbiote = mode === 'dark';
  const quips = isSymbiote ? SYMBIOTE_QUIPS : CLASSIC_QUIPS;
  const activeQuip = dropping ? 'THWIP!' : quips[quipIndex % quips.length];

  const toggleVisible = (next: boolean) => {
    setVisible(next);
    try {
      localStorage.setItem(VISIBLE_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  };

  const handleTap = () => {
    if (dropping) return;
    setDropping(true);
    setQuipIndex((prev) => prev + 1);
    window.setTimeout(() => setDropping(false), 760);
  };

  if (!visible) {
    return (
      <button
        type="button"
        onClick={() => toggleVisible(true)}
        className="fixed top-16 right-3 z-40 inline-flex items-center gap-1 px-2 py-1 rounded-full border border-subtle bg-surface text-[10px] font-semibold text-primary shadow-sm"
        title="Show Spider-Man"
      >
        <Eye className="w-3 h-3" />
        <span className="hidden sm:inline">Spidey</span>
      </button>
    );
  }

  // Pixel-art palette
  const outline = isSymbiote ? '#CBD5E1' : '#000000';
  const suitMain = isSymbiote ? '#18181B' : '#DC2626';
  const suitShade = isSymbiote ? '#09090B' : '#B80000';
  const suitSecondary = isSymbiote ? '#27272A' : '#1D4ED8';
  const eyeColor = '#FFFFFF';
  const emblemColor = isSymbiote ? '#FFFFFF' : '#000000';

  return (
    <div
      className="fixed top-0 right-2 sm:right-6 z-40 select-none pointer-events-none scale-75 sm:scale-100 origin-top-right"
      aria-hidden="true"
    >
      <div className="relative flex flex-col items-center animate-spidey-swing">
        {/* Glowing Vertical Web Line Attached to Top Edge */}
        <div
          className="w-[2px] h-16 sm:h-20"
          style={{
            backgroundColor: '#FFFFFF',
            boxShadow: isSymbiote
              ? '0 0 8px rgba(255,255,255,0.85)'
              : '0 0 6px rgba(255,255,255,0.9), 0 0 2px rgba(0,0,0,0.45)',
          }}
        />

        {/* Interactive Pixel-Art Upside-Down Sprite */}
        <div
          className={`relative pointer-events-auto cursor-pointer group ${
            dropping ? 'animate-spidey-drop' : 'animate-spidey-bob'
          }`}
          onMouseEnter={() => {
            setHovered(true);
            setQuipIndex((prev) => prev + 1);
          }}
          onMouseLeave={() => setHovered(false)}
          onClick={handleTap}
          title="Click for THWIP!"
        >
          {/* Discreet Hide Button on Hover */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleVisible(false);
            }}
            aria-label="Hide hanging Spider-Man"
            className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2 -right-2 w-5 h-5 rounded-full bg-surface border border-subtle text-primary flex items-center justify-center shadow-sm z-20"
          >
            <X className="w-3 h-3" />
          </button>

          {/* Pixel Speech Bubble */}
          {(hovered || dropping) && (
            <div className="absolute right-full mr-2 top-8 whitespace-nowrap rounded-lg border-2 border-subtle bg-surface px-2.5 py-1 text-[11px] font-bold tracking-wide text-primary shadow-md">
              {activeQuip}
            </div>
          )}

          {/* 16x22 Upside-Down Chibi Pixel-Art Spider-Man */}
          <svg
            width="64"
            height="84"
            viewBox="0 0 16 21"
            shapeRendering="crispEdges"
            style={{ imageRendering: 'pixelated' }}
            className="drop-shadow-md transition-transform duration-150 group-hover:scale-105"
          >
            {/* Boots / Feet gripping the web at top */}
            <rect x="6" y="0" width="2" height="2" fill={suitMain} />
            <rect x="8" y="0" width="2" height="2" fill={suitMain} />
            <rect x="5" y="0" width="1" height="2" fill={outline} />
            <rect x="10" y="0" width="1" height="2" fill={outline} />

            {/* Blue / Symbiote Legs */}
            <rect x="5" y="2" width="2" height="3" fill={suitSecondary} />
            <rect x="9" y="2" width="2" height="3" fill={suitSecondary} />
            <rect x="4" y="2" width="1" height="3" fill={outline} />
            <rect x="7" y="2" width="2" height="2" fill={outline} />
            <rect x="11" y="2" width="1" height="3" fill={outline} />

            {/* Torso */}
            <rect x="4" y="5" width="8" height="5" fill={suitMain} />
            <rect x="3" y="5" width="1" height="5" fill={outline} />
            <rect x="12" y="5" width="1" height="5" fill={outline} />
            {/* Side panels */}
            <rect x="4" y="6" width="1" height="3" fill={suitSecondary} />
            <rect x="11" y="6" width="1" height="3" fill={suitSecondary} />
            {/* Chest spider emblem */}
            <rect x="7" y="6" width="2" height="2" fill={emblemColor} />
            <rect x="6" y="6" width="1" height="1" fill={emblemColor} />
            <rect x="9" y="6" width="1" height="1" fill={emblemColor} />
            <rect x="6" y="8" width="1" height="1" fill={emblemColor} />
            <rect x="9" y="8" width="1" height="1" fill={emblemColor} />

            {/* Arms */}
            <rect x="2" y="6" width="1" height="4" fill={suitSecondary} />
            <rect x="13" y="6" width="1" height="4" fill={suitSecondary} />
            <rect x="1" y="6" width="1" height="4" fill={outline} />
            <rect x="14" y="6" width="1" height="4" fill={outline} />
            {/* Red / Symbiote Gloves */}
            <rect x="2" y="10" width="2" height="2" fill={suitMain} />
            <rect x="12" y="10" width="2" height="2" fill={suitMain} />
            <rect x="1" y="10" width="1" height="2" fill={outline} />
            <rect x="14" y="10" width="1" height="2" fill={outline} />

            {/* Upside-Down Head / Mask */}
            <rect x="4" y="10" width="8" height="1" fill={outline} />
            <rect x="3" y="11" width="10" height="7" fill={suitMain} />
            <rect x="4" y="18" width="8" height="1" fill={suitShade} />
            <rect x="4" y="19" width="8" height="1" fill={outline} />
            <rect x="2" y="11" width="1" height="7" fill={outline} />
            <rect x="13" y="11" width="1" height="7" fill={outline} />

            {/* Expressive Blinking Pixel Eye Lenses */}
            <g className="animate-spidey-blink">
              {/* Left eye outline & white lens */}
              <rect x="4" y="13" width="3" height="3" fill={outline} />
              <rect x="4" y="14" width="2" height="2" fill={eyeColor} />
              <rect x="5" y="13" width="1" height="1" fill={eyeColor} />
              {/* Right eye outline & white lens */}
              <rect x="9" y="13" width="3" height="3" fill={outline} />
              <rect x="10" y="14" width="2" height="2" fill={eyeColor} />
              <rect x="10" y="13" width="1" height="1" fill={eyeColor} />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
