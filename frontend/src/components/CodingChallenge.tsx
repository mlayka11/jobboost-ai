import { useState, useRef } from 'react'
import Editor from '@monaco-editor/react'
import '../monaco-setup'
import { analysesApi } from '../api/analyses'
import { Button } from './ui/Button'
import { Badge } from './ui/Badge'
import { ScoreRing } from './ui/ScoreRing'
import toast from 'react-hot-toast'
import { Play, Send, Lightbulb, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react'
import { clsx } from 'clsx'

// ── Types ──────────────────────────────────────────────────────────────────────

interface Example {
  input: string
  output: string
  explanation?: string
}

interface TestCase {
  input: string
  expected_output: string
}

export interface CodingProblem {
  title: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  description: string
  examples: Example[]
  constraints: string[]
  hints: string[]
  expected_topics: string[]
  starter_code: Record<string, string>
  test_cases: TestCase[]
}

interface CodeEvalResult {
  score: number
  verdict: string
  time_complexity: string
  space_complexity: string
  feedback: string
  strengths: string[]
  issues: string[]
  optimal_approach: string
  improved_code_hint: string
}

interface RunResult {
  stdout: string
  stderr: string
  code: number
}

// ── Constants ──────────────────────────────────────────────────────────────────

const LANGUAGES = [
  { id: 'python',     label: 'Python',     monaco: 'python' },
  { id: 'javascript', label: 'JavaScript', monaco: 'javascript' },
  { id: 'java',       label: 'Java',       monaco: 'java' },
  { id: 'cpp',        label: 'C++',        monaco: 'cpp' },
]

const DIFFICULTY_VARIANT: Record<string, 'green' | 'yellow' | 'red'> = {
  Easy: 'green',
  Medium: 'yellow',
  Hard: 'red',
}

// ── Problem panel ──────────────────────────────────────────────────────────────

function ProblemPanel({ problem }: { problem: CodingProblem }) {
  const [hintsOpen, setHintsOpen] = useState(false)

  return (
    <div className="h-full overflow-y-auto pr-2 space-y-5 text-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-bold text-white leading-snug">{problem.title}</h2>
        <Badge variant={DIFFICULTY_VARIANT[problem.difficulty] ?? 'yellow'}>{problem.difficulty}</Badge>
      </div>

      {/* Topics */}
      {problem.expected_topics?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {problem.expected_topics.map((t) => (
            <span key={t} className="px-2 py-0.5 rounded-md bg-surface-3 text-white/50 text-xs">{t}</span>
          ))}
        </div>
      )}

      {/* Description */}
      <p className="text-white/70 leading-relaxed whitespace-pre-line">{problem.description}</p>

      {/* Examples */}
      {problem.examples?.map((ex, i) => (
        <div key={i} className="rounded-xl bg-surface-2 border border-edge p-4 space-y-2">
          <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">Example {i + 1}</p>
          <div className="font-mono text-xs space-y-1">
            <p><span className="text-white/40">Input: </span><span className="text-white/80">{ex.input}</span></p>
            <p><span className="text-white/40">Output: </span><span className="text-emerald-400">{ex.output}</span></p>
          </div>
          {ex.explanation && <p className="text-xs text-white/40 leading-relaxed">{ex.explanation}</p>}
        </div>
      ))}

      {/* Constraints */}
      {problem.constraints?.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">Constraints</p>
          <ul className="space-y-1">
            {problem.constraints.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-white/50 font-mono">
                <span className="mt-1.5 h-1 w-1 rounded-full bg-white/20 flex-shrink-0" />
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Hints (collapsible) */}
      {problem.hints?.length > 0 && (
        <div className="rounded-xl border border-brand-500/20 bg-brand-500/5 overflow-hidden">
          <button
            onClick={() => setHintsOpen((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-brand-400"
          >
            <span className="flex items-center gap-1.5"><Lightbulb className="h-3 w-3" /> Hints ({problem.hints.length})</span>
            {hintsOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          {hintsOpen && (
            <div className="px-4 pb-4 space-y-2">
              {problem.hints.map((h, i) => (
                <p key={i} className="text-xs text-white/50 leading-relaxed">
                  <span className="text-brand-400 font-medium">#{i + 1} </span>{h}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

interface Props {
  problem: CodingProblem
  onFinish: () => void
}

export function CodingChallenge({ problem, onFinish }: Props) {
  const [language, setLanguage] = useState('python')
  const [code, setCode] = useState(problem.starter_code?.python ?? '')
  const [runResult, setRunResult] = useState<RunResult | null>(null)
  const [evalResult, setEvalResult] = useState<CodeEvalResult | null>(null)
  const [running, setRunning] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const editorRef = useRef<unknown>(null)

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang)
    setCode(problem.starter_code?.[lang] ?? '')
    setRunResult(null)
  }

  const handleRun = async () => {
    const stdin = problem.test_cases?.[0]?.input ?? ''
    setRunning(true)
    setRunResult(null)
    try {
      const res = await analysesApi.runCode(code, language, stdin)
      setRunResult(res)
    } catch {
      toast.error('Code execution failed')
    } finally {
      setRunning(false)
    }
  }

  const handleEvaluate = async () => {
    setEvaluating(true)
    try {
      const res = await analysesApi.evaluateCode({
        problem_title: problem.title,
        problem_description: problem.description,
        code,
        language,
        execution_result: runResult,
      })
      setEvalResult(res)
    } catch {
      toast.error('AI evaluation failed')
    } finally {
      setEvaluating(false)
    }
  }

  const monacoLang = LANGUAGES.find((l) => l.id === language)?.monaco ?? 'python'
  const passed = runResult?.code === 0 && !runResult?.stderr

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] gap-3 animate-fade-in">
      {/* Top bar */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              onClick={() => handleLanguageChange(l.id)}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                language === l.id
                  ? 'bg-brand-500/20 text-brand-300 border border-brand-500/30'
                  : 'text-white/40 hover:text-white/70 border border-transparent',
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCode(problem.starter_code?.[language] ?? '')}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button variant="outline" size="sm" onClick={handleRun} loading={running} disabled={running}>
            <Play className="h-3.5 w-3.5" /> Run
          </Button>
          <Button size="sm" onClick={handleEvaluate} loading={evaluating} disabled={evaluating || !runResult}>
            <Send className="h-3.5 w-3.5" /> Submit
          </Button>
        </div>
      </div>

      {/* Main layout: problem | editor */}
      <div className="flex flex-1 gap-3 min-h-0">
        {/* Problem panel */}
        <div className="w-2/5 rounded-2xl bg-surface-1 border border-edge p-5 flex-shrink-0 overflow-hidden">
          <ProblemPanel problem={problem} />
        </div>

        {/* Editor + results */}
        <div className="flex-1 flex flex-col gap-3 min-w-0">
          {/* Monaco */}
          <div className="flex-1 rounded-2xl overflow-hidden border border-edge">
            <Editor
              height="100%"
              language={monacoLang}
              value={code}
              onChange={(v) => setCode(v ?? '')}
              onMount={(editor) => { editorRef.current = editor }}
              theme="vs-dark"
              options={{
                fontSize: 13,
                fontFamily: 'JetBrains Mono, Fira Code, monospace',
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 16, bottom: 16 },
                lineNumbers: 'on',
                wordWrap: 'on',
                tabSize: 4,
              }}
            />
          </div>

          {/* Run result */}
          {runResult && (
            <div className={clsx(
              'flex-shrink-0 rounded-xl border px-4 py-3 font-mono text-xs',
              passed
                ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-300'
                : 'bg-red-500/5 border-red-500/20 text-red-300',
            )}>
              <div className="flex items-center gap-2 mb-1.5">
                <span className={clsx('font-semibold', passed ? 'text-emerald-400' : 'text-red-400')}>
                  {passed ? '✓ Passed' : '✗ Error'}
                </span>
                {!passed && <span className="text-white/30 text-xs">exit code {runResult.code}</span>}
              </div>
              {runResult.stdout && <pre className="whitespace-pre-wrap text-white/70">{runResult.stdout.slice(0, 800)}</pre>}
              {runResult.stderr && <pre className="whitespace-pre-wrap text-red-300 mt-1">{runResult.stderr.slice(0, 400)}</pre>}
              {!evalResult && passed && (
                <p className="mt-2 text-white/30 text-xs">Code ran successfully — click <strong>Submit</strong> for AI feedback</p>
              )}
            </div>
          )}

          {/* AI evaluation */}
          {evalResult && (
            <div className="flex-shrink-0 rounded-xl bg-surface-1 border border-edge p-4 space-y-3">
              <div className="flex items-center gap-4">
                <ScoreRing score={evalResult.score} size={56} />
                <div>
                  <Badge variant={evalResult.score >= 75 ? 'green' : evalResult.score >= 50 ? 'yellow' : 'red'}>
                    {evalResult.verdict}
                  </Badge>
                  <div className="flex gap-3 mt-1.5 text-xs text-white/40">
                    <span>Time: <span className="text-white/60">{evalResult.time_complexity}</span></span>
                    <span>Space: <span className="text-white/60">{evalResult.space_complexity}</span></span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-white/60 leading-relaxed">{evalResult.feedback}</p>
              {evalResult.issues?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-amber-400 mb-1">Issues</p>
                  {evalResult.issues.map((s, i) => (
                    <p key={i} className="text-xs text-white/40 flex gap-2"><span className="text-amber-400">·</span>{s}</p>
                  ))}
                </div>
              )}
              {evalResult.improved_code_hint && (
                <div className="px-3 py-2.5 rounded-lg bg-brand-500/5 border border-brand-500/15">
                  <p className="text-xs font-semibold text-brand-400 mb-1">Optimal approach</p>
                  <p className="text-xs text-white/40 leading-relaxed">{evalResult.improved_code_hint}</p>
                </div>
              )}
              <Button variant="outline" size="sm" className="w-full" onClick={onFinish}>
                Back to interview
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
