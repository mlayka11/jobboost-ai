import { lazy, Suspense, useState, useRef, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { analysesApi } from '../api/analyses'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { ScoreRing } from '../components/ui/ScoreRing'
import { PageGrid, PageHero } from '../components/PageChrome'
import type { CodingProblem } from '../components/CodingChallenge'
import type { InterviewPrepResult, AnswerEvalResult } from '../types'
import toast from 'react-hot-toast'
import { RotateCcw, Trophy, Send, Bot, User, Lightbulb, Code2, MessageSquare, Mic, MicOff } from 'lucide-react'
import { clsx } from 'clsx'
import { OutputLanguageSelect } from '../components/ui/OutputLanguageSelect'

type Mode = 'interview' | 'coding'
const CodingChallenge = lazy(() => import('../components/CodingChallenge').then((m) => ({ default: m.CodingChallenge })))

// ── Types ──────────────────────────────────────────────────────────────────────

interface Question {
  question: string
  category: string
  tip: string
  sample_answer_structure: string
}

type MessageRole = 'interviewer' | 'candidate' | 'feedback'

interface Message {
  id: string
  role: MessageRole
  content: string
  question?: Question
  eval?: AnswerEvalResult
  questionIndex?: number
}

// ── Category badge colours ─────────────────────────────────────────────────────

const CATEGORY_VARIANT: Record<string, 'blue' | 'yellow' | 'green' | 'purple'> = {
  behavioral: 'blue',
  technical: 'green',
  situational: 'yellow',
  motivational: 'purple',
}

// ── Typing indicator ───────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-2 w-2 rounded-full bg-white/30 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </div>
  )
}

// ── Interviewer bubble ─────────────────────────────────────────────────────────

function InterviewerBubble({ msg, total }: { msg: Message; total: number }) {
  const [showTip, setShowTip] = useState(false)
  const { t } = useTranslation()
  const q = msg.question!
  const idx = msg.questionIndex ?? 0

  return (
    <div className="flex items-start gap-3 animate-slide-up">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center mt-1">
        <Bot className="h-4 w-4 text-brand-400" />
      </div>
      <div className="flex-1 max-w-[85%] space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/30">{t('interview.questionOf', { current: idx + 1, total })}</span>
          <Badge variant={CATEGORY_VARIANT[q.category] ?? 'purple'}>{q.category}</Badge>
        </div>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 border border-edge px-5 py-4">
          <p className="text-sm text-white font-medium leading-relaxed">{q.question}</p>
        </div>
        <button
          onClick={() => setShowTip((v) => !v)}
          className="flex items-center gap-1.5 text-xs text-white/30 hover:text-brand-400 transition-colors"
        >
          <Lightbulb className="h-3 w-3" />
          {showTip ? t('interview.hideTip') : t('interview.showTip')}
        </button>
        {showTip && (
          <div className="px-4 py-2.5 rounded-xl bg-brand-500/5 border border-brand-500/15 text-xs text-white/50 leading-relaxed animate-fade-in">
            <span className="text-brand-400 font-medium">{t('interview.tip')} </span>
            {q.tip}
            <p className="mt-1 text-white/30">{q.sample_answer_structure}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Candidate bubble ───────────────────────────────────────────────────────────

function CandidateBubble({ msg }: { msg: Message }) {
  return (
    <div className="flex items-start gap-3 justify-end animate-slide-up">
      <div className="flex-1 max-w-[85%] flex flex-col items-end gap-1.5">
        <div className="rounded-2xl rounded-tr-sm bg-brand-600/20 border border-brand-500/20 px-5 py-4 w-full">
          <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{msg.content}</p>
        </div>
      </div>
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-surface-2 border border-edge flex items-center justify-center mt-1">
        <User className="h-4 w-4 text-white/50" />
      </div>
    </div>
  )
}

// ── Feedback bubble ────────────────────────────────────────────────────────────

function FeedbackBubble({ msg }: { msg: Message }) {
  const ev = msg.eval!
  const { t } = useTranslation()
  const scoreColor = ev.score >= 75 ? 'text-emerald-400' : ev.score >= 50 ? 'text-amber-400' : 'text-red-400'

  return (
    <div className="flex items-start gap-3 animate-slide-up">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center mt-1">
        <Bot className="h-4 w-4 text-emerald-400" />
      </div>
      <div className="flex-1 max-w-[85%] rounded-2xl rounded-tl-sm bg-surface-2 border border-edge px-5 py-4 space-y-4">
        <div className="flex items-center gap-3">
          <ScoreRing score={ev.score} size={52} />
          <p className={`text-sm font-semibold ${scoreColor}`}>
            {ev.score >= 75 ? t('interview.excellentAnswer') : ev.score >= 50 ? t('interview.goodAnswer') : t('interview.needsWork')}
          </p>
        </div>
        <p className="text-sm text-white/60 leading-relaxed">{ev.feedback}</p>

        {ev.strengths?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1.5">{t('interview.strengths')}</p>
            <ul className="space-y-1">
              {ev.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-white/50">
                  <span className="mt-1.5 h-1 w-1 rounded-full bg-emerald-400 flex-shrink-0" />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {ev.improvements?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1.5">{t('interview.toImprove')}</p>
            <ul className="space-y-1">
              {ev.improvements.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-white/50">
                  <span className="mt-1.5 h-1 w-1 rounded-full bg-amber-400 flex-shrink-0" />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {ev.improved_answer_hint && (
          <div className="px-4 py-3 rounded-xl bg-brand-500/5 border border-brand-500/15">
            <p className="text-xs font-semibold text-brand-400 mb-1">{t('interview.strongerAnswer')}</p>
            <p className="text-xs text-white/40 leading-relaxed">{ev.improved_answer_hint}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Setup ──────────────────────────────────────────────────────────────────────

const TOPIC_CHIPS = [
  'Python', 'JavaScript', 'TypeScript', 'React', 'Node.js',
  'Java', 'C++', 'Go', 'Rust', 'SQL',
  'System Design', 'Backend Engineer', 'Frontend Engineer', 'Full Stack', 'Data Engineer',
  'DevOps / CI-CD', 'Machine Learning', 'Algorithms & Data Structures',
]

const CODING_TOPIC_CHIPS = [
  'Arrays', 'Sliding Window', 'Two Pointers', 'Binary Search',
  'Dynamic Programming', 'Recursion & Backtracking', 'Greedy',
  'Linked Lists', 'Stacks & Queues', 'Trees & Binary Trees', 'Tries',
  'Graphs / DFS', 'Graphs / BFS', 'Heaps & Priority Queues',
  'Hash Maps & Sets', 'Sorting', 'Bit Manipulation', 'Math & Numbers',
]

interface SetupProps {
  onStartInterview: (questions: Question[]) => void
  onStartCoding: (problem: CodingProblem) => void
}

function Setup({ onStartInterview, onStartCoding }: SetupProps) {
  const [mode, setMode] = useState<Mode>('interview')
  const [topic, setTopic] = useState('')
  const [context, setContext] = useState('')
  const [numQ, setNumQ] = useState(8)
  const [codingTopic, setCodingTopic] = useState('')
  const [difficulty, setDifficulty] = useState('medium')
  const [outputLanguage, setOutputLanguage] = useState('en')
  const { t } = useTranslation()

  const interviewMut = useMutation({
    mutationFn: () => {
      if (!topic.trim()) throw new Error(t('interview.topicRequired'))
      return analysesApi.technicalInterview(topic.trim(), context.trim() || undefined, numQ, outputLanguage)
    },
    onSuccess: (analysis) => {
      const result = analysis.result as unknown as InterviewPrepResult
      onStartInterview(result.questions)
    },
    onError: (e: { message?: string; response?: { data?: { detail?: string } } }) => {
      toast.error(e.response?.data?.detail ?? e.message ?? t('interview.failedGenerate'))
    },
  })

  const codingMut = useMutation({
    mutationFn: () => {
      if (!codingTopic.trim()) throw new Error(t('interview.codingTopicRequired'))
      return analysesApi.generateCodingChallenge(codingTopic.trim(), difficulty)
    },
    onSuccess: (analysis) => {
      onStartCoding(analysis.result as unknown as CodingProblem)
    },
    onError: (e: { message?: string; response?: { data?: { detail?: string } } }) => {
      toast.error(e.response?.data?.detail ?? e.message ?? t('interview.generateFailed'))
    },
  })

  const isPending = interviewMut.isPending || codingMut.isPending

  return (
    <PageGrid>
      <PageHero
        eyebrow="Practice arena"
        title={t('interview.title')}
        subtitle={t('interview.subtitle')}
        icon={mode === 'interview' ? MessageSquare : Code2}
        accent={mode === 'interview' ? '#a78bfa' : '#34d399'}
        metrics={[
          { label: 'Mode', value: mode === 'interview' ? t('interview.modeInterviewLabel') : t('interview.modeCodingLabel') },
          { label: 'Topic', value: mode === 'interview' ? topic || '-' : codingTopic || '-' },
          { label: mode === 'interview' ? 'Questions' : 'Difficulty', value: mode === 'interview' ? numQ : difficulty },
          { label: 'Language', value: outputLanguage.toUpperCase() },
        ]}
      />

      {/* Mode selector */}
      <div className="grid grid-cols-2 gap-3">
        {([
          { id: 'interview' as Mode, icon: MessageSquare, label: t('interview.modeInterviewLabel'), desc: t('interview.modeInterviewDesc') },
          { id: 'coding'   as Mode, icon: Code2,         label: t('interview.modeCodingLabel'),    desc: t('interview.modeCodingDesc') },
        ] as const).map(({ id, icon: Icon, label, desc }) => (
          <button key={id} onClick={() => setMode(id)}
            className={clsx(
              'text-left p-4 rounded-2xl border transition-all flex flex-col gap-2',
              mode === id ? 'border-brand-500/40 bg-brand-500/5 ring-1 ring-brand-500/20' : 'border-white/[0.08] bg-white/[0.035] hover:border-brand-500/20',
            )}>
            <Icon className={clsx('h-5 w-5', mode === id ? 'text-brand-400' : 'text-white/30')} />
            <p className={clsx('text-sm font-semibold', mode === id ? 'text-white' : 'text-white/60')}>{label}</p>
            <p className="text-xs text-white/30 leading-snug">{desc}</p>
          </button>
        ))}
      </div>

      <div className="surface-panel rounded-2xl p-6 space-y-5">

        {/* ── INTERVIEW mode ── */}
        {mode === 'interview' && (<>
          {/* Topic input */}
          <div>
            <label className="block text-sm font-medium text-white/60 mb-2">
              {t('interview.topicLabel')}
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t('interview.topicPlaceholder')}
              className="w-full rounded-xl bg-black/20 border border-white/[0.08] px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
            />
          </div>

          {/* Quick chips */}
          <div className="flex flex-wrap gap-1.5">
            {TOPIC_CHIPS.map((chip) => (
              <button
                key={chip}
                onClick={() => setTopic(chip)}
                className={clsx(
                  'px-3 py-1 rounded-lg text-xs border transition-all',
                  topic === chip
                    ? 'bg-brand-500/20 border-brand-500/40 text-brand-300'
                    : 'border-edge text-white/40 hover:border-brand-500/30 hover:text-white/70',
                )}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Optional context */}
          <div>
            <label className="block text-sm font-medium text-white/60 mb-2">
              {t('interview.contextLabel')} <span className="text-white/30 font-normal">{t('interview.contextOptional')}</span>
            </label>
            <textarea
              rows={2}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder={t('interview.contextPlaceholder')}
              className="w-full rounded-xl bg-black/20 border border-white/[0.08] px-4 py-3 text-sm text-white placeholder-white/20 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
            />
          </div>

          {/* Num questions */}
          <div>
            <label className="block text-sm font-medium text-white/60 mb-2">
              {t('interview.questions', { count: numQ })}
            </label>
            <input type="range" min={3} max={15} value={numQ}
              onChange={(e) => setNumQ(Number(e.target.value))} className="w-full mt-1" />
            <div className="flex justify-between text-xs text-white/30 mt-1">
              <span>{t('interview.quick', { count: 3 })}</span>
              <span>{t('interview.thorough', { count: 15 })}</span>
            </div>
          </div>
        </>)}

        {/* ── CODING mode ── */}
        {mode === 'coding' && (<>
          <div>
            <label className="block text-sm font-medium text-white/60 mb-2">
              {t('interview.codingTopicLabel')}
            </label>
            <input
              type="text"
              value={codingTopic}
              onChange={(e) => setCodingTopic(e.target.value)}
              placeholder={t('interview.codingTopicPlaceholder')}
              className="w-full rounded-xl bg-black/20 border border-white/[0.08] px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/40 transition-all"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CODING_TOPIC_CHIPS.map((chip) => (
              <button
                key={chip}
                onClick={() => setCodingTopic(chip)}
                className={clsx(
                  'px-3 py-1 rounded-lg text-xs border transition-all',
                  codingTopic === chip
                    ? 'bg-brand-500/20 border-brand-500/40 text-brand-300'
                    : 'border-edge text-white/40 hover:border-brand-500/30 hover:text-white/70',
                )}
              >
                {chip}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-sm font-medium text-white/60 mb-2">{t('interview.difficultyLabel')}</label>
            <div className="flex gap-2">
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button key={d} onClick={() => setDifficulty(d)}
                  className={clsx(
                    'flex-1 py-2 rounded-xl text-sm font-medium border transition-all',
                    difficulty === d
                      ? d === 'easy'   ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : d === 'medium' ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                       : 'bg-red-500/15 border-red-500/30 text-red-300'
                      : 'border-edge text-white/30 hover:text-white/60',
                  )}>
                  {t(`interview.difficulty${d.charAt(0).toUpperCase()}${d.slice(1)}`)}
                </button>
              ))}
            </div>
          </div>
        </>)}

        {mode === 'interview' && (
          <OutputLanguageSelect
            value={outputLanguage}
            onChange={setOutputLanguage}
            label={t('interview.questionsLanguageLabel')}
          />
        )}

        <Button
          onClick={() => mode === 'interview' ? interviewMut.mutate() : codingMut.mutate()}
          loading={isPending} size="lg" className="w-full"
        >
          {isPending
            ? mode === 'interview' ? t('interview.generatingQuestions') : t('interview.generatingChallenge')
            : mode === 'interview' ? t('interview.startInterview') : t('interview.generateChallenge')
          }
        </Button>
      </div>
    </PageGrid>
  )
}

// ── Chat session ───────────────────────────────────────────────────────────────

function ChatSession({
  questions, docId, onFinish,
}: {
  questions: Question[]
  docId: string
  onFinish: (results: { question: Question; answer: string; eval: AnswerEvalResult }[]) => void
}) {
  const { t } = useTranslation()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'q-0',
      role: 'interviewer',
      content: questions[0].question,
      question: questions[0],
      questionIndex: 0,
    },
  ])
  const [currentQ, setCurrentQ] = useState(0)
  const [draft, setDraft] = useState('')
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [sessionResults, setSessionResults] = useState<{ question: Question; answer: string; eval: AnswerEvalResult }[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isEvaluating])

  const progress = ((currentQ + 1) / questions.length) * 100

  const submit = async () => {
    const answer = draft.trim()
    if (!answer || isEvaluating) return

    const candidateMsg: Message = { id: `a-${currentQ}`, role: 'candidate', content: answer }
    setMessages((prev) => [...prev, candidateMsg])
    setDraft('')
    setIsEvaluating(true)

    try {
      const ev = await analysesApi.evaluateAnswer(questions[currentQ].question, answer, docId)
      const feedbackMsg: Message = { id: `f-${currentQ}`, role: 'feedback', content: '', eval: ev }
      const newResults = [...sessionResults, { question: questions[currentQ], answer, eval: ev }]
      setSessionResults(newResults)
      setMessages((prev) => [...prev, feedbackMsg])

      const nextIdx = currentQ + 1
      if (nextIdx < questions.length) {
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: `q-${nextIdx}`,
              role: 'interviewer',
              content: questions[nextIdx].question,
              question: questions[nextIdx],
              questionIndex: nextIdx,
            },
          ])
          setCurrentQ(nextIdx)
          textareaRef.current?.focus()
        }, 600)
      } else {
        setTimeout(() => onFinish(newResults), 800)
      }
    } catch {
      toast.error(t('interview.evaluationFailed'))
      setMessages((prev) => prev.filter((m) => m.id !== candidateMsg.id))
      setDraft(answer)
    } finally {
      setIsEvaluating(false)
    }
  }

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      submit()
    }
  }

  const toggleVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      toast.error('Voice input not supported in this browser')
      return
    }
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }
    const recognition = new SR()
    recognition.continuous = true
    recognition.interimResults = false
    recognition.onresult = (e: any) => {
      const transcript = Array.from(e.results)
        .map((r: any) => r[0].transcript)
        .join(' ')
      setDraft((prev) => prev + (prev ? ' ' : '') + transcript)
    }
    recognition.onend = () => setIsListening(false)
    recognition.onerror = () => { setIsListening(false); toast.error('Voice recognition error') }
    recognition.start()
    recognitionRef.current = recognition
    setIsListening(true)
  }

  const answered = currentQ > 0 || messages.some((m) => m.role === 'candidate')

  return (
    <div className="flex h-[calc(100vh-8rem)] max-w-4xl flex-col animate-fade-in">
      {/* Progress bar */}
      <div className="surface-panel mb-4 flex-shrink-0 space-y-1.5 rounded-2xl p-4">
        <div className="flex justify-between text-xs text-white/30">
          <span>{t('interview.questionOf', { current: Math.min(currentQ + 1, questions.length), total: questions.length })}</span>
          {answered && <span>{Math.round(progress)}%</span>}
        </div>
        <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-brand transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-5 pr-1 pb-4">
        {messages.map((msg) => {
          if (msg.role === 'interviewer') return <InterviewerBubble key={msg.id} msg={msg} total={questions.length} />
          if (msg.role === 'candidate') return <CandidateBubble key={msg.id} msg={msg} />
          return <FeedbackBubble key={msg.id} msg={msg} />
        })}

        {isEvaluating && (
          <div className="flex items-start gap-3 animate-fade-in">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center mt-1">
              <Bot className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="rounded-2xl rounded-tl-sm bg-surface-2 border border-edge">
              <TypingDots />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className={clsx(
        'surface-panel flex-shrink-0 mt-3 rounded-2xl border transition-all',
        isEvaluating ? 'border-white/[0.08] opacity-60' : 'border-white/[0.08] focus-within:border-brand-500/40',
      )}>
        <textarea
          ref={textareaRef}
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKey}
          disabled={isEvaluating}
          placeholder={isEvaluating ? t('interview.evaluating') + '…' : t('interview.answerPlaceholder')}
          className="w-full bg-transparent px-5 pt-4 pb-2 text-sm text-white placeholder-white/20 resize-none focus:outline-none"
        />
        <div className="flex items-center justify-between px-4 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/20">⌘↵ {t('interview.toSend')}</span>
            <button
              type="button"
              onClick={toggleVoice}
              disabled={isEvaluating}
              className={clsx(
                'p-1.5 rounded-lg transition-colors disabled:opacity-40',
                isListening
                  ? 'text-red-400 bg-red-500/10 animate-pulse'
                  : 'text-white/20 hover:text-white/60 hover:bg-white/[0.05]',
              )}
              title={isListening ? 'Stop recording' : 'Voice input'}
            >
              {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
          </div>
          <Button
            onClick={submit}
            disabled={!draft.trim() || isEvaluating}
            loading={isEvaluating}
            size="sm"
          >
            <Send className="h-3.5 w-3.5" />
            {t('interview.send')}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ── Summary ────────────────────────────────────────────────────────────────────

function Summary({
  results,
  onRestart,
}: {
  results: { question: Question; answer: string; eval: AnswerEvalResult }[]
  onRestart: () => void
}) {
  const avg = Math.round(results.reduce((s, r) => s + r.eval.score, 0) / results.length)
  const { t } = useTranslation()

  const performance =
    avg >= 75
      ? { msg: t('interview.excellentPerf'), color: 'text-emerald-400' }
      : avg >= 50
        ? { msg: t('interview.goodPerf'), color: 'text-amber-400' }
        : { msg: t('interview.needsPractice'), color: 'text-red-400' }

  return (
    <PageGrid>
      <PageHero
        eyebrow="Debrief chamber"
        title={t('interview.sessionComplete')}
        subtitle={performance.msg}
        icon={Trophy}
        accent="#f59e0b"
        metrics={[
          { label: t('interview.average'), value: `${avg}%` },
          { label: t('interview.questionsAnswered'), value: results.length },
          { label: t('interview.strengths'), value: results.reduce((sum, r) => sum + (r.eval.strengths?.length ?? 0), 0) },
          { label: t('interview.toImprove'), value: results.reduce((sum, r) => sum + (r.eval.improvements?.length ?? 0), 0) },
        ]}
      />

      <div className="surface-panel rounded-2xl p-6 flex items-center gap-6">
        <ScoreRing score={avg} size={90} label={t('interview.average')} />
        <div>
          <p className="text-white/60 text-sm mb-1">{results.length} {t('interview.questionsAnswered')}</p>
          <p className={`text-sm font-medium ${performance.color}`}>{performance.msg}</p>
        </div>
      </div>

      <div className="space-y-2.5">
        {results.map((r, i) => (
          <div key={i} className="magnetic-card flex items-center gap-4 p-4 rounded-2xl border border-white/[0.08] bg-white/[0.035] hover:border-brand-500/20 transition-colors">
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
    </PageGrid>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export function InterviewSimPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [results, setResults] = useState<{ question: Question; answer: string; eval: AnswerEvalResult }[]>([])
  const [done, setDone] = useState(false)
  const [codingProblem, setCodingProblem] = useState<CodingProblem | null>(null)

  const handleStartInterview = (qs: Question[]) => {
    setQuestions(qs)
    setResults([])
    setDone(false)
    setCodingProblem(null)
  }

  const handleStartCoding = (problem: CodingProblem) => {
    setCodingProblem(problem)
    setQuestions([])
    setDone(false)
  }

  const handleFinish = (res: typeof results) => {
    setResults(res)
    setDone(true)
  }

  const handleRestart = () => {
    setQuestions([])
    setResults([])
    setDone(false)
    setCodingProblem(null)
  }

  if (codingProblem) {
    return (
      <Suspense fallback={<div className="min-h-[60vh] animate-pulse rounded-2xl bg-surface-1 border border-edge" />}>
        <CodingChallenge problem={codingProblem} onFinish={handleRestart} />
      </Suspense>
    )
  }
  if (questions.length === 0) return <Setup onStartInterview={handleStartInterview} onStartCoding={handleStartCoding} />
  if (done) return <Summary results={results} onRestart={handleRestart} />
  return <ChatSession questions={questions} docId="" onFinish={handleFinish} />
}
