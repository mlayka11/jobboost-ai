import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/authStore'
import { LanguageSwitcher } from './LanguageSwitcher'
import {
  Briefcase,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  User,
  Zap,
  Sparkles,
} from 'lucide-react'
import { clsx } from 'clsx'

const navItems = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/documents', labelKey: 'nav.documents', icon: FileText },
  { to: '/analyse', labelKey: 'nav.aiTools', icon: Zap },
  { to: '/interview-sim', labelKey: 'nav.mockInterview', icon: MessageSquare },
  { to: '/applications', labelKey: 'nav.applications', icon: Briefcase },
  { to: '/history', labelKey: 'nav.history', icon: History },
  { to: '/profile', labelKey: 'nav.profile', icon: User },
]

export function Navbar() {
  const { pathname } = useLocation()
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const { t } = useTranslation()

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : user?.email?.[0]?.toUpperCase() ?? '?'

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <aside className="fixed inset-y-0 left-0 w-64 flex flex-col bg-surface-1 border-r border-edge z-40">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-6 h-16 border-b border-edge flex-shrink-0">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-brand shadow-lg shadow-brand-900/40">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <span className="font-bold text-base text-white tracking-tight">JobBoost AI</span>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, labelKey, icon: Icon }) => {
          const active = pathname.startsWith(to)
          return (
            <Link
              key={to}
              to={to}
              className={clsx(
                'relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                active
                  ? 'bg-brand-500/10 text-white'
                  : 'text-white/45 hover:text-white/80 hover:bg-white/[0.04]',
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r bg-brand-400" />
              )}
              <Icon className={clsx('h-4 w-4 flex-shrink-0 transition-colors', active ? 'text-brand-400' : '')} />
              <span className="truncate">{t(labelKey)}</span>
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-edge flex-shrink-0">
        <LanguageSwitcher className="mb-3 w-full justify-center" />
        <Link
          to="/profile"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-2 transition-colors mb-1 group"
        >
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center text-xs font-bold text-white shadow-md shadow-brand-900/30">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate leading-none mb-0.5 group-hover:text-brand-200 transition-colors">
              {user?.full_name ?? t('common.user')}
            </p>
            <p className="text-xs text-white/35 truncate">{user?.email}</p>
          </div>
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm text-white/35 hover:text-red-400 hover:bg-red-500/5 transition-all duration-150"
        >
          <LogOut className="h-4 w-4" />
          {t('common.signOut')}
        </button>
      </div>
    </aside>
  )
}
