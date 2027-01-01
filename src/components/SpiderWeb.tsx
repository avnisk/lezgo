/* eslint-disable */
"use client"

import * as React from "react"
import { useEffect, useRef } from "react"

const DEFAULTS = {
  color: "#DCE6FF",
  opacity: 35,
  segments: 24,
  rings: 12,
  thickness: 1.5,
  sag: 18,
  irregularity: 4,
  hoverIntensity: 20,
  nodes: false,
  nodeColor: "#FFFFFF",
  nodeSize: 3,
}

const STIFFNESS = 460
const DAMPING = 2 * Math.sqrt(STIFFNESS) * 0.05
const REACH = 340
const PUSH = 90

export interface SpiderWebProps {
  color?: string
  opacity?: number
  segments?: number
  rings?: number
  thickness?: number
  sag?: number
  irregularity?: number
  hoverIntensity?: number
  nodes?: boolean
  nodeColor?: string
  nodeSize?: number
  style?: React.CSSProperties
}

function clamp(v: number | undefined, lo: number, hi: number, fallback: number): number {
  const n = typeof v === "number" && isFinite(v) ? v : fallback
  return Math.max(lo, Math.min(hi, n))
}

function hash(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}

type NodePt = {
  restX: number
  restY: number
  x: number
  y: number
  vx: number
  vy: number
  pinned: boolean
}

export default function SpiderWeb(props: SpiderWebProps) {
  const cfg = {
    color: props.color ?? DEFAULTS.color,
    opacity: clamp(props.opacity, 0, 100, DEFAULTS.opacity) / 100,
    segments: Math.round(clamp(props.segments, 5, 28, DEFAULTS.segments)),
    rings: Math.round(clamp(props.rings, 3, 14, DEFAULTS.rings)),
    thickness: 0.3 + clamp(props.thickness, 1, 10, DEFAULTS.thickness) * 0.22,
    sag: clamp(props.sag, 0, 20, DEFAULTS.sag) * 0.011,
    irregularity: clamp(props.irregularity, 0, 20, DEFAULTS.irregularity) * 0.02,
    push: (PUSH * clamp(props.hoverIntensity, 0, 20, DEFAULTS.hoverIntensity)) / 10,
    nodes: Boolean(props.nodes),
    nodeColor: props.nodeColor ?? DEFAULTS.nodeColor,
    nodeSize: 0.4 + clamp(props.nodeSize, 1, 10, DEFAULTS.nodeSize) * 0.18,
  }

  const containerRef = useRef<HTMLDivElement | null>(null)
  const cfgRef = useRef(cfg)
  cfgRef.current = cfg

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

    const canvas = document.createElement("canvas")
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;"
    container.innerHTML = ""
    container.appendChild(canvas)
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let grid: NodePt[][] = []
    let pointerX = 0
    let pointerY = 0
    let pointerIn = false
    let rafId = 0
    let lastT = performance.now()
    let running = false
    let disposed = false

    const build = () => {
      const S = cfgRef.current
      const cx = width / 2
      const cy = height / 2
      const outer = Math.hypot(width, height) * 0.58
      grid = []
      for (let i = 0; i < S.rings; i++) {
        const row: NodePt[] = []
        const radius = outer * Math.pow((i + 1) / S.rings, 1.35)
        for (let j = 0; j < S.segments; j++) {
          const wobbleA = (hash(i, j) - 0.5) * S.irregularity
          const wobbleR = 1 + (hash(j, i) - 0.5) * S.irregularity
          const angle = (j / S.segments) * Math.PI * 2 + wobbleA
          const x = cx + Math.cos(angle) * radius * wobbleR
          const y = cy + Math.sin(angle) * radius * wobbleR
          row.push({ restX: x, restY: y, x, y, vx: 0, vy: 0, pinned: i === S.rings - 1 })
        }
        grid.push(row)
      }
    }

    const draw = () => {
      const S = cfgRef.current
      const cx = width / 2
      const cy = height / 2
      ctx.clearRect(0, 0, width, height)
      if (!grid.length) return
      ctx.strokeStyle = S.color
      ctx.globalAlpha = S.opacity
      ctx.lineWidth = S.thickness
      ctx.lineCap = "round"
      ctx.lineJoin = "round"

      const rings = grid.length
      const segments = grid[0].length
      for (let j = 0; j < segments; j++) {
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        for (let i = 0; i < rings; i++) ctx.lineTo(grid[i][j].x, grid[i][j].y)
        ctx.stroke()
      }
      for (let i = 0; i < rings; i++) {
        const row = grid[i]
        ctx.beginPath()
        for (let j = 0; j < segments; j++) {
          const a = row[j]
          const b = row[(j + 1) % segments]
          const mx = (a.x + b.x) / 2
          const my = (a.y + b.y) / 2
          const cxp = mx + (cx - mx) * S.sag
          const cyp = my + (cy - my) * S.sag
          if (j === 0) ctx.moveTo(a.x, a.y)
          ctx.quadraticCurveTo(cxp, cyp, b.x, b.y)
        }
        ctx.stroke()
      }
      if (S.nodes) {
        ctx.fillStyle = S.nodeColor
        for (const row of grid) {
          for (const n of row) {
            ctx.beginPath()
            ctx.arc(n.x, n.y, S.nodeSize, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
      ctx.globalAlpha = 1
    }

    const wake = () => {
      if (disposed || running || reduced) return
      running = true
      lastT = performance.now()
      const loop = () => {
        if (!running || disposed) return
        rafId = requestAnimationFrame(loop)
        const now = performance.now()
        const dt = Math.min(0.033, Math.max(0, (now - lastT) / 1000))
        lastT = now
        const S = cfgRef.current
        const reach2 = REACH * REACH
        let energy = 0
        for (const row of grid) {
          for (const n of row) {
            if (n.pinned) continue
            let ax = (n.restX - n.x) * STIFFNESS - n.vx * DAMPING
            let ay = (n.restY - n.y) * STIFFNESS - n.vy * DAMPING
            if (pointerIn && S.push > 0) {
              const dx = n.x - pointerX
              const dy = n.y - pointerY
              const d2 = dx * dx + dy * dy
              if (d2 < reach2) {
                const d = Math.sqrt(d2) || 0.0001
                const fall = 1 - d / REACH
                const f = (S.push * fall * fall * STIFFNESS) / 40
                ax += (dx / d) * f
                ay += (dy / d) * f
              }
            }
            n.vx += ax * dt
            n.vy += ay * dt
            n.x += n.vx * dt
            n.y += n.vy * dt
            energy += Math.abs(n.vx) + Math.abs(n.vy)
          }
        }
        draw()
        if ((!pointerIn || S.push <= 0) && energy < 0.5) {
          running = false
          cancelAnimationFrame(rafId)
        }
      }
      loop()
    }

    const fit = () => {
      width = container.clientWidth
      height = container.clientHeight
      if (width <= 0 || height <= 0) return
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      build()
      draw()
    }

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      pointerX = e.clientX - rect.left
      pointerY = e.clientY - rect.top
      pointerIn =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      wake()
    }
    const onLeave = () => {
      pointerIn = false
      wake()
    }

    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(container)
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerleave", onLeave)

    return () => {
      disposed = true
      running = false
      cancelAnimationFrame(rafId)
      ro.disconnect()
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerleave", onLeave)
      container.innerHTML = ""
    }
  }, [cfg.segments, cfg.rings, cfg.irregularity, cfg.color, cfg.opacity, cfg.thickness, cfg.sag, cfg.push, cfg.nodes, cfg.nodeColor, cfg.nodeSize])

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        pointerEvents: "none",
        touchAction: "pan-y",
        zIndex: 0,
        ...props.style,
      }}
    />
  )
}
