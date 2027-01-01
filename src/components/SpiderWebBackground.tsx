import { useTheme } from '../context/ThemeContext';

export function SpiderWebBackground() {
  const { visualTheme, mode } = useTheme();

  if (visualTheme !== 'spiderman') {
    return null;
  }

  if (mode === 'light') {
    return (
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
        aria-hidden="true"
      >
        {/* Classic Radial Comic Web + Subtle Central Spider Silhouette */}
        <svg
          className="w-full h-full animate-web-pulse"
          viewBox="0 0 1200 800"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          {/* Radial spokes from center */}
          <g stroke="#000000" strokeWidth="1.6">
            <line x1="600" y1="400" x2="0" y2="0" />
            <line x1="600" y1="400" x2="300" y2="0" />
            <line x1="600" y1="400" x2="600" y2="0" />
            <line x1="600" y1="400" x2="900" y2="0" />
            <line x1="600" y1="400" x2="1200" y2="0" />
            <line x1="600" y1="400" x2="1200" y2="260" />
            <line x1="600" y1="400" x2="1200" y2="540" />
            <line x1="600" y1="400" x2="1200" y2="800" />
            <line x1="600" y1="400" x2="900" y2="800" />
            <line x1="600" y1="400" x2="600" y2="800" />
            <line x1="600" y1="400" x2="300" y2="800" />
            <line x1="600" y1="400" x2="0" y2="800" />
            <line x1="600" y1="400" x2="0" y2="540" />
            <line x1="600" y1="400" x2="0" y2="260" />
          </g>

          {/* Concentric comic web rings */}
          <g stroke="#000000" strokeWidth="1.4">
            <circle cx="600" cy="400" r="95" strokeDasharray="10 4" />
            <circle cx="600" cy="400" r="190" />
            <circle cx="600" cy="400" r="300" />
            <circle cx="600" cy="400" r="430" />
            <circle cx="600" cy="400" r="570" />
          </g>

          {/* Subtle Central Black Spider Watermark */}
          <g fill="#000000" opacity="0.32" transform="translate(600, 400)">
            <ellipse cx="0" cy="-16" rx="10" ry="13" />
            <ellipse cx="0" cy="14" rx="14" ry="20" />
            <path
              d="M-8 -10 L-42 -48 L-56 -32 M-10 -2 L-54 -14 L-68 12 M-10 8 L-52 24 L-60 54 M-8 18 L-36 52 L-38 78"
              stroke="#000000"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M8 -10 L42 -48 L56 -32 M10 -2 L54 -14 L68 12 M10 8 L52 24 L60 54 M8 18 L36 52 L38 78"
              stroke="#000000"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        </svg>
      </div>
    );
  }

  // Dark Mode: Layered Corner Cobwebs + Swaying Hanging Strands
  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Top-Left Corner Cobweb */}
      <svg
        className="absolute top-0 left-0 w-72 h-72 sm:w-96 sm:h-96 animate-web-shimmer"
        viewBox="0 0 320 320"
        fill="none"
      >
        <g stroke="#FFFFFF" strokeWidth="1.4">
          <path d="M0 0 L310 18 M0 0 L285 95 M0 0 L235 175 M0 0 L165 245 M0 0 L85 295 M0 0 L18 315" />
          <path d="M60 4 Q50 38 4 62" />
          <path d="M125 8 Q105 78 8 128" />
          <path d="M195 12 Q162 122 12 198" />
          <path d="M265 16 Q218 168 16 268" />
        </g>
        {/* Trailing vertical cobweb strands */}
        <g stroke="#CBD5E1" strokeWidth="1" className="animate-web-sway">
          <line x1="95" y1="78" x2="95" y2="175" />
          <line x1="168" y1="120" x2="168" y2="235" />
          <line x1="42" y1="130" x2="42" y2="210" />
        </g>
      </svg>

      {/* Top-Right Corner Cobweb */}
      <svg
        className="absolute top-0 right-0 w-72 h-72 sm:w-96 sm:h-96 animate-web-shimmer"
        viewBox="0 0 320 320"
        fill="none"
      >
        <g stroke="#FFFFFF" strokeWidth="1.4">
          <path d="M320 0 L10 18 M320 0 L35 95 M320 0 L85 175 M320 0 L155 245 M320 0 L235 295 M320 0 L302 315" />
          <path d="M260 4 Q270 38 316 62" />
          <path d="M195 8 Q215 78 312 128" />
          <path d="M125 12 Q158 122 308 198" />
          <path d="M55 16 Q102 168 304 268" />
        </g>
        <g stroke="#CBD5E1" strokeWidth="1" className="animate-web-sway">
          <line x1="225" y1="78" x2="225" y2="180" />
          <line x1="145" y1="120" x2="145" y2="220" />
        </g>
      </svg>
    </div>
  );
}
