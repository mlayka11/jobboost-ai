import { useRef, useEffect, useState } from 'react'
import type { SkillGap } from '../types'

const TIER_COLOR = (pct: number) =>
  pct >= 70 ? '#f87171' : pct >= 40 ? '#fbbf24' : '#38bdf8'

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

interface Star {
  gap: SkillGap
  x: number
  y: number
  r: number
  color: string
  twinkle: number
  twinkleSpeed: number
}

interface Shooter {
  x: number; y: number; vx: number; vy: number; life: number; maxLife: number
}

interface Tooltip { x: number; y: number; label: string; sub: string }

export function SkillConstellation({ gaps }: { gaps: SkillGap[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const starsRef = useRef<Star[]>([])
  const shootersRef = useRef<Shooter[]>([])
  const mouseRef = useRef({ x: -1, y: -1 })
  const [tooltip, setTooltip] = useState<Tooltip | null>(null)
  const lastShooterRef = useRef(0)

  useEffect(() => {
    // positions are set in draw loop after canvas is sized
    starsRef.current = gaps.map((gap) => ({
      gap,
      x: 0, y: 0,
      r: 2.5 + (gap.percentage / 100) * 5,
      color: TIER_COLOR(gap.percentage),
      twinkle: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.015 + Math.random() * 0.02,
    }))
  }, [gaps])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    let W = 0, H = 0

    const positionStars = () => {
      W = canvas.offsetWidth
      H = canvas.offsetHeight
      starsRef.current.forEach((s) => {
        const h = hash(s.gap.skill)
        // critical top third, important middle, nice-to-have lower
        const tier = s.gap.percentage >= 70 ? 0 : s.gap.percentage >= 40 ? 1 : 2
        const yBand = tier * (H / 3)
        const jitterY = (h % 1000) / 1000 * (H / 3 - 40) + 20
        const jitterX = ((h >> 10) % 1000) / 1000 * (W - 60) + 30
        s.x = jitterX
        s.y = yBand + jitterY
      })
    }

    const resize = () => {
      canvas.width = canvas.offsetWidth * dpr
      canvas.height = canvas.offsetHeight * dpr
      ctx.scale(dpr, dpr)
      positionStars()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect()
      mouseRef.current = { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mouseleave', () => { mouseRef.current = { x: -1, y: -1 }; setTooltip(null) })

    // background stars (static)
    const bgStars: { x: number; y: number; r: number; a: number }[] = []
    for (let i = 0; i < 120; i++) {
      bgStars.push({
        x: Math.random() * 2000,
        y: Math.random() * 600,
        r: Math.random() * 0.8 + 0.2,
        a: Math.random() * 0.3 + 0.05,
      })
    }

    let raf: number
    const draw = (ts: number) => {
      W = canvas.offsetWidth
      H = canvas.offsetHeight
      ctx.clearRect(0, 0, W, H)

      // ── Background ────────────────────────────────────────────────────────
      const bg = ctx.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#030820')
      bg.addColorStop(1, '#050b14')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // bg stars
      bgStars.forEach((s) => {
        if (s.x > W || s.y > H) return
        ctx.beginPath()
        ctx.arc(s.x % W, s.y % H, s.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,255,255,${s.a})`
        ctx.fill()
      })

      // ── Tier bands (subtle) ───────────────────────────────────────────────
      const tierInfo = [
        { label: 'CRITICAL', color: '#f87171', y: 0 },
        { label: 'IMPORTANT', color: '#fbbf24', y: H / 3 },
        { label: 'NICE TO HAVE', color: '#38bdf8', y: H * 2 / 3 },
      ]
      tierInfo.forEach(({ label, color, y }) => {
        ctx.fillStyle = color + '08'
        ctx.fillRect(0, y, W, H / 3)
        ctx.fillStyle = color + '20'
        ctx.font = '9px monospace'
        ctx.fillText(label, 8, y + 14)
      })

      // ── Constellation lines ────────────────────────────────────────────────
      const stars = starsRef.current
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const a = stars[i], b = stars[j]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d < 120 && a.gap.percentage >= 40 && b.gap.percentage >= 40) {
            const alpha = (1 - d / 120) * 0.25
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.strokeStyle = `rgba(255,255,255,${alpha})`
            ctx.lineWidth = 0.8
            ctx.stroke()
          }
        }
      }

      // ── Shooting stars ────────────────────────────────────────────────────
      if (ts - lastShooterRef.current > 3000 + Math.random() * 4000) {
        lastShooterRef.current = ts
        shootersRef.current.push({
          x: Math.random() * W * 0.7,
          y: Math.random() * H * 0.4,
          vx: 4 + Math.random() * 5,
          vy: 1.5 + Math.random() * 2,
          life: 1,
          maxLife: 40 + Math.random() * 30,
        })
      }
      shootersRef.current = shootersRef.current.filter((s) => s.life > 0)
      shootersRef.current.forEach((s) => {
        const alpha = s.life / s.maxLife
        const tailLen = 30 + (1 - alpha) * 40
        const grad = ctx.createLinearGradient(s.x - s.vx * (tailLen / s.vx), s.y - s.vy * (tailLen / s.vx), s.x, s.y)
        grad.addColorStop(0, 'rgba(255,255,255,0)')
        grad.addColorStop(1, `rgba(255,255,255,${alpha * 0.8})`)
        ctx.beginPath()
        ctx.moveTo(s.x - (tailLen * s.vx) / Math.hypot(s.vx, s.vy), s.y - (tailLen * s.vy) / Math.hypot(s.vx, s.vy))
        ctx.lineTo(s.x, s.y)
        ctx.strokeStyle = grad
        ctx.lineWidth = 1.5
        ctx.stroke()
        s.x += s.vx
        s.y += s.vy
        s.life -= 1
      })

      // ── Skill stars ───────────────────────────────────────────────────────
      const mx = mouseRef.current.x, my = mouseRef.current.y
      let hovered: Star | null = null

      stars.forEach((s) => {
        s.twinkle += s.twinkleSpeed
        const twinkleA = 0.7 + 0.3 * Math.sin(s.twinkle)
        const dist = Math.hypot(mx - s.x, my - s.y)
        const isHovered = dist < s.r + 8
        if (isHovered) hovered = s

        // outer glow
        const gR = s.r * (isHovered ? 4 : 3)
        const grd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, gR)
        grd.addColorStop(0, s.color + Math.round(twinkleA * 0x55).toString(16).padStart(2, '0'))
        grd.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.beginPath()
        ctx.arc(s.x, s.y, gR, 0, Math.PI * 2)
        ctx.fillStyle = grd
        ctx.fill()

        // core
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r * (isHovered ? 1.4 : 1), 0, Math.PI * 2)
        ctx.fillStyle = s.color + Math.round(twinkleA * 0xff).toString(16).padStart(2, '0')
        ctx.fill()
      })

      // ── Tooltip ───────────────────────────────────────────────────────────
      if (hovered) {
        setTooltip({
          x: (hovered as Star).x,
          y: (hovered as Star).y,
          label: (hovered as Star).gap.skill,
          sub: `${(hovered as Star).gap.percentage}% of target roles · ${(hovered as Star).gap.frequency} analyses`,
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
    }
  }, [])

  return (
    <div className="relative rounded-2xl border border-white/[0.06] overflow-hidden" style={{ height: 340 }}>
      <div className="absolute top-3 left-4 z-10">
        <p className="text-[10px] font-bold uppercase tracking-widest text-sky-400/60">Skill Constellation</p>
        <p className="text-xs text-white/25 mt-0.5">Hover a star to inspect — brightness = frequency</p>
      </div>

      <canvas ref={canvasRef} className="w-full h-full" />

      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 rounded-lg border border-white/20 bg-black/90 px-3 py-2 text-xs backdrop-blur-sm"
          style={{ left: tooltip.x + 14, top: tooltip.y - 20, transform: 'translateY(-50%)' }}
        >
          <p className="font-semibold text-white">{tooltip.label}</p>
          <p className="text-white/50">{tooltip.sub}</p>
        </div>
      )}
    </div>
  )
}
