import { Link, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  FileText,
  MessageSquare,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { applicationsApi } from '../api/applications'
import { usersApi } from '../api/users'
import type { CareerRecommendation } from '../types'

const routeNames: Record<string, string> = {
  '/dashboard': 'Command center',
  '/documents': 'Document studio',
  '/analyse': 'AI tools',
  '/applications': 'Pipeline',
  '/cv-builder': 'CV builder',
  '/interview-sim': 'Interview room',
  '/interview-reports': 'Interview reports',
  '/skill-gaps': 'Skill gaps',
  '/ats-scanner': 'ATS scan',
  '/analytics': 'Analytics',
  '/offer-compare': 'Offer compare',
  '/linkedin': 'LinkedIn',
  '/cv-diff': 'CV diff',
  '/history': 'History',
  '/profile': 'Profile',
}

const categoryIcons: Record<string, LucideIcon> = {
  foundation: FileText,
  pipeline: Briefcase,
  interview: MessageSquare,
  signal: Zap,
  insight: TrendingUp,
}

function RecommendationRow({ recommendation }: { recommendation: CareerRecommendation }) {
  const Icon = categoryIcons[recommendation.category] ?? Target
  return (
    <Link
      to={recommendation.route}
      className="group block rounded-lg border border-white/[0.07] bg-white/[0.025] p-3 transition-all hover:border-white/[0.16] hover:bg-white/[0.05]"
    >
      <div className="flex gap-3">
        <span
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-white/[0.06]"
          style={{ background: `${recommendation.accent}16`, color: recommendation.accent }}
        >
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className="text-sm font-bold leading-snug text-white">{recommendation.title}</span>
            <ArrowRight className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-white/20 transition-transform group-hover:translate-x-0.5 group-hover:text-white/55" />
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-white/42">{recommendation.detail}</span>
        </span>
      </div>
    </Link>
  )
}

export function CareerCopilotPanel() {
  const { pathname } = useLocation()
  const current = routeNames[pathname] ?? 'Workspace'

  const { data: recommendations = [], isLoading } = useQuery({
    queryKey: ['careerRecommendations'],
    queryFn: usersApi.recommendations,
    staleTime: 45_000,
  })
  const { data: apps = [] } = useQuery({
    queryKey: ['applications'],
    queryFn: applicationsApi.list,
    staleTime: 30_000,
  })

  const active = apps.filter((app) => ['applied', 'phone_screen', 'interview', 'offer'].includes(app.status)).length
  const interviews = apps.filter((app) => app.status === 'phone_screen' || app.status === 'interview').length
  const offers = apps.filter((app) => app.status === 'offer').length

  return (
    <aside className="sticky top-6 hidden max-h-[calc(100vh-3rem)] min-h-[560px] overflow-hidden xl:block">
      <div className="command-panel flex h-full flex-col rounded-lg p-4">
        <div className="border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-200/20 bg-cyan-200/10 text-cyan-100">
              <BrainCircuit className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-black text-white">Career Copilot</p>
              <p className="mt-0.5 truncate text-xs text-white/38">{current}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 py-4">
          {[
            ['Active', active],
            ['Talks', interviews],
            ['Offers', offers],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-white/[0.07] bg-black/18 p-3">
              <p className="text-lg font-black leading-none text-white tabular-nums">{value}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/28">{label}</p>
            </div>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[11px] font-black uppercase tracking-widest text-white/32">Ranked moves</p>
            <span className="rounded-md border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-[10px] font-bold text-emerald-100">
              Ready
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-lg border border-white/[0.06] bg-white/[0.035]" />
              ))}
            </div>
          ) : recommendations.length > 0 ? (
            <div className="space-y-2">
              {recommendations.map((recommendation) => (
                <RecommendationRow key={recommendation.id} recommendation={recommendation} />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-emerald-300/18 bg-emerald-300/[0.055] p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-200" />
              <p className="mt-3 text-sm font-bold text-white">Clear for now</p>
              <p className="mt-1 text-xs leading-relaxed text-white/42">
                Your workspace has no urgent moves. Review analytics or build another tailored CV.
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
