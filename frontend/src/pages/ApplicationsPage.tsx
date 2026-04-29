import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { applicationsApi, type ApplicationCreate } from '../api/applications'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import type { Application, ApplicationStatus } from '../types'
import toast from 'react-hot-toast'
import { Building2, ExternalLink, Plus, Trash2, X, Pencil, Briefcase, ChevronDown } from 'lucide-react'
import { SkeletonRow } from '../components/ui/Skeleton'

// ── Status config ──────────────────────────────────────────────────────────────

const STATUS_ORDER: ApplicationStatus[] = [
  'saved', 'applied', 'phone_screen', 'interview', 'offer', 'rejected', 'withdrawn',
]

const STATUS_VARIANT: Record<ApplicationStatus, 'blue' | 'green' | 'yellow' | 'red' | 'gray' | 'purple'> = {
  saved: 'gray',
  applied: 'blue',
  phone_screen: 'purple',
  interview: 'yellow',
  offer: 'green',
  rejected: 'red',
  withdrawn: 'gray',
}

const STATUS_GLOW: Record<string, string> = {
  blue: 'border-blue-500/25 bg-blue-500/5',
  green: 'border-emerald-500/25 bg-emerald-500/5',
  yellow: 'border-amber-500/25 bg-amber-500/5',
  red: 'border-red-500/25 bg-red-500/5',
  purple: 'border-brand-500/25 bg-brand-500/5',
  gray: 'border-edge bg-surface-2',
}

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

// ── Field helper ──────────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-white/50 mb-1.5">{children}</label>
}

function RawInput({
  value, onChange, placeholder, type = 'text', required,
}: {
  value: string; onChange: (v: string) => void
  placeholder?: string; type?: string; required?: boolean
}) {
  return (
    <input
      type={type}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl bg-surface-0 border border-edge px-3 py-2.5 text-sm text-white placeholder-white/20
                 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/50 transition-all"
    />
  )
}

function RawSelect({
  value, onChange, children,
}: {
  value: string; onChange: (v: string) => void; children: React.ReactNode
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl bg-surface-0 border border-edge px-3 py-2.5 pr-9 text-sm text-white
                   focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/50 transition-all cursor-pointer"
      >
        {children}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30 pointer-events-none" />
    </div>
  )
}

// ── Modal ──────────────────────────────────────────────────────────────────────

function ApplicationModal({
  initial, onClose,
}: {
  initial?: Application | null
  onClose: () => void
}) {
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
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-edge">
          <h2 className="text-base font-semibold text-white">
            {isEdit ? t('applications.editApplication') : t('applications.addApplicationModal')}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-surface-2 transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); isEdit ? updateMut.mutate() : createMut.mutate() }}
          className="p-6 space-y-4"
        >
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
              <RawSelect value={form.status ?? ''} onChange={(v) => setField('status', v as any)}>
                {STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>{statusLabels[s]}</option>
                ))}
              </RawSelect>
            </div>
            <div>
              <FieldLabel>{t('applications.appliedOn')}</FieldLabel>
              <RawInput type="date" value={form.applied_at ?? ''} onChange={(v) => setField('applied_at', v)} />
            </div>
          </div>

          <div>
            <FieldLabel>{t('applications.notes')}</FieldLabel>
            <textarea
              rows={3}
              value={form.notes ?? ''}
              onChange={(e) => setField('notes', e.target.value)}
              placeholder={t('applications.notesPlaceholder')}
              className="w-full rounded-xl bg-surface-0 border border-edge px-3 py-2.5 text-sm text-white placeholder-white/20 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
            />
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

// ── Application row ───────────────────────────────────────────────────────────

function ApplicationRow({
  app, onEdit, onDelete,
}: {
  app: Application
  onEdit: () => void
  onDelete: () => void
}) {
  const { i18n, t } = useTranslation()
  const [confirming, setConfirming] = useState(false)
  const statusLabels = useStatusLabels()
  const label = statusLabels[app.status]
  const variant = STATUS_VARIANT[app.status]

  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    })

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
            <a
              href={app.job_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-400 hover:text-brand-300 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
        {app.notes && (
          <p className="text-xs text-white/30 mt-0.5 truncate">{app.notes}</p>
        )}
      </div>

      <Badge variant={variant}>{label}</Badge>

      <span className="text-xs text-white/25 whitespace-nowrap hidden sm:block">
        {fmt(app.applied_at ?? app.created_at)}
      </span>

      <div className="flex items-center gap-1 flex-shrink-0">
        {confirming ? (
          <>
            <button
              onClick={() => { onDelete(); setConfirming(false) }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-all"
            >
              {t('common.delete')}
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-surface-3 transition-all"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onEdit}
              className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-surface-3 transition-all"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setConfirming(true)}
              className="p-1.5 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/5 transition-all"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export function ApplicationsPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState<'new' | Application | null>(null)
  const [filter, setFilter] = useState<ApplicationStatus | 'all'>('all')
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

  const counts = STATUS_ORDER.reduce<Record<string, number>>((acc, s) => {
    acc[s] = applications.filter((a) => a.status === s).length
    return acc
  }, {})

  const filtered = filter === 'all' ? applications : applications.filter((a) => a.status === filter)

  return (
    <div className="animate-fade-in space-y-8 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t('applications.title')}</h1>
          <p className="text-white/40 text-sm mt-1">
            {t(applications.length !== 1 ? 'applications.tracked_plural' : 'applications.tracked', { count: applications.length })}
          </p>
        </div>
        <Button onClick={() => setModal('new')}>
          <Plus className="h-4 w-4" /> {t('applications.addApplication')}
        </Button>
      </div>

      {/* Pipeline status pills */}
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
        {STATUS_ORDER.map((s) => {
          const variant = STATUS_VARIANT[s]
          const isActive = filter === s
          return (
            <button
              key={s}
              onClick={() => setFilter(filter === s ? 'all' : s)}
              className={`
                rounded-xl border p-3 text-center transition-all duration-150
                ${STATUS_GLOW[variant]}
                ${isActive ? 'ring-2 ring-brand-500/50 ring-offset-1 ring-offset-surface-0' : 'hover:border-brand-500/20'}
              `}
            >
              <p className="text-xl font-bold text-white">{counts[s]}</p>
              <p className="text-xs text-white/40 mt-0.5 leading-snug">{statusLabels[s]}</p>
            </button>
          )
        })}
      </div>

      {/* Application list */}
      <div className="rounded-2xl bg-surface-1 border border-edge overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-edge">
            {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Briefcase className="h-10 w-10 text-white/10 mx-auto mb-3" />
            <p className="text-white/40 text-sm">
              {filter === 'all'
                ? t('applications.noApplicationsYet')
                : t('applications.noApplicationsFilter', { status: statusLabels[filter as ApplicationStatus] })}
            </p>
            {filter === 'all' && (
              <p className="text-white/25 text-xs mt-1">
                {t('applications.noApplicationsSub').replace(/<1>|<\/1>/g, '')}
              </p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-edge">
            {filtered.map((app) => (
              <ApplicationRow
                key={app.id}
                app={app}
                onEdit={() => setModal(app)}
                onDelete={() => deleteMut.mutate(app.id)}
              />
            ))}
          </div>
        )}
      </div>

      {modal !== null && (
        <ApplicationModal
          initial={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  )
}
