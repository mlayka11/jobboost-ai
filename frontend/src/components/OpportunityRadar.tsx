import { useRef, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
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

const STATUS_RADIUS: Record<string, [number, number]> = {
  offer:        [0.13, 0.22],
  interview:    [0.23, 0.35],
  phone_screen: [0.36, 0.48],
  applied:      [0.49, 0.62],
  saved:        [0.63, 0.76],
  rejected:     [0.77, 0.88],
  withdrawn:    [0.77, 0.88],
}

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

interface Blip {
  app: Application
  angle: number
  radius: number
  color: string
  glowUntil: number
}

interface Tooltip {
  x: number
  y: number
  label: string
  sub: string
}

export function OpportunityRadar({ applications }: { applications: Application[] }) {
  const { t } = useTranslation()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const blipsRef = useRef<Blip[]>([])
  const sweepRef = useRef(0)
  const mouseRef = useRef({ x: -1, y: -1 })
  const [tooltip, setTooltip] = useState<Tooltip | null>(null)

  // recompute blips when applications change
  useEffect(() => {
    blipsRef.current = applications.map((app) => {
      const h = hash(app.id)
      const [rMin, rMax] = STATUS_RADIUS[app.status] ?? [0.7, 0.85]
      const rFrac = rMin + ((h % 1000) / 1000) * (rMax - rMin)
      const angle = ((h % 36000) / 36000) * Math.PI * 2
      return {
        app,
        angle,
        radius: rFrac,
        color: STATUS_COLOR[app.status] ?? '#64748b',
        glowUntil: 0,
      }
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
      const rect = canvas.getBoundingClientRect()
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mouseleave', () => { mouseRef.current = { x: -1, y: -1 }; setTooltip(null) })

    let raf: number
    const draw = (ts: number) => {
      const W = canvas.offsetWidth
      const H = canvas.offsetHeight
      ctx.clearRect(0, 0, W, H)

      const cx = W / 2
      const cy = H / 2
      const maxR = Math.min(W, H) / 2 - 8
      sweepRef.current = (sweepRef.current + 0.008) % (Math.PI * 2)

      // ── Background circle ─────────────────────────────────────────────────
      ctx.beginPath()
      ctx.arc(cx, cy, maxR, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(2,12,6,0.92)'
      ctx.fill()

      // ── Grid rings ────────────────────────────────────────────────────────
      const ringLabels = [t('applications.offer').toUpperCase(), t('applications.interview').toUpperCase(), t('applications.applied').toUpperCase(), t('applications.saved').toUpperCase()]
      ;[0.25, 0.45, 0.65, 0.87].forEach((frac, i) => {
        const r = maxR * frac
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(52,211,153,0.10)'
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.fillStyle = 'rgba(52,211,153,0.25)'
        ctx.font = '9px monospace'
        ctx.fillText(ringLabels[i], cx + r + 3, cy - 3)
      })

      // Cross lines
      ctx.strokeStyle = 'rgba(52,211,153,0.08)'
      ctx.lineWidth = 1
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR)
        ctx.stroke()
      }

      // ── Sweep trail ───────────────────────────────────────────────────────
      const trailArc = Math.PI / 3
      const STEPS = 18
      for (let i = 0; i < STEPS; i++) {
        const a1 = sweepRef.current - trailArc * (i / STEPS)
        const a2 = sweepRef.current - trailArc * ((i + 1) / STEPS)
        const alpha = (1 - i / STEPS) * 0.16
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.arc(cx, cy, maxR, a2, a1)
        ctx.closePath()
        ctx.fillStyle = `rgba(52,211,153,${alpha})`
        ctx.fill()
      }

      // Sweep arm
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(
        cx + Math.cos(sweepRef.current) * maxR,
        cy + Math.sin(sweepRef.current) * maxR,
      )
      ctx.strokeStyle = 'rgba(52,211,153,0.7)'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // ── Blips ─────────────────────────────────────────────────────────────
      let hoveredBlip: Blip | null = null
      const mx = mouseRef.current.x
      const my = mouseRef.current.y

      blipsRef.current.forEach((blip) => {
        // check if sweep just hit this blip
        const diff = ((sweepRef.current - blip.angle) + Math.PI * 2) % (Math.PI * 2)
        if (diff < 0.04) blip.glowUntil = ts + 600

        const bx = cx + Math.cos(blip.angle) * (maxR * blip.radius)
        const by = cy + Math.sin(blip.angle) * (maxR * blip.radius)
        const dist = Math.hypot(mx - bx, my - by)
        if (dist < 12) hoveredBlip = blip

        const glowing = ts < blip.glowUntil
        const baseAlpha = blip.app.status === 'rejected' || blip.app.status === 'withdrawn' ? 0.35 : 0.85

        // glow ring
        if (glowing) {
          const gAlpha = Math.max(0, (blip.glowUntil - ts) / 600)
          ctx.beginPath()
          ctx.arc(bx, by, 8 * gAlpha + 4, 0, Math.PI * 2)
          ctx.fillStyle = blip.color + Math.round(gAlpha * 0x55).toString(16).padStart(2, '0')
          ctx.fill()
        }

        // dot
        ctx.beginPath()
        ctx.arc(bx, by, blip.app.status === 'offer' ? 5 : 3.5, 0, Math.PI * 2)
        ctx.fillStyle = blip.color + Math.round(baseAlpha * 0xff).toString(16).padStart(2, '0')
        ctx.fill()

        // rejected X
        if (blip.app.status === 'rejected') {
          ctx.strokeStyle = blip.color + '88'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(bx - 4, by - 4); ctx.lineTo(bx + 4, by + 4)
          ctx.moveTo(bx + 4, by - 4); ctx.lineTo(bx - 4, by + 4)
          ctx.stroke()
        }
      })

      // ── Center dot ────────────────────────────────────────────────────────
      const pulse = 0.5 + 0.5 * Math.sin(ts * 0.003)
      ctx.beginPath()
      ctx.arc(cx, cy, 3 + pulse * 2, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(52,211,153,${0.4 + pulse * 0.4})`
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx, cy, 2, 0, Math.PI * 2)
      ctx.fillStyle = '#34d399'
      ctx.fill()

      // ── Tooltip update ────────────────────────────────────────────────────
      if (hoveredBlip) {
        const bx = cx + Math.cos((hoveredBlip as Blip).angle) * (maxR * (hoveredBlip as Blip).radius)
        const by = cy + Math.sin((hoveredBlip as Blip).angle) * (maxR * (hoveredBlip as Blip).radius)
        setTooltip({
          x: bx,
          y: by,
          label: (hoveredBlip as Blip).app.company_name,
          sub: `${(hoveredBlip as Blip).app.job_title} · ${(hoveredBlip as Blip).app.status.replace('_', ' ')}`,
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
    <div className="relative rounded-2xl border border-white/[0.06] bg-[#020c06]/90 overflow-hidden" style={{ height: 300 }}>
      <div className="absolute top-3 left-4 z-10">
        <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400/60">{t('opportunityRadar.title')}</p>
        <p className="text-xs text-white/25 mt-0.5">{t('opportunityRadar.tracked', { count: applications.length })}</p>
      </div>

      {applications.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-xs text-white/20">{t('opportunityRadar.addApplications')}</p>
        </div>
      )}

      <canvas ref={canvasRef} className="w-full h-full" />

      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 rounded-lg border border-emerald-500/30 bg-black/90 px-3 py-2 text-xs backdrop-blur-sm"
          style={{ left: tooltip.x + 12, top: tooltip.y - 24, transform: 'translateY(-50%)' }}
        >
          <p className="font-semibold text-white">{tooltip.label}</p>
          <p className="text-white/50">{tooltip.sub}</p>
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-3 left-4 flex flex-wrap gap-x-3 gap-y-1">
        {Object.entries(STATUS_COLOR).slice(0, 5).map(([status, color]) => {
          const labelKey = status === 'phone_screen' ? 'applications.phoneScreen' : `applications.${status}`
          return (
            <span key={status} className="flex items-center gap-1 text-[9px] text-white/30">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
              {t(labelKey)}
            </span>
          )
        })}

      </div>
    </div>
  )
}
