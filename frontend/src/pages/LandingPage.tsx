import { Link } from 'react-router-dom'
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
  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/[0.05]">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">JobBoost AI</span>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          <a href="#features" className="px-4 py-2 text-sm text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/5">
            Features
          </a>
          <a href="#how-it-works" className="px-4 py-2 text-sm text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/5">
            How it works
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="text-sm text-white/60 hover:text-white transition-colors px-4 py-2 rounded-xl hover:bg-white/5"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white px-4 py-2 rounded-xl bg-gradient-brand hover:opacity-90 transition-opacity shadow-lg shadow-brand-900/40"
          >
            Get started <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  )
}

// ── Hero ──────────────────────────────────────────────────────────────────────

function Hero() {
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
          AI-Powered Career Assistant
        </div>

        {/* Headline */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6 leading-[1.05]">
          <span className="text-white">Land your dream job</span>
          <br />
          <span className="text-gradient">faster with AI</span>
        </h1>

        {/* Sub */}
        <p className="text-lg sm:text-xl text-white/50 max-w-2xl mx-auto mb-10 leading-relaxed">
          Analyze your CV, generate tailored cover letters, simulate real interviews,
          and track every application — all in one place.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-brand text-white font-semibold text-base hover:opacity-90 transition-all shadow-xl shadow-brand-900/50 glow-brand"
          >
            Start for free <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl border border-edge text-white/70 hover:text-white hover:border-brand-500/40 font-medium text-base transition-all hover:bg-surface-2"
          >
            See how it works
          </a>
        </div>

        {/* Trust line */}
        <p className="text-sm text-white/30">
          Free to start &nbsp;·&nbsp; No credit card required &nbsp;·&nbsp; Ready in minutes
        </p>
      </div>
    </section>
  )
}

// ── Features ──────────────────────────────────────────────────────────────────

const features = [
  {
    icon: FileSearch,
    title: 'CV Analysis',
    description: 'Get a detailed 0–100 score with strengths, weaknesses, keyword gaps, and actionable improvements.',
    color: 'text-brand-400',
    bg: 'bg-brand-500/10',
  },
  {
    icon: FileEdit,
    title: 'Cover Letter Generator',
    description: 'Generate a tailored, professional cover letter from your CV and job description in seconds.',
    color: 'text-sky-400',
    bg: 'bg-sky-500/10',
  },
  {
    icon: MessageSquare,
    title: 'Mock Interview',
    description: 'Practice with AI-generated interview questions and get instant coaching on your answers.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: Target,
    title: 'Job Match Score',
    description: 'Score how well your CV matches a specific job description and see exactly what to improve.',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
  {
    icon: Briefcase,
    title: 'Application Tracker',
    description: 'Track every job application with status, notes, and dates — from saved to offer received.',
    color: 'text-rose-400',
    bg: 'bg-rose-500/10',
  },
  {
    icon: BarChart3,
    title: 'Full History',
    description: 'Access all your past analyses, scores, and generated content — everything is saved and searchable.',
    color: 'text-violet-400',
    bg: 'bg-violet-500/10',
  },
]

function Features() {
  return (
    <section id="features" className="py-28 relative">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 right-0 w-[500px] h-[500px] bg-indigo-600/6 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-semibold text-brand-400 uppercase tracking-widest mb-3">Features</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Everything you need to get hired
          </h2>
          <p className="text-white/50 text-lg max-w-xl mx-auto">
            Six AI-powered tools designed to give you an unfair advantage in your job search.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map(({ icon: Icon, title, description, color, bg }) => (
            <div
              key={title}
              className="group relative p-6 rounded-2xl bg-surface-1 border border-edge hover:border-brand-500/30 transition-all duration-300 hover:bg-surface-2"
            >
              <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${bg} mb-4`}>
                <Icon className={`h-5 w-5 ${color}`} />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-white/50 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── How it works ──────────────────────────────────────────────────────────────

const steps = [
  {
    step: '01',
    title: 'Upload your CV',
    description: 'Drop your CV or cover letter as a PDF or DOCX. It\'s stored securely and only visible to you.',
  },
  {
    step: '02',
    title: 'Choose your AI tool',
    description: 'Pick from CV analysis, cover letter generation, interview prep, or job match scoring.',
  },
  {
    step: '03',
    title: 'Get instant insights',
    description: 'Receive a detailed score, specific recommendations, and AI-generated content within seconds.',
  },
  {
    step: '04',
    title: 'Track & improve',
    description: 'Log your applications, monitor your progress, and iterate until you land the role.',
  },
]

function HowItWorks() {
  return (
    <section id="how-it-works" className="py-28 relative">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-brand-600/6 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-semibold text-brand-400 uppercase tracking-widest mb-3">Process</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">How it works</h2>
          <p className="text-white/50 text-lg max-w-xl mx-auto">
            From CV to offer in four simple steps.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map(({ step, title, description }) => (
            <div key={step} className="relative">
              <div className="text-5xl font-black text-brand-500/15 mb-4 leading-none">{step}</div>
              <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-white/50 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── CTA ───────────────────────────────────────────────────────────────────────

const perks = [
  'Free to get started',
  'AI-powered analysis',
  'Cover letter generation',
  'Interview simulation',
  'Application tracking',
]

function CTA() {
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
              Ready to land your dream job?
            </h2>
            <p className="text-white/50 text-lg mb-8 max-w-lg mx-auto">
              Join thousands of job seekers using AI to get ahead in their careers.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
              {perks.map((p) => (
                <div key={p} className="flex items-center gap-1.5 text-sm text-white/60">
                  <CheckCircle2 className="h-4 w-4 text-brand-400" />
                  {p}
                </div>
              ))}
            </div>

            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-10 py-4 rounded-2xl bg-gradient-brand text-white font-semibold text-base hover:opacity-90 transition-all shadow-xl shadow-brand-900/50 glow-brand"
            >
              Create free account <ArrowRight className="h-4 w-4" />
            </Link>

            <p className="text-sm text-white/25 mt-4">No credit card required</p>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Footer ────────────────────────────────────────────────────────────────────

function Footer() {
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
          © {new Date().getFullYear()} JobBoost AI. Built for the SMART/AGIR project.
        </p>
        <div className="flex gap-4 text-xs text-white/30">
          <Link to="/login" className="hover:text-white/60 transition-colors">Sign in</Link>
          <Link to="/register" className="hover:text-white/60 transition-colors">Get started</Link>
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
