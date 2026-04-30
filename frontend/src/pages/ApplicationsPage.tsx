import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { applicationsApi, type ApplicationCreate } from '../api/applications'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import type { Application, ApplicationStatus } from '../types'
import toast from 'react-hot-toast'
import {
  Building2, ExternalLink, Plus, Trash2, X, Pencil,
  Briefcase, ChevronDown, LayoutList, Kanban, Bell,
} from 'lucide-react'
import { SkeletonRow } from '../components/ui/Skeleton'
import { clsx } from 'clsx'

// ── Status config ──────────────────────────────────────────────────────────────

const STATUS_ORDER: ApplicationStatus[] = [
  'saved', 'applied', 'phone_screen', 'interview', 'offer', 'rejected', 'withdrawn',
]

const STATUS_VARIANT: Record<ApplicationStatus, 'blue' | 'green' | 'yellow' | 'red' | 'gray' | 'purple'> = {
  saved: 'gray', applied: 'blue', phone_screen: 'purple',
  interview: 'yellow', offer: 'green', rejected: 'red', withdrawn: 'gray',
}

const STATUS_GLOW: Record<string, string> = {
  blue: 'border-blue-500/25 bg-blue-500/5',
  green: 'border-emerald-500/25 bg-emerald-500/5',
  yellow: 'border-amber-500/25 bg-amber-500/5',
  red: 'border-red-500/25 bg-red-500/5',
  purple: 'border-brand-500/25 bg-brand-500/5',
  gray: 'border-edge bg-surface-2',
}

const KANBAN_COLS: {
  status: ApplicationStatus
  color: string
  dot: string
  ring: string
}[] = [
  { status: 'saved',        color: 'text-white/50',    dot: 'bg-white/20',      ring: 'border-white/20' },
  { status: 'applied',      color: 'text-blue-400',    dot: 'bg-blue-400',      ring: 'border-blue-500/40' },
  { status: 'phone_screen', color: 'text-purple-400',  dot: 'bg-purple-400',    ring: 'border-purple-500/40' },
  { status: 'interview',    color: 'text-amber-400',   dot: 'bg-amber-400',     ring: 'border-amber-500/40' },
  { status: 'offer',        color: 'text-emerald-400', dot: 'bg-emerald-400',   ring: 'border-emerald-500/40' },
  { status: 'rejected',     color: 'text-red-400',     dot: 'bg-red-400',       ring: 'border-red-500/40' },
]

function useStatusLabels(): Record<ApplicationStatus, string> {
  const { t } = useTranslation()
  return {
    saved: t('applications.saved'),
    applied: t('applications.applied'),
    phone_screen: t('applications.phoneScreen'),
    interview: t('applications.interview'),
    offer: t('applications.offer'),
    rejected: t('applications.rejected'),
    withdrawn: t('applications.withdrawn'),
  }
}

function fmtDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    day: '2-digit', month: 'short',
  })
}

// ── Shared field components ───────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-white/50 mb-1.5">{children}</label>
}

function RawInput({ value, onChange, placeholder, type = 'text', required }: {
  value: string; onChange: (v: string) => void
  placeholder?: string; type?: string; required?: boolean
}) {
  return (
    <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl bg-surface-0 border border-edge px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all" />
  )
}

function RawSelect({ value, onChange, children }: {
  value: string; onChange: (v: string) => void; children: React.ReactNode
}) {
  return (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl bg-surface-0 border border-edge px-3 py-2.5 pr-9 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all cursor-pointer">
        {children}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30 pointer-events-none" />
    </div>
  )
}

// ── Modal ──────────────────────────────────────────────────────────────────────

function ApplicationModal({ initial, onClose }: { initial?: Application | null; onClose: () => void }) {
  const qc = useQueryClient()
  const isEdit = !!initial
  const { t } = useTranslation()
  const statusLabels = useStatusLabels()

  const [form, setForm] = useState<ApplicationCreate>({
    company_name: initial?.company_name ?? '',
    job_title: initial?.job_title ?? '',
    job_url: initial?.job_url ?? '',
    status: initial?.status ?? 'saved',
    notes: initial?.notes ?? '',
    applied_at: initial?.applied_at ? initial.applied_at.slice(0, 10) : '',
    follow_up_date: initial?.follow_up_date ? initial.follow_up_date.slice(0, 10) : '',
  })

  const setField = (k: keyof ApplicationCreate, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const createMut = useMutation({
    mutationFn: () => applicationsApi.create(form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['applications'] }); toast.success(t('applications.applicationAdded')); onClose() },
    onError: () => toast.error(t('applications.saveFailed')),
  })

  const updateMut = useMutation({
    mutationFn: () => applicationsApi.update(initial!.id, form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['applications'] }); toast.success(t('applications.updated')); onClose() },
    onError: () => toast.error(t('applications.updateFailed')),
  })

  const isPending = createMut.isPending || updateMut.isPending

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-surface-1 border border-edge shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between px-6 py-5 border-b border-edge">
          <h2 className="text-base font-semibold text-white">
            {isEdit ? t('applications.editApplication') : t('applications.addApplicationModal')}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-surface-2 transition-all">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); isEdit ? updateMut.mutate() : createMut.mutate() }} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>{t('applications.company')}</FieldLabel>
              <RawInput required value={form.company_name} onChange={(v) => setField('company_name', v)} placeholder={t('applications.companyPlaceholder')} />
            </div>
            <div>
              <FieldLabel>{t('applications.jobTitleField')}</FieldLabel>
              <RawInput required value={form.job_title} onChange={(v) => setField('job_title', v)} placeholder={t('applications.jobTitlePlaceholder')} />
            </div>
          </div>
          <div>
            <FieldLabel>{t('applications.jobUrl')}</FieldLabel>
            <RawInput type="url" value={form.job_url ?? ''} onChange={(v) => setField('job_url', v)} placeholder="https://…" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>{t('applications.status')}</FieldLabel>
              <RawSelect value={form.status ?? ''} onChange={(v) => setField('status', v as ApplicationStatus)}>
                {STATUS_ORDER.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
              </RawSelect>
            </div>
            <div>
              <FieldLabel>{t('applications.appliedOn')}</FieldLabel>
              <RawInput type="date" value={form.applied_at ?? ''} onChange={(v) => setField('applied_at', v)} />
            </div>
          </div>
          <div>
            <FieldLabel>Follow-up reminder date</FieldLabel>
            <RawInput type="date" value={form.follow_up_date ?? ''} onChange={(v) => setField('follow_up_date', v)} />
          </div>
          <div>
            <FieldLabel>{t('applications.notes')}</FieldLabel>
            <textarea rows={3} value={form.notes ?? ''} onChange={(e) => setField('notes', e.target.value)}
              placeholder={t('applications.notesPlaceholder')}
              className="w-full rounded-xl bg-surface-0 border border-edge px-3 py-2.5 text-sm text-white placeholder-white/20 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all" />
          </div>
          <div className="flex gap-3 pt-1">
            <Button type="submit" loading={isPending} className="flex-1">
              {isEdit ? t('applications.saveChanges') : t('applications.addApplication')}
            </Button>
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
              {t('common.cancel')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Kanban card ───────────────────────────────────────────────────────────────

function KanbanCard({ app, onEdit, onDelete }: {
  app: Application; onEdit: () => void; onDelete: () => void
}) {
  const { i18n, t } = useTranslation()
  const [confirming, setConfirming] = useState(false)

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('applicationId', app.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      className="group rounded-xl bg-surface-2 border border-edge hover:border-brand-500/20 p-3.5 cursor-grab active:cursor-grabbing active:opacity-50 active:scale-95 transition-all space-y-2 select-none"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white leading-snug truncate">{app.job_title}</p>
          <p className="text-xs text-white/40 truncate mt-0.5">{app.company_name}</p>
        </div>
        {app.job_url && (
          <a href={app.job_url} target="_blank" rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex-shrink-0 text-white/20 hover:text-brand-400 transition-colors mt-0.5">
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {app.notes && (
        <p className="text-xs text-white/30 leading-relaxed line-clamp-2">{app.notes}</p>
      )}

      {app.follow_up_date && (() => {
        const due = new Date(app.follow_up_date)
        const today = new Date()
        const daysUntil = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        const overdue = daysUntil < 0
        const dueSoon = daysUntil >= 0 && daysUntil <= 3
        if (overdue || dueSoon) {
          return (
            <div className={`flex items-center gap-1 text-xs ${overdue ? 'text-red-400' : 'text-amber-400'}`}>
              <Bell className="h-3 w-3" />
              {overdue ? `Follow-up overdue (${Math.abs(daysUntil)}d ago)` : `Follow-up in ${daysUntil}d`}
            </div>
          )
        }
        return null
      })()}

      <div className="flex items-center justify-between pt-0.5">
        <span className="text-xs text-white/20">
          {fmtDate(app.applied_at ?? app.created_at, i18n.language)}
        </span>
        <div className={clsx(
          'flex items-center gap-0.5 transition-opacity',
          confirming ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
        )}>
          {confirming ? (
            <>
              <button onClick={() => { onDelete(); setConfirming(false) }}
                className="text-xs text-red-400 px-1.5 py-0.5 rounded bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all">
                {t('common.delete')}
              </button>
              <button onClick={() => setConfirming(false)}
                className="p-0.5 text-white/30 hover:text-white transition-colors">
                <X className="h-3 w-3" />
              </button>
            </>
          ) : (
            <>
              <button onClick={onEdit}
                className="p-1 rounded text-white/20 hover:text-white hover:bg-surface-3 transition-all">
                <Pencil className="h-3 w-3" />
              </button>
              <button onClick={() => setConfirming(true)}
                className="p-1 rounded text-white/20 hover:text-red-400 hover:bg-red-500/5 transition-all">
                <Trash2 className="h-3 w-3" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Kanban column ─────────────────────────────────────────────────────────────

function KanbanColumn({ col, apps, onDrop, onEdit, onDelete }: {
  col: typeof KANBAN_COLS[number]
  apps: Application[]
  onDrop: (id: string, status: ApplicationStatus) => void
  onEdit: (app: Application) => void
  onDelete: (id: string) => void
}) {
  const [dragOver, setDragOver] = useState(false)
  const statusLabels = useStatusLabels()

  return (
    <div
      className={clsx(
        'flex flex-col w-60 flex-shrink-0 rounded-2xl border transition-all duration-150',
        dragOver ? `${col.ring} bg-brand-500/3` : 'border-edge bg-surface-1',
      )}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        const id = e.dataTransfer.getData('applicationId')
        if (id) onDrop(id, col.status)
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-edge flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className={clsx('h-1.5 w-1.5 rounded-full', col.dot)} />
          <span className={clsx('text-xs font-semibold', col.color)}>{statusLabels[col.status]}</span>
        </div>
        <span className="text-xs font-medium text-white/20 tabular-nums">{apps.length}</span>
      </div>

      {/* Cards */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[80px]">
        {apps.map((app) => (
          <KanbanCard key={app.id} app={app}
            onEdit={() => onEdit(app)}
            onDelete={() => onDelete(app.id)}
          />
        ))}
      </div>
    </div>
  )
}

// ── List row ──────────────────────────────────────────────────────────────────

function ApplicationRow({ app, onEdit, onDelete }: {
  app: Application; onEdit: () => void; onDelete: () => void
}) {
  const { i18n, t } = useTranslation()
  const [confirming, setConfirming] = useState(false)
  const statusLabels = useStatusLabels()

  return (
    <div className="flex items-center gap-4 px-5 py-4 hover:bg-surface-2 transition-colors">
      <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-surface-3 flex items-center justify-center">
        <Building2 className="h-4 w-4 text-white/30" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-white truncate">{app.job_title}</span>
          <span className="text-white/25 text-xs">·</span>
          <span className="text-sm text-white/50 truncate">{app.company_name}</span>
          {app.job_url && (
            <a href={app.job_url} target="_blank" rel="noopener noreferrer"
              className="text-brand-400 hover:text-brand-300 transition-colors">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
        {app.notes && <p className="text-xs text-white/30 mt-0.5 truncate">{app.notes}</p>}
      </div>
      <Badge variant={STATUS_VARIANT[app.status]}>{statusLabels[app.status]}</Badge>
      <span className="text-xs text-white/25 whitespace-nowrap hidden sm:block">
        {fmtDate(app.applied_at ?? app.created_at, i18n.language)}
      </span>
      <div className="flex items-center gap-1 flex-shrink-0">
        {confirming ? (
          <>
            <button onClick={() => { onDelete(); setConfirming(false) }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-all">
              {t('common.delete')}
            </button>
            <button onClick={() => setConfirming(false)}
              className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-surface-3 transition-all">
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <>
            <button onClick={onEdit} className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-surface-3 transition-all">
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => setConfirming(true)} className="p-1.5 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/5 transition-all">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

const PAGE_SIZE = 20

export function ApplicationsPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState<'new' | Application | null>(null)
  const [filter, setFilter] = useState<ApplicationStatus | 'all'>('all')
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const { t } = useTranslation()
  const statusLabels = useStatusLabels()

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: applicationsApi.list,
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => applicationsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['applications'] }); toast.success(t('applications.removed')) },
    onError: () => toast.error(t('applications.deleteFailed')),
  })

  // Optimistic drag & drop
  const moveMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) =>
      applicationsApi.update(id, { status }),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ['applications'] })
      const prev = qc.getQueryData<Application[]>(['applications'])
      qc.setQueryData<Application[]>(['applications'], (old = []) =>
        old.map((a) => (a.id === id ? { ...a, status } : a))
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['applications'], ctx.prev)
      toast.error(t('applications.moveCardFailed'))
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['applications'] }),
  })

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
          {/* View toggle */}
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
        /* ── Kanban board ── */
        applications.length === 0 ? (
          <div className="rounded-2xl bg-surface-1 border border-edge py-20 text-center">
            <Briefcase className="h-10 w-10 text-white/10 mx-auto mb-3" />
            <p className="text-white/40 text-sm">{t('applications.noApplicationsYet')}</p>
            <button onClick={() => setModal('new')}
              className="mt-4 text-brand-400 text-sm hover:text-brand-300 transition-colors">
              + {t('applications.addApplication')}
            </button>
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
                />
              ))}
            </div>
          </div>
        )
      ) : (
        /* ── List view ── */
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
              <div className="py-16 text-center">
                <Briefcase className="h-10 w-10 text-white/10 mx-auto mb-3" />
                <p className="text-white/40 text-sm">
                  {filter === 'all'
                    ? t('applications.noApplicationsYet')
                    : t('applications.noApplicationsFilter', { status: statusLabels[filter as ApplicationStatus] })}
                </p>
              </div>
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
    </div>
  )
}
