import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ColorMode = 'light' | 'dark';
export type VisualTheme = 'simple' | 'starry' | 'spiderman';

interface ThemeContextValue {
  mode: ColorMode;
  setMode: (mode: ColorMode) => void;
  toggleMode: () => void;
  visualTheme: VisualTheme;
  setVisualTheme: (theme: VisualTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const MODE_STORAGE_KEY = 'lezgo_mode';
const THEME_STORAGE_KEY = 'lezgo_theme';
const LEGACY_STORAGE_KEY = 'tracker_theme';

function getInitialMode(): ColorMode {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy === 'dark-focus') return 'dark';
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function getInitialVisualTheme(): VisualTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'simple' || saved === 'starry' || saved === 'spiderman') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'simple';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ColorMode>(getInitialMode);
  const [visualTheme, setVisualThemeState] = useState<VisualTheme>(getInitialVisualTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-mode', mode);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }, [mode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', visualTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, visualTheme);
    } catch {
      // Ignore storage errors
    }
  }, [visualTheme]);

  const setMode = (next: ColorMode) => setModeState(next);
  const toggleMode = () => setModeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  const setVisualTheme = (next: VisualTheme) => setVisualThemeState(next);

  return (
    <ThemeContext.Provider
      value={{ mode, setMode, toggleMode, visualTheme, setVisualTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
