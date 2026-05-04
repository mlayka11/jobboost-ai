import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Metric {
  label: string
  value: string | number
}

interface PageHeroProps {
  eyebrow: string
  title: ReactNode
  subtitle: ReactNode
  icon: LucideIcon
  accent?: string
  metrics?: Metric[]
  actions?: ReactNode
}

function HeroSignalPulse({ accent }: { accent: string }) {
  const lanes = [
    ['CV', 88],
    ['ATS', 92],
    ['Prep', 74],
  ] as const

  return (
    <div className="relative hidden w-[270px] overflow-hidden rounded-lg border border-white/[0.08] bg-black/18 p-3 xl:block">
      <div className="absolute inset-0 opacity-60" style={{ background: `linear-gradient(120deg, ${accent}14, transparent 42%, rgba(255,255,255,0.035))` }} />
      <div className="relative">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-widest text-white/32">Readiness</span>
          <div className="flex items-center gap-1 rounded-md border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-[10px] font-bold text-emerald-100">
            <motion.div
              animate={{ scale: [1, 1.5, 1], opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              className="h-1.5 w-1.5 rounded-full bg-emerald-200"
            />
            ready
          </div>
        </div>

        <div className="relative mb-3 h-20 overflow-hidden rounded-lg border border-white/[0.06] bg-white/[0.025]">
          {[0, 1, 2, 3].map((i) => (
            <motion.div
              key={i}
              className="absolute top-1/2 h-px w-28"
              style={{
                left: -80,
                y: -18 + i * 12,
                background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
              }}
              animate={{ x: [0, 330] }}
              transition={{ duration: 2.4 + i * 0.28, repeat: Infinity, delay: i * 0.25, ease: 'linear' }}
            />
          ))}
          {[18, 50, 82].map((left, i) => (
            <motion.div
              key={left}
              className="absolute h-2.5 w-2.5 rounded-full border border-white/20"
              style={{ left: `${left}%`, top: `${26 + i * 16}%`, background: accent }}
              animate={{ boxShadow: [`0 0 0 0 ${accent}55`, `0 0 0 10px ${accent}00`] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.35 }}
            />
          ))}
        </div>

        <div className="space-y-2">
          {lanes.map(([label, value], i) => (
            <div key={label}>
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="font-bold uppercase tracking-widest text-white/28">{label}</span>
                <span className="font-black text-white/55">{value}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <motion.div
                  initial={{ width: '18%' }}
                  animate={{ width: `${value}%` }}
                  transition={{ duration: 1.2, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${accent}, #34d399)` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function PageHero({
  eyebrow,
  title,
  subtitle,
  icon: Icon,
  accent = '#22d3ee',
  metrics = [],
  actions,
}: PageHeroProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="surface-panel rounded-2xl p-5 sm:p-6"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="flex gap-4">
          <div className="relative hidden h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04] sm:flex">
            <span className="absolute inset-0 rounded-2xl opacity-40 blur-xl" style={{ background: accent }} />
            <Icon className="relative h-6 w-6" style={{ color: accent }} />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest" style={{ color: accent }}>
              {eyebrow}
            </p>
            <h1 className="mt-2 text-2xl font-black tracking-normal text-white sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/45">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:items-end">
          {actions && <div className="flex flex-wrap gap-2 lg:justify-end">{actions}</div>}
          <HeroSignalPulse accent={accent} />
        </div>
      </div>

      {metrics.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-xl border border-white/[0.08] bg-black/20 p-3">
              <p className="text-xl font-black text-white">{metric.value}</p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-widest text-white/28">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}

export function PageGrid({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={`animate-fade-in space-y-6 ${wide ? 'max-w-7xl' : 'max-w-5xl'}`}>
      {children}
    </div>
  )
}

export function GlowPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`surface-panel rounded-2xl ${className}`}>
      {children}
    </div>
  )
}
