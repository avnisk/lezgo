import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useTheme } from '../context/ThemeContext';

export interface SpiderButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  suitColor?: string;
  webColor?: string;
  textColor?: string;
  background?: string;
  cobwebs?: boolean;
  cursor?: 'arrow' | 'native';
  size?: number;
  disableWebGL?: boolean;
  children: ReactNode;
}

const VERT_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAG_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform vec2 u_pointer;
  uniform float u_hover;
  uniform float u_time;
  uniform vec3 u_suitColor;
  uniform vec3 u_webColor;

  void main() {
    vec2 uv = v_uv;
    float dist = distance(uv, u_pointer);
    float glow = exp(-dist * 4.5) * u_hover * 0.32;
    float pulse = sin(dist * 24.0 - u_time * 5.0) * 0.04 * u_hover * exp(-dist * 3.0);
    vec3 col = mix(u_suitColor, u_webColor, clamp(glow + pulse, 0.0, 0.55));
    gl_FragColor = vec4(col, 1.0);
  }
`;

function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.78, 0.07, 0.11];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

export function SpiderButton({
  suitColor = '#C8121C',
  webColor = '#F5F5F7',
  textColor = '#FFFFFF',
  background = 'transparent',
  cobwebs = true,
  cursor = 'native',
  size = 16,
  disableWebGL = false,
  className = '',
  disabled = false,
  children,
  onClick,
  type = 'button',
  ...rest
}: SpiderButtonProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });
  const [webglFailed, setWebglFailed] = useState(false);

  const useFallback = disableWebGL || webglFailed;

  useEffect(() => {
    if (useFallback) return;
    const canvas = glCanvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const compile = (typeId: number, src: string) => {
      const sh = gl.createShader(typeId);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SHADER);
    if (!vs || !fs) {
      setWebglFailed(true);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setWebglFailed(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setWebglFailed(true);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(prog, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uPointer = gl.getUniformLocation(prog, 'u_pointer');
    const uHover = gl.getUniformLocation(prog, 'u_hover');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uSuit = gl.getUniformLocation(prog, 'u_suitColor');
    const uWeb = gl.getUniformLocation(prog, 'u_webColor');

    const [sr, sg, sb] = hexToRgbNorm(suitColor);
    const [wr, wg, wb] = hexToRgbNorm(webColor);
    gl.uniform3f(uSuit, sr, sg, sb);
    gl.uniform3f(uWeb, wr, wg, wb);

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uPointer, pointer.x, 1 - pointer.y);
      gl.uniform1f(uHover, hovered && !disabled ? 1.0 : 0.0);
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (hovered && !disabled) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [useFallback, suitColor, webColor, hovered, pointer, disabled]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    setPointer({
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    });
  };

  const isFullWidth = className.includes('w-full');

  return (
    <div
      ref={stageRef}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onPointerMove={handlePointerMove}
      style={{
        width: isFullWidth ? '100%' : 'auto',
        height: 'auto',
        minHeight: size + 24,
        overflow: 'visible',
        background,
      }}
      className={`relative ${isFullWidth ? 'flex' : 'inline-flex'} items-center max-w-full ${
        cursor === 'arrow' ? 'cursor-pointer' : ''
      }`}
    >
      <button
        type={type}
        disabled={disabled}
        onClick={onClick}
        style={{
          backgroundColor: suitColor,
          backgroundImage:
            useFallback && hovered && !disabled
              ? `radial-gradient(circle at ${pointer.x * 100}% ${pointer.y * 100}%, ${webColor}40, transparent 65%)`
              : undefined,
          color: textColor,
        }}
        className={`relative overflow-hidden transition-transform duration-150 active:scale-[0.98] disabled:opacity-50 ${className}`}
        {...rest}
      >
        {/* WebGL Shader Surface (skipped when fallback active) */}
        {!useFallback && (
          <canvas
            ref={glCanvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none rounded-[inherit]"
          />
        )}

        {/* Interactive Cobweb Strands Shooting Toward Pointer */}
        {cobwebs && hovered && !disabled && (
          <svg
            aria-hidden="true"
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
          >
            <g stroke={webColor} strokeWidth="0.7" fill="none">
              <line x1="0" y1="0" x2={pointer.x * 100} y2={pointer.y * 40} />
              <line x1="100" y1="0" x2={pointer.x * 100} y2={pointer.y * 40} />
              <line x1="0" y1="40" x2={pointer.x * 100} y2={pointer.y * 40} />
              <line x1="100" y1="40" x2={pointer.x * 100} y2={pointer.y * 40} />
            </g>
          </svg>
        )}

        <span className="relative z-10 inline-flex items-center justify-center gap-1.5 w-full">
          {children}
        </span>
      </button>
    </div>
  );
}

/**
 * Theme-aware primary CTA button: renders SpiderButton when Spider-Man theme
 * is active, and a standard styled button on Simple / Starry themes.
 */
export function ThemePrimaryButton({
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  disableWebGL?: boolean;
}) {
  const { visualTheme, mode } = useTheme();

  if (visualTheme === 'spiderman') {
    const isDark = mode === 'dark';
    return (
      <SpiderButton
        suitColor={isDark ? '#18181B' : '#C8121C'}
        webColor={isDark ? '#FFFFFF' : '#F5F5F7'}
        textColor={isDark ? '#F8FAFC' : '#FFFFFF'}
        background="transparent"
        cobwebs
        cursor="native"
        className={`border ${
          isDark ? 'border-white/40' : 'border-[#0D1B3E]'
        } ${className}`}
        {...props}
      >
        {children}
      </SpiderButton>
    );
  }

  return (
    <button
      className={`bg-accent text-white hover:opacity-90 transition-opacity disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
