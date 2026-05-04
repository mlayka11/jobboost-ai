import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import {
  ArrowRight, BarChart3, BrainCircuit, Briefcase, CheckCircle2, ChevronRight, Clock,
  FileText, GitCompare, Languages, Linkedin, Menu, MessageSquare, ScanText,
  ShieldCheck, Sparkles, Target, TrendingUp, X, Zap,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { ExperienceBackground } from '../components/ExperienceBackground'
import { CareerUniverse } from '../components/CareerUniverse'

const tools = [
  { label: 'CV Studio', icon: FileText, color: '#60a5fa' },
  { label: 'ATS Scan', icon: ScanText, color: '#fb923c' },
  { label: 'Pipeline', icon: Briefcase, color: '#fbbf24' },
  { label: 'Interview', icon: MessageSquare, color: '#34d399' },
  { label: 'LinkedIn', icon: Linkedin, color: '#0a66c2' },
  { label: 'CV Diff', icon: GitCompare, color: '#c084fc' },
]

const dossierRows = [
  ['Stripe', 'Frontend Platform', 'Interview', 86, '#fbbf24'],
  ['Notion', 'Product Engineer', 'Follow-up today', 78, '#38bdf8'],
  ['Ramp', 'React Engineer', 'CV needs Docker', 64, '#f87171'],
]

const signalCards = [
  {
    title: 'ATS heatmap',
    value: '91',
    label: 'pass score',
    color: '#fb923c',
    icon: ScanText,
    lines: ['React', 'FastAPI', 'Docker', 'CI/CD'],
  },
  {
    title: 'Interview pulse',
    value: '14',
    label: 'questions ready',
    color: '#34d399',
    icon: MessageSquare,
    lines: ['System design', 'Behavioral', 'Algorithms', 'Role context'],
  },
  {
    title: 'Offer cockpit',
    value: '+22%',
    label: 'negotiation edge',
    color: '#fbbf24',
    icon: BarChart3,
    lines: ['Compensation', 'Growth', 'Culture', 'Remote fit'],
  },
] as const

function PublicNav() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const nav = [
    ['#demo', 'Preview'],
    ['#system', 'Platform'],
    ['#workflows', 'Flow'],
    ['#signal', 'Results'],
  ]

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled || open ? 'border-b border-white/[0.08] bg-black/45 backdrop-blur-2xl' : ''}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] shadow-lg shadow-black/30">
            <Sparkles className="h-4 w-4 text-cyan-200" />
          </span>
          <span className="text-sm font-black tracking-tight text-white">JobBoost AI</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {nav.map(([href, label]) => (
            <a key={href} href={href} className="kinetic-link rounded-lg px-4 py-2 text-sm font-medium text-white/48 hover:bg-white/[0.05] hover:text-white">
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link to="/login" className="hidden rounded-lg px-4 py-2 text-sm font-semibold text-white/55 transition-colors hover:bg-white/[0.05] hover:text-white md:block">
            {t('common.signIn')}
          </Link>
          <Link to="/register" className="hidden items-center gap-2 rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-sm font-bold text-cyan-100 shadow-lg shadow-cyan-950/20 transition-all hover:-translate-y-0.5 hover:border-cyan-200/40 md:inline-flex">
            {t('common.getStarted')} <ChevronRight className="h-4 w-4" />
          </Link>
          <button onClick={() => setOpen((v) => !v)} className="rounded-lg p-2 text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white md:hidden" aria-label="Toggle menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/[0.08] bg-black/60 px-4 py-4 backdrop-blur-2xl md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            {nav.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-lg px-4 py-3 text-sm font-semibold text-white/60 hover:bg-white/[0.06] hover:text-white">
                {label}
              </a>
            ))}
            <Link to="/login" className="rounded-lg px-4 py-3 text-center text-sm font-semibold text-white/60 hover:bg-white/[0.06] hover:text-white">{t('common.signIn')}</Link>
            <Link to="/register" className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-center text-sm font-bold text-cyan-100">{t('common.getStarted')}</Link>
          </div>
        </div>
      )}
    </header>
  )
}

function CockpitScene() {
  return (
    <motion.div
      initial={{ opacity: 0, x: 34, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="relative mx-auto w-full max-w-[620px]"
    >
      <div className="absolute -inset-6 rounded-[28px] border border-white/[0.06] opacity-70" />
      <div className="surface-panel rounded-2xl p-3">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-300/80" />
          </div>
          <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-white/35">
            Workspace
          </span>
        </div>

        <div className="grid gap-3 p-3 lg:grid-cols-[0.75fr_1.25fr]">
          <div className="space-y-3">
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/30">Today</p>
              <p className="mt-2 text-2xl font-black text-white">7</p>
              <p className="mt-1 text-xs text-white/38">moves ranked by impact</p>
              <div className="mt-4 space-y-2">
                {['Follow up', 'Tune CV', 'Prep answers'].map((item, i) => (
                  <motion.div
                    key={item}
                    initial={{ width: '18%' }}
                    animate={{ width: `${92 - i * 18}%` }}
                    transition={{ duration: 1.2, delay: 0.8 + i * 0.15, ease: 'easeOut' }}
                    className="h-2 rounded-full"
                    style={{ background: ['#22d3ee', '#34d399', '#fbbf24'][i] }}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/30">Tool chain</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {tools.slice(0, 6).map(({ label, icon: Icon, color }, i) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.55 + i * 0.07 }}
                    className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-black/20"
                  >
                    <Icon className="h-4 w-4" style={{ color }} />
                    <span className="text-[9px] font-semibold text-white/36">{label}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-4">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/30">Pipeline intelligence</p>
                  <p className="mt-1 text-sm font-bold text-white">Role dossiers</p>
                </div>
                <span className="rounded-lg border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-[10px] font-bold text-emerald-200">
                  +22%
                </span>
              </div>
              <div className="space-y-2">
                {dossierRows.map(([company, role, status, score, color], i) => (
                  <motion.div
                    key={company}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.72 + i * 0.12 }}
                    className="grid grid-cols-[1fr_auto] gap-3 rounded-lg border border-white/[0.08] bg-black/20 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{company}</p>
                      <p className="truncate text-[10px] text-white/36">{role}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black" style={{ color: String(color) }}>{score}</p>
                      <p className="text-[10px] text-white/30">{status}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                ['CV score', '86', '#60a5fa'],
                ['ATS pass', '91', '#34d399'],
                ['Reply odds', '42%', '#fbbf24'],
              ].map(([label, value, color], i) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1 + i * 0.1 }}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-3 text-center"
                >
                  <p className="text-lg font-black" style={{ color }}>{value}</p>
                  <p className="mt-1 text-[10px] text-white/32">{label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-3 top-20 hidden rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 shadow-xl shadow-black/30 backdrop-blur-xl sm:block"
      >
        <p className="text-xs font-bold text-cyan-100">Next best move</p>
        <p className="mt-1 text-[10px] text-white/40">Follow up before 4 PM</p>
      </motion.div>
    </motion.div>
  )
}

function SignalRunway() {
  const items = [
    ['CV uploaded', '#60a5fa'],
    ['Keywords mapped', '#fb923c'],
    ['Follow-up due', '#fbbf24'],
    ['Interview ready', '#34d399'],
    ['Offer ranked', '#c084fc'],
    ['Next move locked', '#22d3ee'],
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.7, duration: 0.55 }}
      className="mt-8 max-w-2xl overflow-hidden rounded-xl border border-white/[0.08] bg-black/20"
    >
      <div className="relative flex gap-2 py-3">
        {[...items, ...items].map(([label, color], i) => (
          <motion.div
            key={`${label}-${i}`}
            animate={{ x: ['0%', '-112%'] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
            className="flex flex-shrink-0 items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.035] px-3 py-2"
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
            <span className="text-xs font-bold text-white/58">{label}</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

function SignalCard({ title, value, label, color, icon: Icon, lines, delay }: {
  title: string
  value: string
  label: string
  color: string
  icon: typeof ScanText
  lines: readonly string[]
  delay: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, rotateX: 8 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.62, delay, ease: [0.16, 1, 0.3, 1] }}
      className="group relative min-h-[360px] overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.035] p-5 shadow-2xl shadow-black/25"
    >
      <div className="absolute inset-0 opacity-70" style={{ background: `linear-gradient(145deg, ${color}18, transparent 38%, rgba(255,255,255,0.035))` }} />
      <div className="absolute -inset-x-10 top-20 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <motion.div
        className="absolute left-0 right-0 top-0 h-24"
        style={{ background: `linear-gradient(180deg, ${color}20, transparent)` }}
        animate={{ opacity: [0.28, 0.7, 0.28] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay }}
      />

      <div className="relative flex items-center justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.08]" style={{ background: `${color}18` }}>
          <Icon className="h-5 w-5" style={{ color }} />
        </span>
        <span className="rounded-lg border border-white/[0.08] bg-black/25 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-white/35">
          Ready
        </span>
      </div>

      <div className="relative mt-8">
        <p className="text-sm font-black text-white">{title}</p>
        <div className="mt-4 flex items-end gap-2">
          <span className="text-5xl font-black tracking-normal text-white">{value}</span>
          <span className="mb-2 text-xs font-bold uppercase tracking-widest text-white/30">{label}</span>
        </div>
      </div>

      <div className="relative mt-8 space-y-3">
        {lines.map((line, i) => (
          <div key={line}>
            <div className="mb-1.5 flex items-center justify-between text-[10px]">
              <span className="font-bold uppercase tracking-widest text-white/32">{line}</span>
              <span className="font-black text-white/45">{94 - i * 11}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${94 - i * 11}%` }}
                viewport={{ once: true }}
                transition={{ duration: 1.1, delay: delay + i * 0.1, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{ background: `linear-gradient(90deg, ${color}, #22d3ee)` }}
              />
            </div>
          </div>
        ))}
      </div>

      <motion.div
        className="absolute bottom-4 left-5 right-5 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
        animate={{ opacity: [0.2, 0.9, 0.2], x: [-18, 18, -18] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />
    </motion.div>
  )
}

function ConversionTheater() {
  return (
    <section id="demo" className="px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-200/70">Workspace preview</p>
            <h2 className="mt-3 max-w-4xl text-4xl font-black tracking-normal text-white sm:text-5xl">
              See the job search connect before you create an account.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-white/45">
            Scores, urgency, role context, and next actions stay connected from the first CV to the final offer.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {signalCards.map((card, i) => (
            <SignalCard key={card.title} {...card} delay={i * 0.12} />
          ))}
        </div>
      </div>
    </section>
  )
}

function MomentumMap() {
  const steps = [
    { label: 'Parse role', icon: FileText, color: '#60a5fa' },
    { label: 'Score fit', icon: Target, color: '#fb923c' },
    { label: 'Fix gaps', icon: BrainCircuit, color: '#c084fc' },
    { label: 'Prep answers', icon: MessageSquare, color: '#34d399' },
    { label: 'Follow up', icon: ShieldCheck, color: '#fbbf24' },
  ]

  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-black/20 p-4">
      <div className="grid gap-3 md:grid-cols-5">
        {steps.map(({ label, icon: Icon, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="relative rounded-xl border border-white/[0.08] bg-white/[0.035] p-4"
          >
            {i < steps.length - 1 && (
              <motion.div
                className="absolute left-[calc(100%-8px)] top-1/2 z-10 hidden h-px w-8 md:block"
                style={{ background: `linear-gradient(90deg, ${color}, transparent)` }}
                animate={{ opacity: [0.25, 0.9, 0.25] }}
                transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.2 }}
              />
            )}
            <Icon className="h-5 w-5" style={{ color }} />
            <p className="mt-5 text-sm font-black text-white">{label}</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/28">step {i + 1}</p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function WorkflowCard({ icon: Icon, title, text, color, delay }: {
  icon: typeof Briefcase
  title: string
  text: string
  color: string
  delay: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.55, delay }}
      className="surface-panel magnetic-card rounded-2xl p-6"
    >
      <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.08]" style={{ background: `${color}16` }}>
        <Icon className="h-5 w-5" style={{ color }} />
      </div>
      <h3 className="text-base font-black text-white">{title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-white/45">{text}</p>
    </motion.div>
  )
}

export function LandingPage() {
  const { t } = useTranslation()
  const { scrollYProgress } = useScroll()
  const heroY = useTransform(scrollYProgress, [0, 0.35], [0, -90])

  return (
    <div className="experience-shell min-h-screen overflow-hidden text-white">
      <ExperienceBackground variant="public" />
      <PublicNav />

      <main>
        <section className="relative min-h-screen overflow-hidden px-4 pt-28 sm:px-6 lg:px-8">
          <motion.div style={{ y: heroY }} className="mx-auto grid max-w-7xl items-center gap-14 lg:min-h-[calc(100vh-7rem)] lg:grid-cols-[0.9fr_1.1fr]">
            <div className="relative z-10">
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-cyan-100"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                AI career workspace
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.08 }}
                className="text-6xl font-black leading-[0.92] tracking-normal sm:text-7xl lg:text-8xl"
              >
                <span className="block text-white">JobBoost</span>
                <span className="block text-cinematic">AI</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.2 }}
                className="mt-7 max-w-xl text-lg leading-relaxed text-white/50"
              >
                Turn every CV, job post, interview, follow-up, and offer into one guided command center that tells you exactly what to do next.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.34 }}
                className="mt-10 flex flex-wrap gap-3"
              >
                <Link to="/register" className="group inline-flex items-center gap-2 rounded-xl border border-cyan-200/25 bg-cyan-200/12 px-7 py-4 text-sm font-black text-cyan-50 shadow-2xl shadow-cyan-950/25 transition-all hover:-translate-y-1 hover:border-cyan-100/40">
                  {t('landing.startFree')} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link to="/login" className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-7 py-4 text-sm font-bold text-white/70 transition-all hover:-translate-y-1 hover:border-white/25 hover:text-white">
                  Sign in
                </Link>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.55 }}
                className="mt-10 grid max-w-xl grid-cols-3 gap-3"
              >
                {[
                  ['12+', 'AI tools'],
                  ['30s', 'first signal'],
                  ['7', 'languages'],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-4">
                    <p className="text-2xl font-black text-white">{value}</p>
                    <p className="mt-1 text-xs font-medium text-white/35">{label}</p>
                  </div>
                ))}
              </motion.div>

              <SignalRunway />
            </div>

            <motion.div
              initial={{ opacity: 0, x: 44, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <CareerUniverse />
            </motion.div>
          </motion.div>
        </section>

        <ConversionTheater />

        <section id="system" className="px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-200/70">One connected surface</p>
                <h2 className="mt-3 max-w-3xl text-4xl font-black tracking-normal text-white sm:text-5xl">One sequence carries every application forward.</h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-white/45">
                Documents, roles, AI feedback, interviews, follow-ups, and offers stay in the same path.
              </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <WorkflowCard icon={Target} title="Today decides the next move" text="A ranked action feed pulls from your applications, CV score, follow-up dates, and interview status." color="#22d3ee" delay={0} />
              <WorkflowCard icon={Briefcase} title="Every role becomes a dossier" text="Company, job URL, notes, status, timing, and AI actions stay together so context never gets lost." color="#fbbf24" delay={0.08} />
              <WorkflowCard icon={TrendingUp} title="Insights become plain decisions" text="The interface turns history into signals like response rate, weak skills, and CV trend." color="#34d399" delay={0.16} />
            </div>

            <div className="mt-8">
              <CockpitScene />
            </div>

            <MomentumMap />
          </div>
        </section>

        <section id="workflows" className="px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="surface-panel overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10">
              <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-amber-200/75">Connected workflow</p>
                  <h2 className="mt-3 text-4xl font-black tracking-normal text-white">From job post to interview prep without losing the thread.</h2>
                  <p className="mt-4 text-sm leading-relaxed text-white/45">Each stage unlocks the next contextual action, so the user never has to hunt for the right AI tool.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { icon: FileText, title: 'CV version', color: '#60a5fa' },
                    { icon: ScanText, title: 'ATS pass', color: '#fb923c' },
                    { icon: MessageSquare, title: 'Interview prep', color: '#34d399' },
                    { icon: Linkedin, title: 'Public profile', color: '#0a66c2' },
                    { icon: BarChart3, title: 'Pipeline insight', color: '#22d3ee' },
                    { icon: Languages, title: 'Localized output', color: '#f472b6' },
                  ].map(({ icon: Icon, title, color }, i) => (
                    <motion.div
                      key={title}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.06 }}
                      className="group rounded-xl border border-white/[0.08] bg-black/20 p-4 transition-all hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.05]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ background: `${color}18` }}>
                          <Icon className="h-5 w-5" style={{ color }} />
                        </span>
                        <span className="font-bold text-white">{title}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="signal" className="px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-4">
            {[
              { label: 'Action latency', value: '<1 day', icon: Clock, color: '#22d3ee' },
              { label: 'CV fit lift', value: '+18 pts', icon: TrendingUp, color: '#34d399' },
              { label: 'Role context', value: '100%', icon: Target, color: '#fbbf24' },
              { label: 'Tool sprawl', value: 'zero', icon: CheckCircle2, color: '#f472b6' },
            ].map(({ label, value, icon: Icon, color }, i) => (
              <motion.div
                key={String(label)}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="surface-panel rounded-2xl p-6"
              >
                <Icon className="h-5 w-5" style={{ color }} />
                <p className="mt-6 text-3xl font-black text-white">{value}</p>
                <p className="mt-2 text-xs font-bold uppercase tracking-widest text-white/32">{label}</p>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="surface-panel rounded-3xl px-6 py-16 sm:px-12"
            >
              <Zap className="mx-auto h-10 w-10 text-cyan-200" />
              <h2 className="mt-6 text-4xl font-black tracking-normal text-white sm:text-5xl">Start with one CV. Move with clarity.</h2>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/48">Start with one CV and one role. The workspace builds the next action map from there.</p>
              <Link to="/register" className="mt-9 inline-flex items-center gap-2 rounded-xl border border-cyan-200/25 bg-cyan-200/12 px-8 py-4 text-sm font-black text-cyan-50 transition-all hover:-translate-y-1 hover:border-cyan-100/40">
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.08] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 text-xs text-white/28 sm:flex-row sm:items-center sm:justify-between">
          <p>JobBoost AI - career command center</p>
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-white/60">{t('common.signIn')}</Link>
            <Link to="/register" className="hover:text-white/60">{t('common.getStarted')}</Link>
            <Link to="/interviews" className="hover:text-white/60">Public interviews</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
