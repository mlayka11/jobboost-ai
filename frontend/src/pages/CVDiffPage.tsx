import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { GitBranch } from 'lucide-react'
import { cvBuilderApi } from '../api/cvBuilder'
import { Button } from '../components/ui/Button'
import { PageGrid, PageHero } from '../components/PageChrome'
import type { SavedCV, CVBuilderData } from '../types'

function diffValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) !== JSON.stringify(b)
}


export function CVDiffPage() {
  const [idA, setIdA] = useState('')
  const [idB, setIdB] = useState('')
  const [showDiff, setShowDiff] = useState(false)

  const { data: savedCVs = [] } = useQuery<SavedCV[]>({
    queryKey: ['saved-cvs'],
    queryFn: cvBuilderApi.listSaved,
  })

  const { data: diff, isLoading } = useQuery({
    queryKey: ['cv-diff', idA, idB],
    queryFn: () => cvBuilderApi.diffCVs(idA, idB),
    enabled: showDiff && !!idA && !!idB && idA !== idB,
  })

  const cvA: CVBuilderData | undefined = diff?.cv_a?.data
  const cvB: CVBuilderData | undefined = diff?.cv_b?.data

  const scalarFields: (keyof CVBuilderData)[] = [
    'full_name', 'email', 'phone', 'location', 'linkedin', 'github', 'website', 'summary',
  ]

  const changedCount = diff && cvA && cvB
    ? scalarFields.filter((f) => diffValue(cvA[f], cvB[f])).length
      + (diffValue(cvA.skills, cvB.skills) ? 1 : 0)
      + (diffValue(cvA.experience, cvB.experience) ? 1 : 0)
      + (diffValue(cvA.education, cvB.education) ? 1 : 0)
    : 0

  return (
    <PageGrid wide>
      <PageHero
        eyebrow="Career version control"
        title="CV Diff Viewer"
        subtitle="Compare any two saved CV versions side by side."
        icon={GitBranch}
        accent="#22d3ee"
        metrics={[
          { label: 'Saved CVs', value: savedCVs.length },
          { label: 'Version A', value: idA ? 'Selected' : '-' },
          { label: 'Version B', value: idB ? 'Selected' : '-' },
          { label: 'Changed sections', value: changedCount },
        ]}
      />

      <div className="surface-panel rounded-2xl p-6 space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Version A (base)</label>
            <select
              value={idA}
              onChange={(e) => { setIdA(e.target.value); setShowDiff(false) }}
              className="w-full bg-black/20 border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50"
            >
              <option value="">- select -</option>
              {savedCVs.map((cv) => (
                <option key={cv.id} value={cv.id} disabled={cv.id === idB}>{cv.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5">Version B (compare to)</label>
            <select
              value={idB}
              onChange={(e) => { setIdB(e.target.value); setShowDiff(false) }}
              className="w-full bg-black/20 border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50"
            >
              <option value="">- select -</option>
              {savedCVs.map((cv) => (
                <option key={cv.id} value={cv.id} disabled={cv.id === idA}>{cv.name}</option>
              ))}
            </select>
          </div>
        </div>
        <Button
          onClick={() => setShowDiff(true)}
          disabled={!idA || !idB || idA === idB}
          size="lg"
          className="w-full"
        >
          <GitBranch className="h-4 w-4" />
          Compare
        </Button>
      </div>

      {isLoading && (
        <div className="surface-panel flex h-32 items-center justify-center rounded-2xl">
          <p className="text-white/30 text-sm">Loading diff...</p>
        </div>
      )}

      {diff && cvA && cvB && (
        <div className="space-y-5">
          {/* Summary bar */}
          <div className={`rounded-2xl border p-4 flex items-center gap-4 ${changedCount > 0 ? 'border-amber-500/30 bg-amber-500/[0.06]' : 'border-emerald-500/30 bg-emerald-500/[0.06]'}`}>
            <span className="text-2xl font-bold text-white">{changedCount}</span>
            <div>
              <p className="text-sm font-semibold text-white">
                {changedCount > 0 ? `${changedCount} section${changedCount > 1 ? 's' : ''} changed` : 'No differences'}
              </p>
              <p className="text-xs text-white/40">
                {diff.cv_a.name} vs {diff.cv_b.name}
              </p>
            </div>
          </div>

          {/* Column headers */}
          <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-white/40 uppercase tracking-wider px-1">
            <span>{diff.cv_a.name}</span>
            <span>{diff.cv_b.name}</span>
          </div>

          {/* Scalar fields */}
          {scalarFields.map((field) => {
            const a = cvA[field] as string | undefined
            const b = cvB[field] as string | undefined
            if (!a && !b) return null
            const changed = diffValue(a, b)
            return (
              <div key={field} className={`rounded-2xl border bg-white/[0.025] p-4 ${changed ? 'border-amber-500/20' : 'border-white/[0.06]'}`}>
                <p className="text-xs font-medium text-white/40 capitalize mb-2">{field.replace(/_/g, ' ')}</p>
                <div className="grid grid-cols-2 gap-4">
                  <p className={`text-sm ${changed ? 'text-red-300/80' : 'text-white/60'} break-words`}>{a || '-'}</p>
                  <p className={`text-sm ${changed ? 'text-emerald-300/80' : 'text-white/60'} break-words`}>{b || '-'}</p>
                </div>
              </div>
            )
          })}

          {/* Skills */}
          {(cvA.skills.length > 0 || cvB.skills.length > 0) && (() => {
            const changed = diffValue(cvA.skills, cvB.skills)
            const added = cvB.skills.filter((s) => !cvA.skills.includes(s))
            const removed = cvA.skills.filter((s) => !cvB.skills.includes(s))
            return (
              <div className={`rounded-2xl border bg-white/[0.025] p-4 ${changed ? 'border-amber-500/20' : 'border-white/[0.06]'}`}>
                <p className="text-xs font-medium text-white/40 mb-2">Skills</p>
                {changed ? (
                  <div className="space-y-2">
                    {removed.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {removed.map((s) => <span key={s} className="px-2 py-0.5 rounded bg-red-500/15 border border-red-500/20 text-xs text-red-300 line-through">{s}</span>)}
                      </div>
                    )}
                    {added.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {added.map((s) => <span key={s} className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/20 text-xs text-emerald-300">+ {s}</span>)}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {cvA.skills.map((s) => <span key={s} className="px-2 py-0.5 rounded bg-white/[0.04] text-xs text-white/50">{s}</span>)}
                  </div>
                )}
              </div>
            )
          })()}

          {/* Experience count */}
          {diffValue(cvA.experience.length, cvB.experience.length) && (
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.03] p-4">
              <p className="text-xs font-medium text-white/40 mb-2">Experience entries</p>
              <div className="grid grid-cols-2 gap-4">
                <p className="text-sm text-red-300/80">{cvA.experience.length} entries</p>
                <p className="text-sm text-emerald-300/80">{cvB.experience.length} entries</p>
              </div>
            </div>
          )}
        </div>
      )}
    </PageGrid>
  )
}
