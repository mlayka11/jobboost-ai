import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight, Brain, Briefcase, CheckCircle2, FileText, Mail,
  MessageSquare, ScanText, Sparkles, Target,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface UniverseNode {
  id: string
  label: string
  x: number
  y: number
  color: string
  icon: LucideIcon
  core?: boolean
}

const nodes: UniverseNode[] = [
  { id: 'cv', label: 'CV Studio', x: 0.22, y: 0.25, color: '#60a5fa', icon: FileText },
  { id: 'ats', label: 'ATS Scan', x: 0.72, y: 0.18, color: '#fb923c', icon: ScanText },
  { id: 'pipeline', label: 'Pipeline', x: 0.78, y: 0.55, color: '#fbbf24', icon: Briefcase },
  { id: 'prep', label: 'Interview', x: 0.55, y: 0.82, color: '#34d399', icon: MessageSquare },
  { id: 'follow', label: 'Follow-up', x: 0.18, y: 0.68, color: '#f472b6', icon: Mail },
  { id: 'signal', label: 'Career Signal', x: 0.48, y: 0.42, color: '#22d3ee', icon: Brain, core: true },
] as const

const edges = [
  ['cv', 'signal'],
  ['ats', 'signal'],
  ['pipeline', 'signal'],
  ['prep', 'signal'],
  ['follow', 'signal'],
  ['cv', 'ats'],
  ['pipeline', 'prep'],
  ['pipeline', 'follow'],
] as const

function hexToRgb(hex: string) {
  const normalized = hex.replace('#', '')
  const n = Number.parseInt(normalized, 16)
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  }
}

export function CareerUniverse() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const pointer = useRef({ x: 0.5, y: 0.5, active: false })
  const [active, setActive] = useState('signal')

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let width = 0
    let height = 0
    let dpr = 1

    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      width = Math.max(320, rect.width)
      height = Math.max(320, rect.height)
      dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const getNode = (id: string) => nodes.find((node) => node.id === id)!

    const drawNode = (node: typeof nodes[number], t: number) => {
      const drift = reduced ? 0 : Math.sin(t * 0.0014 + node.x * 10) * 8
      const pullX = (pointer.current.x - 0.5) * (node.core ? 18 : 32)
      const pullY = (pointer.current.y - 0.5) * (node.core ? 18 : 32)
      const x = node.x * width + pullX + drift
      const y = node.y * height + pullY + Math.cos(t * 0.0012 + node.y * 8) * (reduced ? 0 : 7)
      const pulse = reduced ? 0.75 : 0.68 + Math.sin(t * 0.003 + node.x * 12) * 0.22
      const rgb = hexToRgb(node.color)

      ctx.save()
      ctx.shadowColor = node.color
      ctx.shadowBlur = node.core ? 38 : 24
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, node.core ? 48 : 34)
      gradient.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${node.core ? 0.72 : 0.55})`)
      gradient.addColorStop(0.42, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`)
      gradient.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(x, y, node.core ? 58 : 42, 0, Math.PI * 2)
      ctx.fill()

      ctx.shadowBlur = 0
      ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${node.core ? 0.72 : 0.45})`
      ctx.lineWidth = node.core ? 1.4 : 1
      ctx.beginPath()
      ctx.arc(x, y, (node.core ? 36 : 25) + pulse * 4, 0, Math.PI * 2)
      ctx.stroke()

      ctx.fillStyle = `rgba(5, 10, 16, ${node.core ? 0.88 : 0.82})`
      ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.55)`
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(x, y, node.core ? 26 : 18, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      return { x, y }
    }

    const frame = (t: number) => {
      ctx.clearRect(0, 0, width, height)

      const bg = ctx.createRadialGradient(width * 0.5, height * 0.48, 40, width * 0.5, height * 0.48, width * 0.68)
      bg.addColorStop(0, 'rgba(34,211,238,0.075)')
      bg.addColorStop(0.38, 'rgba(52,211,153,0.035)')
      bg.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)

      const positions = new Map<string, { x: number; y: number }>()
      nodes.forEach((node) => positions.set(node.id, drawNode(node, t)))

      edges.forEach(([from, to], i) => {
        const a = positions.get(from)!
        const b = positions.get(to)!
        const node = getNode(to)
        const rgb = hexToRgb(node.color)
        const line = ctx.createLinearGradient(a.x, a.y, b.x, b.y)
        line.addColorStop(0, 'rgba(255,255,255,0.04)')
        line.addColorStop(0.55, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.32)`)
        line.addColorStop(1, 'rgba(255,255,255,0.045)')

        ctx.strokeStyle = line
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        const midX = (a.x + b.x) / 2 + Math.sin(t * 0.001 + i) * 18
        const midY = (a.y + b.y) / 2 + Math.cos(t * 0.001 + i) * 18
        ctx.quadraticCurveTo(midX, midY, b.x, b.y)
        ctx.stroke()

        if (!reduced) {
          const p = ((t * 0.00018 + i * 0.17) % 1)
          const x = a.x + (b.x - a.x) * p
          const y = a.y + (b.y - a.y) * p
          ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.9)`
          ctx.shadowColor = node.color
          ctx.shadowBlur = 14
          ctx.beginPath()
          ctx.arc(x, y, 2.2, 0, Math.PI * 2)
          ctx.fill()
          ctx.shadowBlur = 0
        }
      })

      if (!reduced) raf = requestAnimationFrame(frame)
    }

    resize()
    frame(0)
    if (!reduced) raf = requestAnimationFrame(frame)
    window.addEventListener('resize', resize)

    const move = (e: PointerEvent) => {
      const rect = wrap.getBoundingClientRect()
      pointer.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
        active: true,
      }

      let nearest = 'signal'
      let best = Number.POSITIVE_INFINITY
      nodes.forEach((node) => {
        const dx = node.x - pointer.current.x
        const dy = node.y - pointer.current.y
        const distance = dx * dx + dy * dy
        if (distance < best) {
          best = distance
          nearest = node.id
        }
      })
      setActive(nearest)
    }

    const leave = () => {
      pointer.current = { x: 0.5, y: 0.5, active: false }
      setActive('signal')
    }

    wrap.addEventListener('pointermove', move)
    wrap.addEventListener('pointerleave', leave)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      wrap.removeEventListener('pointermove', move)
      wrap.removeEventListener('pointerleave', leave)
    }
  }, [])

  const activeNode = nodes.find((node) => node.id === active) ?? nodes[nodes.length - 1]
  const ActiveIcon = activeNode.icon

  return (
    <div ref={wrapRef} className="relative min-h-[520px] overflow-hidden rounded-[28px] border border-white/[0.1] bg-black/20 shadow-2xl shadow-black/40">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.12)_52%,rgba(0,0,0,0.55)_100%)]" />

      <div className="absolute left-4 right-4 top-4 flex items-center justify-between rounded-2xl border border-white/[0.08] bg-black/28 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-200/20 bg-cyan-200/10">
            <Sparkles className="h-4 w-4 text-cyan-100" />
          </span>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-white/70">Live Command Matrix</p>
            <p className="text-[10px] text-white/32">Hover to bend the system</p>
          </div>
        </div>
        <span className="hidden rounded-lg border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-100 sm:inline-flex">
          Synced
        </span>
      </div>

      <motion.div
        key={activeNode.id}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24 }}
        className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/[0.1] bg-black/42 p-4 backdrop-blur-2xl sm:left-auto sm:w-[310px]"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border border-white/[0.08]" style={{ background: `${activeNode.color}18` }}>
            <ActiveIcon className="h-5 w-5" style={{ color: activeNode.color }} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black text-white">{activeNode.label}</p>
            <p className="mt-1 text-xs leading-relaxed text-white/42">
              {activeNode.core
                ? 'Every signal collapses into one ranked next move.'
                : 'Context flows into the command center and triggers the right tool automatically.'}
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            ['Fit', activeNode.core ? '94' : '82'],
            ['Risk', activeNode.core ? 'Low' : 'Med'],
            ['Next', 'Now'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-white/[0.08] bg-white/[0.035] p-2 text-center">
              <p className="text-sm font-black text-white">{value}</p>
              <p className="mt-0.5 text-[9px] font-bold uppercase tracking-widest text-white/25">{label}</p>
            </div>
          ))}
        </div>
      </motion.div>

      <div className="absolute left-4 top-24 hidden w-52 rounded-2xl border border-white/[0.08] bg-black/30 p-4 backdrop-blur-xl md:block">
        <p className="text-[10px] font-black uppercase tracking-widest text-white/32">Autopilot queue</p>
        <div className="mt-3 space-y-2">
          {[
            { label: 'Rewrite CV summary', icon: Target },
            { label: 'Send follow-up', icon: Mail },
            { label: 'Practice interview', icon: MessageSquare },
          ].map(({ label, icon: Icon }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.35 + i * 0.1 }}
              className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.035] px-3 py-2"
            >
              <Icon className="h-3.5 w-3.5 text-cyan-200" />
              <span className="text-[11px] font-semibold text-white/55">{label}</span>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="absolute right-5 top-24 hidden rounded-full border border-cyan-200/20 bg-cyan-200/10 px-4 py-2 text-xs font-black text-cyan-50 backdrop-blur-xl lg:flex">
        42 live signals <ArrowRight className="ml-2 h-3.5 w-3.5" />
      </div>

      <div className="absolute bottom-5 left-5 hidden items-center gap-2 text-xs font-semibold text-white/35 lg:flex">
        <CheckCircle2 className="h-4 w-4 text-emerald-300" />
        No backend changes. Pure interface intelligence.
      </div>
    </div>
  )
}
