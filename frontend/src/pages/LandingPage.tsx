import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, useInView, AnimatePresence, type Variants } from 'framer-motion'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import type { MouseEvent } from 'react'
import {
  Sparkles, FileSearch, FileEdit, MessageSquare, Target,
  Briefcase, ArrowRight, CheckCircle2, ChevronRight,
  Zap, Star, TrendingUp, Globe, FileText, Users, Menu, X,
  Mail, Brain, BarChart2, Clock,
} from 'lucide-react'

// ── Animation variants ────────────────────────────────────────────────────────
const fadeUp: Variants = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0 } }
const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } } }

// ── Helpers ───────────────────────────────────────────────────────────────────
function useCountUp(target: number, duration = 1400, start = false) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!start) return
    let raf: number
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min((now - t0) / duration, 1)
      const ease = 1 - Math.pow(1 - p, 3)
      setV(Math.round(ease * target))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, start])
  return v
}

// ── 3D Tilt card ──────────────────────────────────────────────────────────────
function TiltCard({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current; if (!el) return
    const r = el.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width - 0.5) * 14
    const y = ((e.clientY - r.top) / r.height - 0.5) * 14
    el.style.transform = `perspective(900px) rotateX(${-y}deg) rotateY(${x}deg) translateZ(6px)`
  }
  const onLeave = () => { if (ref.current) ref.current.style.transform = '' }
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave}
      className={className} style={{ ...style, transition: 'transform 0.22s ease', willChange: 'transform' }}>
      {children}
    </div>
  )
}

// ── Typewriter ────────────────────────────────────────────────────────────────
function Typewriter({ words }: { words: string[] }) {
  const [wi, setWi] = useState(0)
  const [chars, setChars] = useState(0)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const word = words[wi]
    let timer: ReturnType<typeof setTimeout>

    if (!deleting && chars < word.length) {
      timer = setTimeout(() => setChars(c => c + 1), 55)
    } else if (!deleting && chars === word.length) {
      timer = setTimeout(() => setDeleting(true), 2000)
    } else if (deleting && chars > 0) {
      timer = setTimeout(() => setChars(c => c - 1), 28)
    } else if (deleting && chars === 0) {
      setDeleting(false)
      setWi(w => (w + 1) % words.length)
    }
    return () => clearTimeout(timer)
  }, [chars, deleting, wi, words])

  return (
    <>
      <span>{words[wi].slice(0, chars)}</span>
      <span className="inline-block w-[3px] h-[0.85em] bg-brand-400 ml-0.5 align-middle animate-blink rounded-sm" />
    </>
  )
}

// ── Animated CV Score card (hero) ─────────────────────────────────────────────
function HeroCard() {
  const [score, setScore] = useState(0)
  const [tab, setTab] = useState(0)
  const tabs = ['CV Score', 'Cover Letter', 'Job Match']

  useEffect(() => {
    const t = setTimeout(() => {
      let n = 0
      const id = setInterval(() => { n += 2; setScore(n); if (n >= 84) clearInterval(id) }, 18)
      return () => clearInterval(id)
    }, 700)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const id = setInterval(() => setTab(t => (t + 1) % 3), 3500)
    return () => clearInterval(id)
  }, [])

  const c = 2 * Math.PI * 40
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444'

  return (
    <div className="w-full max-w-[340px] rounded-2xl border overflow-hidden shadow-2xl shadow-black/60"
      style={{ background: '#0c0a1f', borderColor: 'rgba(255,255,255,0.09)' }}>
      {/* Tab bar */}
      <div className="flex border-b" style={{ borderColor: 'rgba(255,255,255,0.07)', background: '#09071a' }}>
        {tabs.map((t, i) => (
          <button key={t} onClick={() => setTab(i)}
            className="flex-1 py-2.5 text-[11px] font-semibold transition-all"
            style={{ color: tab === i ? '#a78bfa' : 'rgba(255,255,255,0.3)', borderBottom: tab === i ? '2px solid #8b5cf6' : '2px solid transparent' }}>
            {t}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === 0 && (
          <motion.div key="cv" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-brand-500/15 flex items-center justify-center">
                <FileSearch className="h-3.5 w-3.5 text-brand-400" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-white">Software Engineer Resume</p>
                <p className="text-[10px] text-white/35">Analyzed just now</p>
              </div>
              <span className="ml-auto flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                <TrendingUp className="h-2.5 w-2.5" />+12
              </span>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <div className="relative flex-shrink-0">
                <svg width={86} height={86} style={{ transform: 'rotate(-90deg)', filter: `drop-shadow(0 0 10px ${color}50)` }}>
                  <circle cx={43} cy={43} r={40} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={7} />
                  <circle cx={43} cy={43} r={40} fill="none" stroke={color} strokeWidth={7}
                    strokeDasharray={c} strokeDashoffset={c - (score / 100) * c} strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 0.04s linear' }} />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-xl font-black" style={{ color }}>{score}</span>
              </div>
              <div className="flex-1 space-y-2">
                {[{ l: 'Structure', p: 91, c: '#8b5cf6' }, { l: 'Clarity', p: 88, c: '#38bdf8' }, { l: 'Keywords', p: 76, c: '#fbbf24' }].map(({ l, p, c: bc }) => (
                  <div key={l}>
                    <div className="flex justify-between mb-1">
                      <span className="text-[10px] text-white/40">{l}</span>
                      <span className="text-[10px] font-bold text-white/50">{p}%</span>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.05)' }}>
                      <motion.div initial={{ width: 0 }} animate={{ width: `${p}%` }}
                        transition={{ delay: 1, duration: 0.9, ease: 'easeOut' }}
                        className="h-full rounded-full" style={{ background: bc }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-1.5 pt-3 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              {['Add quantifiable achievements', 'Include more action verbs', 'Strengthen summary section'].map(s => (
                <div key={s} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3 w-3 text-brand-400 flex-shrink-0" />
                  <span className="text-[11px] text-white/45">{s}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {tab === 1 && (
          <motion.div key="cl" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-sky-500/15 flex items-center justify-center">
                <FileEdit className="h-3.5 w-3.5 text-sky-400" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-white">Cover Letter Generated</p>
                <p className="text-[10px] text-white/35">Professional tone · English</p>
              </div>
            </div>
            <div className="rounded-xl p-3 text-[11px] leading-relaxed text-white/50 space-y-2"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <p>Dear Hiring Manager,</p>
              <p>I am writing to express my strong interest in the <span className="text-sky-400 font-medium">Software Engineer</span> position at your company. With 3+ years of experience in full-stack development…</p>
              <p className="text-white/25">…tailored to your specific role requirements, highlighting my expertise in React, Python, and cloud architecture.</p>
            </div>
            <div className="mt-3 flex gap-1.5 flex-wrap">
              {['Technical fit', 'Culture match', 'Results-driven'].map(t => (
                <span key={t} className="px-2 py-0.5 rounded-full text-[10px] font-medium text-sky-300" style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.2)' }}>{t}</span>
              ))}
            </div>
          </motion.div>
        )}

        {tab === 2 && (
          <motion.div key="jm" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-amber-500/15 flex items-center justify-center">
                <Target className="h-3.5 w-3.5 text-amber-400" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-white">ATS Match Score</p>
                <p className="text-[10px] text-white/35">vs Senior React Dev role</p>
              </div>
              <span className="ml-auto px-2 py-0.5 rounded-lg text-[10px] font-bold text-amber-400" style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.2)' }}>
                Good Match
              </span>
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="relative flex-shrink-0">
                <svg width={72} height={72} style={{ transform: 'rotate(-90deg)' }}>
                  <circle cx={36} cy={36} r={32} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={6} />
                  <motion.circle cx={36} cy={36} r={32} fill="none" stroke="#fbbf24" strokeWidth={6}
                    strokeDasharray={2 * Math.PI * 32}
                    initial={{ strokeDashoffset: 2 * Math.PI * 32 }}
                    animate={{ strokeDashoffset: 2 * Math.PI * 32 * (1 - 0.73) }}
                    transition={{ delay: 0.4, duration: 1, ease: 'easeOut' }}
                    strokeLinecap="round" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-lg font-black text-amber-400">73</span>
              </div>
              <div className="flex-1 space-y-1.5">
                <p className="text-[10px] font-semibold text-white/35 uppercase tracking-wider mb-2">Missing skills</p>
                {['Docker', 'GraphQL', 'AWS'].map(s => (
                  <div key={s} className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
                    <span className="text-[11px] text-white/50">{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Marquee (infinite scroll ticker) ─────────────────────────────────────────
const MARQUEE_ITEMS = [
  { icon: FileSearch,    label: 'CV Analysis',       color: '#8b5cf6' },
  { icon: FileEdit,      label: 'Cover Letter',       color: '#38bdf8' },
  { icon: MessageSquare, label: 'Mock Interview',     color: '#34d399' },
  { icon: Target,        label: 'Job Match',          color: '#fbbf24' },
  { icon: Mail,          label: 'Cold Email',         color: '#f472b6' },
  { icon: Brain,         label: 'AI Coaching',        color: '#a78bfa' },
  { icon: BarChart2,     label: 'Skill Gap Tracker',  color: '#60a5fa' },
  { icon: Briefcase,     label: 'App Tracker',        color: '#f87171' },
  { icon: Users,         label: 'Community Q&A',      color: '#34d399' },
  { icon: Globe,         label: '7 Languages',        color: '#fbbf24' },
]

function Marquee() {
  const items = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS]
  return (
    <div className="relative overflow-hidden py-6 border-y" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
      {/* fade edges */}
      <div className="absolute left-0 top-0 bottom-0 w-24 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(to right, #07051a, transparent)' }} />
      <div className="absolute right-0 top-0 bottom-0 w-24 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(to left, #07051a, transparent)' }} />
      <div className="flex gap-4 w-max animate-marquee">
        {items.map(({ icon: Icon, label, color }, i) => (
          <div key={i} className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border flex-shrink-0"
            style={{ background: '#0d0b1e', borderColor: 'rgba(255,255,255,0.07)' }}>
            <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: `${color}18` }}>
              <Icon className="h-3.5 w-3.5" style={{ color }} />
            </div>
            <span className="text-xs font-semibold text-white/60 whitespace-nowrap">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Testimonials ──────────────────────────────────────────────────────────────
const TESTIMONIALS = [
  {
    name: 'Sarah K.',
    role: 'Software Engineer at Stripe',
    avatar: '#7c3aed',
    initials: 'SK',
    text: 'I went from zero callbacks to 4 interviews in two weeks. The CV analysis pinpointed exactly what I was missing — and the mock interview feature made me feel fully prepared.',
    stars: 5,
  },
  {
    name: 'Mehdi A.',
    role: 'Product Manager at Airbnb',
    avatar: '#0ea5e9',
    initials: 'MA',
    text: 'The cover letter generator saved me hours. Every letter felt genuine and tailored — not like a template. I actually landed my dream job using it.',
    stars: 5,
  },
  {
    name: 'Léa M.',
    role: 'Data Scientist at BNP Paribas',
    avatar: '#10b981',
    initials: 'LM',
    text: 'The skill gap tracker is a game changer. I could see exactly which skills were missing across 10+ applications and focused my learning accordingly.',
    stars: 5,
  },
]

function Testimonials() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <section className="py-24">
      <div ref={ref} className="max-w-6xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <p className="text-xs font-bold text-brand-400 uppercase tracking-widest mb-3">Testimonials</p>
          <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight mb-4">
            Real results from real people
          </h2>
          <p className="text-white/40 text-lg max-w-md mx-auto">Join thousands of job seekers who landed their dream role</p>
        </motion.div>

        <motion.div
          variants={stagger} initial="hidden" animate={inView ? 'show' : 'hidden'}
          className="grid grid-cols-1 md:grid-cols-3 gap-5"
        >
          {TESTIMONIALS.map((t) => (
            <motion.div key={t.name} variants={fadeUp} transition={{ duration: 0.5 }}>
              <TiltCard className="h-full p-6 rounded-2xl border border-white/[0.07] hover:border-white/[0.14] transition-all duration-300 flex flex-col gap-4"
                style={{ background: '#0d0b1e' }}>
                {/* Stars */}
                <div className="flex gap-0.5">
                  {[...Array(t.stars)].map((_, i) => <Star key={i} className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />)}
                </div>
                {/* Quote */}
                <p className="text-sm text-white/60 leading-relaxed flex-1">"{t.text}"</p>
                {/* Author */}
                <div className="flex items-center gap-3 pt-3 border-t border-white/[0.06]">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black text-white flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${t.avatar}, ${t.avatar}99)` }}>
                    {t.initials}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{t.name}</p>
                    <p className="text-xs text-white/35">{t.role}</p>
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// ── Nav ───────────────────────────────────────────────────────────────────────
function Nav() {
  const { t } = useTranslation()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', fn, { passive: true })
    return () => window.removeEventListener('scroll', fn)
  }, [])

  const close = useCallback(() => setMobileOpen(false), [])

  return (
    <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled || mobileOpen ? 'glass border-b border-white/[0.06] shadow-2xl shadow-black/30' : ''}`}>
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5" onClick={close}>
          <div className="w-8 h-8 rounded-xl bg-gradient-brand flex items-center justify-center shadow-lg shadow-brand-900/40">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">JobBoost <span className="text-brand-400">AI</span></span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 flex-1 justify-center">
          {[['#features', t('landing.features')], ['#how-it-works', t('landing.howItWorks')], ['#testimonials', 'Testimonials']] .map(([href, label]) => (
            <a key={href} href={href}
              className="px-4 py-2 text-sm text-white/50 hover:text-white rounded-xl hover:bg-white/[0.05] transition-all">
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link to="/login" className="hidden md:block px-4 py-2 text-sm text-white/50 hover:text-white rounded-xl hover:bg-white/[0.05] transition-all">
            {t('common.signIn')}
          </Link>
          <Link to="/register"
            className="hidden md:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-brand text-white text-sm font-semibold shadow-lg shadow-brand-900/40 hover:brightness-110 transition-all">
            {t('common.getStarted')} <ChevronRight className="h-3.5 w-3.5" />
          </Link>
          <button onClick={() => setMobileOpen(v => !v)}
            className="md:hidden p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/[0.06] transition-colors"
            aria-label="Toggle menu">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div key="mobile-nav"
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="md:hidden border-t border-white/[0.06]" style={{ background: '#080618' }}>
            <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col gap-1">
              {[['#features', t('landing.features')], ['#how-it-works', t('landing.howItWorks')], ['#testimonials', 'Testimonials']].map(([href, label]) => (
                <a key={href} href={href} onClick={close}
                  className="px-4 py-3 text-sm text-white/60 hover:text-white rounded-xl hover:bg-white/[0.05] transition-all">
                  {label}
                </a>
              ))}
              <div className="border-t border-white/[0.06] pt-3 mt-2 flex flex-col gap-2">
                <Link to="/login" onClick={close}
                  className="px-4 py-3 text-sm text-white/60 hover:text-white rounded-xl hover:bg-white/[0.05] transition-all text-center">
                  {t('common.signIn')}
                </Link>
                <Link to="/register" onClick={close}
                  className="px-4 py-3 rounded-xl bg-gradient-brand text-white text-sm font-semibold text-center shadow-lg shadow-brand-900/40">
                  {t('common.getStarted')}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

// ── Hero ──────────────────────────────────────────────────────────────────────
function Hero() {
  const { t } = useTranslation()
  const typeWords = [t('landing.heroTitle2'), 'with AI tools', 'in record time', 'smarter, not harder']

  return (
    <section className="min-h-screen flex items-center pt-20 pb-12 overflow-hidden relative">
      {/* Extra radial glow behind hero */}
      <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[600px] rounded-full opacity-30"
          style={{ background: 'radial-gradient(ellipse at center, #7c3aed 0%, transparent 65%)', filter: 'blur(80px)' }} />
        <div className="absolute top-1/4 right-0 w-[400px] h-[400px] rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, #0ea5e9 0%, transparent 70%)', filter: 'blur(60px)' }} />
      </div>

      <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center relative z-10">
        {/* Left */}
        <div>
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-brand-500/30 bg-brand-500/8 text-brand-300 text-xs font-semibold uppercase tracking-wider mb-8"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
            {t('landing.badge')}
            <span className="w-px h-3 bg-brand-500/40 mx-0.5" />
            <span className="text-brand-400/60">Free to start</span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.15 }}
            className="text-5xl lg:text-6xl xl:text-7xl font-black tracking-tight leading-[1.04] mb-6"
          >
            <span className="text-white block">{t('landing.heroTitle1')}</span>
            <span className="text-gradient-vivid block">
              <Typewriter words={typeWords} />
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="text-lg text-white/45 leading-relaxed max-w-[480px] mb-10"
          >
            {t('landing.heroSub')}
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex flex-wrap gap-4 mb-12"
          >
            <Link to="/register"
              className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-brand text-white font-bold text-base shadow-xl shadow-brand-900/50 hover:brightness-110 transition-all relative overflow-hidden">
              <span className="relative z-10 flex items-center gap-2.5">
                {t('landing.startFree')}
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform duration-200" />
              </span>
              <span aria-hidden className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 pointer-events-none" />
            </Link>
            <a href="#how-it-works"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl border border-white/[0.1] text-white/60 hover:text-white hover:border-white/[0.22] font-medium text-base transition-all">
              {t('landing.seeHow')}
            </a>
          </motion.div>

          {/* Trust row */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }}
            className="flex flex-wrap items-center gap-6">
            {/* Avatars */}
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2.5">
                {['#7c3aed', '#4f46e5', '#0ea5e9', '#10b981', '#f59e0b'].map((bg, i) => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-[#06050f] flex items-center justify-center text-[10px] font-bold text-white" style={{ background: bg }}>
                    {String.fromCharCode(65 + i)}
                  </div>
                ))}
              </div>
              <div>
                <div className="flex gap-0.5 mb-0.5">
                  {[...Array(5)].map((_, i) => <Star key={i} className="h-3 w-3 text-amber-400 fill-amber-400" />)}
                </div>
                <p className="text-xs text-white/35">Loved by thousands</p>
              </div>
            </div>
            {/* Trust badges */}
            {[
              { icon: Zap, label: 'Results in 30s' },
              { icon: Clock, label: 'No credit card' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-1.5 text-xs text-white/35">
                <Icon className="h-3.5 w-3.5 text-brand-400" />
                {label}
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right — animated product card */}
        <motion.div
          initial={{ opacity: 0, x: 50, scale: 0.92 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="hidden lg:flex items-center justify-center"
        >
          <div className="relative">
            <HeroCard />

            {/* Floating pills */}
            {[
              { label: 'CV Builder',    sub: '3 templates',        icon: Sparkles, color: '#f472b6', pos: '-top-5 -left-10', delay: 1.1 },
              { label: 'Skill Gaps',    sub: "Track what's missing", icon: BarChart2, color: '#34d399', pos: '-bottom-5 -right-10', delay: 1.3 },
            ].map(({ label, sub, icon: Icon, color, pos, delay }) => (
              <motion.div key={label}
                initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay, type: 'spring', stiffness: 200 }}
                className={`absolute ${pos} flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-xl shadow-black/40`}
                style={{ background: '#0d0b1e', borderColor: 'rgba(255,255,255,0.09)' }}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${color}18` }}>
                  <Icon className="h-3.5 w-3.5" style={{ color }} />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-white">{label}</p>
                  <p className="text-[10px] text-white/35">{sub}</p>
                </div>
              </motion.div>
            ))}

            {/* Glow halo */}
            <div className="absolute -inset-12 rounded-3xl -z-10 pointer-events-none"
              style={{ background: 'radial-gradient(ellipse at center, rgba(124,58,237,0.12) 0%, transparent 70%)' }} />
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ── Stats strip ───────────────────────────────────────────────────────────────
function StatItem({ value, suffix, label, color, inView }: { value: number; suffix: string; label: string; color: string; inView: boolean }) {
  const animated = useCountUp(value, 1200, inView)
  return (
    <div>
      <p className="text-4xl font-black tracking-tight" style={{ color }}>
        {suffix === 's' ? '<' : ''}{animated}{suffix}
      </p>
      <p className="text-xs text-white/35 mt-2 font-medium uppercase tracking-wider">{label}</p>
    </div>
  )
}

function StatsStrip() {
  const { t } = useTranslation()
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })

  const items = [
    { value: 8,     suffix: '',    label: t('landing.statToolsCount'), color: '#8b5cf6' },
    { value: 3,     suffix: '',    label: t('landing.statTemplates'),  color: '#38bdf8' },
    { value: 7,     suffix: '',    label: t('landing.statLangs'),      color: '#34d399' },
    { value: 100,   suffix: '%',   label: t('landing.statFree'),       color: '#fbbf24' },
    { value: 30,    suffix: 's',   label: t('landing.statSpeed'),      color: '#f87171' },
  ]

  return (
    <section className="py-14 border-y border-white/[0.05]" ref={ref}>
      <div className="max-w-5xl mx-auto px-6">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-8 text-center">
          {items.map(({ value, suffix, label, color }) => (
            <StatItem key={label} value={value} suffix={suffix} label={label} color={color} inView={inView} />
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Features ──────────────────────────────────────────────────────────────────
function Features() {
  const { t } = useTranslation()
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })

  const features = [
    { icon: FileText,      titleKey: 'landing.feat_cvBuilder',          descKey: 'landing.feat_cvBuilderDesc',         accent: '#f472b6', span: 'sm:col-span-2 lg:col-span-1', badge: 'Popular' },
    { icon: FileSearch,    titleKey: 'landing.feat_cvAnalysis',         descKey: 'landing.feat_cvAnalysisDesc',        accent: '#8b5cf6' },
    { icon: FileEdit,      titleKey: 'landing.feat_coverLetter',        descKey: 'landing.feat_coverLetterDesc',       accent: '#38bdf8' },
    { icon: MessageSquare, titleKey: 'landing.feat_mockInterview',      descKey: 'landing.feat_mockInterviewDesc',     accent: '#34d399' },
    { icon: Target,        titleKey: 'landing.feat_jobMatch',           descKey: 'landing.feat_jobMatchDesc',          accent: '#fbbf24' },
    { icon: Briefcase,     titleKey: 'landing.feat_appTracker',         descKey: 'landing.feat_appTrackerDesc',        accent: '#f87171' },
    { icon: Users,         titleKey: 'landing.feat_interviewReports',   descKey: 'landing.feat_interviewReportsDesc',  accent: '#60a5fa' },
    { icon: Globe,         titleKey: 'landing.feat_multilang',          descKey: 'landing.feat_multilangDesc',         accent: '#a78bfa' },
  ]

  return (
    <section id="features" className="py-28">
      <div ref={ref} className="max-w-6xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}
          className="text-center mb-16">
          <p className="text-xs font-bold text-brand-400 uppercase tracking-widest mb-3">{t('landing.featuresLabel')}</p>
          <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight mb-4">{t('landing.featuresTitle')}</h2>
          <p className="text-white/40 text-lg max-w-lg mx-auto">{t('landing.featuresSub')}</p>
        </motion.div>

        <motion.div variants={stagger} initial="hidden" animate={inView ? 'show' : 'hidden'}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map(({ icon: Icon, titleKey, descKey, accent, span, badge }) => (
            <motion.div key={titleKey} variants={fadeUp} transition={{ duration: 0.5 }} className={span ?? ''}>
              <TiltCard
                className="group h-full p-6 rounded-2xl border border-white/[0.07] hover:border-white/[0.16] transition-all duration-300 cursor-default flex flex-col relative overflow-hidden"
                style={{ background: '#0d0b1e' }}>
                {/* Hover glow */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl"
                  style={{ background: `radial-gradient(ellipse at 30% 30%, ${accent}0c 0%, transparent 65%)` }} />
                <div className="relative flex items-start justify-between mb-5">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                    style={{ background: `${accent}18` }}>
                    <Icon className="h-5 w-5" style={{ color: accent }} />
                  </div>
                  {badge && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                      style={{ background: `${accent}18`, color: accent, border: `1px solid ${accent}30` }}>
                      {badge}
                    </span>
                  )}
                </div>
                <h3 className="relative text-sm font-bold text-white mb-2">{t(titleKey)}</h3>
                <p className="relative text-sm text-white/45 leading-relaxed flex-1">{t(descKey)}</p>
                <div className="mt-4 h-px rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: `linear-gradient(90deg, ${accent}60, transparent)` }} />
              </TiltCard>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// ── How it works ──────────────────────────────────────────────────────────────
function HowItWorks() {
  const { t } = useTranslation()
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })

  const steps = [
    { n: '01', titleKey: 'landing.step1Title', descKey: 'landing.step1Desc', icon: FileSearch, color: '#8b5cf6' },
    { n: '02', titleKey: 'landing.step2Title', descKey: 'landing.step2Desc', icon: Zap,        color: '#38bdf8' },
    { n: '03', titleKey: 'landing.step3Title', descKey: 'landing.step3Desc', icon: Star,       color: '#34d399' },
    { n: '04', titleKey: 'landing.step4Title', descKey: 'landing.step4Desc', icon: TrendingUp, color: '#fbbf24' },
  ]

  return (
    <section id="how-it-works" className="py-28 relative overflow-hidden">
      {/* Subtle background glow */}
      <div aria-hidden className="absolute inset-0 pointer-events-none">
        <div className="absolute left-1/4 top-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #4f46e5, transparent 70%)', filter: 'blur(80px)' }} />
      </div>
      <div ref={ref} className="max-w-6xl mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}
          className="text-center mb-16">
          <p className="text-xs font-bold text-brand-400 uppercase tracking-widest mb-3">{t('landing.processLabel')}</p>
          <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight mb-4">{t('landing.processTitle')}</h2>
          <p className="text-white/40 text-lg max-w-lg mx-auto">{t('landing.processSub')}</p>
        </motion.div>

        <div className="relative">
          {/* Connector line */}
          <div className="absolute top-8 left-[calc(12.5%+16px)] right-[calc(12.5%+16px)] h-px hidden lg:block"
            style={{ background: 'linear-gradient(to right, rgba(124,58,237,0.3), rgba(56,189,248,0.3), rgba(52,211,153,0.3), rgba(251,191,36,0.3))' }} />

          <motion.div variants={stagger} initial="hidden" animate={inView ? 'show' : 'hidden'}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map(({ n, titleKey, descKey, icon: Icon, color }) => (
              <motion.div key={n} variants={fadeUp} transition={{ duration: 0.5 }}
                className="relative p-6 rounded-2xl border border-white/[0.07] group hover:border-white/[0.18] transition-all duration-300"
                style={{ background: '#0d0b1e' }}>
                {/* Hover glow */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl"
                  style={{ background: `radial-gradient(ellipse at 20% 20%, ${color}0c 0%, transparent 65%)` }} />
                <div className="relative flex items-start justify-between mb-5">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
                    style={{ background: `${color}18`, boxShadow: `0 0 20px ${color}20` }}>
                    <Icon className="h-5 w-5" style={{ color }} />
                  </div>
                  <span className="text-4xl font-black leading-none" style={{ color: `${color}20` }}>{n}</span>
                </div>
                <h3 className="relative text-sm font-bold text-white mb-2">{t(titleKey)}</h3>
                <p className="relative text-xs text-white/40 leading-relaxed">{t(descKey)}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}

// ── CTA ───────────────────────────────────────────────────────────────────────
function CTA() {
  const { t } = useTranslation()
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  const perks = [t('landing.perk1'), t('landing.perk2'), t('landing.perk3'), t('landing.perk4'), t('landing.perk5'), t('landing.perk6'), t('landing.perk7')]

  return (
    <section className="py-28">
      <div ref={ref} className="max-w-4xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7 }}
          className="relative rounded-3xl overflow-hidden border border-brand-500/20 text-center"
          style={{ background: 'linear-gradient(135deg, #0f0d24 0%, #0d0b1e 50%, #100e26 100%)' }}>
          <div aria-hidden className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[250px] rounded-full blur-[90px]"
              style={{ background: 'rgba(124,58,237,0.2)' }} />
            <div className="absolute bottom-0 left-1/4 w-[300px] h-[150px] rounded-full blur-[60px]"
              style={{ background: 'rgba(79,70,229,0.12)' }} />
            <div className="absolute inset-0 dot-grid opacity-30" />
          </div>

          <div className="relative px-8 sm:px-16 py-20">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }} animate={inView ? { scale: 1, opacity: 1 } : {}}
              transition={{ delay: 0.2, type: 'spring', stiffness: 250, damping: 18 }}
              className="w-16 h-16 rounded-2xl bg-gradient-brand flex items-center justify-center mx-auto mb-8 shadow-xl shadow-brand-900/50">
              <Zap className="h-8 w-8 text-white" />
            </motion.div>

            <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight mb-4">{t('landing.ctaTitle')}</h2>
            <p className="text-white/45 text-lg mb-10 max-w-lg mx-auto">{t('landing.ctaSub')}</p>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 mb-10">
              {perks.map(p => (
                <div key={p} className="flex items-center gap-1.5 text-sm text-white/50">
                  <CheckCircle2 className="h-4 w-4 text-brand-400 flex-shrink-0" />
                  {p}
                </div>
              ))}
            </div>

            <Link to="/register"
              className="group inline-flex items-center gap-2.5 px-10 py-4 rounded-2xl bg-gradient-brand text-white font-bold text-base shadow-2xl shadow-brand-900/60 hover:brightness-110 transition-all relative overflow-hidden">
              <span className="relative z-10 flex items-center gap-2.5">
                {t('landing.createFreeAccount')}
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform duration-200" />
              </span>
              <span aria-hidden className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 pointer-events-none" />
            </Link>
            <p className="text-xs text-white/20 mt-5">{t('landing.noCreditCard')}</p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ── Footer ────────────────────────────────────────────────────────────────────
function Footer() {
  const { t } = useTranslation()
  return (
    <footer className="border-t border-white/[0.06] py-14" style={{ background: '#06041650' }}>
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-12">
          <div className="col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-gradient-brand flex items-center justify-center">
                <Sparkles className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="font-bold text-white">JobBoost <span className="text-brand-400">AI</span></span>
            </div>
            <p className="text-xs text-white/30 leading-relaxed max-w-[200px]">
              AI-powered career tools to land your next role faster. Free to start.
            </p>
            <div className="flex items-center gap-1.5 mt-4">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] text-white/25">All systems operational</span>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-4">Tools</p>
            <div className="space-y-2.5">
              {['CV Builder', 'AI Analysis', 'Cover Letter', 'Mock Interview', 'App Tracker', 'Interview Q&A'].map(label => (
                <Link key={label} to="/register" className="block text-xs text-white/30 hover:text-white/60 transition-colors">{label}</Link>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-4">Account</p>
            <div className="space-y-2.5">
              <Link to="/login"    className="block text-xs text-white/30 hover:text-white/60 transition-colors">{t('common.signIn')}</Link>
              <Link to="/register" className="block text-xs text-white/30 hover:text-white/60 transition-colors">{t('common.getStarted')}</Link>
              <Link to="/interviews" className="block text-xs text-white/30 hover:text-white/60 transition-colors">Public Interviews</Link>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-4">Explore</p>
            <div className="space-y-2.5">
              <a href="#features"     className="block text-xs text-white/30 hover:text-white/60 transition-colors">{t('landing.features')}</a>
              <a href="#how-it-works" className="block text-xs text-white/30 hover:text-white/60 transition-colors">{t('landing.howItWorks')}</a>
              <a href="#testimonials" className="block text-xs text-white/30 hover:text-white/60 transition-colors">Testimonials</a>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/[0.05] flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/20">{t('landing.footerCopy', { year: new Date().getFullYear() })}</p>
          <p className="text-xs text-white/15">Built with ❤️ by the JobBoost team</p>
        </div>
      </div>
    </footer>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export function LandingPage() {
  return (
    <div className="min-h-screen text-white" style={{ background: '#07051a' }}>
      <Nav />
      <Hero />
      <Marquee />
      <StatsStrip />
      <Features />
      <section id="testimonials">
        <Testimonials />
      </section>
      <HowItWorks />
      <CTA />
      <Footer />
    </div>
  )
}
