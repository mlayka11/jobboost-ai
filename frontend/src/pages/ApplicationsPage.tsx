import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../components/ui/Button'
import type { Application, ApplicationStatus } from '../types'
import { Plus, Briefcase, Kanban, LayoutList } from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonRow } from '../components/ui/Skeleton'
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
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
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

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t('applications.title')}</h1>
          <p className="text-white/40 text-sm mt-1">
            {t(applications.length !== 1 ? 'applications.tracked_plural' : 'applications.tracked', { count: applications.length })}
          </p>
        </div>
        <div className="flex items-center gap-2">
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
          </div>
          <Button onClick={() => setModal('new')}>
            <Plus className="h-4 w-4" /> {t('applications.addApplication')}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-2xl bg-surface-1 border border-edge overflow-hidden divide-y divide-edge">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}
        </div>
      ) : viewMode === 'kanban' ? (
        applications.length === 0 ? (
          <div className="rounded-2xl bg-surface-1 border border-edge">
            <EmptyState
              icon={Briefcase}
              title={t('applications.noApplicationsYet')}
              description="Add your first application to start tracking your job search pipeline."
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

          <div className="rounded-2xl bg-surface-1 border border-edge overflow-hidden">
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
                    <ApplicationRow key={app.id} app={app}
                      onEdit={() => setModal(app)}
                      onDelete={() => deleteMut.mutate(app.id)}
                    />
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

      {modal !== null && (
        <ApplicationModal initial={modal === 'new' ? null : modal} onClose={() => setModal(null)} />
      )}
      {followupApp && (
        <FollowupEmailModal app={followupApp} onClose={() => setFollowupApp(null)} />
      )}
    </div>
  )
}
