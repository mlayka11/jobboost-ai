import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { interviewReportsApi, type InterviewReportCreate, type InterviewReport } from '../api/interviewReports'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageGrid, PageHero } from '../components/PageChrome'
import toast from 'react-hot-toast'
import {
  Building2, Search, Plus, X, Trash2, ChevronDown,
  Users, Calendar, MessageCircle, Globe,
} from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'
import { clsx } from 'clsx'

// ── Config ─────────────────────────────────────────────────────────────────────

const DIFFICULTY_VARIANT: Record<string, 'green' | 'yellow' | 'red'> = {
  easy: 'green', medium: 'yellow', hard: 'red',
}

const OUTCOME_VARIANT: Record<string, 'green' | 'red' | 'blue' | 'gray'> = {
  offer: 'green', rejected: 'red', pending: 'blue', withdrew: 'gray',
}

const OUTCOME_LABEL: Record<string, string> = {
  offer: 'Got Offer', rejected: 'Rejected', pending: 'Pending', withdrew: 'Withdrew',
}

// ── Submit modal ───────────────────────────────────────────────────────────────

function SubmitModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [form, setForm] = useState<InterviewReportCreate>({
    company_name: '',
    job_title: '',
    questions: [''],
    difficulty: '',
    outcome: '',
    interview_date: '',
    is_anonymous: true,
  })

  const set = (k: keyof InterviewReportCreate, v: unknown) =>
    setForm((f) => ({ ...f, [k]: v }))

  const setQuestion = (i: number, v: string) =>
    setForm((f) => {
      const qs = [...f.questions]
      qs[i] = v
      return { ...f, questions: qs }
    })

  const addQuestion = () => setForm((f) => ({ ...f, questions: [...f.questions, ''] }))

  const removeQuestion = (i: number) =>
    setForm((f) => ({ ...f, questions: f.questions.filter((_, idx) => idx !== i) }))

  const mut = useMutation({
    mutationFn: () => interviewReportsApi.create({
      ...form,
      difficulty: form.difficulty || undefined,
      outcome: form.outcome || undefined,
      interview_date: form.interview_date || undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['interview-reports'] })
      toast.success('Experience shared — merci !')
      onClose()
    },
    onError: () => toast.error('Failed to submit — check all fields'),
  })

  const inputCls = 'w-full rounded-xl bg-black/20 border border-white/[0.08] px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="surface-panel w-full max-w-xl rounded-2xl shadow-2xl animate-slide-up max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.08] flex-shrink-0">
          <h2 className="text-base font-semibold text-white">Share your interview experience</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-surface-2 transition-all">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); mut.mutate() }}
          className="overflow-y-auto p-6 space-y-5 flex-1"
        >
          {/* Company + Position */}
            <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5">Company *</label>
              <input required value={form.company_name} onChange={(e) => set('company_name', e.target.value)}
                placeholder="e.g. Google" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5">Position *</label>
              <input required value={form.job_title} onChange={(e) => set('job_title', e.target.value)}
                placeholder="e.g. Software Engineer" className={inputCls} />
            </div>
          </div>

          {/* Difficulty + Outcome */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5">Difficulty</label>
              <div className="relative">
                <select value={form.difficulty ?? ''} onChange={(e) => set('difficulty', e.target.value)}
                  className={inputCls + ' appearance-none pr-8 cursor-pointer'}>
                  <option value="">Not specified</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5">Outcome</label>
              <div className="relative">
                <select value={form.outcome ?? ''} onChange={(e) => set('outcome', e.target.value)}
                  className={inputCls + ' appearance-none pr-8 cursor-pointer'}>
                  <option value="">Not specified</option>
                  <option value="offer">Got Offer</option>
                  <option value="rejected">Rejected</option>
                  <option value="pending">Pending</option>
                  <option value="withdrew">Withdrew</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Interview date + anonymous */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5">Interview date</label>
              <input type="date" value={form.interview_date ?? ''} onChange={(e) => set('interview_date', e.target.value)}
                className={inputCls} />
            </div>
            <div className="flex items-end pb-0.5">
              <label className="flex items-center gap-3 cursor-pointer">
                <div
                  onClick={() => set('is_anonymous', !form.is_anonymous)}
                  className={clsx(
                    'w-10 h-5 rounded-full transition-colors relative flex-shrink-0',
                    form.is_anonymous ? 'bg-brand-500' : 'bg-surface-3',
                  )}
                >
                  <span className={clsx(
                    'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all',
                    form.is_anonymous ? 'left-5' : 'left-0.5',
                  )} />
                </div>
                <span className="text-sm text-white/60">Post anonymously</span>
              </label>
            </div>
          </div>

          {/* Questions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-white/50">Questions asked *</label>
              <button type="button" onClick={addQuestion}
                className="text-xs text-brand-400 hover:text-brand-300 transition-colors flex items-center gap-1">
                <Plus className="h-3 w-3" /> Add question
              </button>
            </div>
            <div className="space-y-2">
              {form.questions.map((q, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={q}
                    onChange={(e) => setQuestion(i, e.target.value)}
                    placeholder={`Question ${i + 1}…`}
                    className={clsx(inputCls, 'flex-1')}
                  />
                  {form.questions.length > 1 && (
                    <button type="button" onClick={() => removeQuestion(i)}
                      className="p-2.5 rounded-xl border border-edge text-white/30 hover:text-red-400 hover:border-red-500/20 transition-all flex-shrink-0">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <Button type="submit" loading={mut.isPending} className="flex-1">Share experience</Button>
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Report card ────────────────────────────────────────────────────────────────

function ReportCard({ report, onDelete }: { report: InterviewReport; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const date = report.interview_date
    ? new Date(report.interview_date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    : new Date(report.created_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })

  return (
    <div className="magnetic-card rounded-2xl border border-white/[0.08] bg-white/[0.035] overflow-hidden">
      {/* Card header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full text-left px-5 py-4 flex items-start gap-4"
      >
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-surface-3 flex items-center justify-center mt-0.5">
          <Building2 className="h-4 w-4 text-white/30" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-white">{report.company_name}</span>
            <span className="text-white/25 text-xs">·</span>
            <span className="text-sm text-white/60">{report.job_title}</span>
          </div>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {report.difficulty && (
              <Badge variant={DIFFICULTY_VARIANT[report.difficulty] ?? 'yellow'}>
                {report.difficulty}
              </Badge>
            )}
            {report.outcome && (
              <Badge variant={OUTCOME_VARIANT[report.outcome] ?? 'gray'}>
                {OUTCOME_LABEL[report.outcome] ?? report.outcome}
              </Badge>
            )}
            <span className="flex items-center gap-1 text-xs text-white/30">
              <MessageCircle className="h-3 w-3" />
              {report.questions.length} question{report.questions.length !== 1 ? 's' : ''}
            </span>
            <span className="flex items-center gap-1 text-xs text-white/30">
              <Calendar className="h-3 w-3" />
              {date}
            </span>
            {!report.is_anonymous && report.submitted_by && (
              <span className="flex items-center gap-1 text-xs text-white/30">
                <Users className="h-3 w-3" />
                {report.submitted_by}
              </span>
            )}
          </div>
        </div>
        <ChevronDown className={clsx(
          'h-4 w-4 text-white/30 transition-transform flex-shrink-0 mt-1',
          expanded && 'rotate-180',
        )} />
      </button>

      {/* Questions */}
      {expanded && (
        <div className="px-5 pb-5 border-t border-white/[0.08] pt-4 space-y-2">
          <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Questions asked</p>
          <ol className="space-y-2.5">
            {report.questions.map((q, i) => (
              <li key={i} className="flex gap-3 text-sm text-white/70 leading-relaxed">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-surface-3 text-white/40 text-xs flex items-center justify-center mt-0.5 font-medium">
                  {i + 1}
                </span>
                {q}
              </li>
            ))}
          </ol>

          {report.is_own && (
            <div className="pt-3 flex justify-end">
              {confirming ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/40">Delete your report?</span>
                  <button onClick={() => { onDelete(); setConfirming(false) }}
                    className="px-2.5 py-1 rounded-lg text-xs text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all">
                    Delete
                  </button>
                  <button onClick={() => setConfirming(false)}
                    className="p-1 text-white/30 hover:text-white transition-colors">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button onClick={() => setConfirming(true)}
                  className="flex items-center gap-1.5 text-xs text-white/30 hover:text-red-400 transition-colors">
                  <Trash2 className="h-3 w-3" /> Delete my report
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export function InterviewReportsPage() {
  const qc = useQueryClient()
  const [company, setCompany] = useState('')
  const [job, setJob] = useState('')
  const [searched, setSearched] = useState(false)
  const [showModal, setShowModal] = useState(false)

  const { data: reports = [], isLoading, refetch } = useQuery({
    queryKey: ['interview-reports', company, job],
    queryFn: () => interviewReportsApi.search(company, job),
    enabled: searched,
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => interviewReportsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['interview-reports'] })
      toast.success('Report deleted')
    },
    onError: () => toast.error('Failed to delete report'),
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearched(true)
    refetch()
  }

  const inputCls = 'flex-1 rounded-xl bg-black/20 border border-white/[0.08] px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all'

  return (
    <PageGrid>
      <PageHero
        eyebrow="Shared intelligence"
        title="Interview Experiences"
        subtitle="Real questions shared by the community - search by company or position"
        icon={MessageCircle}
        accent="#a78bfa"
        metrics={[
          { label: 'Reports found', value: reports.length },
          { label: 'Search state', value: searched ? 'Active' : 'Idle' },
          { label: 'Filters', value: [company, job].filter(Boolean).length },
          { label: 'Sharing', value: 'Open' },
        ]}
        actions={
          <>
          <Link
            to="/interviews"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-white/50 hover:text-white border border-edge hover:border-white/20 transition-all"
          >
            <Globe className="h-3.5 w-3.5" />
            Public feed
          </Link>
          <Button onClick={() => setShowModal(true)}>
            <Plus className="h-4 w-4" /> Share mine
          </Button>
          </>
        }
      />

      {/* Search */}
      <form onSubmit={handleSearch} className="surface-panel rounded-2xl p-5 space-y-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_1fr_auto]">
          <input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company name (e.g. Google, Stripe...)"
            className={inputCls}
          />
          <input
            value={job}
            onChange={(e) => setJob(e.target.value)}
            placeholder="Position (e.g. Software Engineer...)"
            className={inputCls}
          />
          <Button type="submit" loading={isLoading}>
            <Search className="h-4 w-4" />
            Search
          </Button>
        </div>
        <p className="text-xs text-white/30">Leave both fields empty to browse all recent reports</p>
      </form>

      {/* Results */}
      {searched && (
        isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-20 rounded-2xl border border-white/[0.08] bg-white/[0.035] animate-pulse" />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="surface-panel rounded-2xl">
            <EmptyState
              icon={MessageCircle}
              title="No reports found"
              description="Nobody has shared an experience for this search yet. Be the first!"
              action={{ label: 'Share your experience', onClick: () => setShowModal(true) }}
            />
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-white/30">{reports.length} report{reports.length !== 1 ? 's' : ''} found</p>
            {reports.map((r) => (
              <ReportCard key={r.id} report={r} onDelete={() => deleteMut.mutate(r.id)} />
            ))}
          </div>
        )
      )}

      {showModal && <SubmitModal onClose={() => setShowModal(false)} />}
    </PageGrid>
  )
}
