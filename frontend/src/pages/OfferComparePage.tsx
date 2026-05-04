import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Trash2, Star, Scale } from 'lucide-react'
import { analysesApi } from '../api/analyses'
import { Button } from '../components/ui/Button'
import { PageGrid, PageHero } from '../components/PageChrome'
import type { OfferCompareResult } from '../types'
import { OfferBattleground } from '../components/OfferBattleground'

interface OfferFormItem {
  name: string
  salary: string
  location: string
  remote: string
  role_level: string
  equity: string
  benefits: string
  notes: string
}

const emptyOffer = (): OfferFormItem => ({
  name: '', salary: '', location: '', remote: '', role_level: '', equity: '', benefits: '', notes: '',
})

export function OfferComparePage() {
  const [offers, setOffers] = useState<OfferFormItem[]>([emptyOffer(), emptyOffer()])
  const [priorities, setPrioritiesRaw] = useState('compensation, growth, work-life balance')
  const [result, setResult] = useState<OfferCompareResult | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      analysesApi.compareOffers({
        offers: offers.map((o) => ({
          ...Object.fromEntries(Object.entries(o).filter(([, v]) => v.trim())),
        })) as Parameters<typeof analysesApi.compareOffers>[0]['offers'],
        priorities: priorities.split(',').map((p) => p.trim()).filter(Boolean),
    }),
    onSuccess: (data) => {
      setResult(data.result as unknown as OfferCompareResult)
      toast.success('Comparison complete!')
    },
    onError: () => toast.error('Comparison failed. Please try again.'),
  })

  const updateOffer = (i: number, field: keyof OfferFormItem, value: string) => {
    setOffers((prev) => prev.map((o, idx) => idx === i ? { ...o, [field]: value } : o))
  }

  const scoreColor = (s: number) =>
    s >= 70 ? 'text-emerald-400' : s >= 40 ? 'text-amber-400' : 'text-red-400'

  const scoreBar = (s: number) => (
    <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden mt-1">
      <div className="h-full rounded-full" style={{
        width: `${s}%`,
        background: s >= 70 ? '#10b981' : s >= 40 ? '#f59e0b' : '#ef4444',
      }} />
    </div>
  )

  return (
    <PageGrid wide>
      <PageHero
        eyebrow="Decision war room"
        title="Offer Comparison"
        subtitle="Compare up to 5 job offers objectively with AI coaching."
        icon={Scale}
        accent="#f59e0b"
        metrics={[
          { label: 'Offers loaded', value: offers.length },
          { label: 'Max offers', value: 5 },
          { label: 'Priorities', value: priorities.split(',').map((p) => p.trim()).filter(Boolean).length },
          { label: 'Winner', value: result?.recommendation ?? 'Pending' },
        ]}
      />

      {/* Priorities */}
      <div className="surface-panel rounded-2xl p-5">
        <label className="block text-sm font-medium text-white/70 mb-1.5">
          Your priorities <span className="text-white/30">(comma-separated, most important first)</span>
        </label>
        <input
          value={priorities}
          onChange={(e) => setPrioritiesRaw(e.target.value)}
          className="w-full bg-black/20 border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500/50"
          placeholder="compensation, growth, remote, work-life balance..."
        />
      </div>

      {/* Offer cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {offers.map((offer, i) => (
          <div key={i} className="magnetic-card rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white/40 uppercase tracking-wider">Offer {i + 1}</span>
              {offers.length > 2 && (
                <button
                  onClick={() => setOffers((prev) => prev.filter((_, idx) => idx !== i))}
                  className="p-1 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {([
              ['name', 'Company / Offer Name *'],
              ['salary', 'Salary / Compensation'],
              ['location', 'Location'],
              ['remote', 'Remote Policy'],
              ['role_level', 'Role Level'],
              ['equity', 'Equity'],
              ['benefits', 'Key Benefits'],
              ['notes', 'Notes'],
            ] as [keyof OfferFormItem, string][]).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs text-white/40 mb-1">{label}</label>
                <input
                  value={offer[field]}
                  onChange={(e) => updateOffer(i, field, e.target.value)}
                  className="w-full bg-black/20 border border-white/[0.08] rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-violet-500/50"
                />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        {offers.length < 5 && (
          <Button
            variant="secondary"
            onClick={() => setOffers((prev) => [...prev, emptyOffer()])}
          >
            <Plus className="h-4 w-4" />
            Add offer
          </Button>
        )}
        <Button
          onClick={() => {
            if (offers.some((o) => !o.name.trim())) return toast.error('Give each offer a name')
            mutation.mutate()
          }}
          loading={mutation.isPending}
          className="flex-1"
        >
          <Scale className="h-4 w-4" />
          Compare Offers
        </Button>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-5">
          <OfferBattleground result={result} />

          {/* Recommendation */}
          <div className="rounded-2xl border border-violet-500/30 bg-violet-500/[0.06] p-6 flex gap-4">
            <Star className="h-5 w-5 text-violet-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white mb-1">
                Recommendation: <span className="text-violet-300">{result.recommendation}</span>
              </p>
              <p className="text-sm text-white/60">{result.reasoning}</p>
            </div>
          </div>

          {/* Offer cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {result.offers.map((offer) => (
              <div
                key={offer.name}
                className={`magnetic-card rounded-2xl border p-5 space-y-4 ${offer.name === result.recommendation ? 'border-violet-500/40 bg-violet-500/[0.05]' : 'border-white/[0.08] bg-white/[0.035]'}`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-white">{offer.name}</h3>
                  <span className={`text-2xl font-bold ${scoreColor(offer.overall_score)}`}>{offer.overall_score}</span>
                </div>

                <div className="space-y-2">
                  {Object.entries(offer.scores).map(([key, score]) => (
                    <div key={key}>
                      <div className="flex justify-between text-xs text-white/40 mb-0.5">
                        <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                        <span className={scoreColor(score)}>{score}</span>
                      </div>
                      {scoreBar(score)}
                    </div>
                  ))}
                </div>

                {offer.pros.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-emerald-400 mb-1.5">Pros</p>
                    <ul className="space-y-1">
                      {offer.pros.map((p, i) => (
                        <li key={i} className="text-xs text-white/60 flex gap-1.5">
                          <span className="text-emerald-400">+</span>{p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {offer.cons.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-red-400 mb-1.5">Cons</p>
                    <ul className="space-y-1">
                      {offer.cons.map((c, i) => (
                        <li key={i} className="text-xs text-white/60 flex gap-1.5">
                          <span className="text-red-400">−</span>{c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {offer.red_flags.length > 0 && (
                  <div className="rounded-lg border border-red-500/20 bg-red-500/[0.05] p-3">
                    <p className="text-xs font-medium text-red-400 mb-1">Red Flags</p>
                    {offer.red_flags.map((f, i) => (
                      <p key={i} className="text-xs text-red-300/70">{f}</p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Negotiation tips */}
          {result.negotiation_tips.length > 0 && (
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-6">
              <h3 className="text-sm font-semibold text-amber-400 mb-3">Negotiation Tips</h3>
              <ul className="space-y-2">
                {result.negotiation_tips.map((t, i) => (
                  <li key={i} className="text-sm text-white/60 flex gap-2">
                    <span className="text-amber-400 flex-shrink-0">→</span>{t}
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
