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
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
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

        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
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
