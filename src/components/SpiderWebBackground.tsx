import { useTheme } from '../context/ThemeContext';
import { SpiderWeb } from './SpiderWeb';

export function SpiderWebBackground() {
  const { visualTheme, mode } = useTheme();

  if (visualTheme !== 'spiderman') {
    return null;
  }

  if (mode === 'light') {
    return (
      <SpiderWeb
        color="#8B0000"
        opacity={28}
        nodes={false}
      />
    );
  }

  return (
    <SpiderWeb
      color="#DCE6FF"
      opacity={26}
      nodes
      nodeColor="#FFFFFF"
      nodeSize={2}
    />
  );
}
