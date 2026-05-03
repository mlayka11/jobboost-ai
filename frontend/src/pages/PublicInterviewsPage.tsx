import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { interviewReportsApi } from '../api/interviewReports'
import { ExperienceBackground } from '../components/ExperienceBackground'
import { Sparkles, Search, ChevronDown, Users, Calendar, BookOpen, LogIn } from 'lucide-react'
import type { InterviewReportPublic } from '../types'

const DIFFICULTY_COLOR: Record<string, string> = {
  easy: 'text-emerald-400',
  medium: 'text-amber-400',
  hard: 'text-red-400',
}

const OUTCOME_COLOR: Record<string, string> = {
  offer: 'text-emerald-400',
  rejected: 'text-red-400',
  pending: 'text-sky-400',
  withdrew: 'text-white/40',
}

function ReportCard({ report }: { report: InterviewReportPublic }) {
  const [expanded, setExpanded] = useState(false)
  const date = report.interview_date
    ? new Date(report.interview_date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    : null

  return (
    <motion.div
      layout
      className="magnetic-card rounded-2xl bg-white/[0.035] border border-white/[0.08] hover:border-white/[0.14] transition-colors overflow-hidden"
    >
      <button
        className="w-full text-left p-5"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-sm font-bold text-white">{report.company_name}</span>
              <span className="text-white/25 text-xs">·</span>
              <span className="text-sm text-white/60">{report.job_title}</span>
            </div>
            <div className="flex items-center gap-3 text-xs flex-wrap">
              {report.difficulty && (
                <span className={`font-medium capitalize ${DIFFICULTY_COLOR[report.difficulty] ?? 'text-white/40'}`}>
                  {report.difficulty}
                </span>
              )}
              {report.outcome && (
                <span className={`font-medium capitalize ${OUTCOME_COLOR[report.outcome] ?? 'text-white/40'}`}>
                  {report.outcome}
                </span>
              )}
              {date && (
                <span className="flex items-center gap-1 text-white/25">
                  <Calendar className="h-3 w-3" />
                  {date}
                </span>
              )}
              <span className="flex items-center gap-1 text-white/25">
                <BookOpen className="h-3 w-3" />
                {report.questions.length} questions
              </span>
              {report.submitted_by && (
                <span className="flex items-center gap-1 text-white/25">
                  <Users className="h-3 w-3" />
                  {report.submitted_by}
                </span>
              )}
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-white/30 flex-shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 border-t border-white/[0.06] pt-4 space-y-2">
              <p className="text-xs font-semibold text-white/35 uppercase tracking-wider mb-3">
                Questions asked
              </p>
              <ol className="space-y-2">
                {report.questions.map((q, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-white/60">
                    <span className="text-white/20 text-xs font-mono w-5 flex-shrink-0 mt-0.5">{i + 1}.</span>
                    {q}
                  </li>
                ))}
              </ol>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export function PublicInterviewsPage() {
  const [search, setSearch] = useState('')
  const [company, setCompany] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [outcome, setOutcome] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const params = submitted ? { company, job: search, difficulty: difficulty || undefined, outcome: outcome || undefined } : {}

  const { data: reports = [], isLoading, refetch } = useQuery({
    queryKey: ['publicReports', params],
    queryFn: () => interviewReportsApi.searchPublic(params),
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    refetch()
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-surface-0">
      <ExperienceBackground />
      {/* Header */}
      <header className="relative z-10 border-b border-white/[0.06] bg-black/25 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center">
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-bold text-white text-sm">JobBoost AI</span>
          </Link>
          <Link
            to="/login"
            className="flex items-center gap-2 text-sm text-white/50 hover:text-white transition-colors"
          >
            <LogIn className="h-4 w-4" />
            Sign in to share your experience
          </Link>
        </div>
      </header>

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-12 space-y-10">
        {/* Hero */}
        <div className="text-center space-y-3">
          <h1 className="text-cinematic text-4xl font-black text-white sm:text-5xl">Interview Experiences</h1>
          <p className="text-white/40 max-w-lg mx-auto text-sm leading-relaxed">
            Real interview questions shared by the community. No sign-up needed to browse.
          </p>
          <div className="mx-auto grid max-w-2xl grid-cols-3 gap-3 pt-4">
            {[
              { label: 'Reports', value: reports.length },
              { label: 'Difficulty', value: difficulty || 'Any' },
              { label: 'Outcome', value: outcome || 'Any' },
            ].map((metric) => (
              <div key={metric.label} className="surface-panel rounded-xl p-3">
                <p className="text-lg font-black text-white">{metric.value}</p>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-white/28">{metric.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Search form */}
        <form onSubmit={handleSearch} className="surface-panel rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-white/40 mb-1.5">Job title or keyword</label>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="e.g. Software Engineer"
                className="w-full rounded-xl bg-black/20 border border-white/[0.08] px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-white/40 mb-1.5">Company</label>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Google"
                className="w-full rounded-xl bg-black/20 border border-white/[0.08] px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Difficulty', value: difficulty, onChange: setDifficulty, options: [['', 'Any difficulty'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']] },
              { label: 'Outcome', value: outcome, onChange: setOutcome, options: [['', 'Any outcome'], ['offer', 'Got offer'], ['rejected', 'Rejected'], ['pending', 'Pending'], ['withdrew', 'Withdrew']] },
            ].map(({ label, value, onChange, options }) => (
              <div key={label}>
                <label className="block text-xs font-medium text-white/40 mb-1.5">{label}</label>
                <div className="relative">
                  <select
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full appearance-none rounded-xl bg-black/20 border border-white/[0.08] px-3 py-2.5 pr-8 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all cursor-pointer"
                  >
                    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30 pointer-events-none" />
                </div>
              </div>
            ))}
          </div>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white transition-all"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
          >
            <Search className="h-4 w-4" />
            Search experiences
          </button>
        </form>

        {/* Results */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-2xl bg-white/[0.035] border border-white/[0.08] animate-pulse" />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="surface-panel rounded-2xl py-20 text-center">
            <Users className="h-12 w-12 text-white/[0.08] mx-auto mb-3" />
            <p className="text-white/40 text-sm">
              {submitted ? 'No reports matching your search' : 'Search above to browse interview experiences'}
            </p>
            <p className="text-white/20 text-xs mt-1">
              Or{' '}
              <Link to="/login" className="text-brand-400 hover:text-brand-300 transition-colors">
                sign in
              </Link>{' '}
              to share your own
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-white/25">{reports.length} experience{reports.length !== 1 ? 's' : ''} found</p>
            <motion.div layout className="space-y-3">
              {reports.map((r) => (
                <ReportCard key={r.id} report={r} />
              ))}
            </motion.div>
          </div>
        )}

        {/* CTA */}
        <div className="surface-panel rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-white">Had an interview recently?</p>
          <p className="text-xs text-white/40">Share your experience to help others prepare.</p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Share your experience
          </Link>
        </div>
      </div>
    </div>
  )
}
