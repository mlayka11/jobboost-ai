import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState } from 'react'
import { motion, useInView, AnimatePresence, type Variants } from 'framer-motion'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import type { MouseEvent } from 'react'
import {
  Sparkles, FileSearch, FileEdit, MessageSquare, Target,
  Briefcase, ArrowRight, CheckCircle2, ChevronRight,
  Zap, Star, TrendingUp, Globe, FileText, Users, Menu, X,
} from 'lucide-react'

// ── Animation variants ────────────────────────────────────────────────────────
const fadeUp: Variants = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0 } }
const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } } }

// ── Typewriter ────────────────────────────────────────────────────────────────
function Typewriter({ text }: { text: string }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    setI(0)
    const id = setInterval(() => setI(n => { if (n >= text.length) { clearInterval(id); return n } return n + 1 }), 44)
    return () => clearInterval(id)
  }, [text])
  return (
    <>
      {text.slice(0, i)}
      {i < text.length && <span className="inline-block w-[3px] h-[0.85em] bg-brand-400 ml-0.5 align-middle animate-blink rounded-sm" />}
    </>
  )
}

// ── 3D Tilt card (pointer-events stay intact) ──────────────────────────────────
function TiltCard({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current; if (!el) return
    const r = el.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width  - 0.5) * 12
    const y = ((e.clientY - r.top)  / r.height - 0.5) * 12
    el.style.transform = `perspective(900px) rotateX(${-y}deg) rotateY(${x}deg) translateZ(4px)`
  }
  const onLeave = () => { if (ref.current) ref.current.style.transform = '' }
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave}
      className={className} style={{ ...style, transition: 'transform 0.2s ease', willChange: 'transform' }}>
      {children}
    </div>
  )
}

// ── Score preview (hero right panel) ──────────────────────────────────────────
function ScorePreview() {
  const [score, setScore] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => {
      let n = 0
      const id = setInterval(() => { n += 2; setScore(n); if (n >= 84) clearInterval(id) }, 20)
    }, 1000)
    return () => clearTimeout(t)
  }, [])

  const c = 2 * Math.PI * 42
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444'

  return (
    <div className="rounded-2xl p-5 w-[280px] border" style={{ background: '#0d0b1e', borderColor: 'rgba(255,255,255,0.08)' }}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-[11px] font-semibold text-white/40 uppercase tracking-widest">CV Score</p>
          <p className="text-sm font-bold text-white mt-0.5">Software Engineer Resume</p>
        </div>
        <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
          <TrendingUp className="h-3 w-3" />+12
        </span>
      </div>
      <div className="flex items-center gap-4">
        {/* Ring */}
        <div className="relative flex-shrink-0">
          <svg width={90} height={90} style={{ transform: 'rotate(-90deg)', filter: `drop-shadow(0 0 8px ${color}60)` }}>
            <circle cx={45} cy={45} r={42} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={7} />
            <circle cx={45} cy={45} r={42} fill="none" stroke={color} strokeWidth={7}
              strokeDasharray={c} strokeDashoffset={c - (score / 100) * c} strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.04s linear' }} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-xl font-black" style={{ color }}>
            {score}
          </span>
        </div>
        {/* Bars */}
        <div className="flex-1 space-y-2.5">
          {[
            { label: 'Structure', pct: 91, color: '#8b5cf6' },
            { label: 'Clarity',   pct: 88, color: '#38bdf8' },
            { label: 'Keywords', pct: 76, color: '#fbbf24' },
          ].map(({ label, pct, color: bc }) => (
            <div key={label}>
              <div className="flex justify-between mb-1">
                <span className="text-[10px] text-white/40">{label}</span>
                <span className="text-[10px] font-bold text-white/50">{pct}%</span>
              </div>
              <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
                <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                  transition={{ delay: 1.3, duration: 0.9, ease: 'easeOut' }}
                  className="h-full rounded-full" style={{ background: bc }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Suggestions */}
      <div className="mt-4 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <p className="text-[10px] font-semibold text-white/30 uppercase tracking-widest mb-2.5">AI Suggestions</p>
        <div className="space-y-1.5">
          {['Add quantifiable achievements','Include more action verbs'].map(s => (
            <div key={s} className="flex items-center gap-2">
              <CheckCircle2 className="h-3 w-3 text-brand-400 flex-shrink-0" />
              <span className="text-[11px] text-white/50">{s}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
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

  const close = () => setMobileOpen(false)

  return (
    <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled || mobileOpen ? 'glass border-b border-white/[0.06] shadow-2xl shadow-black/30' : ''}`}>
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5" onClick={close}>
          <div className="w-8 h-8 rounded-xl bg-gradient-brand flex items-center justify-center shadow-lg shadow-brand-900/40">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-white">JobBoost AI</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 flex-1 justify-center">
          {(['#features', '#how-it-works'] as const).map((href) => (
            <a key={href} href={href}
              className="px-4 py-2 text-sm text-white/50 hover:text-white rounded-xl hover:bg-white/[0.05] transition-all">
              {href === '#features' ? t('landing.features') : t('landing.howItWorks')}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          {/* Desktop sign-in */}
          <Link to="/login" className="hidden md:block px-4 py-2 text-sm text-white/50 hover:text-white rounded-xl hover:bg-white/[0.05] transition-all">
            {t('common.signIn')}
          </Link>
          <Link to="/register"
            className="hidden md:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-brand text-white text-sm font-semibold shadow-lg shadow-brand-900/40 hover:brightness-110 transition-all">
            {t('common.getStarted')} <ChevronRight className="h-3.5 w-3.5" />
          </Link>
          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/[0.06] transition-colors"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-nav"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="md:hidden border-t border-white/[0.06]"
            style={{ background: '#080618' }}
          >
            <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col gap-1">
              {(['#features', '#how-it-works'] as const).map((href) => (
                <a key={href} href={href} onClick={close}
                  className="px-4 py-3 text-sm text-white/60 hover:text-white rounded-xl hover:bg-white/[0.05] transition-all">
                  {href === '#features' ? t('landing.features') : t('landing.howItWorks')}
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
  return (
    <section className="min-h-screen flex items-center pt-20 pb-16 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
        {/* Left */}
        <div>
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-brand-500/25 bg-brand-500/8 text-brand-300 text-xs font-semibold uppercase tracking-wider mb-8"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
            {t('landing.badge')}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.15 }}
            className="text-5xl lg:text-6xl xl:text-7xl font-black tracking-tight leading-[1.04] mb-6"
          >
            <span className="text-white block">{t('landing.heroTitle1')}</span>
            <span className="text-gradient-vivid block">
              <Typewriter text={t('landing.heroTitle2')} />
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
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl border border-white/[0.1] text-white/60 hover:text-white hover:border-white/[0.2] font-medium text-base transition-all">
              {t('landing.seeHow')}
            </a>
          </motion.div>

          {/* Social proof */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.75 }}
            className="flex items-center gap-4"
          >
            <div className="flex -space-x-2.5">
              {['#7c3aed','#4f46e5','#0ea5e9','#10b981','#f59e0b'].map((bg, i) => (
                <div key={i} className="w-8 h-8 rounded-full border-2 border-[#06050f] flex items-center justify-center text-[10px] font-bold text-white" style={{ background: bg }}>
                  {String.fromCharCode(65 + i)}
                </div>
              ))}
            </div>
            <div>
              <div className="flex items-center gap-0.5 mb-0.5">
                {[...Array(5)].map((_, i) => <Star key={i} className="h-3 w-3 text-amber-400 fill-amber-400" />)}
              </div>
              <p className="text-xs text-white/35">Loved by thousands of job seekers</p>
            </div>
          </motion.div>
        </div>

        {/* Right — product preview */}
        <motion.div
          initial={{ opacity: 0, x: 50, scale: 0.92 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="hidden lg:flex items-center justify-center"
        >
          <div className="relative">
            <ScorePreview />

            {/* Floating chips */}
            {[
              { label: 'CV Builder', sub: 'Built from scratch', icon: Sparkles, color: '#f472b6', pos: '-top-6 -left-8' },
              { label: 'Community Q&A', sub: '200+ shared reports', icon: Users, color: '#60a5fa', pos: '-bottom-6 -right-8' },
            ].map(({ label, sub, icon: Icon, color, pos }) => (
              <motion.div key={label}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.2, type: 'spring', stiffness: 200 }}
                className={`absolute ${pos} flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-xl shadow-black/30`}
                style={{ background: '#0d0b1e', borderColor: 'rgba(255,255,255,0.08)' }}
              >
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}18` }}>
                  <Icon className="h-3.5 w-3.5" style={{ color }} />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-white leading-none mb-0.5">{label}</p>
                  <p className="text-[10px] text-white/40">{sub}</p>
                </div>
              </motion.div>
            ))}

            {/* Glow */}
            <div className="absolute -inset-10 rounded-3xl bg-brand-600/8 blur-3xl -z-10 pointer-events-none" />
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ── Stats strip ───────────────────────────────────────────────────────────────
function StatsStrip() {
  const { t } = useTranslation()
  const items = [
    { value: '8',    label: t('landing.statToolsCount') },
    { value: '3',    label: t('landing.statTemplates') },
    { value: '7',    label: t('landing.statLangs') },
    { value: '100%', label: t('landing.statFree') },
    { value: '<30s', label: t('landing.statSpeed') },
  ]
  return (
    <section className="py-12 border-y border-white/[0.05]">
      <div className="max-w-5xl mx-auto px-6">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-8 text-center">
          {items.map(({ value, label }) => (
            <div key={label}>
              <p className="text-3xl font-black text-white tracking-tight">{value}</p>
              <p className="text-xs text-white/35 mt-1.5 font-medium uppercase tracking-wider">{label}</p>
            </div>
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
    { icon: FileText,      titleKey: 'landing.feat_cvBuilder',     descKey: 'landing.feat_cvBuilderDesc',     accent: '#f472b6', border: 'hover:border-pink-500/30', featured: true },
    { icon: FileSearch,    titleKey: 'landing.feat_cvAnalysis',    descKey: 'landing.feat_cvAnalysisDesc',    accent: '#8b5cf6', border: 'hover:border-violet-500/30' },
    { icon: FileEdit,      titleKey: 'landing.feat_coverLetter',   descKey: 'landing.feat_coverLetterDesc',   accent: '#38bdf8', border: 'hover:border-sky-500/30' },
    { icon: MessageSquare, titleKey: 'landing.feat_mockInterview', descKey: 'landing.feat_mockInterviewDesc', accent: '#34d399', border: 'hover:border-emerald-500/30' },
    { icon: Target,        titleKey: 'landing.feat_jobMatch',      descKey: 'landing.feat_jobMatchDesc',      accent: '#fbbf24', border: 'hover:border-amber-500/30' },
    { icon: Briefcase,     titleKey: 'landing.feat_appTracker',        descKey: 'landing.feat_appTrackerDesc',        accent: '#f87171', border: 'hover:border-red-500/30' },
    { icon: Users,         titleKey: 'landing.feat_interviewReports',  descKey: 'landing.feat_interviewReportsDesc',  accent: '#60a5fa', border: 'hover:border-blue-500/30' },
    { icon: Globe,         titleKey: 'landing.feat_multilang',         descKey: 'landing.feat_multilangDesc',         accent: '#a78bfa', border: 'hover:border-purple-500/30' },
  ]

  return (
    <section id="features" className="py-28">
      <div ref={ref} className="max-w-6xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <p className="text-xs font-bold text-brand-400 uppercase tracking-widest mb-3">{t('landing.featuresLabel')}</p>
          <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight mb-4">{t('landing.featuresTitle')}</h2>
          <p className="text-white/40 text-lg max-w-lg mx-auto">{t('landing.featuresSub')}</p>
        </motion.div>

        <motion.div
          variants={stagger} initial="hidden" animate={inView ? 'show' : 'hidden'}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {features.map(({ icon: Icon, titleKey, descKey, accent, border, featured }) => (
            <motion.div key={titleKey} variants={fadeUp} transition={{ duration: 0.5 }}
              className={featured ? 'sm:col-span-2 lg:col-span-1' : ''}>
              <TiltCard className={`group h-full p-6 rounded-2xl border ${featured ? 'border-pink-500/20' : 'border-white/[0.07]'} ${border} transition-all duration-300 cursor-default flex flex-col`}
                style={{ background: featured ? 'linear-gradient(135deg, #1a0d1e 0%, #0d0b1e 100%)' : '#0d0b1e' }}>
                <div className="flex items-start justify-between mb-5">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                    style={{ background: `${accent}18` }}>
                    <Icon className="h-5 w-5" style={{ color: accent }} />
                  </div>
                  {featured && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                      style={{ background: `${accent}18`, color: accent, border: `1px solid ${accent}30` }}>
                      New
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-bold text-white mb-2">{t(titleKey)}</h3>
                <p className="text-sm text-white/45 leading-relaxed flex-1">{t(descKey)}</p>
                <div className="mt-4 h-px rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: `linear-gradient(90deg, ${accent}40, transparent)` }} />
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
    { n: '01', titleKey: 'landing.step1Title', descKey: 'landing.step1Desc', icon: FileSearch },
    { n: '02', titleKey: 'landing.step2Title', descKey: 'landing.step2Desc', icon: Zap },
    { n: '03', titleKey: 'landing.step3Title', descKey: 'landing.step3Desc', icon: Star },
    { n: '04', titleKey: 'landing.step4Title', descKey: 'landing.step4Desc', icon: TrendingUp },
  ]

  return (
    <section id="how-it-works" className="py-28">
      <div ref={ref} className="max-w-6xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <p className="text-xs font-bold text-brand-400 uppercase tracking-widest mb-3">{t('landing.processLabel')}</p>
          <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight mb-4">{t('landing.processTitle')}</h2>
          <p className="text-white/40 text-lg max-w-lg mx-auto">{t('landing.processSub')}</p>
        </motion.div>

        <motion.div
          variants={stagger} initial="hidden" animate={inView ? 'show' : 'hidden'}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {steps.map(({ n, titleKey, descKey, icon: Icon }) => (
            <motion.div key={n} variants={fadeUp} transition={{ duration: 0.5 }}
              className="relative p-6 rounded-2xl border border-white/[0.07] group hover:border-brand-500/25 transition-all duration-300"
              style={{ background: '#0d0b1e' }}>
              <div className="flex items-start justify-between mb-5">
                <span className="text-5xl font-black text-white/[0.06] leading-none group-hover:text-white/[0.12] transition-colors duration-300">{n}</span>
                <div className="w-9 h-9 rounded-xl bg-brand-500/10 flex items-center justify-center group-hover:bg-brand-500/18 transition-colors duration-300">
                  <Icon className="h-4 w-4 text-brand-400" />
                </div>
              </div>
              <h3 className="text-sm font-bold text-white mb-2">{t(titleKey)}</h3>
              <p className="text-xs text-white/40 leading-relaxed">{t(descKey)}</p>
            </motion.div>
          ))}
        </motion.div>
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
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="relative rounded-3xl overflow-hidden border border-brand-500/20 text-center"
          style={{ background: 'linear-gradient(135deg, #0f0d24 0%, #0d0b1e 50%, #100e26 100%)' }}
        >
          <div aria-hidden className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[200px] rounded-full blur-[80px]" style={{ background: 'rgba(124,58,237,0.18)' }} />
            <div className="absolute bottom-0 left-1/4 w-[300px] h-[150px] rounded-full blur-[60px]" style={{ background: 'rgba(79,70,229,0.12)' }} />
            <div className="absolute inset-0 dot-grid opacity-40" />
          </div>

          <div className="relative px-8 sm:px-16 py-20">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={inView ? { scale: 1, opacity: 1 } : {}}
              transition={{ delay: 0.2, type: 'spring', stiffness: 250, damping: 18 }}
              className="w-16 h-16 rounded-2xl bg-gradient-brand flex items-center justify-center mx-auto mb-8 shadow-xl shadow-brand-900/50"
            >
              <Zap className="h-8 w-8 text-white" />
            </motion.div>

            <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight mb-4">{t('landing.ctaTitle')}</h2>
            <p className="text-white/45 text-lg mb-10 max-w-lg mx-auto">{t('landing.ctaSub')}</p>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 mb-10">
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
    <footer className="border-t border-white/[0.06] py-12">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-10">
          <div className="col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-gradient-brand flex items-center justify-center">
                <Sparkles className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="font-bold text-white">JobBoost AI</span>
            </div>
            <p className="text-xs text-white/30 leading-relaxed max-w-[180px]">
              AI-powered career tools to land your next role faster.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-3">Tools</p>
            <div className="space-y-2">
              {[
                { label: 'CV Builder',        to: '/register' },
                { label: 'AI Analysis',       to: '/register' },
                { label: 'Cover Letter',      to: '/register' },
                { label: 'Mock Interview',    to: '/register' },
                { label: 'Application Board', to: '/register' },
                { label: 'Interview Q&A',     to: '/register' },
              ].map(({ label, to }) => (
                <Link key={label} to={to} className="block text-xs text-white/30 hover:text-white/60 transition-colors">{label}</Link>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-3">Account</p>
            <div className="space-y-2">
              <Link to="/login"    className="block text-xs text-white/30 hover:text-white/60 transition-colors">{t('common.signIn')}</Link>
              <Link to="/register" className="block text-xs text-white/30 hover:text-white/60 transition-colors">{t('common.getStarted')}</Link>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-3">Project</p>
            <div className="space-y-2">
              <a href="#features"      className="block text-xs text-white/30 hover:text-white/60 transition-colors">{t('landing.features')}</a>
              <a href="#how-it-works"  className="block text-xs text-white/30 hover:text-white/60 transition-colors">{t('landing.howItWorks')}</a>
            </div>
          </div>
        </div>
        <div className="pt-6 border-t border-white/[0.05] flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/20">{t('landing.footerCopy', { year: new Date().getFullYear() })}</p>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-white/25">All systems operational</span>
          </div>
        </div>
      </div>
    </footer>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export function LandingPage() {
  return (
    <div className="min-h-screen text-white">
      <Nav />
      <Hero />
      <StatsStrip />
      <Features />
      <HowItWorks />
      <CTA />
      <Footer />
    </div>
  )
}
