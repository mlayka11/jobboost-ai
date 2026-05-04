import { useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

interface Props {
  total: number
  responseRate: number
  avgDays: number | null
  byStatus?: Record<string, number>
}

export function MomentumEngine({ total, responseRate, avgDays, byStatus }: Props) {
  const { t } = useTranslation()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dataRef = useRef({ total, responseRate, avgDays, byStatus })
  dataRef.current = { total, responseRate, avgDays, byStatus }
  const responseText = t('analytics.response')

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

    const NUM_BLADES = 6
    let angle = 0

    let raf: number
    const draw = (ts: number) => {
      const W = canvas.offsetWidth, H = canvas.offsetHeight
      ctx.clearRect(0, 0, W, H)
      const cx = W / 2, cy = H / 2
      const maxR = Math.min(W, H) / 2 - 12

      const { total: t, responseRate: rr } = dataRef.current
      const activity = Math.min(100, t * 0.4 + rr * 0.6)
      const speed = 0.002 + (activity / 100) * 0.025
      angle += speed

      // ── Outer ring glow ───────────────────────────────────────────────────
      const outerGlow = ctx.createRadialGradient(cx, cy, maxR * 0.7, cx, cy, maxR + 8)
      outerGlow.addColorStop(0, 'rgba(244,114,182,0)')
      outerGlow.addColorStop(0.7, `rgba(244,114,182,${0.04 + (activity / 100) * 0.08})`)
      outerGlow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.beginPath()
      ctx.arc(cx, cy, maxR + 8, 0, Math.PI * 2)
      ctx.fillStyle = outerGlow
      ctx.fill()

      // outer ring
      ctx.beginPath()
      ctx.arc(cx, cy, maxR, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(244,114,182,${0.12 + (activity / 100) * 0.15})`
      ctx.lineWidth = 1.5
      ctx.stroke()

      // rotating tick marks on outer ring
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + angle * 0.5
        const len = i % 3 === 0 ? 8 : 4
        const x1 = cx + Math.cos(a) * maxR
        const y1 = cy + Math.sin(a) * maxR
        const x2 = cx + Math.cos(a) * (maxR - len)
        const y2 = cy + Math.sin(a) * (maxR - len)
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.strokeStyle = `rgba(244,114,182,${i % 3 === 0 ? 0.4 : 0.15})`
        ctx.lineWidth = 1
        ctx.stroke()
      }

      // ── Turbine blades ────────────────────────────────────────────────────
      const bladeR = maxR * 0.68
      const coreR = maxR * 0.22
      for (let i = 0; i < NUM_BLADES; i++) {
        const a = angle + (i / NUM_BLADES) * Math.PI * 2
        const aCurve = a + Math.PI / 4

        const tipX = cx + Math.cos(a) * bladeR
        const tipY = cy + Math.sin(a) * bladeR
        const cp1X = cx + Math.cos(aCurve) * bladeR * 0.6
        const cp1Y = cy + Math.sin(aCurve) * bladeR * 0.6
        const cp2X = cx + Math.cos(a - 0.5) * coreR * 1.3
        const cp2Y = cy + Math.sin(a - 0.5) * coreR * 1.3

        const grad = ctx.createLinearGradient(cx, cy, tipX, tipY)
        const hue = 290 + (i / NUM_BLADES) * 60
        grad.addColorStop(0, `hsla(${hue},80%,65%,0)`)
        grad.addColorStop(0.4, `hsla(${hue},80%,65%,0.6)`)
        grad.addColorStop(1, `hsla(${hue},80%,65%,0.15)`)

        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * coreR, cy + Math.sin(a) * coreR)
        ctx.bezierCurveTo(cp2X, cp2Y, cp1X, cp1Y, tipX, tipY)
        ctx.bezierCurveTo(
          cx + Math.cos(a + 0.25) * bladeR * 0.85, cy + Math.sin(a + 0.25) * bladeR * 0.85,
          cx + Math.cos(a + 0.45) * coreR * 1.1, cy + Math.sin(a + 0.45) * coreR * 1.1,
          cx + Math.cos(a + 0.5) * coreR, cy + Math.sin(a + 0.5) * coreR,
        )
        ctx.closePath()
        ctx.fillStyle = grad
        ctx.fill()
      }

      // ── Core ──────────────────────────────────────────────────────────────
      const pulse = 0.5 + 0.5 * Math.sin(ts * 0.003)
      const coreGrd = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * (1 + pulse * 0.2))
      coreGrd.addColorStop(0, `rgba(255,255,255,${0.9 + pulse * 0.1})`)
      coreGrd.addColorStop(0.3, `rgba(244,114,182,${0.7 + pulse * 0.2})`)
      coreGrd.addColorStop(0.7, `rgba(139,92,246,${0.4 + pulse * 0.1})`)
      coreGrd.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.beginPath()
      ctx.arc(cx, cy, coreR * (1 + pulse * 0.15), 0, Math.PI * 2)
      ctx.fillStyle = coreGrd
      ctx.fill()

      // Center text
      const rateText = `${rr}%`
      ctx.fillStyle = '#ffffff'
      ctx.font = `bold ${Math.round(coreR * 0.7)}px Inter, system-ui`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(rateText, cx, cy - 3)
      ctx.font = `${Math.round(coreR * 0.28)}px Inter, system-ui`
      ctx.fillStyle = 'rgba(255,255,255,0.45)'
      ctx.fillText(responseText, cx, cy + coreR * 0.45)

      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  const activity = Math.min(100, total * 0.4 + responseRate * 0.6)

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] overflow-hidden">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 p-5">
        {/* Left stats */}
        <div className="space-y-4 text-right">
          <div>
            <p className="text-2xl font-black text-white">{total}</p>
            <p className="text-xs text-white/35 mt-0.5">{t('analytics.totalApplications')}</p>
          </div>
          <div>
            <p className="text-2xl font-black text-white">{responseRate}%</p>
            <p className="text-xs text-white/35 mt-0.5">{t('analytics.responseRate')}</p>
          </div>
        </div>

        {/* Canvas */}
        <div style={{ width: 200, height: 200, flexShrink: 0 }}>
          <canvas ref={canvasRef} className="w-full h-full" />
        </div>

        {/* Right stats */}
        <div className="space-y-4">
          <div>
            <p className="text-2xl font-black text-white">{avgDays != null ? `${avgDays}d` : '—'}</p>
            <p className="text-xs text-white/35 mt-0.5">{t('analytics.responseTime')}</p>
          </div>
          <div>
            <p className="text-2xl font-black" style={{ color: activity >= 60 ? '#34d399' : activity >= 30 ? '#fbbf24' : '#f87171' }}>
              {Math.round(activity)}
            </p>
            <p className="text-xs text-white/35 mt-0.5">{t('analytics.momentumIndex')}</p>
          </div>
        </div>
      </div>

      {/* Activity bar */}
      <div className="px-5 pb-4">
        <div className="flex items-center justify-between text-[10px] text-white/30 mb-1.5">
          <span className="font-mono uppercase tracking-wider">{t('analytics.momentumIndex')}</span>
          <span className="font-bold">{Math.round(activity)}/100</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden bg-white/[0.06]">
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{
              width: `${activity}%`,
              background: `linear-gradient(90deg, #8b5cf6, #f472b6)`,
            }}
          />
        </div>
      </div>
    </div>
  )
}
