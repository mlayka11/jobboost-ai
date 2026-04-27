import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/authStore'
import { documentsApi } from '../api/documents'
import { analysesApi } from '../api/analyses'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import {
  Briefcase, FileText, History, Loader2, MessageSquare,
  Upload, Zap, ArrowRight, TrendingUp,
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

  const { data: docs, isLoading: docsLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: documentsApi.list,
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

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header */}
      <div>
        <p className="text-white/40 text-sm mb-1">{greetingText}</p>
        <h1 className="text-3xl font-bold text-white">{firstName} 👋</h1>
        <p className="text-white/40 mt-1 text-sm">{t('dashboard.subtitle')}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            icon: FileText,
            iconColor: 'text-brand-400',
            iconBg: 'bg-brand-500/10',
            value: docsLoading ? null : (docs?.length ?? 0),
            label: t('dashboard.documentsUploaded'),
          },
          {
            icon: Zap,
            iconColor: 'text-sky-400',
            iconBg: 'bg-sky-500/10',
            value: analysesLoading ? null : (analyses?.length ?? 0),
            label: t('dashboard.analysesCompleted'),
          },
          {
            icon: TrendingUp,
            iconColor: 'text-emerald-400',
            iconBg: 'bg-emerald-500/10',
            value: analysesLoading ? null : recentAnalyses.length,
            label: t('dashboard.recentActivities'),
          },
        ].map(({ icon: Icon, iconColor, iconBg, value, label }) => (
          <div
            key={label}
            className="flex items-center gap-4 p-5 rounded-2xl bg-surface-1 border border-edge"
          >
            <div className={`flex-shrink-0 w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center`}>
              <Icon className={`h-5 w-5 ${iconColor}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">
                {value === null ? (
                  <Loader2 className="h-5 w-5 animate-spin text-white/30" />
                ) : value}
              </p>
              <p className="text-xs text-white/40 mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-semibold text-white/50 uppercase tracking-widest mb-4">{t('dashboard.quickActions')}</h2>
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
          <h2 className="text-sm font-semibold text-white/50 uppercase tracking-widest">{t('dashboard.recentAnalyses')}</h2>
          {(analyses?.length ?? 0) > 5 && (
            <Link to="/history" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors">
              {t('common.viewAll')} <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>

        <div className="rounded-2xl bg-surface-1 border border-edge overflow-hidden">
          {analysesLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
            </div>
          ) : recentAnalyses.length === 0 ? (
            <div className="py-16 text-center">
              <History className="h-10 w-10 text-white/10 mx-auto mb-3" />
              <p className="text-white/40 text-sm">{t('dashboard.noAnalysesYet')}</p>
              <p className="text-white/25 text-xs mt-1">{t('dashboard.noAnalysesSub')}</p>
            </div>
          ) : (
            <div className="divide-y divide-edge">
              {recentAnalyses.map((a) => (
                <div key={a.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-surface-2 transition-colors">
                  <div className="flex items-center gap-3">
                    <Badge variant={ANALYSIS_BADGE[a.analysis_type] ?? 'purple'}>
                      {ANALYSIS_LABEL[a.analysis_type] ?? a.analysis_type}
                    </Badge>
                  </div>
                  <span className="text-xs text-white/30">
                    {dateFmt(a.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
