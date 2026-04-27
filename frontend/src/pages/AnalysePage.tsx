import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { documentsApi } from '../api/documents'
import { analysesApi } from '../api/analyses'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { ScoreRing } from '../components/ui/ScoreRing'
import { FileSearch, FileEdit, MessageSquare, Target, Zap, Copy, Check } from 'lucide-react'
import type { Analysis, CVAnalysisResult, CoverLetterResult, InterviewPrepResult, CVMatchResult } from '../types'
import toast from 'react-hot-toast'
import { clsx } from 'clsx'

// ── Tool config ────────────────────────────────────────────────────────────────

type Tool = 'cv_analysis' | 'cover_letter' | 'interview_prep' | 'cv_job_match'

const TOOLS: {
  id: Tool
  label: string
  desc: string
  icon: React.ElementType
  color: string
  bg: string
}[] = [
  { id: 'cv_analysis',    label: 'CV Analysis',     icon: FileSearch,    desc: 'Score your CV and get improvement tips',      color: 'text-brand-400',   bg: 'bg-brand-500/10' },
  { id: 'cover_letter',   label: 'Cover Letter',    icon: FileEdit,      desc: 'Generate a tailored cover letter',             color: 'text-sky-400',     bg: 'bg-sky-500/10' },
  { id: 'interview_prep', label: 'Interview Prep',  icon: MessageSquare, desc: 'Get personalized interview questions',         color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { id: 'cv_job_match',   label: 'Job Match',       icon: Target,        desc: 'Score how well your CV matches a job',         color: 'text-amber-400',   bg: 'bg-amber-500/10' },
]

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
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-2.5 text-sm text-white
                 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/50 transition-all"
    >
      {children}
    </select>
  )
}

function Textarea({ value, onChange, placeholder, rows = 5 }: {
  value: string; onChange: (v: string) => void; placeholder?: string; rows?: number
}) {
  return (
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-3 text-sm text-white
                 placeholder-white/20 resize-none focus:outline-none focus:ring-2
                 focus:ring-brand-500/40 focus:border-brand-500/50 transition-all"
    />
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
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <Button variant="outline" size="sm" onClick={copy}>
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied!' : 'Copy'}
    </Button>
  )
}

function AnalysisResult({ analysis }: { analysis: Analysis }) {
  const { analysis_type, result } = analysis

  if (analysis_type === 'cv_analysis') {
    const r = result as unknown as CVAnalysisResult
    return (
      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-6 animate-slide-up">
        <h2 className="text-base font-semibold text-white">CV Analysis Results</h2>

        <div className="flex items-start gap-6">
          <ScoreRing score={r.overall_score} size={90} label="Overall" />
          <div className="flex-1">
            <p className="text-sm text-white/70 leading-relaxed">{r.summary}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Structure', score: r.structure.score, feedback: r.structure.feedback },
            { label: 'Clarity', score: r.clarity.score, feedback: r.clarity.feedback },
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
          <ItemList title="Strengths"    items={r.strengths}    dot="bg-emerald-400" />
          <ItemList title="Weaknesses"   items={r.weaknesses}   dot="bg-red-400" />
          <ItemList title="Action items" items={r.action_items} dot="bg-brand-400" />
        </div>

        <div className="space-y-3">
          <TagCloud title="Keywords found"   items={r.keywords.found}   variant="green" />
          <TagCloud title="Missing keywords" items={r.keywords.missing} variant="red" />
        </div>
      </div>
    )
  }

  if (analysis_type === 'cover_letter') {
    const r = result as unknown as CoverLetterResult
    return (
      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-4 animate-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Generated Cover Letter</h2>
          <CopyButton text={r.cover_letter} />
        </div>
        <pre className="whitespace-pre-wrap text-sm text-white/70 leading-relaxed font-sans bg-surface-2 border border-edge rounded-xl p-5 max-h-96 overflow-y-auto">
          {r.cover_letter}
        </pre>
        {r.key_points_highlighted?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Key points highlighted</p>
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
      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-6 animate-slide-up">
        <h2 className="text-base font-semibold text-white">Interview Preparation</h2>
        <div className="space-y-3">
          {r.questions.map((q, i) => (
            <div key={i} className="p-4 rounded-xl bg-surface-2 border border-edge">
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="text-sm font-medium text-white flex-1">{q.question}</p>
                <Badge variant={categoryVariant[q.category] ?? 'purple'}>{q.category}</Badge>
              </div>
              <p className="text-xs text-white/50 mb-1"><span className="text-brand-400 font-medium">Tip:</span> {q.tip}</p>
              <p className="text-xs text-white/30 leading-snug">{q.sample_answer_structure}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ItemList title="General tips"       items={r.general_tips}       dot="bg-emerald-400" />
          <ItemList title="Topics to prepare"  items={r.topics_to_prepare}  dot="bg-amber-400" />
        </div>
      </div>
    )
  }

  if (analysis_type === 'cv_job_match') {
    const r = result as unknown as CVMatchResult
    const color = r.match_score >= 75 ? 'green' : r.match_score >= 50 ? 'yellow' : 'red'
    return (
      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-5 animate-slide-up">
        <h2 className="text-base font-semibold text-white">CV / Job Match</h2>
        <div className="flex items-center gap-5">
          <ScoreRing score={r.match_score} size={90} label="Match" />
          <div>
            <Badge variant={color}>{r.verdict}</Badge>
            <p className="text-sm text-white/50 mt-2">
              {r.matched_skills.length} skills matched · {r.missing_skills.length} missing
            </p>
          </div>
        </div>
        <div className="space-y-4">
          <TagCloud title="Matched skills"  items={r.matched_skills}  variant="green" />
          <TagCloud title="Missing skills"  items={r.missing_skills}  variant="red" />
          <ItemList title="Gaps"            items={r.gaps}            dot="bg-amber-400" />
          <ItemList title="Recommendations" items={r.recommendations} dot="bg-brand-400" />
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl bg-surface-1 border border-edge p-6">
      <pre className="text-xs text-white/40 overflow-auto">{JSON.stringify(result, null, 2)}</pre>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export function AnalysePage() {
  const qc = useQueryClient()
  const [activeTool, setActiveTool] = useState<Tool>('cv_analysis')
  const [docId, setDocId] = useState('')
  const [jobDesc, setJobDesc] = useState('')
  const [tone, setTone] = useState('professional')
  const [numQuestions, setNumQuestions] = useState(10)
  const [result, setResult] = useState<Analysis | null>(null)

  const { data: documents } = useQuery({ queryKey: ['documents'], queryFn: documentsApi.list })

  const mutation = useMutation({
    mutationFn: async () => {
      if (!docId) throw new Error('Please select a document')
      switch (activeTool) {
        case 'cv_analysis':    return analysesApi.analyzeCV(docId, jobDesc || undefined)
        case 'cover_letter':   return analysesApi.generateCoverLetter(docId, jobDesc, tone)
        case 'interview_prep': return analysesApi.interviewPrep(docId, jobDesc, numQuestions)
        case 'cv_job_match':   return analysesApi.cvJobMatch(docId, jobDesc)
      }
    },
    onSuccess: (data) => {
      setResult(data)
      qc.invalidateQueries({ queryKey: ['analyses'] })
      toast.success('Analysis complete!')
    },
    onError: (err: { message?: string; response?: { data?: { detail?: string } } }) => {
      toast.error(err.response?.data?.detail ?? err.message ?? 'Analysis failed')
    },
  })

  const needsJobDesc = activeTool !== 'cv_analysis'

  return (
    <div className="animate-fade-in max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">AI Analysis</h1>
        <p className="text-white/40 text-sm mt-1">Choose a tool, select a document, and let the AI do the work.</p>
      </div>

      {/* Tool selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {TOOLS.map(({ id, label, desc, icon: Icon, color, bg }) => (
          <button
            key={id}
            onClick={() => { setActiveTool(id); setResult(null) }}
            className={clsx(
              'text-left p-4 rounded-2xl border transition-all duration-150',
              activeTool === id
                ? 'border-brand-500/40 bg-brand-500/5 ring-1 ring-brand-500/20'
                : 'border-edge bg-surface-1 hover:border-brand-500/20 hover:bg-surface-2',
            )}
          >
            <div className={`inline-flex items-center justify-center w-8 h-8 rounded-xl ${bg} mb-3`}>
              <Icon className={`h-4 w-4 ${color}`} />
            </div>
            <p className={`text-sm font-semibold mb-1 ${activeTool === id ? 'text-white' : 'text-white/80'}`}>
              {label}
            </p>
            <p className="text-xs text-white/30 leading-snug">{desc}</p>
          </button>
        ))}
      </div>

      {/* Form */}
      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-5">
        <div>
          <FieldLabel>Select document</FieldLabel>
          <Select value={docId} onChange={setDocId}>
            <option value="">— choose a document —</option>
            {documents?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.filename} ({d.document_type === 'cv' ? 'CV' : 'Cover Letter'})
              </option>
            ))}
          </Select>
        </div>

        <div>
          <FieldLabel hint={needsJobDesc ? '(required)' : '(optional — improves results)'}>
            Job description
          </FieldLabel>
          <Textarea
            value={jobDesc}
            onChange={setJobDesc}
            placeholder="Paste the full job description here…"
            rows={5}
          />
        </div>

        {activeTool === 'cover_letter' && (
          <div>
            <FieldLabel>Tone</FieldLabel>
            <Select value={tone} onChange={setTone}>
              <option value="professional">Professional</option>
              <option value="enthusiastic">Enthusiastic</option>
              <option value="concise">Concise</option>
            </Select>
          </div>
        )}

        {activeTool === 'interview_prep' && (
          <div>
            <FieldLabel>Number of questions — {numQuestions}</FieldLabel>
            <input
              type="range"
              min={3}
              max={20}
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="w-full mt-1"
            />
            <div className="flex justify-between text-xs text-white/30 mt-1">
              <span>3 quick</span>
              <span>20 thorough</span>
            </div>
          </div>
        )}

        <Button
          onClick={() => mutation.mutate()}
          loading={mutation.isPending}
          size="lg"
          className="w-full"
        >
          {!mutation.isPending && <Zap className="h-4 w-4" />}
          {mutation.isPending ? 'Running analysis…' : 'Run Analysis'}
        </Button>
      </div>

      {result && <AnalysisResult analysis={result} />}
    </div>
  )
}
