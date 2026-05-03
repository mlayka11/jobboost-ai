import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Linkedin, Copy, Check, Sparkles } from 'lucide-react'
import { analysesApi } from '../api/analyses'
import { Button } from '../components/ui/Button'
import { PageGrid, PageHero } from '../components/PageChrome'
import type { LinkedInOptimizeResult, Analysis } from '../types'

export function LinkedInOptimizerPage() {
  const [text, setText] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [result, setResult] = useState<LinkedInOptimizeResult | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () => analysesApi.linkedinOptimize(text, targetRole || undefined),
    onSuccess: (analysis: Analysis) => {
      setResult(analysis.result as unknown as LinkedInOptimizeResult)
      toast.success('LinkedIn optimization complete!')
    },
    onError: () => toast.error('Optimization failed. Please try again.'),
  })

  const copy = async (val: string, key: string) => {
    await navigator.clipboard.writeText(val)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  const scoreColor = (s: number) =>
    s >= 70 ? 'text-emerald-400' : s >= 40 ? 'text-amber-400' : 'text-red-400'

  return (
    <PageGrid wide>
      <PageHero
        eyebrow="Public signal studio"
        title="LinkedIn Optimizer"
        subtitle="Paste your LinkedIn profile text and get AI-powered improvements."
        icon={Linkedin}
        accent="#0a66c2"
        metrics={[
          { label: 'Profile text', value: `${text.length}/10000` },
          { label: 'Target role', value: targetRole.trim() ? 'Defined' : 'Optional' },
          { label: 'Score', value: result ? `${result.overall_score}/100` : '-' },
          { label: 'Keyword gaps', value: result?.keyword_gaps.length ?? 0 },
        ]}
      />

      <div className="surface-panel rounded-2xl p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-white/70 mb-1.5">Target role (optional)</label>
          <input
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Senior Product Manager at a SaaS company"
            className="w-full bg-black/20 border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-white/70 mb-1.5">
            Your LinkedIn profile <span className="text-white/30">(paste headline, about, experience…)</span>
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            placeholder="Copy your LinkedIn profile text here - headline, About section, experience descriptions, skills..."
            className="w-full bg-black/20 border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500/50 resize-none"
          />
          <p className="text-xs text-white/30 mt-1">{text.length} / 10000 chars</p>
        </div>
        <Button
          onClick={() => {
            if (!text.trim()) return toast.error('Paste your LinkedIn profile text first')
            mutation.mutate()
          }}
          loading={mutation.isPending}
          size="lg"
          className="w-full bg-[#0a66c2] hover:bg-[#0b72d7]"
        >
          <Sparkles className="h-4 w-4" />
          Optimize LinkedIn Profile
        </Button>
      </div>

      {result && (
        <div className="space-y-5">
          {/* Overall score */}
          <div className="surface-panel rounded-2xl p-6 flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="w-20 h-20 rounded-full border-4 border-violet-500/60 flex items-center justify-center flex-shrink-0">
              <span className="text-2xl font-bold text-white">{result.overall_score}</span>
            </div>
            <div className="space-y-3 flex-1">
              {Object.entries(result.section_scores).map(([section, score]) => (
                <div key={section}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-white/50 capitalize">{section}</span>
                    <span className={scoreColor(score)}>{score}/100</span>
                  </div>
                  <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${score}%`, background: score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Headline rewrite */}
          <div className="surface-panel rounded-2xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white/80">Improved Headline</h3>
              <button onClick={() => copy(result.headline_rewrite, 'headline')} className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-white/[0.06] transition-colors">
                {copied === 'headline' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="text-sm text-white/70 leading-relaxed">{result.headline_rewrite}</p>
          </div>

          {/* Summary rewrite */}
          <div className="surface-panel rounded-2xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white/80">Improved About Section</h3>
              <button onClick={() => copy(result.summary_rewrite, 'summary')} className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-white/[0.06] transition-colors">
                {copied === 'summary' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="text-sm text-white/70 leading-relaxed whitespace-pre-line">{result.summary_rewrite}</p>
          </div>

          {/* Keyword gaps */}
          {result.keyword_gaps.length > 0 && (
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-6">
              <h3 className="text-sm font-semibold text-amber-400 mb-3">Keyword Gaps</h3>
              <div className="flex flex-wrap gap-2">
                {result.keyword_gaps.map((k) => (
                  <span key={k} className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">{k}</span>
                ))}
              </div>
            </div>
          )}

          {/* Quick wins */}
          {result.quick_wins.length > 0 && (
            <div className="surface-panel rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-white/80 mb-3">Quick Wins</h3>
              <ul className="space-y-2">
                {result.quick_wins.map((tip, i) => (
                  <li key={i} className="flex gap-2 text-sm text-white/60">
                    <span className="text-violet-400 flex-shrink-0">→</span>{tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* SSR tips */}
          {result.ssr_tips.length > 0 && (
            <div className="rounded-2xl border border-[#0a66c2]/30 bg-[#0a66c2]/[0.06] p-6">
              <h3 className="text-sm font-semibold text-[#5ab4e8] mb-3">LinkedIn SEO Tips</h3>
              <ul className="space-y-2">
                {result.ssr_tips.map((tip, i) => (
                  <li key={i} className="flex gap-2 text-sm text-white/60">
                    <span className="text-[#5ab4e8] flex-shrink-0">→</span>{tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </PageGrid>
  )
}
