import { useEffect, useRef } from 'react';

export interface SpiderWebProps {
  color?: string;
  opacity?: number; // 0-100
  nodes?: boolean;
  nodeColor?: string;
  nodeSize?: number;
}

interface WebNode {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  pinned: boolean;
}

interface WebEdge {
  a: number;
  b: number;
}

function buildCornerWeb(
  originX: number,
  originY: number,
  dirX: number,
  dirY: number,
  radius: number,
  spokes: number,
  rings: number
): { nodes: WebNode[]; edges: WebEdge[] } {
  const nodes: WebNode[] = [];
  const edges: WebEdge[] = [];

  // Origin anchor
  nodes.push({
    x: originX,
    y: originY,
    ox: originX,
    oy: originY,
    vx: 0,
    vy: 0,
    pinned: true,
  });

  const ringGrid: number[][] = [];
  for (let r = 1; r <= rings; r++) {
    const row: number[] = [];
    const dist = (r / rings) * radius;
    for (let s = 0; s < spokes; s++) {
      const angle = (s / (spokes - 1)) * (Math.PI / 2);
      const x = originX + dirX * Math.cos(angle) * dist;
      const y = originY + dirY * Math.sin(angle) * dist;
      const idx = nodes.length;
      const isEdgeAnchor = r === rings || s === 0 || s === spokes - 1;
      nodes.push({
        x,
        y,
        ox: x,
        oy: y,
        vx: 0,
        vy: 0,
        pinned: isEdgeAnchor && r === rings,
      });
      row.push(idx);
    }
    ringGrid.push(row);
  }

  // Radial spokes
  for (let s = 0; s < spokes; s++) {
    edges.push({ a: 0, b: ringGrid[0][s] });
    for (let r = 0; r < rings - 1; r++) {
      edges.push({ a: ringGrid[r][s], b: ringGrid[r + 1][s] });
    }
  }

  // Concentric rings
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < spokes - 1; s++) {
      edges.push({ a: ringGrid[r][s], b: ringGrid[r][s + 1] });
    }
  }

  return { nodes, edges };
}

export function SpiderWeb({
  color = '#8B0000',
  opacity = 28,
  nodes = false,
  nodeColor = '#FFFFFF',
  nodeSize = 2,
}: SpiderWebProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let allNodes: WebNode[] = [];
    let allEdges: WebEdge[] = [];

    const rebuild = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const radius = Math.min(Math.max(width, height) * 0.42, 480);
      const topLeft = buildCornerWeb(0, 0, 1, 1, radius, 7, 5);
      const topRight = buildCornerWeb(width, 0, -1, 1, radius, 7, 5);
      const bottomLeft = buildCornerWeb(0, height, 1, -1, radius * 0.85, 6, 4);

      allNodes = [];
      allEdges = [];

      for (const web of [topLeft, topRight, bottomLeft]) {
        const offset = allNodes.length;
        allNodes.push(...web.nodes);
        for (const e of web.edges) {
          allEdges.push({ a: e.a + offset, b: e.b + offset });
        }
      }
    };

    rebuild();

    const pointer = { x: -9999, y: -9999, active: false };
    const handlePointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const handlePointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('resize', rebuild);

    let rafId = 0;
    const render = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (!prefersReducedMotion) {
        const influenceRadius = 140;
        for (const n of allNodes) {
          if (n.pinned) continue;

          // Spring back toward rest position
          const dxRest = n.ox - n.x;
          const dyRest = n.oy - n.y;
          n.vx += dxRest * 0.045;
          n.vy += dyRest * 0.045;

          // Pointer repulsion / deflection
          if (pointer.active) {
            const dx = n.x - pointer.x;
            const dy = n.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0 && dist < influenceRadius) {
              const force = (1 - dist / influenceRadius) * 1.8;
              n.vx += (dx / dist) * force;
              n.vy += (dy / dist) * force;
            }
          }

          n.vx *= 0.84;
          n.vy *= 0.84;
          n.x += n.vx;
          n.y += n.vy;
        }
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, opacity / 100));
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (const e of allEdges) {
        const na = allNodes[e.a];
        const nb = allNodes[e.b];
        ctx.moveTo(na.x, na.y);
        ctx.lineTo(nb.x, nb.y);
      }
      ctx.stroke();

      if (nodes) {
        ctx.fillStyle = nodeColor;
        for (const n of allNodes) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, nodeSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', rebuild);
    };
  }, [color, opacity, nodes, nodeColor, nodeSize]);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
