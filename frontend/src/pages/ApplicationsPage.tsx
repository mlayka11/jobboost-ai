import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../components/ui/Button'
import type { Application, ApplicationStatus } from '../types'
import {
  ArrowRight, Bell, Briefcase, CalendarClock, ExternalLink, FileText,
  GitCompare, Kanban, LayoutList, Mail, MessageSquare, Plus, ScanText, Sparkles, Orbit,
} from 'lucide-react'
import { ApplicationOrbit } from '../components/ApplicationOrbit'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonRow } from '../components/ui/Skeleton'
import { Badge } from '../components/ui/Badge'
import { clsx } from 'clsx'
import {
  STATUS_ORDER, STATUS_VARIANT, STATUS_GLOW, KANBAN_COLS,
  useStatusLabels, ApplicationModal, KanbanColumn, ApplicationRow, FollowupEmailModal,
} from './ApplicationsPage.components'
import { useApplicationsList, useDeleteApplication, useMoveApplication } from '../hooks/useApplications'

const PAGE_SIZE = 20

export function ApplicationsPage() {
  const [modal, setModal] = useState<'new' | Application | null>(null)
  const [followupApp, setFollowupApp] = useState<Application | null>(null)
  const [filter, setFilter] = useState<ApplicationStatus | 'all'>('all')
  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'orbit'>('kanban')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { t } = useTranslation()
  const statusLabels = useStatusLabels()

  const { data: applications = [], isLoading } = useApplicationsList()
  const deleteMut = useDeleteApplication()
  const moveMut = useMoveApplication()

  const counts = STATUS_ORDER.reduce<Record<string, number>>((acc, s) => {
    acc[s] = applications.filter((a) => a.status === s).length
    return acc
  }, {})

  const filtered = filter === 'all' ? applications : applications.filter((a) => a.status === filter)
  const selectedApp = useMemo(() => {
    if (selectedId) {
      const selected = applications.find((app) => app.id === selectedId)
      if (selected) return selected
    }
    return applications.find((app) => ['interview', 'phone_screen', 'offer'].includes(app.status))
      ?? applications.find((app) => app.status === 'applied')
      ?? applications[0]
      ?? null
  }, [applications, selectedId])

  const dueFollowups = applications
    .filter((app) => app.follow_up_date && !['rejected', 'withdrawn'].includes(app.status))
    .map((app) => ({ app, days: daysUntil(app.follow_up_date) ?? 99 }))
    .filter(({ days }) => days <= 3)
    .sort((a, b) => a.days - b.days)

  const activeCount = ['applied', 'phone_screen', 'interview', 'offer']
    .reduce((sum, status) => sum + (counts[status] ?? 0), 0)

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-300/70">{t('applications.pipelineWorkspace')}</p>
          <h1 className="mt-1 text-2xl font-bold text-white">{t('applications.title')}</h1>
          <p className="text-white/40 text-sm mt-1 max-w-2xl">
            {t(applications.length !== 1 ? 'applications.tracked_plural' : 'applications.tracked', { count: applications.length })}
            {' '}{t('applications.pipelineDesc')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-edge overflow-hidden">
            <button
              onClick={() => setViewMode('kanban')}
              className={clsx(
                'px-3 py-2 transition-colors',
                viewMode === 'kanban' ? 'bg-surface-2 text-white' : 'text-white/30 hover:text-white/60',
              )}
            >
              <Kanban className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={clsx(
                'px-3 py-2 transition-colors border-l border-edge',
                viewMode === 'list' ? 'bg-surface-2 text-white' : 'text-white/30 hover:text-white/60',
              )}
            >
              <LayoutList className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('orbit')}
              className={clsx(
                'px-3 py-2 transition-colors border-l border-edge',
                viewMode === 'orbit' ? 'bg-surface-2 text-cyan-300' : 'text-white/30 hover:text-white/60',
              )}
              title={t('applications.orbitViewTooltip')}
            >
              <Orbit className="h-4 w-4" />
            </button>
          </div>
          <Button onClick={() => setModal('new')}>
            <Plus className="h-4 w-4" /> {t('applications.addApplication')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: t('applications.statActive'), value: activeCount, tone: 'text-cyan-300' },
          { label: t('applications.statInterviews'), value: counts.phone_screen + counts.interview, tone: 'text-amber-300' },
          { label: t('applications.statOffers'), value: counts.offer, tone: 'text-emerald-300' },
          { label: t('applications.statFollowups'), value: dueFollowups.length, tone: dueFollowups.length ? 'text-amber-300' : 'text-white/60' },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-edge bg-surface-1 p-4">
            <p className="text-xs text-white/35">{item.label}</p>
            <p className={clsx('mt-1 text-2xl font-black tabular-nums', item.tone)}>{item.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          {isLoading ? (
            <div className="rounded-2xl bg-surface-1 border border-edge overflow-hidden divide-y divide-edge">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}
            </div>
          ) : viewMode === 'orbit' ? (
            <ApplicationOrbit
              applications={applications}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          ) : viewMode === 'kanban' ? (
            applications.length === 0 ? (
              <div className="rounded-2xl bg-surface-1 border border-edge">
                <EmptyState
                  icon={Briefcase}
                  title={t('applications.noApplicationsYet')}
                  description={t('applications.addFirstApp')}
                  action={{ label: t('applications.addApplication'), onClick: () => setModal('new') }}
                />
              </div>
            ) : (
              <div className="overflow-x-auto pb-4 -mx-1 px-1">
                <div className="flex gap-3" style={{ minWidth: 'max-content' }}>
                  {KANBAN_COLS.map((col) => (
                    <KanbanColumn
                      key={col.status}
                      col={col}
                      apps={applications.filter((a) => a.status === col.status)}
                      onDrop={(id, status) => moveMut.mutate({ id, status })}
                      onSelect={(app) => setSelectedId(app.id)}
                      onEdit={(app) => setModal(app)}
                      onDelete={(id) => deleteMut.mutate(id)}
                      onFollowup={(app) => setFollowupApp(app)}
                    />
                  ))}
                </div>
              </div>
            )
          ) : (
            <>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {STATUS_ORDER.map((s) => {
                  const variant = STATUS_VARIANT[s]
                  const isActive = filter === s
                  return (
                    <button key={s} onClick={() => { setFilter(filter === s ? 'all' : s); setVisibleCount(PAGE_SIZE) }}
                      className={clsx(
                        'rounded-xl border p-3 text-center transition-all duration-150',
                        STATUS_GLOW[variant],
                        isActive ? 'ring-2 ring-brand-500/50 ring-offset-1 ring-offset-surface-0' : 'hover:border-brand-500/20',
                      )}>
                      <p className="text-xl font-bold text-white">{counts[s]}</p>
                      <p className="text-xs text-white/40 mt-0.5 leading-snug">{statusLabels[s]}</p>
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 rounded-2xl bg-surface-1 border border-edge overflow-hidden">
                {filtered.length === 0 ? (
                  <EmptyState
                    icon={Briefcase}
                    title={filter === 'all' ? t('applications.noApplicationsYet') : t('applications.noApplicationsFilter', { status: statusLabels[filter as ApplicationStatus] })}
                    action={filter === 'all' ? { label: t('applications.addApplication'), onClick: () => setModal('new') } : undefined}
                  />
                ) : (
                  <>
                    <div className="divide-y divide-edge">
                      {filtered.slice(0, visibleCount).map((app) => (
                        <div
                          key={app.id}
                          onClick={() => setSelectedId(app.id)}
                          className="block w-full cursor-pointer text-left"
                        >
                          <ApplicationRow app={app}
                            onEdit={() => setModal(app)}
                            onDelete={() => deleteMut.mutate(app.id)}
                          />
                        </div>
                      ))}
                    </div>
                    {filtered.length > visibleCount && (
                      <div className="px-5 py-4 border-t border-edge text-center">
                        <button
                          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                          className="text-sm text-brand-400 hover:text-brand-300 transition-colors"
                        >
                          {t('applications.loadMore', { count: Math.min(PAGE_SIZE, filtered.length - visibleCount) })}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>

        <ApplicationWorkspace
          app={selectedApp}
          dueFollowups={dueFollowups.map(({ app }) => app)}
          onEdit={(app) => setModal(app)}
          onFollowup={(app) => setFollowupApp(app)}
          onSelect={(app) => setSelectedId(app.id)}
        />
      </div>

      {modal !== null && (
        <ApplicationModal initial={modal === 'new' ? null : modal} onClose={() => setModal(null)} />
      )}
      {followupApp && (
        <FollowupEmailModal app={followupApp} onClose={() => setFollowupApp(null)} />
      )}
    </div>
  )
}

function daysUntil(iso?: string) {
  if (!iso) return null
  const target = new Date(iso)
  const today = new Date()
  target.setHours(0, 0, 0, 0)
  today.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - today.getTime()) / 86_400_000)
}

function formatDate(iso?: string) {
  if (!iso) return 'Not set'
  return new Date(iso).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

function ApplicationWorkspace({
  app,
  dueFollowups,
  onEdit,
  onFollowup,
  onSelect,
}: {
  app: Application | null
  dueFollowups: Application[]
  onEdit: (app: Application) => void
  onFollowup: (app: Application) => void
  onSelect: (app: Application) => void
}) {
  const statusLabels = useStatusLabels()
  const { t } = useTranslation()

  if (!app) {
    return (
      <aside className="rounded-2xl border border-edge bg-surface-1 p-5">
        <EmptyState
          icon={Briefcase}
          title={t('applications.noDossierTitle')}
          description={t('applications.noDossierDesc')}
        />
      </aside>
    )
  }

  const followupDays = daysUntil(app.follow_up_date)
  const appliedDays = app.applied_at
    ? Math.max(0, Math.floor((Date.now() - new Date(app.applied_at).getTime()) / 86_400_000))
    : null
  const isActive = ['applied', 'phone_screen', 'interview', 'offer'].includes(app.status)

  const tools = [
    { to: '/analyse', icon: Sparkles, label: t('applications.toolOptimizeCv'), detail: t('applications.toolOptimizeCvDesc') },
    { to: '/ats-scanner', icon: ScanText, label: t('applications.toolAtsScan'), detail: t('applications.toolAtsScanDesc') },
    { to: '/interview-sim', icon: MessageSquare, label: t('applications.toolInterviewPrep'), detail: t('applications.toolInterviewPrepDesc') },
    { to: '/cv-diff', icon: GitCompare, label: t('applications.toolCompareCvs'), detail: t('applications.toolCompareCvsDesc') },
  ]

  return (
    <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
      <section className="rounded-2xl border border-edge bg-surface-1 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-white/30">{t('applications.roleDossier')}</p>
            <h2 className="mt-2 text-lg font-bold leading-snug text-white">{app.job_title}</h2>
            <p className="mt-1 truncate text-sm text-white/45">{app.company_name}</p>
          </div>
          <Badge variant={STATUS_VARIANT[app.status]}>{statusLabels[app.status]}</Badge>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-edge bg-surface-0 p-3">
            <p className="text-xs text-white/30">Applied</p>
            <p className="mt-1 text-sm font-semibold text-white">{formatDate(app.applied_at)}</p>
          </div>
          <div className="rounded-lg border border-edge bg-surface-0 p-3">
            <p className="text-xs text-white/30">Follow-up</p>
            <p className={clsx('mt-1 text-sm font-semibold', followupDays != null && followupDays <= 0 ? 'text-amber-300' : 'text-white')}>
              {followupDays == null ? 'Not set' : followupDays < 0 ? `${Math.abs(followupDays)}d overdue` : followupDays === 0 ? 'Today' : `In ${followupDays}d`}
            </p>
          </div>
        </div>

        {app.notes && (
          <div className="mt-4 rounded-lg border border-edge bg-surface-0 p-3">
            <p className="text-xs text-white/30">Notes</p>
            <p className="mt-2 text-sm leading-relaxed text-white/62">{app.notes}</p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => onEdit(app)}>
            <FileText className="h-3.5 w-3.5" /> {t('applications.editBtn')}
          </Button>
          <Button size="sm" variant="outline" onClick={() => onFollowup(app)}>
            <Mail className="h-3.5 w-3.5" /> {t('applications.followUpBtn')}
          </Button>
          {app.job_url && (
            <a
              href={app.job_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-edge px-3.5 text-xs font-semibold text-white/60 transition-colors hover:border-brand-500/40 hover:bg-brand-500/[0.06] hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" /> {t('applications.jobPostBtn')}
            </a>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-edge bg-surface-1 p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">{t('applications.nextAction')}</h3>
          <CalendarClock className="h-4 w-4 text-white/35" />
        </div>
        <p className="mt-3 rounded-lg border border-edge bg-surface-0 p-3 text-sm leading-relaxed text-white/55">
          {followupDays != null && followupDays <= 0
            ? t('applications.nextActionFollowUp', { days: appliedDays != null ? t('applications.nextActionFollowUpDays', { days: appliedDays }) : '' })
            : app.status === 'interview' || app.status === 'phone_screen'
              ? t('applications.nextActionInterview')
              : app.status === 'offer'
                ? t('applications.nextActionOffer')
                : isActive
                  ? t('applications.nextActionActive')
                  : t('applications.nextActionArchive')}
        </p>
      </section>

      <section className="rounded-2xl border border-edge bg-surface-1 p-5">
        <h3 className="mb-3 text-sm font-bold text-white">Contextual AI tools</h3>
        <div className="space-y-2">
          {tools.map(({ to, icon: Icon, label, detail }) => (
            <Link key={label} to={to} className="group flex items-center gap-3 rounded-lg border border-edge bg-surface-0 p-3 transition-all hover:border-white/20 hover:bg-surface-2">
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-white/55">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white">{label}</span>
                <span className="block text-xs text-white/35">{detail}</span>
              </span>
              <ArrowRight className="ml-auto h-4 w-4 text-white/20 group-hover:text-white/50" />
            </Link>
          ))}
        </div>
      </section>

      {dueFollowups.length > 0 && (
        <section className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Bell className="h-4 w-4 text-amber-300" />
            <h3 className="text-sm font-bold text-white">{t('applications.followUpQueue')}</h3>
          </div>
          <div className="space-y-2">
            {dueFollowups.slice(0, 4).map((queued) => (
              <button
                key={queued.id}
                onClick={() => onSelect(queued)}
                className="w-full rounded-lg border border-white/[0.08] bg-surface-0 p-3 text-left transition-colors hover:border-amber-400/30"
              >
                <span className="block text-sm font-semibold text-white">{queued.company_name}</span>
                <span className="block text-xs text-white/35">{queued.job_title}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </aside>
  )
}
