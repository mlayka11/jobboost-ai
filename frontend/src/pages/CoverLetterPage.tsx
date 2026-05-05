import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { documentsApi } from '../api/documents'
import { analysesApi } from '../api/analyses'
import { Button } from '../components/ui/Button'
import { PageGrid, PageHero } from '../components/PageChrome'
import { Mail, Copy, Check, ChevronDown, Loader2, FileText, Sparkles, X } from 'lucide-react'
import toast from 'react-hot-toast'
import type { Analysis, CoverLetterResult } from '../types'

const TONES = [
  { value: 'professional', label: 'Professional' },
  { value: 'enthusiastic', label: 'Enthusiastic' },
  { value: 'concise', label: 'Concise' },
  { value: 'creative', label: 'Creative' },
]

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'es', label: 'Spanish' },
]

function Select({
  value,
  onChange,
  children,
}: {
  value: string
  onChange: (v: string) => void
  children: React.ReactNode
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 pr-10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40 transition-all cursor-pointer"
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
    </div>
  )
}

function CoverLetterOutput({ analysis }: { analysis: Analysis }) {
  const [copied, setCopied] = useState(false)
  const result = analysis.result as unknown as CoverLetterResult | null
  const letter = result?.cover_letter ?? ''

  function handleCopy() {
    navigator.clipboard.writeText(letter)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Copied to clipboard!')
  }

  if (!letter) {
    return (
      <div className="surface-panel rounded-2xl py-16 text-center">
        <Mail className="mx-auto mb-3 h-12 w-12 text-white/[0.08]" />
        <p className="text-sm text-white/30">No cover letter generated yet</p>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="surface-panel rounded-2xl p-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-purple-400" />
          <h3 className="text-sm font-bold text-white">Generated Cover Letter</h3>
        </div>
        <Button variant="secondary" size="sm" onClick={handleCopy}>
          {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied!' : 'Copy'}
        </Button>
      </div>

      {/* Tone used */}
      {result?.tone_used && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-purple-400/20 bg-purple-400/5 px-4 py-2">
          <span className="text-xs text-white/40">Tone used</span>
          <span className="ml-auto text-xs font-bold text-purple-300 capitalize">{result.tone_used}</span>
        </div>
      )}

      <div className="whitespace-pre-wrap rounded-xl border border-white/[0.06] bg-black/20 p-5 text-sm leading-relaxed text-white/80">
        {letter}
      </div>

      {result?.key_points_highlighted && result.key_points_highlighted.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-white/30">
            Key points highlighted
          </p>
          <div className="flex flex-wrap gap-2">
            {result.key_points_highlighted.map((point: string) => (
              <span
                key={point}
                className="rounded-full border border-purple-400/20 bg-purple-400/8 px-3 py-1 text-xs font-medium text-purple-300"
              >
                {point}
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}

// ── main page ──────────────────────────────────────────────────────────────
export function CoverLetterPage() {
  const [docId, setDocId] = useState('')
  const [jobDesc, setJobDesc] = useState('')
  const [tone, setTone] = useState('professional')
  const [lang, setLang] = useState('en')
  const [result, setResult] = useState<Analysis | null>(null)

  const { data: documents = [], isLoading: docsLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: documentsApi.list,
  })

  const cvDocs = documents.filter((d) => d.document_type === 'cv')

  const generateMut = useMutation({
    mutationFn: () =>
      analysesApi.generateCoverLetter(docId, jobDesc, tone, lang),
    onSuccess: (data) => {
      setResult(data)
      toast.success('Cover letter generated!')
    },
    onError: () => toast.error('Generation failed. Please try again.'),
  })

  const canSubmit = docId && jobDesc.trim().length > 30 && !generateMut.isPending

  return (
    <PageGrid>
      <PageHero
        eyebrow="AI Writing assistant"
        title="Cover Letter Generator"
        subtitle="Paste a job description and get a tailored cover letter in seconds"
        icon={Mail}
        accent="#c084fc"
        metrics={[
          { label: 'Your CVs', value: cvDocs.length },
          { label: 'Tones available', value: TONES.length },
          { label: 'Languages', value: LANGUAGES.length },
          { label: 'AI powered', value: '✓' },
        ]}
        actions={
          <Link to="/documents">
            <Button variant="secondary" size="sm">
              <FileText className="h-3.5 w-3.5" />
              Manage CVs
            </Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: inputs */}
        <div className="surface-panel space-y-5 rounded-2xl p-6">
          <h2 className="text-sm font-bold text-white">Configure</h2>

          {/* CV selector */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/30">
              Your CV
            </label>
            {docsLoading ? (
              <div className="h-10 animate-pulse rounded-xl bg-white/[0.04]" />
            ) : cvDocs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.08] p-4 text-center">
                <p className="text-xs text-white/30">No CV uploaded yet.</p>
                <Link to="/documents" className="mt-1 text-xs text-purple-400 hover:underline">
                  Upload one →
                </Link>
              </div>
            ) : (
              <Select value={docId} onChange={setDocId}>
                <option value="">Select a CV…</option>
                {cvDocs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.filename}
                  </option>
                ))}
              </Select>
            )}
          </div>

          {/* Tone */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/30">
              Tone
            </label>
            <Select value={tone} onChange={setTone}>
              {TONES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </div>

          {/* Language */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-white/30">
              Output language
            </label>
            <Select value={lang} onChange={setLang}>
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
          </div>

          {/* Job description */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-widest text-white/30">
                Job description
              </label>
              <span className="text-[10px] text-white/20">{jobDesc.length} / 4000</span>
            </div>
            <textarea
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value.slice(0, 4000))}
              placeholder="Paste the full job description here…"
              rows={8}
              className="w-full resize-none rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-purple-500/40 transition-all"
            />
          </div>

          <Button
            variant="primary"
            className="w-full justify-center"
            onClick={() => generateMut.mutate()}
            disabled={!canSubmit}
          >
            {generateMut.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate cover letter
              </>
            )}
          </Button>
        </div>

        {/* Right: output */}
        <div className="space-y-4">
          <AnimatePresence mode="wait">
            {generateMut.isPending ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="surface-panel flex flex-col items-center justify-center rounded-2xl py-24"
              >
                <Loader2 className="mb-4 h-8 w-8 animate-spin text-purple-400" />
                <p className="text-sm text-white/40">Writing your cover letter…</p>
                <p className="mt-1 text-xs text-white/20">This usually takes 5–15 seconds</p>
              </motion.div>
            ) : result ? (
              <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs text-white/30">Result</p>
                  <button
                    onClick={() => setResult(null)}
                    className="rounded-lg p-1 text-white/30 hover:text-white/60"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <CoverLetterOutput analysis={result} />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="surface-panel flex flex-col items-center justify-center rounded-2xl py-24"
              >
                <Mail className="mb-4 h-10 w-10 text-white/[0.06]" />
                <p className="text-sm text-white/25">Your cover letter will appear here</p>
                <p className="mt-1 text-xs text-white/15">Select a CV and paste a job description to start</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </PageGrid>
  )
}
