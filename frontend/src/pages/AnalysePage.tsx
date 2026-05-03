import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import { documentsApi } from '../api/documents'
import { analysesApi } from '../api/analyses'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { ScoreRing } from '../components/ui/ScoreRing'
import { PageGrid, PageHero } from '../components/PageChrome'
import { FileSearch, FileEdit, MessageSquare, Target, Zap, Copy, Check, Upload, Printer, FileCode, ChevronDown, Link2, Mail, Loader2, X, ScanText, Linkedin, Scale, GitMerge, ArrowRight } from 'lucide-react'
import type { Analysis, CVAnalysisResult, ColdEmailResult, CoverLetterResult, InterviewPrepResult, CVMatchResult } from '../types'
import { OutputLanguageSelect } from '../components/ui/OutputLanguageSelect'
import toast from 'react-hot-toast'
import { clsx } from 'clsx'
import type { AxiosError } from 'axios'

function fireConfetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  confetti({
    particleCount: 120,
    spread: 80,
    origin: { y: 0.55 },
    colors: ['#7c3aed', '#a78bfa', '#818cf8', '#c4b5fd', '#f1f0ff'],
    scalar: 1.1,
  })
  setTimeout(() => {
    confetti({
      particleCount: 60,
      spread: 100,
      origin: { y: 0.6, x: 0.2 },
      colors: ['#10b981', '#34d399'],
    })
    confetti({
      particleCount: 60,
      spread: 100,
      origin: { y: 0.6, x: 0.8 },
      colors: ['#f59e0b', '#fbbf24'],
    })
  }, 200)
}

// ── Tool config ────────────────────────────────────────────────────────────────

type Tool = 'cv_analysis' | 'cover_letter' | 'interview_prep' | 'cv_job_match' | 'cold_email'

// ── Form field helpers ────────────────────────────────────────────────────────

function FieldLabel({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <label className="block text-sm font-medium text-white/60 mb-2">
      {children}
      {hint && <span className="ml-1.5 text-white/30 font-normal">{hint}</span>}
    </label>
  )
}

function Select({ value, onChange, children }: {
  value: string; onChange: (v: string) => void; children: React.ReactNode
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl bg-surface-2 border border-edge px-4 py-2.5 pr-10 text-sm text-white
                   focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/50 transition-all cursor-pointer"
      >
        {children}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30 pointer-events-none" />
    </div>
  )
}

const JOB_DESC_MAX = 4000

function Textarea({ value, onChange, placeholder, rows = 5, maxLength }: {
  value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; maxLength?: number
}) {
  return (
    <div>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-3 text-sm text-white
                   placeholder-white/20 resize-none focus:outline-none focus:ring-2
                   focus:ring-brand-500/40 focus:border-brand-500/50 transition-all"
      />
      {maxLength && (
        <p className={`text-xs mt-1 text-right ${value.length >= maxLength ? 'text-amber-400' : 'text-white/25'}`}>
          {value.length}/{maxLength}
        </p>
      )}
    </div>
  )
}

// ── Result renderers ───────────────────────────────────────────────────────────

function ItemList({ title, items, dot }: { title: string; items: string[]; dot: string }) {
  if (!items?.length) return null
  return (
    <div>
      <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">{title}</p>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-white/70">
            <span className={`mt-1.5 h-1.5 w-1.5 rounded-full flex-shrink-0 ${dot}`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

function TagCloud({ title, items, variant }: { title: string; items: string[]; variant: 'green' | 'red' | 'purple' }) {
  if (!items?.length) return null
  return (
    <div>
      <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => <Badge key={item} variant={variant}>{item}</Badge>)}
      </div>
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const { t } = useTranslation()
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <Button variant="outline" size="sm" onClick={copy}>
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? t('common.copied') : t('common.copy')}
    </Button>
  )
}

function PrintButton() {
  const { t } = useTranslation()
  return (
    <Button variant="outline" size="sm" onClick={() => window.print()}>
      <Printer className="h-3.5 w-3.5" />
      {t('common.print')}
    </Button>
  )
}

function AnalysisResult({ analysis }: { analysis: Analysis }) {
  const { analysis_type, result } = analysis
  const { t } = useTranslation()

  if (analysis_type === 'cv_analysis') {
    const r = result as unknown as CVAnalysisResult
    return (
    <div id="print-area" className="surface-panel rounded-2xl p-6 space-y-6 animate-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">{t('analyse.cvResultTitle')}</h2>
          <PrintButton />
        </div>

        <div className="flex items-start gap-6">
          <ScoreRing score={r.overall_score} size={90} label={t('analyse.overall')} />
          <div className="flex-1">
            <p className="text-sm text-white/70 leading-relaxed">{r.summary}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { label: t('analyse.structure'), score: r.structure.score, feedback: r.structure.feedback },
            { label: t('analyse.clarity'), score: r.clarity.score, feedback: r.clarity.feedback },
          ].map(({ label, score, feedback }) => (
            <div key={label} className="flex items-center gap-3 p-4 rounded-xl bg-surface-2 border border-edge">
              <ScoreRing score={score} size={54} />
              <div>
                <p className="text-xs font-medium text-white/50 mb-1">{label}</p>
                <p className="text-xs text-white/60 leading-snug">{feedback}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ItemList title={t('analyse.strengths')} items={r.strengths} dot="bg-emerald-400" />
          <ItemList title={t('analyse.weaknesses')} items={r.weaknesses} dot="bg-red-400" />
          <ItemList title={t('analyse.actionItems')} items={r.action_items} dot="bg-brand-400" />
        </div>

        <div className="space-y-3">
          <TagCloud title={t('analyse.keywordsFound')} items={r.keywords.found} variant="green" />
          <TagCloud title={t('analyse.missingKeywords')} items={r.keywords.missing} variant="red" />
        </div>
      </div>
    )
  }

  if (analysis_type === 'cover_letter') {
    const r = result as unknown as CoverLetterResult
    return (
    <div id="print-area" className="surface-panel rounded-2xl p-6 space-y-4 animate-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">{t('analyse.generatedCoverLetter')}</h2>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                analysesApi.exportLatex(analysis.id).catch(() => toast.error('Export LaTeX échoué'))
              }
            >
              <FileCode className="h-3.5 w-3.5" />
              LaTeX
            </Button>
            <PrintButton />
            <CopyButton text={r.cover_letter} />
          </div>
        </div>
        <pre className="whitespace-pre-wrap text-sm text-white/70 leading-relaxed font-sans bg-surface-2 border border-edge rounded-xl p-5 max-h-96 overflow-y-auto">
          {r.cover_letter}
        </pre>
        {r.key_points_highlighted?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">{t('analyse.keyPointsHighlighted')}</p>
            <div className="flex flex-wrap gap-1.5">
              {r.key_points_highlighted.map((p) => <Badge key={p} variant="purple">{p}</Badge>)}
            </div>
          </div>
        )}
      </div>
    )
  }

  if (analysis_type === 'interview_prep') {
    const r = result as unknown as InterviewPrepResult
    const categoryVariant: Record<string, 'blue' | 'yellow' | 'green' | 'purple'> = {
      behavioral: 'blue', technical: 'green', situational: 'yellow', motivational: 'purple',
    }
    return (
    <div id="print-area" className="surface-panel rounded-2xl p-6 space-y-6 animate-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">{t('analyse.interviewPrepTitle')}</h2>
          <PrintButton />
        </div>
        <div className="space-y-3">
          {r.questions.map((q, i) => (
            <div key={i} className="p-4 rounded-xl bg-surface-2 border border-edge">
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="text-sm font-medium text-white flex-1">{q.question}</p>
                <Badge variant={categoryVariant[q.category] ?? 'purple'}>{q.category}</Badge>
              </div>
              <p className="text-xs text-white/50 mb-1"><span className="text-brand-400 font-medium">{t('analyse.tip')}</span> {q.tip}</p>
              <p className="text-xs text-white/30 leading-snug">{q.sample_answer_structure}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ItemList title={t('analyse.generalTips')} items={r.general_tips} dot="bg-emerald-400" />
          <ItemList title={t('analyse.topicsToPrepare')} items={r.topics_to_prepare} dot="bg-amber-400" />
        </div>
      </div>
    )
  }

  if (analysis_type === 'cv_job_match') {
    const r = result as unknown as CVMatchResult
    const color = r.match_score >= 75 ? 'green' : r.match_score >= 50 ? 'yellow' : 'red'
    return (
      <div id="print-area" className="surface-panel rounded-2xl p-6 space-y-5 animate-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">{t('analyse.cvJobMatch')}</h2>
          <PrintButton />
        </div>
        <div className="flex items-center gap-5">
          <ScoreRing score={r.match_score} size={90} label={t('analyse.match')} />
          <div>
            <Badge variant={color}>{r.verdict}</Badge>
            <p className="text-sm text-white/50 mt-2">
              {t('analyse.skillsMatched', { count: r.matched_skills.length })} · {t('analyse.skillsMissing', { count: r.missing_skills.length })}
            </p>
          </div>
        </div>
        <div className="space-y-4">
          <TagCloud title={t('analyse.matchedSkills')} items={r.matched_skills} variant="green" />
          <TagCloud title={t('analyse.missingSkills')} items={r.missing_skills} variant="red" />
          <ItemList title={t('analyse.gaps')} items={r.gaps} dot="bg-amber-400" />
          <ItemList title={t('analyse.recommendations')} items={r.recommendations} dot="bg-brand-400" />
        </div>
      </div>
    )
  }

  return (
    <div className="surface-panel rounded-2xl p-6">
      <pre className="text-xs text-white/40 overflow-auto">{JSON.stringify(result, null, 2)}</pre>
    </div>
  )
}

// ── Cold Email Result ──────────────────────────────────────────────────────────

function ColdEmailResultView({ result }: { result: ColdEmailResult }) {
  const { t } = useTranslation()
  return (
    <div id="print-area" className="surface-panel rounded-2xl p-6 space-y-5 animate-slide-up">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">Cold Outreach Email</h2>
        <div className="flex gap-2">
          <CopyButton text={`Subject: ${result.subject}\n\n${result.email_body}`} />
          <PrintButton />
        </div>
      </div>

      <div className="rounded-xl bg-surface-2 border border-edge p-4 space-y-1">
        <p className="text-xs font-semibold text-white/35 uppercase tracking-wider">Subject</p>
        <p className="text-sm font-medium text-white">{result.subject}</p>
      </div>

      <div className="rounded-xl bg-surface-2 border border-edge p-4">
        <p className="text-xs font-semibold text-white/35 uppercase tracking-wider mb-3">Email Body</p>
        <pre className="whitespace-pre-wrap text-sm text-white/70 leading-relaxed font-sans">{result.email_body}</pre>
      </div>

      {result.key_hooks?.length > 0 && (
        <ItemList title={t('analyse.strengths', 'Why this works')} items={result.key_hooks} dot="bg-emerald-400" />
      )}

      {result.follow_up_tip && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20">
          <span className="text-amber-400 text-lg leading-none">💡</span>
          <div>
            <p className="text-xs font-semibold text-amber-400 mb-0.5">Follow-up tip</p>
            <p className="text-xs text-white/60 leading-relaxed">{result.follow_up_tip}</p>
          </div>
        </div>
      )}
    </div>
  )
}

// ── URL Extractor ──────────────────────────────────────────────────────────────

function UrlExtractor({ onExtracted }: { onExtracted: (text: string) => void }) {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [visible, setVisible] = useState(false)

  const extract = async () => {
    if (!url.trim()) return
    setLoading(true)
    try {
      const result = await analysesApi.extractJobFromUrl(url.trim())
      if (result.job_description) {
        onExtracted(result.job_description)
        toast.success('Job description extracted!')
        setVisible(false)
        setUrl('')
      } else {
        toast.error('Could not extract job description from that URL')
      }
    } catch {
      toast.error('Failed to fetch the URL. Try copy-pasting the job description instead.')
    } finally {
      setLoading(false)
    }
  }

  if (!visible) {
    return (
      <button
        type="button"
        onClick={() => setVisible(true)}
        className="flex items-center gap-1.5 text-xs text-brand-400 hover:text-brand-300 transition-colors font-medium"
      >
        <Link2 className="h-3.5 w-3.5" />
        Import from URL
      </button>
    )
  }

  return (
    <div className="flex items-center gap-2 p-3 rounded-xl bg-brand-500/5 border border-brand-500/20">
      <Link2 className="h-4 w-4 text-brand-400 flex-shrink-0" />
      <input
        type="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && extract()}
        placeholder="https://linkedin.com/jobs/view/..."
        className="flex-1 bg-transparent text-sm text-white placeholder-white/25 focus:outline-none"
        autoFocus
      />
      {loading
        ? <Loader2 className="h-4 w-4 text-brand-400 animate-spin flex-shrink-0" />
        : (
          <div className="flex items-center gap-1">
            <button onClick={extract} className="px-2.5 py-1 rounded-lg text-xs font-medium text-white bg-brand-500 hover:bg-brand-400 transition-colors">
              Extract
            </button>
            <button onClick={() => setVisible(false)} className="p-1 text-white/30 hover:text-white transition-colors">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      }
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export function AnalysePage() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  const resultRef = useRef<HTMLDivElement>(null)
  const [activeTool, setActiveTool] = useState<Tool>('cv_analysis')
  const [docId, setDocId] = useState('')
  const [jobDesc, setJobDesc] = useState('')
  const [tone, setTone] = useState('professional')
  const [numQuestions, setNumQuestions] = useState(10)
  const [outputLanguage, setOutputLanguage] = useState('en')
  const [result, setResult] = useState<Analysis | null>(null)
  const [coldEmailResult, setColdEmailResult] = useState<ColdEmailResult | null>(null)

  const TOOLS: {
    id: Tool
    label: string
    desc: string
    icon: React.ElementType
    color: string
    bg: string
    accent: string
  }[] = [
      { id: 'cv_analysis',   label: t('analyse.cvAnalysis'),   icon: FileSearch,    desc: t('analyse.cvAnalysisDesc'),   color: 'text-brand-400',   bg: 'bg-brand-500/10',   accent: '#8b5cf6' },
      { id: 'cover_letter',  label: t('analyse.coverLetter'),  icon: FileEdit,      desc: t('analyse.coverLetterDesc'),  color: 'text-sky-400',     bg: 'bg-sky-500/10',     accent: '#38bdf8' },
      { id: 'interview_prep',label: t('analyse.interviewPrep'),icon: MessageSquare, desc: t('analyse.interviewPrepDesc'),color: 'text-emerald-400', bg: 'bg-emerald-500/10', accent: '#34d399' },
      { id: 'cv_job_match',  label: t('analyse.jobMatch'),     icon: Target,        desc: t('analyse.jobMatchDesc'),     color: 'text-amber-400',   bg: 'bg-amber-500/10',   accent: '#fbbf24' },
      { id: 'cold_email',    label: 'Cold Email',              icon: Mail,          desc: 'Write a cold outreach email to a recruiter',        color: 'text-pink-400',    bg: 'bg-pink-500/10',    accent: '#f472b6' },
    ]

  const { data: documents, isLoading: docsLoading } = useQuery({ queryKey: ['documents'], queryFn: documentsApi.list })
  const hasDocuments = !docsLoading && (documents?.length ?? 0) > 0

  const mutation = useMutation({
    mutationFn: async () => {
      if (!docId) throw new Error(t('analyse.selectDocError'))
      if (activeTool === 'cold_email') {
        const r = await analysesApi.generateColdEmail(docId, jobDesc, outputLanguage)
        return { _type: 'cold_email' as const, data: r }
      }
      const analysis = await (
        activeTool === 'cv_analysis' ? analysesApi.analyzeCV(docId, jobDesc || undefined, outputLanguage) :
        activeTool === 'cover_letter' ? analysesApi.generateCoverLetter(docId, jobDesc, tone, outputLanguage) :
        activeTool === 'interview_prep' ? analysesApi.interviewPrep(docId, jobDesc, numQuestions, outputLanguage) :
        analysesApi.cvJobMatch(docId, jobDesc, outputLanguage)
      )
      return { _type: 'analysis' as const, data: analysis }
    },
    onSuccess: (payload) => {
      if (payload._type === 'cold_email') {
        const analysis = payload.data as Analysis
        setColdEmailResult(analysis.result as unknown as ColdEmailResult)
        setResult(null)
        qc.invalidateQueries({ queryKey: ['analyses'] })
      } else {
        setResult(payload.data as Analysis)
        setColdEmailResult(null)
        qc.invalidateQueries({ queryKey: ['analyses'] })
      }
      toast.success(t('analyse.analysisComplete'))
      fireConfetti()
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
    },
    onError: (err: AxiosError<{ detail?: string }> & { message?: string }) => {
      const detail = err.response?.data?.detail ?? err.message ?? t('analyse.analysisFailed')
      toast.error(detail)
    },
  })

  const needsJobDesc = activeTool !== 'cv_analysis'

  return (
    <PageGrid>
      <PageHero
        eyebrow="AI tool bench"
        title={t('analyse.title')}
        subtitle={t('analyse.subtitle')}
        icon={FileSearch}
        accent="#a78bfa"
        metrics={[
          { label: 'Tool modes', value: TOOLS.length },
          { label: 'Documents', value: documents?.length ?? 0 },
          { label: 'Job context', value: `${JOB_DESC_MAX / 1000}k` },
          { label: 'Language', value: outputLanguage.toUpperCase() },
        ]}
        actions={
          <Link to="/documents">
            <Button size="sm" variant="outline">
              <Upload className="h-3.5 w-3.5" /> Sources
            </Button>
          </Link>
        }
      />

      {/* No documents empty state */}
      {!docsLoading && !hasDocuments && (
        <div className="surface-panel rounded-2xl p-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center mx-auto mb-4">
            <Upload className="h-6 w-6 text-brand-400" />
          </div>
          <p className="text-white font-semibold mb-1">{t('analyse.noDocsTitle')}</p>
          <p className="text-white/40 text-sm mb-5">{t('analyse.noDocsSub')}</p>
          <Link to="/documents">
            <Button variant="primary" size="sm">
              <Upload className="h-3.5 w-3.5" /> {t('analyse.uploadFirst')}
            </Button>
          </Link>
        </div>
      )}

      {/* Tool selector + form — only shown when user has documents */}
      {(docsLoading || hasDocuments) && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-stretch">
            {TOOLS.map(({ id, label, desc, icon: Icon, color, bg, accent }) => {
              const isActive = activeTool === id
              return (
                <button
                  key={id}
                  onClick={() => { setActiveTool(id); setResult(null); setColdEmailResult(null) }}
                  disabled={mutation.isPending}
                  className={clsx(
                    'text-left p-4 rounded-2xl border transition-all duration-200 flex flex-col',
                    'disabled:opacity-40 disabled:cursor-not-allowed',
                    isActive ? 'ring-1' : 'border-edge bg-surface-1 hover:bg-surface-2',
                  )}
                  style={isActive ? {
                    borderColor: `${accent}55`,
                    background: `${accent}0d`,
                    boxShadow: `0 0 0 1px ${accent}28`,
                  } : {}}
                >
                  <div
                    className={clsx('inline-flex items-center justify-center w-8 h-8 rounded-xl mb-3', !isActive && bg)}
                    style={isActive ? { background: `${accent}22` } : {}}
                  >
                    <Icon className={`h-4 w-4 ${color}`} />
                  </div>
                  <p className={`text-sm font-semibold mb-1 ${isActive ? 'text-white' : 'text-white/80'}`}>
                    {label}
                  </p>
                  <p className="text-xs text-white/30 leading-snug flex-1">{desc}</p>
                </button>
              )
            })}
          </div>

          {/* Form */}
          <div className="surface-panel rounded-2xl p-6 space-y-5">
            <div>
              <FieldLabel>{t('analyse.selectDocument')}</FieldLabel>
              <Select value={docId} onChange={setDocId}>
                <option value="">{t('analyse.chooseDocument')}</option>
                {documents?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.filename} ({d.document_type === 'cv' ? t('common.cv') : t('common.coverLetter')})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <FieldLabel hint={needsJobDesc ? t('analyse.required') : t('analyse.optionalHint')}>
                  {t('analyse.jobDescription')}
                </FieldLabel>
                <UrlExtractor onExtracted={(text) => setJobDesc(text)} />
              </div>
              <Textarea
                value={jobDesc}
                onChange={setJobDesc}
                placeholder={t('analyse.jobDescPlaceholder')}
                rows={5}
                maxLength={JOB_DESC_MAX}
              />
            </div>

            {activeTool === 'cover_letter' && (
              <div>
                <FieldLabel>{t('analyse.tone')}</FieldLabel>
                <Select value={tone} onChange={setTone}>
                  <option value="professional">{t('analyse.professional')}</option>
                  <option value="enthusiastic">{t('analyse.enthusiastic')}</option>
                  <option value="concise">{t('analyse.concise')}</option>
                </Select>
              </div>
            )}

            {activeTool === 'interview_prep' && (
              <div>
                <FieldLabel>{t('analyse.numQuestions', { count: numQuestions })}</FieldLabel>
                <input
                  type="range"
                  min={3}
                  max={20}
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  className="w-full mt-2"
                  style={{
                    background: `linear-gradient(to right, #8b5cf6 0%, #8b5cf6 ${Math.round(((numQuestions - 3) / 17) * 100)}%, rgba(255,255,255,0.08) ${Math.round(((numQuestions - 3) / 17) * 100)}%, rgba(255,255,255,0.08) 100%)`,
                  }}
                />
                <div className="flex justify-between text-xs text-white/30 mt-1">
                  <span>{t('analyse.quick', { count: 3 })}</span>
                  <span>{t('analyse.thorough', { count: 20 })}</span>
                </div>
              </div>
            )}

            <OutputLanguageSelect
              value={outputLanguage}
              onChange={setOutputLanguage}
              label={t('analyse.outputLanguage')}
            />

            <Button
              onClick={() => mutation.mutate()}
              loading={mutation.isPending}
              size="lg"
              className="w-full"
            >
              {!mutation.isPending && <Zap className="h-4 w-4" />}
              {mutation.isPending ? t('analyse.runningAnalysis') : t('analyse.runAnalysis')}
            </Button>
          </div>
        </>
      )}

      {/* ── Standalone AI tools ─────────────────────────────────────────────── */}
      <div>
        <p className="text-xs font-semibold text-white/30 uppercase tracking-wider mb-3">More AI Tools</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {([
            { to: '/ats-scanner',   icon: ScanText,  label: 'ATS Scanner',        desc: 'Check resume vs job ATS filters', color: 'text-orange-400', accent: '#fb923c' },
            { to: '/linkedin',      icon: Linkedin,  label: 'LinkedIn Optimizer', desc: 'Rewrite your LinkedIn profile',   color: 'text-sky-400',    accent: '#0a66c2' },
            { to: '/offer-compare', icon: Scale,     label: 'Offer Compare',      desc: 'AI-rank competing job offers',    color: 'text-lime-400',   accent: '#a3e635' },
            { to: '/cv-diff',       icon: GitMerge,  label: 'CV Diff',            desc: 'Compare two saved CV versions',   color: 'text-fuchsia-400',accent: '#c084fc' },
          ] as const).map(({ to, icon: Icon, label, desc, color, accent }) => (
            <Link
              key={to}
              to={to}
            className="surface-panel group flex flex-col gap-2 rounded-2xl p-4 transition-all hover:border-white/[0.18]"
            >
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${accent}18` }}>
                  <Icon className={`h-4 w-4 ${color}`} />
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-white/20 group-hover:text-white/50 transition-colors" />
              </div>
              <p className="text-sm font-semibold text-white/80">{label}</p>
              <p className="text-xs text-white/30 leading-snug">{desc}</p>
            </Link>
          ))}
        </div>
      </div>

      <div ref={resultRef}>
        <AnimatePresence mode="wait">
          {result && (
            <motion.div
              key={result.id}
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
            >
              <AnalysisResult analysis={result} />
            </motion.div>
          )}
          {coldEmailResult && (
            <motion.div
              key="cold-email"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
            >
              <ColdEmailResultView result={coldEmailResult} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageGrid>
  )
}
