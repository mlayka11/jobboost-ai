import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  BarChart3,
  Briefcase,
  FileText,
  MessageSquare,
  Scale,
  Target,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface Stage {
  id: string
  label: string
  paths: string[]
  icon: LucideIcon
  color: string
}

const stages: Stage[] = [
  {
    id: 'source',
    label: 'Source',
    paths: ['/documents', '/cv-builder', '/profile'],
    icon: FileText,
    color: '#60a5fa',
  },
  {
    id: 'match',
    label: 'Match',
    paths: ['/analyse', '/ats-scanner', '/cv-diff', '/linkedin', '/skill-gaps'],
    icon: Target,
    color: '#a78bfa',
  },
  {
    id: 'track',
    label: 'Track',
    paths: ['/dashboard', '/applications', '/analytics', '/history'],
    icon: Briefcase,
    color: '#fbbf24',
  },
  {
    id: 'prepare',
    label: 'Prepare',
    paths: ['/interview-sim', '/interview-reports'],
    icon: MessageSquare,
    color: '#34d399',
  },
  {
    id: 'decide',
    label: 'Decide',
    paths: ['/offer-compare'],
    icon: Scale,
    color: '#22d3ee',
  },
]

function getActiveIndex(pathname: string) {
  const index = stages.findIndex((stage) => stage.paths.some((path) => pathname.startsWith(path)))
  return index >= 0 ? index : 0
}

export function CareerSequence() {
  const { pathname } = useLocation()
  const activeIndex = useMemo(() => getActiveIndex(pathname), [pathname])
  const active = stages[activeIndex]
  const progress = stages.length === 1 ? 0 : (activeIndex / (stages.length - 1)) * 100

  return (
    <div className="command-panel rounded-lg px-3 py-3 sm:px-4">
      <div className="mb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08]" style={{ background: `${active.color}16` }}>
            <BarChart3 className="h-4 w-4" style={{ color: active.color }} />
          </span>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-white/35">Career sequence</p>
            <p className="text-sm font-bold text-white">{active.label}</p>
          </div>
        </div>
        <span className="rounded-md border border-white/[0.08] bg-black/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-white/35">
          {activeIndex + 1}/{stages.length}
        </span>
      </div>

      <div className="relative">
        <div className="absolute left-5 right-5 top-4 h-px bg-white/[0.08]" />
        <motion.div
          className="absolute left-5 top-4 h-px"
          style={{ background: `linear-gradient(90deg, #60a5fa, ${active.color})` }}
          animate={{ width: `calc(${progress}% - ${progress === 0 ? 0 : 20}px)` }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        />

        <div className="relative grid grid-cols-5 gap-2">
          {stages.map((stage, index) => {
            const Icon = stage.icon
            const activeStage = index === activeIndex
            const complete = index < activeIndex
            return (
              <div key={stage.id} className="flex flex-col items-center gap-2">
                <motion.div
                  animate={{
                    scale: activeStage ? 1.08 : 1,
                    backgroundColor: activeStage || complete ? `${stage.color}22` : 'rgba(255,255,255,0.035)',
                    borderColor: activeStage || complete ? `${stage.color}66` : 'rgba(255,255,255,0.08)',
                  }}
                  transition={{ duration: 0.3 }}
                  className="relative flex h-8 w-8 items-center justify-center rounded-lg border"
                >
                  {activeStage && (
                    <motion.div
                      layoutId="career-sequence-pulse"
                      className="absolute inset-0 rounded-lg"
                      style={{ boxShadow: `0 0 22px ${stage.color}44` }}
                    />
                  )}
                  <Icon className="relative h-4 w-4" style={{ color: activeStage || complete ? stage.color : 'rgba(255,255,255,0.32)' }} />
                </motion.div>
                <span className={`text-[10px] font-bold uppercase tracking-widest ${activeStage ? 'text-white/80' : 'text-white/28'}`}>
                  {stage.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
