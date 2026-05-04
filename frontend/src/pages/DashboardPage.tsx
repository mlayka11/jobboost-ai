import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, type Variants } from 'framer-motion'
import {
  ArrowRight, BarChart2, Briefcase, CalendarClock, CheckCircle2, FileText,
  GitCompare, Linkedin, Mail, MessageSquare, ScanText, Sparkles, Star,
  Target, TrendingUp, Upload, Zap,
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { usersApi } from '../api/users'
import { analysesApi } from '../api/analyses'
import { applicationsApi } from '../api/applications'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonCard, SkeletonRow } from '../components/ui/Skeleton'
import { CountUp } from '../components/ui/CountUp'
import { Card } from '../components/ui/Card'
import type { Analysis, ApplicationStatus } from '../types'
import { OpportunityRadar } from '../components/OpportunityRadar'

function useGreeting() {
  const { t } = useTranslation()
  const h = new Date().getHours()
  return h < 12 ? t('dashboard.goodMorning') : h < 18 ? t('dashboard.goodAfternoon') : t('dashboard.goodEvening')
}

const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } }
const fadeUp: Variants = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }

const STATUS_LABEL: Record<ApplicationStatus, string> = {
  saved: 'Saved',
  applied: 'Applied',
  phone_screen: 'Phone screen',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
}

const STATUS_DOT: Record<ApplicationStatus, string> = {
  saved: '#64748b',
  applied: '#38bdf8',
  phone_screen: '#a78bfa',
  interview: '#fbbf24',
  offer: '#34d399',
  rejected: '#f87171',
  withdrawn: '#94a3b8',
}

function getRecommendationIcon(category: string) {
  const icons = {
    foundation: FileText,
    pipeline: Briefcase,
    interview: MessageSquare,
    signal: Zap,
    insight: TrendingUp,
  }
  return icons[category as keyof typeof icons] ?? Target
}

function daysBetween(iso?: string) {
  if (!iso) return null
  const start = new Date(iso)
  const today = new Date()
  start.setHours(0, 0, 0, 0)
  today.setHours(0, 0, 0, 0)
  return Math.ceil((start.getTime() - today.getTime()) / 86_400_000)
}

function formatShortDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    day: '2-digit',
    month: 'short',
  })
}

function getAnalysisTitle(analysis: Analysis) {
  const titles: Record<string, string> = {
    cv_analysis: 'CV analysis',
    cover_letter: 'Cover letter',
    interview_prep: 'Interview prep',
    cv_job_match: 'Job match',
    ats_scan: 'ATS scan',
    followup_email: 'Follow-up email',
    offer_comparison: 'Offer comparison',
    linkedin_optimize: 'LinkedIn optimization',
  }
  return titles[analysis.analysis_type] ?? analysis.analysis_type.replace(/_/g, ' ')
}

export function DashboardPage() {
  const { user } = useAuthStore()
  const { t, i18n } = useTranslation()
  const greeting = useGreeting()
  const firstName = user?.full_name?.split(' ')[0] ?? 'there'

  const { data: stats, isLoading: statsLoading } = useQuery({ queryKey: ['userStats'], queryFn: usersApi.stats })
  const { data: recommendations = [], isLoading: recommendationsLoading } = useQuery({
    queryKey: ['careerRecommendations'],
    queryFn: usersApi.recommendations,
  })
  const { data: analyses, isLoading: analysesLoading } = useQuery({ queryKey: ['analyses'], queryFn: () => analysesApi.list(0, 6) })
  const { data: applications = [], isLoading: appsLoading } = useQuery({ queryKey: ['applications'], queryFn: applicationsApi.list })
  const { data: scoreHistory } = useQuery({ queryKey: ['cvScoreHistory'], queryFn: () => analysesApi.cvScoreHistory(20) })

  const recentAnalyses = analyses?.slice(0, 5) ?? []
  const activeApps = applications.filter((app) => ['applied', 'phone_screen', 'interview', 'offer'].includes(app.status))
  const interviews = applications.filter((app) => app.status === 'interview' || app.status === 'phone_screen')
  const offers = applications.filter((app) => app.status === 'offer')

  const followUps = useMemo(() => {
    return applications
      .filter((app) => app.follow_up_date && !['rejected', 'withdrawn'].includes(app.status))
      .map((app) => ({ app, days: daysBetween(app.follow_up_date) ?? 99 }))
      .filter((item) => item.days <= 3)
      .sort((a, b) => a.days - b.days)
      .slice(0, 4)
  }, [applications])

  const primaryAction = followUps[0]?.app
  const latestScore = scoreHistory?.history?.length
    ? scoreHistory.history[scoreHistory.history.length - 1].score
    : stats?.avg_cv_score ?? null
  const previousScore = scoreHistory?.history && scoreHistory.history.length > 1
    ? scoreHistory.history[scoreHistory.history.length - 2].score
    : null
  const scoreTrend = latestScore != null && previousScore != null ? latestScore - previousScore : null

  const responseRate = applications.length
    ? Math.round(((interviews.length + offers.length) / applications.length) * 100)
    : 0

  const statCards = [
    { icon: FileText, value: stats?.total_documents ?? 0, label: t('dashboard.documentsUploaded'), accent: '#60a5fa', to: '/documents' },
    { icon: Zap, value: stats?.total_analyses ?? 0, label: t('dashboard.analysesCompleted'), accent: '#a78bfa', to: '/history' },
    { icon: Briefcase, value: stats?.total_applications ?? 0, label: t('dashboard.totalApplications'), accent: '#fbbf24', to: '/applications' },
    { icon: Star, value: latestScore, label: t('dashboard.avgCvScore'), suffix: latestScore != null ? '/100' : undefined, accent: '#34d399', to: '/analyse' },
  ]

  const fallbackNextMoves = [
    primaryAction && {
      title: `Follow up with ${primaryAction.company_name}`,
      detail: `${primaryAction.job_title} needs attention ${followUps[0].days < 0 ? 'now' : followUps[0].days === 0 ? 'today' : `in ${followUps[0].days}d`}.`,
      to: '/applications',
      icon: Mail,
      accent: '#fbbf24',
    },
    !statsLoading && !stats?.total_documents && {
      title: 'Upload your first CV',
      detail: 'Everything gets smarter once the app has a source document.',
      to: '/documents',
      icon: Upload,
      accent: '#60a5fa',
    },
    latestScore != null && latestScore < 75 && {
      title: 'Improve CV match quality',
      detail: `Your current average score is ${latestScore}/100. Run a targeted analysis against a job post.`,
      to: '/analyse',
      icon: Target,
      accent: '#34d399',
    },
    interviews.length > 0 && {
      title: 'Prep for active interviews',
      detail: `${interviews.length} role${interviews.length === 1 ? '' : 's'} are in interview or phone screen.`,
      to: '/interview-sim',
      icon: MessageSquare,
      accent: '#a78bfa',
    },
    {
      title: 'Review the pipeline',
      detail: `${activeApps.length} active application${activeApps.length === 1 ? '' : 's'} are still moving.`,
      to: '/applications',
      icon: Briefcase,
      accent: '#38bdf8',
    },
  ].filter(Boolean).slice(0, 4) as Array<{ title: string; detail: string; to: string; icon: typeof Briefcase; accent: string }>
  const nextMoves = recommendations.length
    ? recommendations.slice(0, 4).map((recommendation) => ({
      title: recommendation.title,
      detail: recommendation.detail,
      to: recommendation.route,
      icon: getRecommendationIcon(recommendation.category),
      accent: recommendation.accent,
    }))
    : fallbackNextMoves

  const studioActions = [
    { to: '/documents', icon: FileText, label: t('dashboard.uploadDocument'), detail: 'Upload source CVs and cover letters.' },
    { to: '/cv-builder', icon: Sparkles, label: t('dashboard.cvBuilder'), detail: 'Build and version your core profile.' },
    { to: '/ats-scanner', icon: ScanText, label: 'ATS Scanner', detail: 'Check a CV against a job description.' },
    { to: '/cv-diff', icon: GitCompare, label: 'CV Diff', detail: 'Compare versions before sending.' },
    { to: '/linkedin', icon: Linkedin, label: 'LinkedIn Optimizer', detail: 'Tune the public profile layer.' },
    { to: '/offer-compare', icon: BarChart2, label: 'Offer Compare', detail: 'Rank compensation, growth, and fit.' },
  ]

  const timeline = [
    ...applications.map((app) => ({
      id: `app-${app.id}`,
      date: app.applied_at ?? app.created_at,
      title: `${app.company_name} - ${app.job_title}`,
      meta: STATUS_LABEL[app.status],
      color: STATUS_DOT[app.status],
    })),
    ...recentAnalyses.map((analysis) => ({
      id: `analysis-${analysis.id}`,
      date: analysis.created_at,
      title: getAnalysisTitle(analysis),
      meta: 'AI analysis',
      color: '#a78bfa',
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 7)

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-lg border border-edge bg-surface-1 p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-white/45">{greeting}</p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-normal text-white">{firstName}</h1>
            <p className="mt-2 max-w-2xl text-sm text-white/45">
              Today is your job-search command center: next actions, pipeline risk, CV signal, and the tools that matter in context.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/applications">
              <Button size="sm" variant="primary"><Briefcase className="h-3.5 w-3.5" /> Open pipeline</Button>
            </Link>
            <Link to="/analyse">
              <Button size="sm" variant="secondary"><Zap className="h-3.5 w-3.5" /> {t('dashboard.analyze')}</Button>
            </Link>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)] gap-4">
        <Card className="p-0 overflow-hidden">
          <div className="border-b border-edge px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-cyan-300/70">Today</p>
                <h2 className="mt-1 text-lg font-bold text-white">Next best moves</h2>
              </div>
              <Badge variant={followUps.length ? 'yellow' : 'green'}>
                {followUps.length ? `${followUps.length} due` : 'Clear'}
              </Badge>
            </div>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {appsLoading || statsLoading || recommendationsLoading ? (
              Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            ) : (
              nextMoves.map(({ title, detail, to, icon: Icon, accent }) => (
                <Link
                  key={title}
                  to={to}
                  className="group rounded-lg border border-edge bg-surface-0 p-4 transition-all hover:border-white/20 hover:bg-surface-2"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg" style={{ background: `${accent}18`, color: accent }}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-white">{title}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-white/40">{detail}</span>
                    </span>
                    <ArrowRight className="ml-auto h-4 w-4 flex-shrink-0 text-white/20 transition-transform group-hover:translate-x-0.5 group-hover:text-white/60" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Career signal</h2>
            <TrendingUp className="h-4 w-4 text-emerald-300" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-edge bg-surface-0 p-3">
              <p className="text-xs text-white/35">Response rate</p>
              <p className="mt-1 text-2xl font-black text-white">{responseRate}%</p>
            </div>
            <div className="rounded-lg border border-edge bg-surface-0 p-3">
              <p className="text-xs text-white/35">CV score</p>
              <p className="mt-1 text-2xl font-black text-white">
                {latestScore ?? '-'}{latestScore != null && <span className="text-sm font-medium text-white/25">/100</span>}
              </p>
            </div>
          </div>
          <p className="rounded-lg border border-edge bg-surface-0 p-3 text-xs leading-relaxed text-white/45">
            {scoreTrend == null
              ? 'Run a few CV analyses to unlock trend-based recommendations.'
              : scoreTrend >= 0
                ? `Your CV trend is up ${scoreTrend} points from the previous scan. Keep using targeted job descriptions.`
                : `Your CV trend is down ${Math.abs(scoreTrend)} points. Review missing keywords before the next application.`}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsLoading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          : (
            <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'contents' }}>
              {statCards.map(({ icon: Icon, accent, value, label, suffix, to }) => (
                <motion.div key={label} variants={fadeUp}>
                  <Link
                    to={to}
                    className="group flex min-h-[108px] items-center gap-4 rounded-lg border border-edge bg-surface-1 p-5 transition-all hover:border-white/20 hover:bg-surface-2"
                  >
                    <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg" style={{ background: `${accent}18`, color: accent }}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-2xl font-black leading-none tracking-normal text-white">
                        {value != null ? <CountUp to={value as number} duration={900} /> : '-'}
                        {suffix && <span className="ml-0.5 text-sm font-normal text-white/25">{suffix}</span>}
                      </span>
                      <span className="mt-1 block text-xs font-medium text-white/35">{label}</span>
                    </span>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
      </div>

      <OpportunityRadar applications={applications} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-xs font-bold text-white/35 uppercase tracking-widest">{t('dashboard.applicationPipeline')}</h2>
            <Link to="/applications" className="text-xs font-semibold text-brand-300 hover:text-brand-200">View pipeline</Link>
          </div>
          {appsLoading ? (
            <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}</div>
          ) : applications.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No applications yet"
              description="Add the first role and the dashboard will start surfacing next actions."
              action={{ label: 'Add application', onClick: () => undefined }}
            />
          ) : (
            <div className="space-y-3">
              {(['saved', 'applied', 'phone_screen', 'interview', 'offer'] as ApplicationStatus[]).map((status) => {
                const count = applications.filter((app) => app.status === status).length
                const pct = Math.max(6, Math.round((count / Math.max(1, applications.length)) * 100))
                return (
                  <div key={status}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-white/55">{STATUS_LABEL[status]}</span>
                      <span className="font-bold tabular-nums text-white/35">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/[0.05]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.7, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ background: STATUS_DOT[status] }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-xs font-bold text-white/35 uppercase tracking-widest">{t('dashboard.analysisBreakdown')}</h2>
            <Link to="/history" className="text-xs font-semibold text-brand-300 hover:text-brand-200">View history</Link>
          </div>
          {statsLoading ? (
            <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}</div>
          ) : (
            <div className="space-y-4">
              {[
                ['cv_analysis', t('dashboard.cvAnalysis'), '#60a5fa'],
                ['cover_letter', t('dashboard.coverLetter'), '#f472b6'],
                ['interview_prep', t('dashboard.interviewPrep'), '#fbbf24'],
                ['cv_job_match', t('dashboard.jobMatch'), '#34d399'],
              ].map(([type, label, color]) => {
                const count = stats?.analyses_by_type?.[type] ?? 0
                const max = Math.max(1, ...Object.values(stats?.analyses_by_type ?? { empty: 1 }))
                return (
                  <div key={type}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-white/55">{label}</span>
                      <span className="font-bold tabular-nums text-white/35">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/[0.05]">
                      <div className="h-full rounded-full" style={{ width: `${Math.round((count / max) * 100)}%`, background: color }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-4">
        <Card>
          <h2 className="mb-5 text-xs font-bold uppercase tracking-widest text-white/35">Career timeline</h2>
          {timeline.length === 0 ? (
            <EmptyState icon={CalendarClock} title="No timeline yet" description="Applications and AI analyses will appear here as your search evolves." />
          ) : (
            <div className="space-y-4">
              {timeline.map((item) => (
                <div key={item.id} className="grid grid-cols-[74px_12px_1fr] gap-3">
                  <span className="pt-0.5 text-xs text-white/30">{formatShortDate(item.date, i18n.language)}</span>
                  <span className="mt-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white/[0.04]" style={{ background: item.color }} />
                  <span>
                    <span className="block text-sm font-semibold text-white">{item.title}</span>
                    <span className="mt-0.5 block text-xs text-white/35">{item.meta}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-white/35">{t('dashboard.quickActions')}</h2>
            <span className="text-xs text-white/25">Contextual tools</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {studioActions.map(({ to, icon: Icon, label, detail }) => (
              <Link key={to} to={to} className="group rounded-lg border border-edge bg-surface-0 p-4 transition-all hover:border-white/20 hover:bg-surface-2">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-white/60">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-white">{label}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-white/38">{detail}</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-white/35">{t('dashboard.recentAnalyses')}</h2>
          <Link to="/history" className="text-xs font-semibold text-brand-300 hover:text-brand-200">View all</Link>
        </div>
        {analysesLoading ? (
          <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}</div>
        ) : recentAnalyses.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="No analyses yet" description="Run your first analysis to start building a useful history." />
        ) : (
          <div className="divide-y divide-edge overflow-hidden rounded-lg border border-edge">
            {recentAnalyses.map((analysis) => (
              <Link key={analysis.id} to="/history" className="flex items-center justify-between gap-4 bg-surface-0 px-4 py-3 transition-colors hover:bg-surface-2">
                <span>
                  <span className="block text-sm font-semibold text-white">{getAnalysisTitle(analysis)}</span>
                  <span className="mt-0.5 block text-xs text-white/30">{formatShortDate(analysis.created_at, i18n.language)}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-white/20" />
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
