import { useRef, useEffect, useState } from 'react'
import type { Application } from '../types'

const STATUS_COLOR: Record<string, string> = {
  saved: '#64748b',
  applied: '#38bdf8',
  phone_screen: '#a78bfa',
  interview: '#fbbf24',
  offer: '#34d399',
  rejected: '#f87171',
  withdrawn: '#475569',
}

// Ring index 0 = innermost (offer), 4 = outermost (saved)
const STATUS_RING: Record<string, number> = {
  offer: 0,
  interview: 1,
  phone_screen: 2,
  applied: 3,
  saved: 4,
}

const RING_LABEL = ['Offer', 'Interview', 'Phone Screen', 'Applied', 'Saved']
const ORBIT_SPEED = [0.0006, 0.0005, 0.0004, 0.0003, 0.0002]

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

interface Planet {
  app: Application
  ring: number
  color: string
  angle: number
  speed: number
  isOutlier: boolean
}

interface Tooltip { x: number; y: number; label: string; sub: string }

export function ApplicationOrbit({
  applications,
  selectedId,
  onSelect,
}: {
  applications: Application[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const planetsRef = useRef<Planet[]>([])
  const mouseRef = useRef({ x: -1, y: -1 })
  const [tooltip, setTooltip] = useState<Tooltip | null>(null)

  useEffect(() => {
    planetsRef.current = applications.map((app) => {
      const h = hash(app.id)
      const isOutlier = app.status === 'rejected' || app.status === 'withdrawn'
      const ring = STATUS_RING[app.status] ?? 4
      const startAngle = ((h % 36000) / 36000) * Math.PI * 2
      const speed = ORBIT_SPEED[ring] * (0.85 + ((h % 300) / 300) * 0.3)
      return { app, ring, color: STATUS_COLOR[app.status] ?? '#64748b', angle: startAngle, speed, isOutlier }
    })
  }, [applications])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const resize = () => {
      canvas.width = canvas.offsetWidth * dpr
      canvas.height = canvas.offsetHeight * dpr
      ctx.scale(dpr, dpr)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect()
      mouseRef.current = { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const onClick = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect()
      const mx = e.clientX - r.left
      const my = e.clientY - r.top
      const W = canvas.offsetWidth, H = canvas.offsetHeight
      const cx = W / 2, cy = H / 2
      const maxR = Math.min(W, H) / 2 - 10
      planetsRef.current.forEach((p) => {
        const ringR = p.isOutlier ? maxR * 0.94 + hash(p.app.id) % 20 - 10
          : maxR * (0.22 + p.ring * 0.16)
        const bx = cx + Math.cos(p.angle) * ringR
        const by = cy + Math.sin(p.angle) * ringR
        if (Math.hypot(mx - bx, my - by) < 14) onSelect(p.app.id)
      })
    }
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mouseleave', () => { mouseRef.current = { x: -1, y: -1 }; setTooltip(null) })
    canvas.addEventListener('click', onClick)

    let raf: number
    const draw = (ts: number) => {
      const W = canvas.offsetWidth, H = canvas.offsetHeight
      ctx.clearRect(0, 0, W, H)
      const cx = W / 2, cy = H / 2
      const maxR = Math.min(W, H) / 2 - 10

      // ── Background ────────────────────────────────────────────────────────
      ctx.beginPath()
      ctx.arc(cx, cy, maxR + 8, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(3,6,20,0.95)'
      ctx.fill()

      // background stars
      const starSeed = 42
      for (let i = 0; i < 80; i++) {
        const sx = ((starSeed * (i * 7 + 1)) % W)
        const sy = ((starSeed * (i * 13 + 3)) % H)
        const sa = 0.1 + ((i * 17) % 40) / 200
        ctx.beginPath()
        ctx.arc(sx, sy, 0.7, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,255,255,${sa})`
        ctx.fill()
      }

      // ── Orbital rings ─────────────────────────────────────────────────────
      for (let i = 0; i < 5; i++) {
        const r = maxR * (0.22 + i * 0.16)
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(255,255,255,0.05)'
        ctx.lineWidth = 1
        ctx.setLineDash([4, 6])
        ctx.stroke()
        ctx.setLineDash([])
        // label
        ctx.fillStyle = 'rgba(255,255,255,0.15)'
        ctx.font = '8px monospace'
        ctx.fillText(RING_LABEL[i], cx + r + 3, cy + 3)
      }

      // ── Center star ───────────────────────────────────────────────────────
      const pulse = 0.5 + 0.5 * Math.sin(ts * 0.002)
      for (let layer = 3; layer >= 0; layer--) {
        ctx.beginPath()
        ctx.arc(cx, cy, (layer + 1) * 4 * (layer === 3 ? pulse : 1), 0, Math.PI * 2)
        const alphas = [0.03, 0.07, 0.15, 0.9]
        const colors = ['#22d3ee', '#22d3ee', '#7dd3fc', '#ffffff']
        ctx.fillStyle = colors[layer] + Math.round(alphas[layer] * 255).toString(16).padStart(2, '0')
        ctx.fill()
      }

      // ── Planets ───────────────────────────────────────────────────────────
      let hovered: Planet | null = null
      const mx = mouseRef.current.x, my = mouseRef.current.y

      planetsRef.current.forEach((p) => {
        p.angle += p.speed
        const ringR = p.isOutlier
          ? maxR * 1.02 + (hash(p.app.id) % 30) - 15
          : maxR * (0.22 + p.ring * 0.16)
        const bx = cx + Math.cos(p.angle) * ringR
        const by = cy + Math.sin(p.angle) * ringR
        if (Math.hypot(mx - bx, my - by) < 12) hovered = p

        const isSelected = p.app.id === selectedId
        const dimmed = p.isOutlier
        const r = p.app.status === 'offer' ? 6 : 4.5

        // glow
        if (isSelected || !dimmed) {
          ctx.beginPath()
          ctx.arc(bx, by, r + 5, 0, Math.PI * 2)
          ctx.fillStyle = p.color + (isSelected ? '44' : '18')
          ctx.fill()
        }

        ctx.beginPath()
        ctx.arc(bx, by, r, 0, Math.PI * 2)
        ctx.fillStyle = p.color + (dimmed ? '55' : 'dd')
        ctx.fill()

        if (isSelected) {
          ctx.beginPath()
          ctx.arc(bx, by, r + 3, 0, Math.PI * 2)
          ctx.strokeStyle = p.color + 'aa'
          ctx.lineWidth = 1.5
          ctx.stroke()
        }
      })

      // ── Tooltip ───────────────────────────────────────────────────────────
      if (hovered) {
        const ringR = (hovered as Planet).isOutlier
          ? maxR * 1.02
          : maxR * (0.22 + (hovered as Planet).ring * 0.16)
        const bx = cx + Math.cos((hovered as Planet).angle) * ringR
        const by = cy + Math.sin((hovered as Planet).angle) * ringR
        setTooltip({
          x: bx, y: by,
          label: (hovered as Planet).app.company_name,
          sub: `${(hovered as Planet).app.job_title} · ${(hovered as Planet).app.status.replace(/_/g, ' ')}`,
        })
      } else {
        setTooltip(null)
      }

      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('click', onClick)
    }
  }, [selectedId, onSelect])

  return (
    <div className="relative rounded-2xl border border-white/[0.06] bg-[#030614]/95 overflow-hidden" style={{ height: 480 }}>
      <div className="absolute top-3 left-4 z-10">
        <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-400/60">Application Orbit</p>
        <p className="text-xs text-white/25 mt-0.5">{applications.length} applications in flight</p>
      </div>

      {applications.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-xs text-white/20">Add applications — they will orbit here by stage</p>
        </div>
      )}

      <canvas ref={canvasRef} className="w-full h-full cursor-pointer" />

      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 rounded-lg border border-cyan-500/30 bg-black/90 px-3 py-2 text-xs backdrop-blur-sm"
          style={{ left: tooltip.x + 14, top: tooltip.y - 20, transform: 'translateY(-50%)' }}
        >
          <p className="font-semibold text-white">{tooltip.label}</p>
          <p className="text-white/50">{tooltip.sub}</p>
        </div>
      )}
    </div>
  )
}
