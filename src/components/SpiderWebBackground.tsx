import { useTheme } from '../context/ThemeContext';
import SpiderWeb from './SpiderWeb';

export function SpiderWebBackground() {
  const { visualTheme, mode } = useTheme();

  if (visualTheme !== 'spiderman') {
    return null;
  }

  if (mode === 'light') {
    return (
      <SpiderWeb
        color="#7F1D1D"
        opacity={32}
        nodes={false}
      />
    );
  }

  return (
    <SpiderWeb
      color="#E2E8F0"
      opacity={28}
      nodes={true}
      nodeColor="#FFFFFF"
      nodeSize={2.5}
    />
  );
}
