import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import type { ElementType } from 'react'
import { useTranslation } from 'react-i18next'
import { BarChart2, TrendingUp, Clock, Building2 } from 'lucide-react'
import { applicationsApi } from '../api/applications'
import { Button } from '../components/ui/Button'
import { PageGrid, PageHero } from '../components/PageChrome'
import { MomentumEngine } from '../components/MomentumEngine'

function StatCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string | number; sub?: string; icon: ElementType; color: string
}) {
  return (
    <div className="magnetic-card rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5">
      <div className="flex items-center gap-3 mb-3">
        <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}20` }}>
          <Icon className="h-4 w-4" style={{ color }} />
        </span>
        <span className="text-xs font-medium text-white/40 uppercase tracking-wider">{label}</span>
      </div>
      <div className="text-3xl font-bold text-white">{value}</div>
      {sub && <div className="text-xs text-white/40 mt-1">{sub}</div>}
    </div>
  )
}

export function AnalyticsPage() {
  const { t } = useTranslation()
  const { data, isLoading } = useQuery({
    queryKey: ['application-analytics'],
    queryFn: applicationsApi.analytics,
  })

  if (isLoading) {
    return (
      <PageGrid>
        <div className="surface-panel flex h-64 items-center justify-center rounded-2xl">
          <div className="text-white/30 text-sm">{t('analytics.loading')}</div>
        </div>
      </PageGrid>
    )
  }

  if (!data) return null

  const statusLabels: Record<string, string> = {
    saved: t('analytics.statusSaved'),
    applied: t('analytics.statusApplied'),
    phone_screen: t('analytics.statusPhoneScreen'),
    interview: t('analytics.statusInterview'),
    offer: t('analytics.statusOffer'),
    rejected: t('analytics.statusRejected'),
    withdrawn: t('analytics.statusWithdrawn'),
  }

  const statusColors: Record<string, string> = {
    saved: '#8b5cf6', applied: '#38bdf8', phone_screen: '#f59e0b',
    interview: '#34d399', offer: '#10b981', rejected: '#ef4444', withdrawn: '#6b7280',
  }

  const maxMonthCount = Math.max(...data.applications_per_month.map((m) => m.count), 1)

  return (
    <PageGrid wide>
      <PageHero
        eyebrow={t('analytics.eyebrow')}
        title={t('analytics.title')}
        subtitle={t('analytics.subtitle')}
        icon={BarChart2}
        accent="#f472b6"
        metrics={[
          { label: t('analytics.total'), value: data.total },
          { label: t('analytics.responseRate'), value: `${data.response_rate}%` },
          { label: t('analytics.avgResponse'), value: data.avg_days_to_response != null ? `${data.avg_days_to_response}d` : '-' },
          { label: t('analytics.companies'), value: data.top_companies.length },
        ]}
        actions={
          <Link to="/applications">
            <Button variant="secondary" size="sm">{t('analytics.openPipeline')}</Button>
          </Link>
        }
      />

      <MomentumEngine
        total={data.total}
        responseRate={data.response_rate}
        avgDays={data.avg_days_to_response}
        byStatus={data.by_status}
      />

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={t('analytics.totalLabel')} value={data.total} icon={BarChart2} color="#8b5cf6" />
        <StatCard label={t('analytics.responseRateLabel')} value={`${data.response_rate}%`} sub={t('analytics.ofApplied')} icon={TrendingUp} color="#34d399" />
        <StatCard
          label={t('analytics.avgDaysLabel')}
          value={data.avg_days_to_response != null ? `${data.avg_days_to_response}d` : '—'}
          sub={t('analytics.fromApplied')}
          icon={Clock}
          color="#38bdf8"
        />
        <StatCard
          label={t('analytics.topCompanyLabel')}
          value={data.top_companies[0]?.company ?? '—'}
          sub={data.top_companies[0] ? `${data.top_companies[0].count} ${t('analytics.applications')}` : undefined}
          icon={Building2}
          color="#f472b6"
        />
      </div>

      {/* Status breakdown */}
      <div className="surface-panel rounded-2xl p-6">
        <h3 className="text-sm font-semibold text-white/80 mb-5">{t('analytics.pipelineBreakdown')}</h3>
        <div className="space-y-3">
          {Object.entries(data.by_status)
            .filter(([, count]) => count > 0)
            .sort(([, a], [, b]) => b - a)
            .map(([status, count]) => (
              <div key={status}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-white/60">{statusLabels[status] ?? status}</span>
                  <span className="text-white/40">{count}</span>
                </div>
                <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${(count / data.total) * 100}%`,
                      background: statusColors[status] ?? '#8b5cf6',
                    }}
                  />
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Applications over time */}
      {data.applications_per_month.length > 0 && (
        <div className="surface-panel rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-white/80 mb-5">{t('analytics.applicationsPerMonth')}</h3>
          <div className="flex items-end gap-3 h-32">
            {data.applications_per_month.map(({ month, count }) => (
              <div key={month} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                <span className="text-xs text-white/40">{count}</span>
                <div
                  className="w-full rounded-t-lg transition-all"
                  style={{
                    height: `${(count / maxMonthCount) * 96}px`,
                    background: 'linear-gradient(180deg, #7c3aed, #4f46e5)',
                    minHeight: '4px',
                  }}
                />
                <span className="text-[10px] text-white/30 truncate w-full text-center">{month.slice(5)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top companies */}
      {data.top_companies.length > 0 && (
        <div className="surface-panel rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-white/80 mb-4">{t('analytics.mostApplied')}</h3>
          <div className="space-y-2">
            {data.top_companies.map(({ company, count }, i) => (
              <div key={company} className="flex items-center gap-3">
                <span className="text-xs text-white/20 w-5 text-right">{i + 1}</span>
                <span className="flex-1 text-sm text-white/70">{company}</span>
                <span className="text-xs font-medium text-white/40">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </PageGrid>
  )
}
