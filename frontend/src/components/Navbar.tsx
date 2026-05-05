import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../store/authStore'
import { applicationsApi } from '../api/applications'
import { LanguageSwitcher } from './LanguageSwitcher'
import { CalendarDays, Bell, Mail } from 'lucide-react'
import {
  Briefcase, FileText, History, LayoutDashboard,
  LogOut, MessageSquare, User, Zap, Sparkles, X, Menu, Users, TrendingUp,
  ScanText, BarChart2, Scale, Linkedin, GitMerge, CalendarClock,
} from 'lucide-react'
import { clsx } from 'clsx'

const navSections = [
  {
    labelKey: 'nav.sectionCommand',
    items: [
      { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard, accent: '#38bdf8', badgeKey: 'nav.badgeToday' },
      { to: '/applications', labelKey: 'nav.applications', icon: Briefcase, accent: '#fbbf24' },
      { to: '/calendar',     labelKey: 'nav.calendar',     icon: CalendarDays, accent: '#a78bfa' },
      { to: '/reminders',    labelKey: 'nav.reminders',    icon: Bell,         accent: '#fbbf24' },
    ],
  },
  {
    labelKey: 'nav.sectionStudio',
    items: [
      { to: '/documents', labelKey: 'nav.documents', icon: FileText, accent: '#60a5fa' },
      { to: '/cv-builder', labelKey: 'nav.cvBuilder', icon: Sparkles, accent: '#f472b6' },
      { to: '/analyse', labelKey: 'nav.aiTools', icon: Zap, accent: '#a78bfa' },
      { to: '/ats-scanner', labelKey: 'nav.atsScanner', icon: ScanText, accent: '#fb923c' },
      { to: '/cv-diff', labelKey: 'nav.cvDiff', icon: GitMerge, accent: '#c084fc' },
      { to: '/cover-letter', labelKey: 'nav.coverLetter',  icon: Mail, accent: '#c084fc' },
    ],
  },
  {
    labelKey: 'nav.sectionInterviews',
    items: [
      { to: '/interview-sim', labelKey: 'nav.mockInterview', icon: MessageSquare, accent: '#34d399' },
      { to: '/interview-reports', labelKey: 'nav.interviewReports', icon: Users, accent: '#60a5fa' },
    ],
  },
  {
    labelKey: 'nav.sectionInsights',
    items: [
      { to: '/analytics', labelKey: 'nav.analytics', icon: BarChart2, accent: '#22d3ee' },
      { to: '/skill-gaps', labelKey: 'nav.skillGaps', icon: TrendingUp, accent: '#34d399' },
      { to: '/offer-compare', labelKey: 'nav.offerCompare', icon: Scale, accent: '#a3e635' },
      { to: '/linkedin', labelKey: 'nav.linkedin', icon: Linkedin, accent: '#0a66c2' },
      { to: '/history', labelKey: 'nav.history', icon: History, accent: '#f87171' },
    ],
  },
  {
    labelKey: 'nav.sectionAccount',
    items: [
      { to: '/profile', labelKey: 'nav.profile', icon: User, accent: '#818cf8' },
    ],
  },
]

interface NavbarProps {
  mobileOpen: boolean
  onMobileToggle: () => void
  onMobileClose: () => void
}

export function Navbar({ mobileOpen, onMobileToggle, onMobileClose }: NavbarProps) {
  const { pathname } = useLocation()
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const { t } = useTranslation()

  const { data: apps = [] } = useQuery({ queryKey: ['applications'], queryFn: applicationsApi.list })
  const activeCount = apps.filter((a) =>
    ['applied', 'phone_screen', 'interview', 'offer'].includes(a.status)
  ).length

  useEffect(() => { onMobileClose() }, [pathname])
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onMobileClose() }
    document.addEventListener('keydown', fn)
    return () => document.removeEventListener('keydown', fn)
  }, [onMobileClose])

  const initials = user?.full_name
    ? user.full_name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
    : user?.email?.[0]?.toUpperCase() ?? '?'

  const handleLogout = () => { logout(); navigate('/') }

  const sidebar = (
    <aside
      className="command-panel flex h-full flex-col rounded-none border-y-0 border-l-0"
    >
      {/* Logo */}
      <div className="flex h-16 flex-shrink-0 items-center justify-between border-b border-white/[0.08] px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-200/20 bg-cyan-200/10 shadow-sm shadow-brand-950/40">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <span className="block text-sm font-black leading-none text-white">JobBoost AI</span>
            <span className="mt-1 block text-[10px] font-bold uppercase tracking-widest text-white/28">Workspace</span>
          </div>
        </div>
        <button
          onClick={onMobileClose}
          className="md:hidden p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.labelKey}>
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-white/22">
              {t(section.labelKey)}
            </div>
            <div className="space-y-0.5">
              {section.items.map(({ to, labelKey, icon: Icon, accent, badgeKey }) => {
                const active = pathname.startsWith(to)
                return (
                  <Link
                    key={to}
                    to={to}
                    className={clsx(
                      'relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                      active ? 'text-white' : 'text-white/48 hover:text-white/85 hover:bg-white/[0.045]',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-bg"
                        className="absolute inset-0 rounded-lg"
                        style={{ background: `${accent}16`, border: `1px solid ${accent}34` }}
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-bar"
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                        style={{ background: accent }}
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      />
                    )}
                    <span
                      className="relative flex-shrink-0 w-7 h-7 rounded-md flex items-center justify-center transition-colors duration-200"
                      style={active ? { background: `${accent}20` } : {}}
                    >
                      <Icon
                        className="h-4 w-4 transition-colors duration-200"
                        style={{ color: active ? accent : undefined }}
                      />
                    </span>
                    <span className="relative truncate">{t(labelKey)}</span>
                    {badgeKey && (
                      <span className="relative ml-auto rounded-md border border-cyan-400/20 bg-cyan-400/8 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
                        {t(badgeKey)}
                      </span>
                    )}
                    {to === '/applications' && activeCount > 0 && (
                      <span className="relative ml-auto flex-shrink-0 min-w-[18px] h-[18px] rounded-full text-white text-[10px] font-bold flex items-center justify-center px-1 tabular-nums animate-badge-pop"
                        style={{ background: 'linear-gradient(135deg, #1c96d4, #16a34a)', boxShadow: '0 0 8px rgba(28,150,212,0.35)' }}>
                        {activeCount > 99 ? '99+' : activeCount}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="flex-shrink-0 border-t border-white/[0.08] px-3 py-4">
        {/* ⌘K hint */}
        <button
          className="w-full flex items-center justify-between px-3 py-2 mb-2 rounded-lg border border-edge hover:border-white/20 text-white/35 hover:text-white/60 transition-all duration-150 group"
          style={{ background: 'rgba(255,255,255,0.025)' }}
          onClick={() => {
            const e = new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true })
            window.dispatchEvent(e)
          }}
        >
          <span className="text-xs font-medium flex items-center gap-2"><CalendarClock className="h-3.5 w-3.5" /> {t('nav.quickNavigate')}</span>
          <span className="flex items-center gap-0.5">
            <kbd className="px-1.5 py-0.5 rounded text-[10px] font-semibold border border-white/[0.1] bg-white/[0.04]">⌘</kbd>
            <kbd className="px-1.5 py-0.5 rounded text-[10px] font-semibold border border-white/[0.1] bg-white/[0.04]">K</kbd>
          </span>
        </button>
        <LanguageSwitcher className="mb-2 w-full justify-center" />
        <Link
          to="/profile"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/[0.05] transition-colors group mb-1"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center text-xs font-bold text-white flex-shrink-0 shadow-sm shadow-brand-950/30">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white/90 truncate leading-none mb-0.5">
              {user?.full_name ?? t('common.user')}
            </p>
            <p className="text-xs text-white/30 truncate">{user?.email}</p>
          </div>
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-sm text-white/40 hover:text-red-400 hover:bg-red-500/[0.08] transition-all duration-150"
        >
          <LogOut className="h-4 w-4" />
          {t('common.signOut')}
        </button>
      </div>
    </aside>
  )

  return (
    <>
      {/* Mobile top bar */}
      <header
        className="md:hidden fixed top-0 left-0 right-0 z-40 h-14 flex items-center px-4 gap-3 border-b"
        style={{ background: 'rgba(8, 11, 17, 0.98)', borderColor: 'rgba(180,195,215,0.12)' }}
      >
        <button
          onClick={onMobileToggle}
          className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-brand flex items-center justify-center">
            <Sparkles className="h-3 w-3 text-white" />
          </div>
          <span className="font-bold text-sm text-white">JobBoost AI</span>
        </div>
      </header>

      {/* Desktop sidebar */}
      <div className="hidden md:block fixed inset-y-0 left-0 w-72 z-40">
        {sidebar}
      </div>

      {/* Mobile overlay + drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden fixed inset-0 z-40 bg-black/60"
              onClick={onMobileClose}
            />
            <motion.div
              key="drawer"
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="md:hidden fixed inset-y-0 left-0 z-50 w-72"
            >
              {sidebar}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

export function MobileMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="md:hidden p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/[0.06]">
      <Menu className="h-5 w-5" />
    </button>
  )
}
