import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { documentsApi } from '../api/documents'
import { analysesApi } from '../api/analyses'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { ScoreRing } from '../components/ui/ScoreRing'
import type { InterviewPrepResult, AnswerEvalResult } from '../types'
import toast from 'react-hot-toast'
import { ChevronRight, RotateCcw, CheckCircle, Trophy } from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────────

interface Question {
  question: string
  category: string
  tip: string
  sample_answer_structure: string
}

interface SessionResult {
  question: Question
  answer: string
  eval: AnswerEvalResult
}

// ── Field helpers ──────────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-white/60 mb-2">{children}</label>
}

// ── Setup step ─────────────────────────────────────────────────────────────────

function Setup({ onStart }: { onStart: (questions: Question[], docId: string) => void }) {
  const [docId, setDocId] = useState('')
  const [jobDesc, setJobDesc] = useState('')
  const [numQ, setNumQ] = useState(5)
  const { t } = useTranslation()

  const { data: documents = [] } = useQuery({ queryKey: ['documents'], queryFn: documentsApi.list })

  const prepMut = useMutation({
    mutationFn: () => {
      if (!docId) throw new Error(t('interview.selectDocError'))
      if (!jobDesc.trim()) throw new Error(t('interview.enterJobDesc'))
      return analysesApi.interviewPrep(docId, jobDesc, numQ)
    },
    onSuccess: (analysis) => {
      const result = analysis.result as unknown as InterviewPrepResult
      onStart(result.questions, docId)
    },
    onError: (e: { message?: string; response?: { data?: { detail?: string } } }) => {
      toast.error(e.response?.data?.detail ?? e.message ?? t('interview.failedGenerate'))
    },
  })

  return (
    <div className="animate-fade-in max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">{t('interview.title')}</h1>
        <p className="text-white/40 text-sm mt-1">
          {t('interview.subtitle')}
        </p>
      </div>

      <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-5">
        <div>
          <FieldLabel>{t('interview.yourCv')}</FieldLabel>
          <select
            value={docId}
            onChange={(e) => setDocId(e.target.value)}
            className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
          >
            <option value="">{t('interview.chooseDocument')}</option>
            {documents.filter((d) => d.document_type === 'cv').map((d) => (
              <option key={d.id} value={d.id}>{d.filename}</option>
            ))}
          </select>
        </div>

        <div>
          <FieldLabel>{t('interview.jobDescription')}</FieldLabel>
          <textarea
            rows={6}
            value={jobDesc}
            onChange={(e) => setJobDesc(e.target.value)}
            placeholder={t('interview.jobDescPlaceholder')}
            className="w-full rounded-xl bg-surface-2 border border-edge px-4 py-3 text-sm text-white placeholder-white/20 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
          />
        </div>

        <div>
          <FieldLabel>{t('interview.questions', { count: numQ })}</FieldLabel>
          <input
            type="range"
            min={3}
            max={15}
            value={numQ}
            onChange={(e) => setNumQ(Number(e.target.value))}
            className="w-full mt-1"
          />
          <div className="flex justify-between text-xs text-white/30 mt-1">
            <span>{t('interview.quick', { count: 3 })}</span>
            <span>{t('interview.thorough', { count: 15 })}</span>
          </div>
        </div>

        <Button
          onClick={() => prepMut.mutate()}
          loading={prepMut.isPending}
          size="lg"
          className="w-full"
        >
          {prepMut.isPending ? t('interview.generatingQuestions') : t('interview.startInterview')}
        </Button>
      </div>
    </div>
  )
}

// ── Question step ──────────────────────────────────────────────────────────────

function QuestionStep({
  question, index, total, docId, onSubmit,
}: {
  question: Question
  index: number
  total: number
  docId: string
  onSubmit: (answer: string, evaluation: AnswerEvalResult) => void
}) {
  const [answer, setAnswer] = useState('')
  const [evalResult, setEvalResult] = useState<AnswerEvalResult | null>(null)
  const { t } = useTranslation()

  const evalMut = useMutation({
    mutationFn: () => {
      if (!answer.trim()) throw new Error(t('interview.writeAnswerFirst'))
      return analysesApi.evaluateAnswer(question.question, answer, docId)
    },
    onSuccess: (data) => setEvalResult(data),
    onError: (e: { message?: string; response?: { data?: { detail?: string } } }) => {
      toast.error(e.response?.data?.detail ?? e.message ?? t('interview.evaluationFailed'))
    },
  })

  const progress = ((index + 1) / total) * 100

  const categoryVariant: Record<string, 'blue' | 'yellow' | 'green' | 'purple'> = {
    behavioral: 'blue', technical: 'green', situational: 'yellow', motivational: 'purple',
  }

  return (
    <div className="animate-slide-up max-w-2xl space-y-5">
      {/* Progress header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/40">{t('interview.questionOf', { current: index + 1, total })}</span>
          <Badge variant={categoryVariant[question.category] ?? 'purple'}>{question.category}</Badge>
        </div>
        <div className="h-1.5 rounded-full bg-surface-3 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-brand transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Question */}
      <div className="rounded-2xl bg-surface-1 border border-edge p-6">
        <p className="text-lg font-semibold text-white mb-3 leading-snug">{question.question}</p>
        <p className="text-xs text-white/40">
          <span className="text-brand-400 font-medium">{t('interview.tip')}</span> {question.tip}
        </p>
        {!evalResult && (
          <p className="text-xs text-white/25 mt-1 leading-snug">{question.sample_answer_structure}</p>
        )}
      </div>

      {/* Answer area */}
      {!evalResult ? (
        <>
          <textarea
            rows={8}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder={t('interview.answerPlaceholder')}
            className="w-full rounded-2xl bg-surface-1 border border-edge px-5 py-4 text-sm text-white placeholder-white/20 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
          />
          <Button
            onClick={() => evalMut.mutate()}
            loading={evalMut.isPending}
            size="lg"
            className="w-full"
          >
            {evalMut.isPending ? t('interview.evaluating') : t('interview.submitAnswer')}
          </Button>
        </>
      ) : (
        <div className="rounded-2xl bg-surface-1 border border-edge p-6 space-y-5">
          <div className="flex items-start gap-5">
            <ScoreRing score={evalResult.score} size={80} label={t('interview.score')} />
            <div className="flex-1">
              <p className="text-sm text-white/70 leading-relaxed">{evalResult.feedback}</p>
            </div>
          </div>

          {evalResult.strengths?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2">{t('interview.strengths')}</p>
              <ul className="space-y-1.5">
                {evalResult.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-white/60">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {evalResult.improvements?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2">{t('interview.toImprove')}</p>
              <ul className="space-y-1.5">
                {evalResult.improvements.map((s, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-white/60">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {evalResult.improved_answer_hint && (
            <div className="p-4 rounded-xl bg-surface-2 border border-brand-500/15">
              <p className="text-xs font-semibold text-brand-400 mb-1.5">{t('interview.strongerAnswer')}</p>
              <p className="text-xs text-white/50 leading-relaxed">{evalResult.improved_answer_hint}</p>
            </div>
          )}

          <Button
            onClick={() => onSubmit(answer, evalResult)}
            size="lg"
            className="w-full"
          >
            {index + 1 < total ? (
              <>{t('interview.nextQuestion')} <ChevronRight className="h-4 w-4" /></>
            ) : (
              <>{t('interview.finishSession')} <CheckCircle className="h-4 w-4" /></>
            )}
          </Button>
        </div>
      )}
    </div>
  )
}

// ── Summary step ───────────────────────────────────────────────────────────────

function Summary({ results, onRestart }: { results: SessionResult[]; onRestart: () => void }) {
  const avg = Math.round(results.reduce((s, r) => s + r.eval.score, 0) / results.length)
  const { t } = useTranslation()

  const performance =
    avg >= 75 ? { msg: t('interview.excellentPerf'), color: 'text-emerald-400' } :
      avg >= 50 ? { msg: t('interview.goodPerf'), color: 'text-amber-400' } :
        { msg: t('interview.needsPractice'), color: 'text-red-400' }

  return (
    <div className="animate-slide-up max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Trophy className="h-6 w-6 text-amber-400" />
        <h2 className="text-2xl font-bold text-white">{t('interview.sessionComplete')}</h2>
      </div>

      <div className="rounded-2xl bg-surface-1 border border-edge p-6 flex items-center gap-6">
        <ScoreRing score={avg} size={90} label={t('interview.average')} />
        <div>
          <p className="text-white/60 text-sm mb-1">
            {t('interview.youAnswered').replace(/<1>|<\/1>/g, '').replace('{{count}}', String(results.length))}
          </p>
          <p className={`text-sm font-medium ${performance.color}`}>{performance.msg}</p>
        </div>
      </div>

      <div className="space-y-2.5">
        {results.map((r, i) => (
          <div
            key={i}
            className="flex items-center gap-4 p-4 rounded-2xl bg-surface-1 border border-edge hover:border-brand-500/20 transition-colors"
          >
            <ScoreRing score={r.eval.score} size={50} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white/80 truncate">{r.question.question}</p>
              <p className="text-xs text-white/30 mt-0.5 truncate">{r.eval.feedback}</p>
            </div>
            <Badge variant={r.eval.score >= 75 ? 'green' : r.eval.score >= 50 ? 'yellow' : 'red'}>
              {r.eval.score}%
            </Badge>
          </div>
        ))}
      </div>

      <Button onClick={onRestart} variant="outline" size="lg" className="w-full">
        <RotateCcw className="h-4 w-4" /> {t('interview.newSession')}
      </Button>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export function InterviewSimPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [docId, setDocId] = useState('')
  const [currentIdx, setCurrentIdx] = useState(0)
  const [results, setResults] = useState<SessionResult[]>([])
  const [done, setDone] = useState(false)

  const handleStart = (qs: Question[], dId: string) => {
    setQuestions(qs)
    setDocId(dId)
    setCurrentIdx(0)
    setResults([])
    setDone(false)
  }

  const handleAnswer = (answer: string, evaluation: AnswerEvalResult) => {
    const newResults = [...results, { question: questions[currentIdx], answer, eval: evaluation }]
    setResults(newResults)
    if (currentIdx + 1 >= questions.length) {
      setDone(true)
    } else {
      setCurrentIdx((i) => i + 1)
    }
  }

  const handleRestart = () => {
    setQuestions([])
    setDocId('')
    setCurrentIdx(0)
    setResults([])
    setDone(false)
  }

  if (questions.length === 0) return <Setup onStart={handleStart} />
  if (done) return <Summary results={results} onRestart={handleRestart} />

  return (
    <QuestionStep
      question={questions[currentIdx]}
      index={currentIdx}
      total={questions.length}
      docId={docId}
      onSubmit={handleAnswer}
    />
  )
}
