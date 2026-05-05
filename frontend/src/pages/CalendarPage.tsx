import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { applicationsApi } from '../api/applications'
import { PageGrid, PageHero } from '../components/PageChrome'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import type { Application } from '../types'
import {
  CalendarDays, ChevronLeft, ChevronRight, Briefcase, Clock, X,
} from 'lucide-react'

// ── helpers ────────────────────────────────────────────────────────────────
function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}
function daysInMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
}
function toKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function parseKey(key: string) {
  const [y, m, dd] = key.split('-').map(Number)
  return new Date(y, m - 1, dd)
}

const STATUS_COLOR: Record<string, string> = {
  saved: '#64748b',
  applied: '#38bdf8',
  phone_screen: '#fbbf24',
  interview: '#a78bfa',
  offer: '#34d399',
  rejected: '#f87171',
  withdrawn: '#94a3b8',
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// ── sub-components ─────────────────────────────────────────────────────────
function AppPill({ app }: { app: Application }) {
  const color = STATUS_COLOR[app.status] ?? '#64748b'
  return (
    <div
      className="truncate rounded px-1.5 py-0.5 text-[10px] font-semibold"
      style={{ background: `${color}20`, color, borderLeft: `2px solid ${color}` }}
    >
      {app.company_name}
    </div>
  )
}

function DayCell({
  day,
  apps,
  isToday,
  isCurrentMonth,
  onSelect,
}: {
  day: string
  apps: Application[]
  isToday: boolean
  isCurrentMonth: boolean
  onSelect: (day: string, apps: Application[]) => void
}) {
  const d = parseKey(day)
  const num = d.getDate()
  const hasApps = apps.length > 0
  const extra = apps.length - 2

  return (
    <button
      onClick={() => hasApps && onSelect(day, apps)}
      className={[
        'relative flex h-24 flex-col gap-1 rounded-xl border p-2 text-left transition-all duration-150',
        isCurrentMonth ? 'border-white/[0.07] bg-white/[0.025]' : 'border-transparent bg-transparent opacity-40',
        hasApps ? 'cursor-pointer hover:border-white/20 hover:bg-white/[0.04]' : 'cursor-default',
        isToday ? 'border-sky-400/40 bg-sky-400/5' : '',
      ].join(' ')}
    >
      <span
        className={[
          'text-xs font-bold tabular-nums',
          isToday ? 'text-sky-300' : isCurrentMonth ? 'text-white/60' : 'text-white/20',
        ].join(' ')}
      >
        {num}
      </span>
      <div className="flex flex-col gap-0.5 overflow-hidden">
        {apps.slice(0, 2).map((a) => <AppPill key={a.id} app={a} />)}
        {extra > 0 && (
          <span className="text-[9px] font-semibold text-white/30">+{extra} more</span>
        )}
      </div>
    </button>
  )
}

function DayDrawer({
  day,
  apps,
  onClose,
}: {
  day: string
  apps: Application[]
  onClose: () => void
}) {
  const d = parseKey(day)
  const label = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      className="surface-panel w-72 flex-shrink-0 rounded-2xl p-5"
    >
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-bold text-white">{label}</p>
        <button onClick={onClose} className="rounded-lg p-1 text-white/30 hover:bg-white/[0.06] hover:text-white/70">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="space-y-3">
        {apps.map((app) => {
          const color = STATUS_COLOR[app.status] ?? '#64748b'
          return (
            <div
              key={app.id}
              className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3"
              style={{ borderLeftColor: color, borderLeftWidth: 3 }}
            >
              <p className="text-sm font-semibold text-white">{app.company_name}</p>
              <p className="text-xs text-white/45">{app.job_title}</p>
              <div className="mt-2 flex items-center gap-2">
                <Badge variant={app.status as any}>{app.status.replace('_', ' ')}</Badge>
              </div>
              {app.follow_up_date && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-amber-400/80">
                  <Clock className="h-3 w-3" />
                  Follow-up: {new Date(app.follow_up_date).toLocaleDateString()}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}

// ── main page ──────────────────────────────────────────────────────────────
export function CalendarPage() {
  const today = new Date()
  const [current, setCurrent] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState<{ day: string; apps: Application[] } | null>(null)

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: applicationsApi.list,
  })

  // Build a map: dateKey -> Application[]
  const byDate = useMemo(() => {
    const map: Record<string, Application[]> = {}
    for (const app of applications) {
      // applied_at events
      if (app.applied_at) {
        const k = app.applied_at.slice(0, 10)
        ;(map[k] ??= []).push(app)
      }
      // follow_up_date events (avoid double if same day)
      if (app.follow_up_date && app.follow_up_date.slice(0, 10) !== app.applied_at?.slice(0, 10)) {
        const k = app.follow_up_date.slice(0, 10)
        ;(map[k] ??= []).push(app)
      }
    }
    return map
  }, [applications])

  // Calendar grid
  const cells = useMemo(() => {
    const first = startOfMonth(current)
    const total = daysInMonth(current)
    // Monday-based: getDay() returns 0=Sun, shift to Mon=0
    let startDow = first.getDay() - 1
    if (startDow < 0) startDow = 6

    const prev = new Date(current.getFullYear(), current.getMonth() - 1, 1)
    const prevTotal = daysInMonth(prev)
    const grid: { key: string; currentMonth: boolean }[] = []

    for (let i = startDow - 1; i >= 0; i--) {
      const d = new Date(prev.getFullYear(), prev.getMonth(), prevTotal - i)
      grid.push({ key: toKey(d), currentMonth: false })
    }
    for (let i = 1; i <= total; i++) {
      const d = new Date(current.getFullYear(), current.getMonth(), i)
      grid.push({ key: toKey(d), currentMonth: true })
    }
    const remaining = 42 - grid.length
    const next = new Date(current.getFullYear(), current.getMonth() + 1, 1)
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(next.getFullYear(), next.getMonth(), i)
      grid.push({ key: toKey(d), currentMonth: false })
    }
    return grid
  }, [current])

  const todayKey = toKey(today)
  const totalThisMonth = cells
    .filter((c) => c.currentMonth)
    .reduce((acc, c) => acc + (byDate[c.key]?.length ?? 0), 0)
  const upcomingFollowups = applications.filter(
    (a) => a.follow_up_date && new Date(a.follow_up_date) >= today,
  ).length

  function prevMonth() {
    setCurrent(new Date(current.getFullYear(), current.getMonth() - 1, 1))
    setSelected(null)
  }
  function nextMonth() {
    setCurrent(new Date(current.getFullYear(), current.getMonth() + 1, 1))
    setSelected(null)
  }

  return (
    <PageGrid wide>
      <PageHero
        eyebrow="Timeline view"
        title="Job Calendar"
        subtitle="All your applications and follow-ups laid out by date"
        icon={CalendarDays}
        accent="#a78bfa"
        metrics={[
          { label: 'Total applications', value: applications.length },
          { label: 'This month', value: totalThisMonth },
          { label: 'Upcoming follow-ups', value: upcomingFollowups },
          { label: 'Active', value: applications.filter((a) => !['rejected', 'withdrawn'].includes(a.status)).length },
        ]}
        actions={
          <Link to="/applications">
            <Button variant="secondary" size="sm">
              <Briefcase className="h-3.5 w-3.5" />
              All applications
            </Button>
          </Link>
        }
      />

      <div className="flex gap-4">
        {/* Calendar */}
        <div className="surface-panel flex-1 rounded-2xl p-5">
          {/* Month nav */}
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base font-black text-white">
              {MONTH_NAMES[current.getMonth()]} {current.getFullYear()}
            </h2>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={prevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { setCurrent(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(null) }}>
                Today
              </Button>
              <Button variant="ghost" size="sm" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Day headers */}
          <div className="mb-2 grid grid-cols-7 gap-2">
            {DAY_NAMES.map((d) => (
              <div key={d} className="text-center text-[10px] font-bold uppercase tracking-widest text-white/25">
                {d}
              </div>
            ))}
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 35 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl bg-white/[0.03]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {cells.map(({ key, currentMonth }) => (
                <DayCell
                  key={key}
                  day={key}
                  apps={byDate[key] ?? []}
                  isToday={key === todayKey}
                  isCurrentMonth={currentMonth}
                  onSelect={(d, a) => setSelected({ day: d, apps: a })}
                />
              ))}
            </div>
          )}

          {/* Legend */}
          <div className="mt-4 flex flex-wrap gap-3">
            {Object.entries(STATUS_COLOR).map(([status, color]) => (
              <div key={status} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                <span className="text-[10px] text-white/30 capitalize">{status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Day drawer */}
        <AnimatePresence>
          {selected && (
            <DayDrawer
              day={selected.day}
              apps={selected.apps}
              onClose={() => setSelected(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </PageGrid>
  )
}
