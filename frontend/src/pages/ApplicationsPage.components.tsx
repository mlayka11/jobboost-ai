import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { applicationsApi, type ApplicationCreate } from '../api/applications'
import { analysesApi } from '../api/analyses'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import type { Application, ApplicationStatus } from '../types'
import {
  Building2, ExternalLink, Trash2, X, Pencil, ChevronDown, Bell, Mail, Copy, Check,
} from 'lucide-react'
import { clsx } from 'clsx'

// ── Status config ──────────────────────────────────────────────────────────────

export const STATUS_ORDER: ApplicationStatus[] = [
  'saved', 'applied', 'phone_screen', 'interview', 'offer', 'rejected', 'withdrawn',
]

export const STATUS_VARIANT: Record<ApplicationStatus, 'blue' | 'green' | 'yellow' | 'red' | 'gray' | 'purple'> = {
  saved: 'gray', applied: 'blue', phone_screen: 'purple',
  interview: 'yellow', offer: 'green', rejected: 'red', withdrawn: 'gray',
}

export const STATUS_GLOW: Record<string, string> = {
  blue: 'border-blue-500/25 bg-blue-500/5',
  green: 'border-emerald-500/25 bg-emerald-500/5',
  yellow: 'border-amber-500/25 bg-amber-500/5',
  red: 'border-red-500/25 bg-red-500/5',
  purple: 'border-brand-500/25 bg-brand-500/5',
  gray: 'border-edge bg-surface-2',
}

export const KANBAN_COLS: {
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

export function useStatusLabels(): Record<ApplicationStatus, string> {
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

export function fmtDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    day: '2-digit', month: 'short',
  })
}

// ── Shared field components ───────────────────────────────────────────────────

export function FieldLabel({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return <label htmlFor={htmlFor} className="block text-xs font-medium text-white/50 mb-1.5">{children}</label>
}

export function RawInput({ id, value, onChange, placeholder, type = 'text', required }: {
  id?: string
  value: string; onChange: (v: string) => void
  placeholder?: string; type?: string; required?: boolean
}) {
  return (
    <input id={id} type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl bg-surface-0 border border-edge px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all" />
  )
}

export function RawSelect({ id, value, onChange, children }: {
  id?: string
  value: string; onChange: (v: string) => void; children: React.ReactNode
}) {
  return (
    <div className="relative">
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl bg-surface-0 border border-edge px-3 py-2.5 pr-9 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all cursor-pointer">
        {children}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30 pointer-events-none" />
    </div>
  )
}

// ── Modal ──────────────────────────────────────────────────────────────────────

export function ApplicationModal({ initial, onClose }: { initial?: Application | null; onClose: () => void }) {
  const qc = useQueryClient()
  const isEdit = !!initial
  const { t } = useTranslation()
  const statusLabels = useStatusLabels()
  const fieldId = useId()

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
        <form onSubmit={(e) => {
          e.preventDefault()
          if (isEdit) updateMut.mutate()
          else createMut.mutate()
        }} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor={`${fieldId}-company`}>{t('applications.company')}</FieldLabel>
              <RawInput id={`${fieldId}-company`} required value={form.company_name} onChange={(v) => setField('company_name', v)} placeholder={t('applications.companyPlaceholder')} />
            </div>
            <div>
              <FieldLabel htmlFor={`${fieldId}-job-title`}>{t('applications.jobTitleField')}</FieldLabel>
              <RawInput id={`${fieldId}-job-title`} required value={form.job_title} onChange={(v) => setField('job_title', v)} placeholder={t('applications.jobTitlePlaceholder')} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor={`${fieldId}-job-url`}>{t('applications.jobUrl')}</FieldLabel>
            <RawInput id={`${fieldId}-job-url`} type="url" value={form.job_url ?? ''} onChange={(v) => setField('job_url', v)} placeholder="https://…" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor={`${fieldId}-status`}>{t('applications.status')}</FieldLabel>
              <RawSelect id={`${fieldId}-status`} value={form.status ?? ''} onChange={(v) => setField('status', v as ApplicationStatus)}>
                {STATUS_ORDER.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
              </RawSelect>
            </div>
            <div>
              <FieldLabel htmlFor={`${fieldId}-applied-on`}>{t('applications.appliedOn')}</FieldLabel>
              <RawInput id={`${fieldId}-applied-on`} type="date" value={form.applied_at ?? ''} onChange={(v) => setField('applied_at', v)} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor={`${fieldId}-follow-up`}>Follow-up reminder date</FieldLabel>
            <RawInput id={`${fieldId}-follow-up`} type="date" value={form.follow_up_date ?? ''} onChange={(v) => setField('follow_up_date', v)} />
          </div>
          <div>
            <FieldLabel htmlFor={`${fieldId}-notes`}>{t('applications.notes')}</FieldLabel>
            <textarea id={`${fieldId}-notes`} rows={3} value={form.notes ?? ''} onChange={(e) => setField('notes', e.target.value)}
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

export function KanbanCard({ app, onEdit, onDelete, onFollowup, onSelect }: {
  app: Application; onEdit: () => void; onDelete: () => void; onFollowup: () => void
  onSelect?: () => void
}) {
  const { i18n, t } = useTranslation()
  const [confirming, setConfirming] = useState(false)

  return (
    <div
      draggable
      onClick={onSelect}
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
              <button onClick={(e) => { e.stopPropagation(); onDelete(); setConfirming(false) }}
                className="text-xs text-red-400 px-1.5 py-0.5 rounded bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all">
                {t('common.delete')}
              </button>
              <button onClick={(e) => { e.stopPropagation(); setConfirming(false) }}
                className="p-0.5 text-white/30 hover:text-white transition-colors">
                <X className="h-3 w-3" />
              </button>
            </>
          ) : (
            <>
              <button onClick={(e) => { e.stopPropagation(); onEdit() }}
                className="p-1 rounded text-white/20 hover:text-white hover:bg-surface-3 transition-all">
                <Pencil className="h-3 w-3" />
              </button>
              <button onClick={(e) => { e.stopPropagation(); onFollowup() }}
                className="p-1 rounded text-white/20 hover:text-blue-400 hover:bg-blue-500/5 transition-all">
                <Mail className="h-3 w-3" />
              </button>
              <button onClick={(e) => { e.stopPropagation(); setConfirming(true) }}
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

export function KanbanColumn({ col, apps, onDrop, onEdit, onDelete, onFollowup, onSelect }: {
  col: typeof KANBAN_COLS[number]
  apps: Application[]
  onDrop: (id: string, status: ApplicationStatus) => void
  onEdit: (app: Application) => void
  onDelete: (id: string) => void
  onFollowup: (app: Application) => void
  onSelect?: (app: Application) => void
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
      <div className="flex items-center justify-between px-4 py-3 border-b border-edge flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className={clsx('h-1.5 w-1.5 rounded-full', col.dot)} />
          <span className={clsx('text-xs font-semibold', col.color)}>{statusLabels[col.status]}</span>
        </div>
        <span className="text-xs font-medium text-white/20 tabular-nums">{apps.length}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[80px]">
        {apps.map((app) => (
          <KanbanCard key={app.id} app={app}
            onSelect={() => onSelect?.(app)}
            onEdit={() => onEdit(app)}
            onDelete={() => onDelete(app.id)}
            onFollowup={() => onFollowup(app)}
          />
        ))}
      </div>
    </div>
  )
}

// ── Follow-up email modal ─────────────────────────────────────────────────────

export function FollowupEmailModal({ app, onClose }: { app: Application; onClose: () => void }) {
  const [result, setResult] = useState<{ subject: string; email_body: string; tone_note?: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const daysSince = app.applied_at
    ? Math.floor((Date.now() - new Date(app.applied_at).getTime()) / 86_400_000)
    : 7

  const mutation = useMutation({
    mutationFn: () =>
      analysesApi.followupEmail({
        company_name: app.company_name,
        job_title: app.job_title,
        days_since_applied: daysSince,
        notes: app.notes || undefined,
      }),
    onSuccess: (data) => setResult(data.result as { subject: string; email_body: string; tone_note?: string }),
    onError: () => toast.error('Failed to generate email'),
  })

  const copy = async () => {
    if (!result) return
    await navigator.clipboard.writeText(`Subject: ${result.subject}\n\n${result.email_body}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-surface-1 border border-edge shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between px-6 py-5 border-b border-edge">
          <div>
            <h2 className="text-base font-semibold text-white">Follow-up Email</h2>
            <p className="text-xs text-white/40 mt-0.5">{app.job_title} at {app.company_name}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-surface-2 transition-all">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          {!result ? (
            <>
              <p className="text-sm text-white/60">
                Generate a professional follow-up email for your application
                {daysSince > 0 ? ` (${daysSince} days ago)` : ''}.
              </p>
              <button
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2"
              >
                <Mail className="h-4 w-4" />
                {mutation.isPending ? 'Generating…' : 'Generate Follow-up Email'}
              </button>
            </>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                <p className="text-xs text-white/40 mb-1">Subject</p>
                <p className="text-sm font-medium text-white">{result.subject}</p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                <p className="text-xs text-white/40 mb-2">Body</p>
                <p className="text-sm text-white/70 whitespace-pre-line leading-relaxed">{result.email_body}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={copy}
                  className="flex-1 py-2.5 rounded-xl border border-white/[0.1] text-white/60 hover:text-white text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied!' : 'Copy email'}
                </button>
                <button
                  onClick={() => setResult(null)}
                  className="px-4 py-2.5 rounded-xl border border-white/[0.1] text-white/40 hover:text-white text-sm transition-colors"
                >
                  Regenerate
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── List row ──────────────────────────────────────────────────────────────────

export function ApplicationRow({ app, onEdit, onDelete }: {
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
            <button onClick={(e) => { e.stopPropagation(); onDelete(); setConfirming(false) }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-all">
              {t('common.delete')}
            </button>
            <button onClick={(e) => { e.stopPropagation(); setConfirming(false) }}
              className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-surface-3 transition-all">
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <>
            <button onClick={(e) => { e.stopPropagation(); onEdit() }} className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-surface-3 transition-all">
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); setConfirming(true) }} className="p-1.5 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/5 transition-all">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
