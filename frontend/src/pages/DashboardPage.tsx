import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, type Variants } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import { usersApi } from '../api/users'
import { analysesApi } from '../api/analyses'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonCard, SkeletonRow } from '../components/ui/Skeleton'
import { CountUp } from '../components/ui/CountUp'
import {
  Briefcase, FileText, History, MessageSquare,
  Upload, Zap, ArrowRight, Star, TrendingUp, Sparkles, Users, BarChart2,
  ScanText, Scale, Linkedin,
} from 'lucide-react'
import { SpotlightCard } from '../components/ui/SpotlightCard'

function useGreeting() {
  const { t } = useTranslation()
  const h = new Date().getHours()
  return h < 12 ? t('dashboard.goodMorning') : h < 18 ? t('dashboard.goodAfternoon') : t('dashboard.goodEvening')
}

const ANALYSIS_BADGE: Record<string, 'purple'|'blue'|'yellow'|'green'> = {
  cv_analysis: 'purple', cover_letter: 'blue', interview_prep: 'yellow', cv_job_match: 'green',
}
const STATUS_DOT: Record<string, string> = {
  saved: '#ffffff40', applied: '#38bdf8', phone_screen: '#a78bfa',
  interview: '#fbbf24', offer: '#34d399', rejected: '#f87171', withdrawn: '#ffffff20',
}

const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }
const fadeUp: Variants  = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }

// ── Card shell ─────────────────────────────────────────────────────────────────
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <SpotlightCard className={`rounded-lg border border-edge ${className}`} style={{ background: '#0d1117' }}>
      {children}
    </SpotlightCard>
  )
}

// Spotlight event delegation — shared across grid containers
function spotMove(e: React.MouseEvent) {
  const card = (e.target as Element).closest('[data-sc]') as HTMLElement | null
  if (!card) return
  const ov = card.querySelector<HTMLElement>('[data-sc-ov]')
  if (!ov) return
  const r = card.getBoundingClientRect()
  ov.style.opacity = '1'
  ov.style.backgroundImage = `radial-gradient(280px circle at ${e.clientX - r.left}px ${e.clientY - r.top}px, rgba(139,92,246,0.09), transparent 70%)`
}
function spotLeave(e: React.MouseEvent) {
  ;(e.currentTarget as HTMLElement)
    .querySelectorAll<HTMLElement>('[data-sc-ov]')
    .forEach((o) => { o.style.opacity = '0' })
}

export function DashboardPage() {
  const { user } = useAuthStore()
  const { t, i18n } = useTranslation()
  const greeting = useGreeting()
  const firstName = user?.full_name?.split(' ')[0] ?? 'there'

  const ANALYSIS_LABEL: Record<string, string> = {
    cv_analysis: t('dashboard.cvAnalysis'), cover_letter: t('dashboard.coverLetter'),
    interview_prep: t('dashboard.interviewPrep'), cv_job_match: t('dashboard.jobMatch'),
  }
  const STATUS_LABEL: Record<string, string> = {
    saved: t('applications.saved'), applied: t('applications.applied'),
    phone_screen: t('applications.phoneScreen'), interview: t('applications.interview'),
    offer: t('applications.offer'), rejected: t('applications.rejected'),
    withdrawn: t('applications.withdrawn'),
  }

  const { data: stats, isLoading: statsLoading } = useQuery({ queryKey: ['userStats'], queryFn: usersApi.stats })
  const { data: analyses, isLoading: analysesLoading } = useQuery({ queryKey: ['analyses'], queryFn: () => analysesApi.list(0, 5) })
  const { data: scoreHistory } = useQuery({ queryKey: ['cvScoreHistory'], queryFn: () => analysesApi.cvScoreHistory(20) })

  const recentAnalyses = analyses?.slice(0, 5) ?? []
  const dateFmt = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

  const TYPES = ['cv_analysis','cover_letter','interview_prep','cv_job_match']
  const maxCount = stats ? Math.max(1, ...TYPES.map(t => stats.analyses_by_type[t] ?? 0)) : 1
  const totalActive = stats
    ? ['applied','phone_screen','interview','offer'].reduce((s,k) => s + (stats.applications_by_status[k] ?? 0), 0)
    : 0

  const statCards = [
    { icon: FileText,  accent: '#8b5cf6', value: stats?.total_documents    ?? 0, label: t('dashboard.documentsUploaded') },
    { icon: Zap,       accent: '#38bdf8', value: stats?.total_analyses     ?? 0, label: t('dashboard.analysesCompleted') },
    { icon: Briefcase, accent: '#fbbf24', value: stats?.total_applications ?? 0, label: t('dashboard.totalApplications') },
    { icon: Star,      accent: '#34d399', value: stats?.avg_cv_score       ?? null, label: t('dashboard.avgCvScore'), suffix: stats?.avg_cv_score != null ? '/100' : undefined },
  ]

  const actions = [
    { to: '/documents',     icon: Upload,        accent: '#8b5cf6', title: t('dashboard.uploadDocument'), desc: t('dashboard.uploadDesc'),         btn: t('dashboard.upload'),       variant: 'primary'  as const },
    { to: '/cv-builder',    icon: Sparkles,      accent: '#f472b6', title: t('dashboard.cvBuilder'),      desc: t('dashboard.cvBuilderDesc'),      btn: t('dashboard.build'),        variant: 'outline'  as const },
    { to: '/analyse',       icon: Zap,           accent: '#38bdf8', title: t('dashboard.aiAnalysis'),     desc: t('dashboard.aiAnalysisDesc'),     btn: t('dashboard.analyze'),      variant: 'outline'  as const },
    { to: '/interview-sim', icon: MessageSquare, accent: '#34d399', title: t('dashboard.mockInterview'),  desc: t('dashboard.mockInterviewDesc'),  btn: t('dashboard.practice'),     variant: 'outline'  as const },
    { to: '/applications',       icon: Briefcase, accent: '#fbbf24', title: t('dashboard.applications'),        desc: t('dashboard.applicationsDesc'),          btn: t('common.viewAll'),          variant: 'outline' as const },
    { to: '/interview-reports',  icon: Users,     accent: '#60a5fa', title: t('nav.interviewReports'),          desc: t('nav.interviewReportsDesc'),            btn: t('nav.viewReports'),         variant: 'outline' as const },
    { to: '/skill-gaps',         icon: TrendingUp, accent: '#34d399', title: t('nav.skillGaps', 'Skill Gaps'),  desc: 'See which skills are most missing',      btn: 'Analyse',                    variant: 'outline' as const },
    { to: '/ats-scanner',        icon: ScanText,   accent: '#fb923c', title: 'ATS Scanner',                     desc: 'Check if your CV passes ATS filters',    btn: 'Scan',                       variant: 'outline' as const },
    { to: '/analytics',          icon: BarChart2,  accent: '#22d3ee', title: 'Job Analytics',                   desc: 'Visualize your application pipeline',    btn: 'View',                       variant: 'outline' as const },
    { to: '/offer-compare',      icon: Scale,      accent: '#a3e635', title: 'Offer Compare',                   desc: 'AI-rank competing job offers',           btn: 'Compare',                    variant: 'outline' as const },
    { to: '/linkedin',           icon: Linkedin,   accent: '#0a66c2', title: 'LinkedIn Optimizer',              desc: 'Rewrite your profile for more views',    btn: 'Optimize',                   variant: 'outline' as const },
  ]

  const barColors: Record<string, string> = {
    purple: '#8b5cf6', blue: '#38bdf8', yellow: '#fbbf24', green: '#34d399',
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="rounded-lg border border-edge bg-surface-1 p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-white/45 text-sm mb-1 font-medium">{greeting}</p>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-normal">{firstName}</h1>
            <p className="text-white/45 mt-1 text-sm max-w-2xl">{t('dashboard.subtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/documents">
              <Button size="sm" variant="primary">
                <Upload className="h-3.5 w-3.5" /> {t('dashboard.upload')}
              </Button>
            </Link>
            <Link to="/analyse">
              <Button size="sm" variant="secondary">
                <Zap className="h-3.5 w-3.5" /> {t('dashboard.analyze')}
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" onMouseMove={spotMove} onMouseLeave={spotLeave}>
        {statsLoading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          : (
            <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'contents' }}>
              {statCards.map(({ icon: Icon, accent, value, label, suffix }) => (
                <motion.div key={label} variants={fadeUp} whileHover={{ y: -2 }} data-sc
                  className="relative group flex items-center gap-4 p-5 rounded-lg border border-edge hover:border-white/20 transition-colors duration-150 overflow-hidden cursor-default"
                  style={{ background: '#0d1117' }}>
                  {/* Spotlight overlay */}
                  <div data-sc-ov aria-hidden className="absolute inset-0 rounded-[inherit] pointer-events-none transition-opacity duration-500" style={{ opacity: 0 }} />
                  {/* Hover glow strip */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none"
                    style={{ background: `linear-gradient(135deg, ${accent}10 0%, transparent 60%)` }} />
                  {/* Left accent bar */}
                  <div className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full transition-all duration-300 opacity-0 group-hover:opacity-100"
                    style={{ background: accent }} />

                  <div className="relative w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-105"
                    style={{ background: `${accent}18` }}>
                    <Icon className="h-5 w-5" style={{ color: accent }} />
                  </div>
                  <div>
                    <p className="text-2xl font-black text-white leading-none tracking-normal">
                      {value != null ? <CountUp to={value as number} duration={900} /> : '—'}
                      {suffix && <span className="text-sm font-normal text-white/25 ml-0.5">{suffix}</span>}
                    </p>
                    <p className="text-xs text-white/35 mt-1 font-medium">{label}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )
        }
      </div>

      {/* Onboarding banner — only for brand-new users */}
      {!statsLoading && !stats?.total_documents && (
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }}
          className="rounded-lg border border-brand-500/25 p-6"
          style={{ background: 'linear-gradient(135deg, #0d1117 0%, #101821 100%)' }}
        >
          <div className="flex items-start gap-4 mb-5">
            <div className="w-10 h-10 rounded-lg bg-brand-500/15 flex items-center justify-center flex-shrink-0">
              <Sparkles className="h-5 w-5 text-brand-400" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">{t('dashboard.onboardingTitle')}</p>
              <p className="text-xs text-white/40 mt-0.5">{t('dashboard.onboardingSteps')}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {([
              { step: '1', title: t('dashboard.uploadDocument'), desc: t('dashboard.uploadDesc'), to: '/documents', accent: '#8b5cf6' },
              { step: '2', title: t('dashboard.aiAnalysis'),     desc: t('dashboard.aiAnalysisDesc'), to: '/analyse', accent: '#38bdf8' },
              { step: '3', title: t('dashboard.mockInterview'),  desc: t('dashboard.mockInterviewDesc'), to: '/interview-sim', accent: '#34d399' },
            ] as const).map(({ step, title, desc, to, accent }) => (
              <Link key={step} to={to}
                className="group flex items-start gap-3 p-4 rounded-lg border border-edge hover:border-white/20 transition-all"
                style={{ background: '#0d1117' }}>
                <span className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-black text-white"
                  style={{ background: `${accent}28`, border: `1px solid ${accent}40`, color: accent }}>
                  {step}
                </span>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-white transition-colors">{title}</p>
                  <p className="text-xs text-white/30 mt-0.5 leading-snug">{desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      )}

      {/* Breakdown + Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h2 className="text-xs font-bold text-white/35 uppercase tracking-widest mb-5">{t('dashboard.analysisBreakdown')}</h2>
          {statsLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 w-24 rounded-lg bg-white/[0.05] animate-pulse" />
                  <div className="h-2 w-full rounded-full bg-white/[0.05] animate-pulse" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {TYPES.map(type => {
                const count = stats?.analyses_by_type[type] ?? 0
                const pct = Math.round((count / maxCount) * 100)
                const badge = ANALYSIS_BADGE[type] ?? 'purple'
                const bar = barColors[badge]
                return (
                  <div key={type}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-medium text-white/50">{ANALYSIS_LABEL[type]}</span>
                      <span className="text-xs font-bold text-white/40 tabular-nums">{count}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ background: bar }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xs font-bold text-white/35 uppercase tracking-widest">{t('dashboard.applicationPipeline')}</h2>
            <Link to="/applications" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors font-medium">
              {t('common.viewAll')} <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {statsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-white/[0.05] animate-pulse flex-shrink-0" />
                  <div className="h-3 flex-1 rounded-lg bg-white/[0.05] animate-pulse" />
                  <div className="h-5 w-6 rounded-md bg-white/[0.05] animate-pulse" />
                </div>
              ))}
            </div>
          ) : stats?.total_applications === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={t('dashboard.noApplicationsYet')}
              description="Track every job you apply to — see your pipeline at a glance."
              action={{ label: t('dashboard.addFirst'), to: '/applications' }}
            />
          ) : (
            <>
              <div className="space-y-3">
                {['applied','phone_screen','interview','offer','saved','rejected'].map(s => {
                  const count = stats?.applications_by_status[s] ?? 0
                  if (!count) return null
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: STATUS_DOT[s] }} />
                      <span className="text-sm text-white/50 flex-1">{STATUS_LABEL[s]}</span>
                      <span className="text-sm font-bold text-white tabular-nums">{count}</span>
                    </div>
                  )
                })}
              </div>
              {totalActive > 0 && (
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/[0.06]">
                  <TrendingUp className="h-3.5 w-3.5 text-brand-400" />
                  <p className="text-xs text-white/30">{t('dashboard.activeApplications', { count: totalActive })}</p>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* CV Score History */}
      {(scoreHistory?.history?.length ?? 0) > 1 && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-4 w-4 text-brand-400" />
              <h2 className="text-xs font-bold text-white/35 uppercase tracking-widest">CV Score History</h2>
            </div>
            <Link to="/history" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors font-medium">
              {t('common.viewAll')} <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="flex items-end gap-1.5 h-20">
            {scoreHistory!.history.map((point, i) => {
              const color = point.score >= 75 ? '#34d399' : point.score >= 50 ? '#fbbf24' : '#f87171'
              const heightPct = Math.max(8, point.score)
              const isLast = i === scoreHistory!.history.length - 1
              return (
                <div key={point.analysis_id} className="flex-1 flex flex-col items-center gap-1 group relative" title={`Score: ${point.score}/100\n${new Date(point.date).toLocaleDateString()}`}>
                  {isLast && (
                    <span className="absolute -top-5 text-[10px] font-bold tabular-nums" style={{ color }}>{point.score}</span>
                  )}
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${heightPct}%` }}
                    transition={{ duration: 0.6, delay: i * 0.04, ease: 'easeOut' }}
                    className="w-full rounded-t-sm min-h-[3px]"
                    style={{ background: color, opacity: isLast ? 1 : 0.5 }}
                  />
                </div>
              )
            })}
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px] text-white/20">
              {new Date(scoreHistory!.history[0].date).toLocaleDateString()}
            </span>
            <span className="text-[10px] text-white/20">
              {new Date(scoreHistory!.history[scoreHistory!.history.length - 1].date).toLocaleDateString()}
            </span>
          </div>
        </Card>
      )}

      {/* Quick actions */}
      <div>
        <h2 className="text-xs font-bold text-white/35 uppercase tracking-widest mb-4">{t('dashboard.quickActions')}</h2>
        <motion.div variants={stagger} initial="hidden" animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
          onMouseMove={spotMove} onMouseLeave={spotLeave}>
          {actions.map(({ to, icon: Icon, accent, title, desc, btn, variant }) => (
            <motion.div key={to} variants={fadeUp} whileHover={{ y: -2 }} data-sc
              className="group relative flex flex-col gap-4 p-5 rounded-lg border border-edge hover:border-white/20 transition-colors duration-150 overflow-hidden"
              style={{ background: '#0d1117' }}>
              {/* Spotlight overlay */}
              <div data-sc-ov aria-hidden className="absolute inset-0 rounded-[inherit] pointer-events-none transition-opacity duration-500" style={{ opacity: 0 }} />
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none"
                style={{ background: `linear-gradient(135deg, ${accent}0c 0%, transparent 60%)` }} />

              <div className="relative w-11 h-11 rounded-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
                style={{ background: `${accent}18` }}>
                <Icon className="h-5 w-5" style={{ color: accent }} />
              </div>
              <div className="relative">
                <p className="text-sm font-bold text-white">{title}</p>
                <p className="text-xs text-white/35 mt-0.5">{desc}</p>
              </div>
              <div className="mt-auto">
                <Link to={to}>
                  <Button variant={variant} size="sm" className="w-full">
                    {btn} <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Recent analyses */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold text-white/35 uppercase tracking-widest">{t('dashboard.recentAnalyses')}</h2>
          {(analyses?.length ?? 0) > 5 && (
            <Link to="/history" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors font-medium">
              {t('common.viewAll')} <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
        <Card className="overflow-hidden">
          {analysesLoading ? (
            <div className="divide-y divide-white/[0.05]">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}
            </div>
          ) : recentAnalyses.length === 0 ? (
            <EmptyState
              icon={History}
              title={t('dashboard.noAnalysesYet')}
              description={t('dashboard.noAnalysesSub')}
              action={{ label: t('dashboard.runFirst'), to: '/analyse' }}
            />
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {recentAnalyses.map(a => {
                const score =
                  typeof (a.result as Record<string,unknown>).overall_score === 'number'
                    ? (a.result as Record<string,unknown>).overall_score as number
                    : typeof (a.result as Record<string,unknown>).match_score === 'number'
                    ? (a.result as Record<string,unknown>).match_score as number
                    : null
                const scoreColor = score == null ? '' : score >= 75 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-red-400'
                return (
                  <Link key={a.id} to="/history" className="flex items-center gap-3 px-5 py-4 hover:bg-white/[0.025] transition-colors">
                    <Badge variant={ANALYSIS_BADGE[a.analysis_type] ?? 'purple'}>
                      {ANALYSIS_LABEL[a.analysis_type] ?? a.analysis_type}
                    </Badge>
                    <span className="flex-1" />
                    {score !== null && (
                      <span className={`text-sm font-bold tabular-nums ${scoreColor}`}>
                        {score}<span className="text-xs font-normal text-white/25">/100</span>
                      </span>
                    )}
                    <span className="text-xs text-white/25 hidden sm:block font-medium">{dateFmt(a.created_at)}</span>
                  </Link>
                )
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
