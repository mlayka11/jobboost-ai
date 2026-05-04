import { useRef, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Analysis } from '../types'

const TYPE_ANGLE: Record<string, number> = {
  cv_analysis: 0,
  cover_letter: Math.PI / 4,
  interview_prep: Math.PI / 2,
  cv_job_match: (3 * Math.PI) / 4,
  ats_scan: Math.PI,
  followup_email: (5 * Math.PI) / 4,
  offer_comparison: (3 * Math.PI) / 2,
  linkedin_optimize: (7 * Math.PI) / 4,
}

const TYPE_COLOR: Record<string, string> = {
  cv_analysis: '#a78bfa',
  cover_letter: '#38bdf8',
  interview_prep: '#fbbf24',
  cv_job_match: '#34d399',
  ats_scan: '#f87171',
  followup_email: '#fb923c',
  offer_comparison: '#f472b6',
  linkedin_optimize: '#22d3ee',
}

const TYPE_LABEL_KEY: Record<string, string> = {
  cv_analysis: 'dashboard.cvAnalysis',
  cover_letter: 'dashboard.coverLetter',
  interview_prep: 'dashboard.interviewPrep',
  cv_job_match: 'dashboard.jobMatch',
  ats_scan: 'nav.atsScanner',
  followup_email: 'applications.followUpBtn',
  offer_comparison: 'dashboard.studioOfferCompareLabel',
  linkedin_optimize: 'nav.linkedin',
}

const TYPE_LABEL_SHORT: Record<string, string> = {
  cv_analysis: 'CV',
  cover_letter: 'Cover',
  interview_prep: 'Interview',
  cv_job_match: 'Match',
  ats_scan: 'ATS',
  followup_email: 'Followup',
  offer_comparison: 'Offer',
  linkedin_optimize: 'LinkedIn',
}

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

interface Blip {
  analysis: Analysis
  angle: number
  radiusFrac: number
  color: string
  glowUntil: number
}

interface Tooltip { x: number; y: number; label: string; sub: string }

export function ResponseSonar({ analyses }: { analyses: Analysis[] }) {
  const { t } = useTranslation()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const blipsRef = useRef<Blip[]>([])
  const sweepRef = useRef(0)
  const mouseRef = useRef({ x: -1, y: -1 })
  const [tooltip, setTooltip] = useState<Tooltip | null>(null)

  useEffect(() => {
    const now = Date.now()
    const maxAge = 60 * 24 * 60 * 60 * 1000 // 60 days
    blipsRef.current = analyses.map((a) => {
      const baseAngle = TYPE_ANGLE[a.analysis_type] ?? ((hash(a.id) % 360) * Math.PI / 180)
      const jitter = ((hash(a.id) % 400) / 400 - 0.2) * 0.4
      const age = Math.min(now - new Date(a.created_at).getTime(), maxAge)
      const radiusFrac = 0.15 + (age / maxAge) * 0.75 + ((hash(a.id) % 200) / 200) * 0.1
      return {
        analysis: a,
        angle: baseAngle + jitter,
        radiusFrac: Math.min(radiusFrac, 0.92),
        color: TYPE_COLOR[a.analysis_type] ?? '#a78bfa',
        glowUntil: 0,
      }
    })
  }, [analyses])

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
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mouseleave', () => { mouseRef.current = { x: -1, y: -1 }; setTooltip(null) })

    let raf: number
    const draw = (ts: number) => {
      const W = canvas.offsetWidth, H = canvas.offsetHeight
      ctx.clearRect(0, 0, W, H)
      const cx = W / 2, cy = H / 2
      const maxR = Math.min(W, H) / 2 - 10
      sweepRef.current = (sweepRef.current + 0.007) % (Math.PI * 2)

      // ── Background ────────────────────────────────────────────────────────
      ctx.beginPath()
      ctx.arc(cx, cy, maxR + 4, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(2,6,18,0.95)'
      ctx.fill()

      // rings
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath()
        ctx.arc(cx, cy, maxR * (i / 4), 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(34,211,238,0.07)'
        ctx.lineWidth = 1
        ctx.stroke()
      }

      // cardinal lines
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR)
        ctx.strokeStyle = 'rgba(34,211,238,0.05)'
        ctx.lineWidth = 1
        ctx.stroke()
      }

      // type labels at cardinal points
      Object.entries(TYPE_LABEL_SHORT).forEach(([type, label]) => {
        const a = TYPE_ANGLE[type]
        const lx = cx + Math.cos(a) * (maxR - 14)
        const ly = cy + Math.sin(a) * (maxR - 14)
        ctx.fillStyle = (TYPE_COLOR[type] ?? '#ffffff') + '60'
        ctx.font = '8px monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(label, lx, ly)
      })
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'

      // ── Sweep ─────────────────────────────────────────────────────────────
      const trailArc = Math.PI / 2.5
      const STEPS = 18
      for (let i = 0; i < STEPS; i++) {
        const a1 = sweepRef.current - trailArc * (i / STEPS)
        const a2 = sweepRef.current - trailArc * ((i + 1) / STEPS)
        const alpha = (1 - i / STEPS) * 0.13
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.arc(cx, cy, maxR, a2, a1)
        ctx.closePath()
        ctx.fillStyle = `rgba(34,211,238,${alpha})`
        ctx.fill()
      }

      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(sweepRef.current) * maxR, cy + Math.sin(sweepRef.current) * maxR)
      ctx.strokeStyle = 'rgba(34,211,238,0.65)'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // ── Blips ─────────────────────────────────────────────────────────────
      const mx = mouseRef.current.x, my = mouseRef.current.y
      let hovered: Blip | null = null

      blipsRef.current.forEach((blip) => {
        const diff = ((sweepRef.current - blip.angle) + Math.PI * 2) % (Math.PI * 2)
        if (diff < 0.05) blip.glowUntil = ts + 800

        const bx = cx + Math.cos(blip.angle) * (maxR * blip.radiusFrac)
        const by = cy + Math.sin(blip.angle) * (maxR * blip.radiusFrac)
        if (Math.hypot(mx - bx, my - by) < 10) hovered = blip

        const glowing = ts < blip.glowUntil
        const gAlpha = glowing ? Math.max(0, (blip.glowUntil - ts) / 800) : 0

        if (gAlpha > 0) {
          ctx.beginPath()
          ctx.arc(bx, by, 10 * gAlpha + 3, 0, Math.PI * 2)
          ctx.fillStyle = blip.color + Math.round(gAlpha * 0x44).toString(16).padStart(2, '0')
          ctx.fill()
        }

        ctx.beginPath()
        ctx.arc(bx, by, 3, 0, Math.PI * 2)
        ctx.fillStyle = blip.color + 'cc'
        ctx.fill()
      })

      // center
      ctx.beginPath()
      ctx.arc(cx, cy, 3, 0, Math.PI * 2)
      ctx.fillStyle = '#22d3ee'
      ctx.fill()

      if (hovered) {
        const bx = cx + Math.cos((hovered as Blip).angle) * (maxR * (hovered as Blip).radiusFrac)
        const by = cy + Math.sin((hovered as Blip).angle) * (maxR * (hovered as Blip).radiusFrac)
        setTooltip({
          x: bx, y: by,
          label: (hovered as Blip).analysis.analysis_type.replace(/_/g, ' '),
          sub: new Date((hovered as Blip).analysis.created_at).toLocaleDateString('en-GB', {
            day: '2-digit', month: 'short', year: 'numeric',
          }),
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
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#020612]/95" style={{ height: 280 }}>
      <div className="absolute top-3 left-4 z-10">
        <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-400/60">{t('responseSonar.title')}</p>
        <p className="text-xs text-white/25 mt-0.5">{t('responseSonar.pings', { count: analyses.length })}</p>
      </div>

      {analyses.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-xs text-white/20">{t('responseSonar.runAnalyses')}</p>
        </div>
      )}

      <canvas ref={canvasRef} className="w-full h-full" />

      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 rounded-lg border border-cyan-500/30 bg-black/90 px-3 py-2 text-xs backdrop-blur-sm"
          style={{ left: tooltip.x + 12, top: tooltip.y - 20, transform: 'translateY(-50%)' }}
        >
          <p className="font-semibold text-white capitalize">{tooltip.label}</p>
          <p className="text-white/50">{tooltip.sub}</p>
        </div>
      )}

      {/* Color legend */}
      <div className="absolute bottom-3 right-4 flex flex-col gap-1 items-end">
        {Object.entries(TYPE_LABEL_KEY).slice(0, 4).map(([type, labelKey]) => (
          <span key={type} className="flex items-center gap-1.5 text-[9px] text-white/25">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: TYPE_COLOR[type] }} />
            {t(labelKey)}
          </span>
        ))}
      </div>
    </div>
  )
}
