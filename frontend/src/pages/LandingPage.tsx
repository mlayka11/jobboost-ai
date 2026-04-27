import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import {
  Sparkles,
  FileSearch,
  FileEdit,
  MessageSquare,
  Target,
  Briefcase,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react'

// ── Nav ───────────────────────────────────────────────────────────────────────

function Nav() {
  const { t } = useTranslation()
  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/[0.05]">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">JobBoost AI</span>
        </div>

        <nav className="hidden md:flex items-center gap-1 flex-1 justify-center">
          <a href="#features" className="px-4 py-2 text-sm text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/5 whitespace-nowrap">
            {t('landing.features')}
          </a>
          <a href="#how-it-works" className="px-4 py-2 text-sm text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/5 whitespace-nowrap">
            {t('landing.howItWorks')}
          </a>
        </nav>

        <div className="flex items-center gap-3 flex-shrink-0">
          <LanguageSwitcher />
          <Link
            to="/login"
            className="text-sm text-white/60 hover:text-white transition-colors px-4 py-2 rounded-xl hover:bg-white/5 whitespace-nowrap"
          >
            {t('common.signIn')}
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white px-4 py-2 rounded-xl bg-gradient-brand hover:opacity-90 transition-opacity shadow-lg shadow-brand-900/40 whitespace-nowrap"
          >
            {t('common.getStarted')} <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  )
}

// ── Hero ──────────────────────────────────────────────────────────────────────

function Hero() {
  const { t } = useTranslation()
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-indigo-600/8 rounded-full blur-[100px]" />
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="relative max-w-5xl mx-auto px-6 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-brand-500/30 bg-brand-500/5 text-brand-300 text-sm font-medium mb-8">
          <Sparkles className="h-3.5 w-3.5" />
          {t('landing.badge')}
        </div>

        {/* Headline */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6 leading-[1.05]">
          <span className="text-white">{t('landing.heroTitle1')}</span>
          <br />
          <span className="text-gradient">{t('landing.heroTitle2')}</span>
        </h1>

        {/* Sub */}
        <p className="text-lg sm:text-xl text-white/50 max-w-2xl mx-auto mb-10 leading-relaxed">
          {t('landing.heroSub')}
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-brand text-white font-semibold text-base hover:opacity-90 transition-all shadow-xl shadow-brand-900/50 glow-brand"
          >
            {t('landing.startFree')} <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl border border-edge text-white/70 hover:text-white hover:border-brand-500/40 font-medium text-base transition-all hover:bg-surface-2"
          >
            {t('landing.seeHow')}
          </a>
        </div>

        {/* Stats bar */}
        <div className="mt-16 grid grid-cols-3 gap-px rounded-2xl overflow-hidden border border-white/[0.06] bg-white/[0.03] max-w-lg mx-auto">
          {[
            { value: '6', label: t('landing.statTools') },
            { value: '100%', label: t('landing.statFree') },
            { value: 'AI', label: t('landing.statPowered') },
          ].map(({ value, label }) => (
            <div key={label} className="flex flex-col items-center py-4 px-2">
              <span className="text-xl font-bold text-white">{value}</span>
              <span className="text-xs text-white/40 mt-0.5">{label}</span>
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

  const features = [
    { icon: FileSearch, titleKey: 'landing.feat_cvAnalysis', descKey: 'landing.feat_cvAnalysisDesc', color: 'text-brand-400', bg: 'bg-brand-500/10' },
    { icon: FileEdit, titleKey: 'landing.feat_coverLetter', descKey: 'landing.feat_coverLetterDesc', color: 'text-sky-400', bg: 'bg-sky-500/10' },
    { icon: MessageSquare, titleKey: 'landing.feat_mockInterview', descKey: 'landing.feat_mockInterviewDesc', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { icon: Target, titleKey: 'landing.feat_jobMatch', descKey: 'landing.feat_jobMatchDesc', color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { icon: Briefcase, titleKey: 'landing.feat_appTracker', descKey: 'landing.feat_appTrackerDesc', color: 'text-rose-400', bg: 'bg-rose-500/10' },
    { icon: BarChart3, titleKey: 'landing.feat_history', descKey: 'landing.feat_historyDesc', color: 'text-violet-400', bg: 'bg-violet-500/10' },
  ]

  return (
    <section id="features" className="py-28 relative">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 right-0 w-[500px] h-[500px] bg-indigo-600/6 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-semibold text-brand-400 uppercase tracking-widest mb-3">{t('landing.featuresLabel')}</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            {t('landing.featuresTitle')}
          </h2>
          <p className="text-white/50 text-lg max-w-xl mx-auto">
            {t('landing.featuresSub')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {features.map(({ icon: Icon, titleKey, descKey, color, bg }) => (
            <div
              key={titleKey}
              className="group relative p-6 rounded-2xl bg-surface-1 border border-edge hover:border-brand-500/30 transition-all duration-300 hover:bg-surface-2 flex flex-col"
            >
              <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${bg} mb-4`}>
                <Icon className={`h-5 w-5 ${color}`} />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">{t(titleKey)}</h3>
              <p className="text-sm text-white/50 leading-relaxed flex-1">{t(descKey)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── How it works ──────────────────────────────────────────────────────────────

function HowItWorks() {
  const { t } = useTranslation()

  const steps = [
    { step: '01', titleKey: 'landing.step1Title', descKey: 'landing.step1Desc' },
    { step: '02', titleKey: 'landing.step2Title', descKey: 'landing.step2Desc' },
    { step: '03', titleKey: 'landing.step3Title', descKey: 'landing.step3Desc' },
    { step: '04', titleKey: 'landing.step4Title', descKey: 'landing.step4Desc' },
  ]

  return (
    <section id="how-it-works" className="py-28 relative">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-brand-600/6 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-semibold text-brand-400 uppercase tracking-widest mb-3">{t('landing.processLabel')}</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">{t('landing.processTitle')}</h2>
          <p className="text-white/50 text-lg max-w-xl mx-auto">
            {t('landing.processSub')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {steps.map(({ step, titleKey, descKey }) => (
            <div key={step} className="relative flex flex-col">
              <div className="text-5xl font-black text-brand-500/15 mb-4 leading-none">{step}</div>
              <h3 className="text-base font-semibold text-white mb-2">{t(titleKey)}</h3>
              <p className="text-sm text-white/50 leading-relaxed flex-1">{t(descKey)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── CTA ───────────────────────────────────────────────────────────────────────

function CTA() {
  const { t } = useTranslation()

  const perks = [
    t('landing.perk1'),
    t('landing.perk2'),
    t('landing.perk3'),
    t('landing.perk4'),
    t('landing.perk5'),
  ]

  return (
    <section className="py-28">
      <div className="max-w-6xl mx-auto px-6">
        <div className="relative rounded-3xl overflow-hidden border border-brand-500/20 bg-surface-1">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 bg-gradient-to-br from-brand-600/10 via-transparent to-indigo-600/10" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-brand-600/10 rounded-full blur-[80px]" />
          </div>

          <div className="relative px-8 py-16 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              {t('landing.ctaTitle')}
            </h2>
            <p className="text-white/50 text-lg mb-8 max-w-lg mx-auto">
              {t('landing.ctaSub')}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mb-10">
              {perks.map((p) => (
                <div key={p} className="flex items-center gap-1.5 text-sm text-white/60 whitespace-nowrap">
                  <CheckCircle2 className="h-4 w-4 text-brand-400 flex-shrink-0" />
                  {p}
                </div>
              ))}
            </div>

            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-10 py-4 rounded-2xl bg-gradient-brand text-white font-semibold text-base hover:opacity-90 transition-all shadow-xl shadow-brand-900/50 glow-brand"
            >
              {t('landing.createFreeAccount')} <ArrowRight className="h-4 w-4" />
            </Link>

            <p className="text-sm text-white/25 mt-4">{t('landing.noCreditCard')}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Footer ────────────────────────────────────────────────────────────────────

function Footer() {
  const { t } = useTranslation()
  return (
    <footer className="border-t border-edge py-10">
      <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-brand flex items-center justify-center">
            <Sparkles className="h-3 w-3 text-white" />
          </div>
          <span className="text-sm font-semibold text-white/70">JobBoost AI</span>
        </div>
        <p className="text-xs text-white/25">
          {t('landing.footerCopy', { year: new Date().getFullYear() })}
        </p>
        <div className="flex gap-4 text-xs text-white/30">
          <Link to="/login" className="hover:text-white/60 transition-colors">{t('common.signIn')}</Link>
          <Link to="/register" className="hover:text-white/60 transition-colors">{t('common.getStarted')}</Link>
        </div>
      </div>
    </footer>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function LandingPage() {
  return (
    <div className="bg-surface-0 min-h-screen text-white">
      <Nav />
      <Hero />
      <Features />
      <HowItWorks />
      <CTA />
      <Footer />
    </div>
  )
}
