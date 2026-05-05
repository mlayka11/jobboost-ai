import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { applicationsApi } from '../api/applications'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageGrid, PageHero } from '../components/PageChrome'
import type { Application } from '../types'
import {
  Bell, BellOff, Briefcase, CalendarClock, Check, Clock,
  AlertTriangle, CheckCircle2, Circle,
} from 'lucide-react'
import toast from 'react-hot-toast'

// ── helpers ─────────────────────────────────────────────────────────────────
function daysFromNow(dateStr?: string): number | null {
  if (!dateStr) return null
  const diff = new Date(dateStr).getTime() - Date.now()
  return Math.ceil(diff / 86_400_000)
}

function urgencyColor(days: number) {
  if (days < 0) return { text: 'text-red-400', bg: 'bg-red-400/10', border: 'border-red-400/20', label: 'Overdue' }
  if (days === 0) return { text: 'text-orange-400', bg: 'bg-orange-400/10', border: 'border-orange-400/20', label: 'Today' }
  if (days <= 2) return { text: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20', label: `In ${days}d` }
  return { text: 'text-sky-400', bg: 'bg-sky-400/10', border: 'border-sky-400/20', label: `In ${days}d` }
}

type Filter = 'all' | 'overdue' | 'upcoming' | 'done'

// ── ReminderCard ─────────────────────────────────────────────────────────────
function ReminderCard({
  app,
  onMarkDone,
  onSnooze,
}: {
  app: Application
  onMarkDone: (id: string) => void
  onSnooze: (id: string) => void
}) {
  const days = daysFromNow(app.follow_up_date)
  const urgency = days !== null ? urgencyColor(days) : null
  const isDone = ['rejected', 'withdrawn', 'offer'].includes(app.status)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={[
        'surface-panel rounded-2xl p-4 transition-all',
        isDone ? 'opacity-50' : '',
      ].join(' ')}
    >
      <div className="flex items-start gap-4">
        {/* Status icon */}
        <div className="mt-0.5 flex-shrink-0">
          {isDone ? (
            <CheckCircle2 className="h-5 w-5 text-green-400/60" />
          ) : days !== null && days < 0 ? (
            <AlertTriangle className="h-5 w-5 text-red-400" />
          ) : (
            <Circle className="h-5 w-5 text-white/20" />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-bold text-white truncate">{app.company_name}</p>
            <Badge variant={app.status as any}>{app.status.replace('_', ' ')}</Badge>
          </div>
          <p className="text-xs text-white/45 mt-0.5">{app.job_title}</p>

          {app.follow_up_date && urgency && (
            <div className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${urgency.bg} ${urgency.text} border ${urgency.border}`}>
              <Clock className="h-3 w-3" />
              Follow-up: {new Date(app.follow_up_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              <span className="ml-1 opacity-70">({urgency.label})</span>
            </div>
          )}

          {app.notes && (
            <p className="mt-2 text-xs text-white/30 line-clamp-2">{app.notes}</p>
          )}
        </div>

        {/* Actions */}
        {!isDone && (
          <div className="flex flex-shrink-0 flex-col gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onMarkDone(app.id)}
              className="text-[11px]"
            >
              <Check className="h-3 w-3" />
              Done
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSnooze(app.id)}
              className="text-[11px]"
            >
              <Clock className="h-3 w-3" />
              +3 days
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ── main page ────────────────────────────────────────────────────────────────
export function RemindersPage() {
  const [filter, setFilter] = useState<Filter>('all')
  const qc = useQueryClient()

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: applicationsApi.list,
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof applicationsApi.update>[1] }) =>
      applicationsApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['applications'] }),
  })

  // Only apps with follow-up dates or active status
  const withReminders = useMemo(() =>
    applications.filter((a) => a.follow_up_date),
    [applications],
  )

  const overdue = withReminders.filter((a) => {
    const d = daysFromNow(a.follow_up_date)
    return d !== null && d < 0 && !['rejected', 'withdrawn'].includes(a.status)
  })
  const upcoming = withReminders.filter((a) => {
    const d = daysFromNow(a.follow_up_date)
    return d !== null && d >= 0 && !['rejected', 'withdrawn', 'offer'].includes(a.status)
  })
  const done = withReminders.filter((a) => ['rejected', 'withdrawn', 'offer'].includes(a.status))

  const filtered = useMemo(() => {
    if (filter === 'overdue') return overdue
    if (filter === 'upcoming') return upcoming
    if (filter === 'done') return done
    return withReminders
  }, [filter, withReminders, overdue, upcoming, done])

  function handleMarkDone(id: string) {
    updateMut.mutate({ id, data: { status: 'withdrawn' } })
    toast.success('Marked as done')
  }

  function handleSnooze(id: string) {
    const app = applications.find((a) => a.id === id)
    if (!app?.follow_up_date) return
    const d = new Date(app.follow_up_date)
    d.setDate(d.getDate() + 3)
    updateMut.mutate({ id, data: { follow_up_date: d.toISOString().slice(0, 10) } })
    toast.success('Snoozed by 3 days')
  }

  const TABS: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: withReminders.length },
    { key: 'overdue', label: '🔴 Overdue', count: overdue.length },
    { key: 'upcoming', label: '🟡 Upcoming', count: upcoming.length },
    { key: 'done', label: '✅ Done', count: done.length },
  ]

  return (
    <PageGrid>
      <PageHero
        eyebrow="Stay on top"
        title="Reminders"
        subtitle="Track follow-ups and never miss an opportunity to reconnect"
        icon={Bell}
        accent="#fbbf24"
        metrics={[
          { label: 'Total reminders', value: withReminders.length },
          { label: 'Overdue', value: overdue.length },
          { label: 'Upcoming', value: upcoming.length },
          { label: 'Completed', value: done.length },
        ]}
        actions={
          <Link to="/applications">
            <Button variant="secondary" size="sm">
              <Briefcase className="h-3.5 w-3.5" />
              Manage applications
            </Button>
          </Link>
        }
      />

      {/* Overdue alert banner */}
      {overdue.length > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-400/20 bg-red-400/5 px-4 py-3">
          <AlertTriangle className="h-4 w-4 flex-shrink-0 text-red-400" />
          <p className="text-sm text-red-300">
            You have <span className="font-bold">{overdue.length}</span> overdue follow-up{overdue.length > 1 ? 's' : ''}.
            Don't let these slip away!
          </p>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={[
              'flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all',
              filter === tab.key
                ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                : 'border-white/[0.07] bg-white/[0.025] text-white/40 hover:text-white/60',
            ].join(' ')}
          >
            {tab.label}
            <span className={[
              'rounded-md px-1.5 py-0.5 text-[10px]',
              filter === tab.key ? 'bg-amber-400/20' : 'bg-white/[0.06]',
            ].join(' ')}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/[0.03]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-panel rounded-2xl py-20 text-center">
          <BellOff className="mx-auto mb-3 h-12 w-12 text-white/[0.06]" />
          <p className="text-sm font-medium text-white/30">No reminders in this category</p>
          <p className="mt-1 text-xs text-white/20">
            Add follow-up dates to your applications to see them here
          </p>
          <div className="mt-4">
            <Link to="/applications">
              <Button variant="secondary" size="sm">
                <CalendarClock className="h-3.5 w-3.5" />
                Go to applications
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((app) => (
              <ReminderCard
                key={app.id}
                app={app}
                onMarkDone={handleMarkDone}
                onSnooze={handleSnooze}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Tip */}
      <div className="surface-panel flex items-start gap-3 rounded-2xl p-4">
        <CalendarClock className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400/60" />
        <p className="text-xs leading-relaxed text-white/35">
          Tip: Set follow-up dates when you apply to a job. A good rule is to follow up after
          5–7 business days if you haven't heard back. Use the "+3 days" snooze if you need more time.
        </p>
      </div>
    </PageGrid>
  )
}
