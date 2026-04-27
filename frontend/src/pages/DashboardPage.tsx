import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/authStore'
import { usersApi } from '../api/users'
import { analysesApi } from '../api/analyses'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Skeleton, SkeletonCard, SkeletonRow } from '../components/ui/Skeleton'
import {
  Briefcase, FileText, History, MessageSquare,
  Upload, Zap, ArrowRight, Star,
} from 'lucide-react'

function useGreeting(): string {
  const { t } = useTranslation()
  const h = new Date().getHours()
  if (h < 12) return t('dashboard.goodMorning')
  if (h < 18) return t('dashboard.goodAfternoon')
  return t('dashboard.goodEvening')
}

const ANALYSIS_BADGE: Record<string, 'purple' | 'blue' | 'yellow' | 'green'> = {
  cv_analysis: 'purple',
  cover_letter: 'blue',
  interview_prep: 'yellow',
  cv_job_match: 'green',
}

const STATUS_COLOR: Record<string, string> = {
  saved: 'bg-white/10',
  applied: 'bg-blue-500',
  phone_screen: 'bg-violet-500',
  interview: 'bg-amber-500',
  offer: 'bg-emerald-500',
  rejected: 'bg-red-500',
  withdrawn: 'bg-white/20',
}

export function DashboardPage() {
  const { user } = useAuthStore()
  const { t, i18n } = useTranslation()
  const greetingText = useGreeting()

  const ANALYSIS_LABEL: Record<string, string> = {
    cv_analysis: t('dashboard.cvAnalysis'),
    cover_letter: t('dashboard.coverLetter'),
    interview_prep: t('dashboard.interviewPrep'),
    cv_job_match: t('dashboard.jobMatch'),
  }

  const STATUS_LABEL: Record<string, string> = {
    saved: t('applications.saved'),
    applied: t('applications.applied'),
    phone_screen: t('applications.phoneScreen'),
    interview: t('applications.interview'),
    offer: t('applications.offer'),
    rejected: t('applications.rejected'),
    withdrawn: t('applications.withdrawn'),
  }

  const actions = [
    {
      to: '/documents',
      icon: Upload,
      iconColor: 'text-brand-400',
      iconBg: 'bg-brand-500/10',
      title: t('dashboard.uploadDocument'),
      desc: t('dashboard.uploadDesc'),
      buttonLabel: t('dashboard.upload'),
      buttonVariant: 'primary' as const,
    },
    {
      to: '/analyse',
      icon: Zap,
      iconColor: 'text-sky-400',
      iconBg: 'bg-sky-500/10',
      title: t('dashboard.aiAnalysis'),
      desc: t('dashboard.aiAnalysisDesc'),
      buttonLabel: t('dashboard.analyze'),
      buttonVariant: 'outline' as const,
    },
    {
      to: '/interview-sim',
      icon: MessageSquare,
      iconColor: 'text-emerald-400',
      iconBg: 'bg-emerald-500/10',
      title: t('dashboard.mockInterview'),
      desc: t('dashboard.mockInterviewDesc'),
      buttonLabel: t('dashboard.practice'),
      buttonVariant: 'outline' as const,
    },
    {
      to: '/applications',
      icon: Briefcase,
      iconColor: 'text-amber-400',
      iconBg: 'bg-amber-500/10',
      title: t('dashboard.applications'),
      desc: t('dashboard.applicationsDesc'),
      buttonLabel: t('common.viewAll'),
      buttonVariant: 'outline' as const,
    },
  ]

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['userStats'],
    queryFn: usersApi.stats,
  })

  const { data: analyses, isLoading: analysesLoading } = useQuery({
    queryKey: ['analyses'],
    queryFn: analysesApi.list,
  })

  const recentAnalyses = analyses?.slice(0, 5) ?? []
  const firstName = user?.full_name?.split(' ')[0] ?? 'there'

  const dateFmt = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    })

  const ANALYSIS_TYPES = ['cv_analysis', 'cover_letter', 'interview_prep', 'cv_job_match']
  const maxAnalysisCount = stats
    ? Math.max(1, ...ANALYSIS_TYPES.map((t) => stats.analyses_by_type[t] ?? 0))
    : 1

  const activeStatuses = ['applied', 'phone_screen', 'interview', 'offer']
  const totalActive = stats
    ? activeStatuses.reduce((s, k) => s + (stats.applications_by_status[k] ?? 0), 0)
    : 0

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header */}
      <div>
        <p className="text-white/40 text-sm mb-1">{greetingText}</p>
        <h1 className="text-3xl font-bold text-white">{firstName} 👋</h1>
        <p className="text-white/40 mt-1 text-sm">{t('dashboard.subtitle')}</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsLoading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            {[
              {
                icon: FileText,
                iconColor: 'text-brand-400',
                iconBg: 'bg-brand-500/10',
                value: stats?.total_documents ?? 0,
                label: t('dashboard.documentsUploaded'),
              },
              {
                icon: Zap,
                iconColor: 'text-sky-400',
                iconBg: 'bg-sky-500/10',
                value: stats?.total_analyses ?? 0,
                label: t('dashboard.analysesCompleted'),
              },
              {
                icon: Briefcase,
                iconColor: 'text-amber-400',
                iconBg: 'bg-amber-500/10',
                value: stats?.total_applications ?? 0,
                label: t('dashboard.totalApplications'),
              },
              {
                icon: Star,
                iconColor: 'text-emerald-400',
                iconBg: 'bg-emerald-500/10',
                value: stats?.avg_cv_score != null ? `${stats.avg_cv_score}` : '—',
                label: t('dashboard.avgCvScore'),
                suffix: stats?.avg_cv_score != null ? '/100' : undefined,
              },
            ].map(({ icon: Icon, iconColor, iconBg, value, label, suffix }) => (
              <div
                key={label}
                className="flex items-center gap-4 p-5 rounded-2xl bg-surface-1 border border-edge"
              >
                <div className={`flex-shrink-0 w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center`}>
                  <Icon className={`h-5 w-5 ${iconColor}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white leading-none">
                    {value}
                    {suffix && <span className="text-sm font-normal text-white/30 ml-0.5">{suffix}</span>}
                  </p>
                  <p className="text-xs text-white/40 mt-1">{label}</p>
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Analysis breakdown + Application pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Analysis breakdown */}
        <div className="rounded-2xl bg-surface-1 border border-edge p-5">
          <h2 className="text-xs font-semibold text-white/50 uppercase tracking-widest mb-4">{t('dashboard.analysisBreakdown')}</h2>
          {statsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-2 w-full rounded-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3.5">
              {ANALYSIS_TYPES.map((type) => {
                const count = stats?.analyses_by_type[type] ?? 0
                const pct = Math.round((count / maxAnalysisCount) * 100)
                const badge = ANALYSIS_BADGE[type] ?? 'purple'
                const barColor = {
                  purple: 'bg-brand-500',
                  blue: 'bg-sky-500',
                  yellow: 'bg-amber-500',
                  green: 'bg-emerald-500',
                }[badge]
                return (
                  <div key={type}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs text-white/60">{ANALYSIS_LABEL[type]}</span>
                      <span className="text-xs font-semibold text-white/50 tabular-nums">{count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-surface-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-700`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Application pipeline */}
        <div className="rounded-2xl bg-surface-1 border border-edge p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold text-white/50 uppercase tracking-widest">{t('dashboard.applicationPipeline')}</h2>
            <Link to="/applications" className="text-xs text-brand-400 hover:text-brand-300 transition-colors flex items-center gap-1">
              {t('common.viewAll')} <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {statsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-3 w-3 rounded-full" />
                  <Skeleton className="h-3 flex-1" />
                  <Skeleton className="h-5 w-6" />
                </div>
              ))}
            </div>
          ) : stats?.total_applications === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <Briefcase className="h-8 w-8 text-white/10 mb-2" />
              <p className="text-xs text-white/30">{t('dashboard.noApplicationsYet')}</p>
              <Link to="/applications" className="mt-3">
                <Button size="sm" variant="outline">{t('dashboard.addFirst')}</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-2.5 mb-4">
                {['applied', 'phone_screen', 'interview', 'offer', 'saved', 'rejected'].map((s) => {
                  const count = stats?.applications_by_status[s] ?? 0
                  if (count === 0) return null
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <span className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${STATUS_COLOR[s]}`} />
                      <span className="text-sm text-white/60 flex-1">{STATUS_LABEL[s]}</span>
                      <span className="text-sm font-semibold text-white tabular-nums">{count}</span>
                    </div>
                  )
                })}
              </div>
              {totalActive > 0 && (
                <p className="text-xs text-white/30 border-t border-edge pt-3">
                  {t('dashboard.activeApplications', { count: totalActive })}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-xs font-semibold text-white/50 uppercase tracking-widest mb-4">{t('dashboard.quickActions')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          {actions.map(({ to, icon: Icon, iconColor, iconBg, title, desc, buttonLabel, buttonVariant }) => (
            <div
              key={to}
              className="flex flex-col gap-4 p-5 rounded-2xl bg-surface-1 border border-edge hover:border-brand-500/20 transition-colors"
            >
              <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
                <Icon className={`h-5 w-5 ${iconColor}`} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{title}</p>
                <p className="text-xs text-white/40 mt-0.5">{desc}</p>
              </div>
              <Link to={to} className="mt-auto">
                <Button variant={buttonVariant} size="sm" className="w-full">
                  {buttonLabel} <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Recent analyses */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold text-white/50 uppercase tracking-widest">{t('dashboard.recentAnalyses')}</h2>
          {(analyses?.length ?? 0) > 5 && (
            <Link to="/history" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors">
              {t('common.viewAll')} <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>

        <div className="rounded-2xl bg-surface-1 border border-edge overflow-hidden">
          {analysesLoading ? (
            <div className="divide-y divide-edge">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}
            </div>
          ) : recentAnalyses.length === 0 ? (
            <div className="py-14 text-center">
              <History className="h-10 w-10 text-white/10 mx-auto mb-3" />
              <p className="text-white/40 text-sm">{t('dashboard.noAnalysesYet')}</p>
              <p className="text-white/25 text-xs mt-1">{t('dashboard.noAnalysesSub')}</p>
              <Link to="/analyse" className="mt-4 inline-block">
                <Button size="sm" variant="outline">
                  <Zap className="h-3.5 w-3.5" /> {t('dashboard.runFirst')}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-edge">
              {recentAnalyses.map((a) => {
                const score =
                  typeof (a.result as Record<string, unknown>).overall_score === 'number'
                    ? (a.result as Record<string, unknown>).overall_score as number
                    : typeof (a.result as Record<string, unknown>).match_score === 'number'
                    ? (a.result as Record<string, unknown>).match_score as number
                    : null
                const scoreColor =
                  score === null ? '' :
                  score >= 75 ? 'text-emerald-400' :
                  score >= 50 ? 'text-amber-400' : 'text-red-400'

                return (
                  <div key={a.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-surface-2 transition-colors">
                    <Badge variant={ANALYSIS_BADGE[a.analysis_type] ?? 'purple'}>
                      {ANALYSIS_LABEL[a.analysis_type] ?? a.analysis_type}
                    </Badge>
                    <span className="flex-1" />
                    {score !== null && (
                      <span className={`text-sm font-bold tabular-nums ${scoreColor}`}>
                        {score}<span className="text-xs font-normal text-white/30">/100</span>
                      </span>
                    )}
                    <span className="text-xs text-white/30 hidden sm:block">
                      {dateFmt(a.created_at)}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
