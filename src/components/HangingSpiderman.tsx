import { useState } from 'react';
import { Eye, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const VISIBLE_STORAGE_KEY = 'lezgo_spidey_visible';

const CLASSIC_QUIPS = [
  'Thwip!',
  'Need some backup?',
  'Friendly neighborhood check-in!',
  'Keep that streak alive!',
];

const SYMBIOTE_QUIPS = [
  'Thwip!',
  'The suit feels... focused.',
  'Darkness suits us.',
  'Eyes on the goal.',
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
  const [flipping, setFlipping] = useState(false);
  const [quipIndex, setQuipIndex] = useState(0);

  if (visualTheme !== 'spiderman') {
    return null;
  }

  const isSymbiote = mode === 'dark';
  const quips = isSymbiote ? SYMBIOTE_QUIPS : CLASSIC_QUIPS;
  const activeQuip = flipping ? 'Thwip!' : quips[quipIndex % quips.length];

  const toggleVisible = (next: boolean) => {
    setVisible(next);
    try {
      localStorage.setItem(VISIBLE_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  };

  const handleTap = () => {
    if (flipping) return;
    setFlipping(true);
    setQuipIndex((prev) => prev + 1);
    window.setTimeout(() => setFlipping(false), 780);
  };

  if (!visible) {
    return (
      <button
        type="button"
        onClick={() => toggleVisible(true)}
        className="fixed top-16 right-3 z-40 inline-flex items-center gap-1 px-2 py-1 rounded-full border border-subtle bg-surface/90 text-[10px] font-medium text-secondary hover:text-primary shadow-sm backdrop-blur"
        title="Show Spider-Man"
      >
        <Eye className="w-3 h-3" />
        <span className="hidden sm:inline">Spidey</span>
      </button>
    );
  }

  const suitPrimary = isSymbiote ? '#0B0E17' : '#D60A12';
  const suitSecondary = isSymbiote ? '#1E293B' : '#004488';
  const suitStroke = isSymbiote ? '#334155' : '#0D1B3E';
  const eyeFill = '#FFFFFF';
  const eyeOutline = isSymbiote ? '#CBD5E1' : '#0D1B3E';
  const webLineColor = isSymbiote ? '#E2E8F0' : '#94A3B8';

  return (
    <div
      className="fixed top-14 right-2 sm:right-6 z-40 select-none pointer-events-none scale-75 sm:scale-100 origin-top-right"
      aria-hidden="true"
    >
      <div className="relative flex flex-col items-center animate-spidey-swing">
        {/* Top Web Strand */}
        <div
          className="w-[1.5px] h-8 sm:h-11 transition-all duration-300"
          style={{
            backgroundColor: webLineColor,
            boxShadow: isSymbiote ? '0 0 6px rgba(255,255,255,0.45)' : 'none',
          }}
        />

        {/* Interactive Spidey Figure */}
        <div
          className={`relative pointer-events-auto cursor-pointer group ${
            flipping ? 'animate-spidey-flip' : 'animate-spidey-bob'
          }`}
          onMouseEnter={() => {
            setHovered(true);
            setQuipIndex((prev) => prev + 1);
          }}
          onMouseLeave={() => setHovered(false)}
          onClick={handleTap}
          title="Click for a flip!"
        >
          {/* Hide button on hover */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleVisible(false);
            }}
            aria-label="Hide hanging Spider-Man"
            className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2 -right-2 w-5 h-5 rounded-full bg-surface border border-subtle text-secondary hover:text-primary flex items-center justify-center shadow-sm z-20"
          >
            <X className="w-3 h-3" />
          </button>

          {/* Speech Bubble */}
          {(hovered || flipping) && (
            <div className="absolute right-full mr-2 top-6 whitespace-nowrap rounded-xl border border-subtle bg-surface px-2.5 py-1 text-[11px] font-semibold text-primary shadow-md">
              {activeQuip}
            </div>
          )}

          {/* Hanging Upside-Down Spider-Man SVG */}
          <svg
            width="64"
            height="86"
            viewBox="0 0 64 86"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-md transition-transform duration-200 group-hover:scale-105"
          >
            {/* Feet / Legs clinging to web at top */}
            <path
              d="M27 2 C25 10, 22 18, 25 26"
              stroke={suitSecondary}
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M37 2 C39 10, 42 18, 39 26"
              stroke={suitSecondary}
              strokeWidth="6"
              strokeLinecap="round"
            />

            {/* Torso */}
            <rect
              x="21"
              y="22"
              width="22"
              height="24"
              rx="9"
              fill={suitPrimary}
              stroke={suitStroke}
              strokeWidth="1.5"
            />

            {/* Classic suit side blue panels or Symbiote white chest spider */}
            {isSymbiote ? (
              <g>
                {/* Stylized white symbiote spider emblem */}
                <ellipse cx="32" cy="34" rx="3.2" ry="4.5" fill="#FFFFFF" />
                <path
                  d="M29 32 L23 28 M29 34 L22 34 M29 36 L24 41 M35 32 L41 28 M35 34 L42 34 M35 36 L40 41"
                  stroke="#FFFFFF"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <g>
                {/* Blue side panels & small black chest spider */}
                <path d="M21.5 26 L25 32 L21.5 41 Z" fill={suitSecondary} />
                <path d="M42.5 26 L39 32 L42.5 41 Z" fill={suitSecondary} />
                <circle cx="32" cy="34" r="2.2" fill="#0D1B3E" />
                <path
                  d="M30 33 L27 30 M30 35 L27 38 M34 33 L37 30 M34 35 L37 38"
                  stroke="#0D1B3E"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Arms (left arm folded/curled, right arm reaching down for web shoot) */}
            <path
              d="M22 30 C14 34, 15 44, 21 47"
              stroke={suitPrimary}
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M42 30 C49 36, 48 47, 43 52"
              stroke={suitPrimary}
              strokeWidth="5"
              strokeLinecap="round"
            />

            {/* Upside-down Mask / Head */}
            <g transform="translate(0, 2)">
              <ellipse
                cx="32"
                cy="55"
                rx="11.5"
                ry="13"
                fill={suitPrimary}
                stroke={suitStroke}
                strokeWidth="1.5"
              />
              {/* Subtle webbing on classic mask */}
              {!isSymbiote && (
                <path
                  d="M32 42 V68 M21 55 H43 M24 46 L40 64 M40 46 L24 64"
                  stroke="#0D1B3E"
                  strokeWidth="0.6"
                  opacity="0.35"
                />
              )}
              {/* Expressive Eye Lenses (blinking) */}
              <g className="animate-spidey-blink">
                <path
                  d="M23.5 52 C25.5 49, 29.5 51, 30 56 C27 57.5, 23.5 55.5, 23.5 52 Z"
                  fill={eyeFill}
                  stroke={eyeOutline}
                  strokeWidth="1.4"
                />
                <path
                  d="M40.5 52 C38.5 49, 34.5 51, 34 56 C37 57.5, 40.5 55.5, 40.5 52 Z"
                  fill={eyeFill}
                  stroke={eyeOutline}
                  strokeWidth="1.4"
                />
              </g>
            </g>
          </svg>

          {/* Quick downward web shoot on click */}
          {flipping && (
            <div
              className="mx-auto w-[1.5px] animate-spidey-shoot"
              style={{
                backgroundColor: webLineColor,
                boxShadow: isSymbiote ? '0 0 8px rgba(255,255,255,0.7)' : 'none',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
