import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import {
  Search, LayoutDashboard, FileText, Zap, Briefcase,
  MessageSquare, History, User, Sparkles, Users, X, ArrowRight, TrendingUp,
} from 'lucide-react'

const NAV_ITEMS = [
  { to: '/dashboard',         icon: LayoutDashboard, labelKey: 'nav.dashboard',        accent: '#8b5cf6' },
  { to: '/documents',         icon: FileText,         labelKey: 'nav.documents',        accent: '#38bdf8' },
  { to: '/analyse',           icon: Zap,              labelKey: 'nav.aiTools',          accent: '#a78bfa' },
  { to: '/cv-builder',        icon: Sparkles,         labelKey: 'nav.cvBuilder',        accent: '#f472b6' },
  { to: '/interview-sim',     icon: MessageSquare,    labelKey: 'nav.mockInterview',    accent: '#34d399' },
  { to: '/applications',      icon: Briefcase,        labelKey: 'nav.applications',     accent: '#fbbf24' },
  { to: '/interview-reports', icon: Users,            labelKey: 'nav.interviewReports', accent: '#60a5fa' },
  { to: '/skill-gaps',        icon: TrendingUp,       labelKey: 'nav.skillGaps',        accent: '#34d399' },
  { to: '/history',           icon: History,          labelKey: 'nav.history',          accent: '#f87171' },
  { to: '/profile',           icon: User,             labelKey: 'nav.profile',          accent: '#818cf8' },
] as const

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { t } = useTranslation()

  const items = NAV_ITEMS.map((item) => ({ ...item, label: t(item.labelKey) }))
  const filtered = query.trim()
    ? items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()))
    : items

  const close = useCallback(() => { setOpen(false); setQuery('') }, [])
  const go = useCallback((to: string) => { navigate(to); close() }, [navigate, close])

  // Global Cmd/Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen((v) => { if (!v) { setQuery(''); setActive(0) } return !v })
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Auto-focus input when opened
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 40)
  }, [open])

  // Reset active index when query changes
  useEffect(() => { setActive(0) }, [query])

  // Scroll active item into view
  useEffect(() => {
    const el = listRef.current?.children[active] as HTMLElement | undefined
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const onKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'Escape':    close(); break
      case 'ArrowDown': e.preventDefault(); setActive((a) => Math.min(a + 1, filtered.length - 1)); break
      case 'ArrowUp':   e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); break
      case 'Enter':     if (filtered[active]) go(filtered[active].to); break
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="cp-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[200] bg-black/55 backdrop-blur-sm"
            onClick={close}
          />

          {/* Panel */}
          <motion.div
            key="cp-panel"
            initial={{ opacity: 0, scale: 0.93, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: -20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="fixed top-[18%] left-1/2 -translate-x-1/2 z-[201] w-full max-w-md px-4"
          >
            <div
              className="rounded-2xl overflow-hidden border border-white/[0.12] shadow-2xl shadow-black/70"
              style={{ background: 'rgba(7,5,18,0.97)', backdropFilter: 'blur(28px) saturate(200%)' }}
            >
              {/* Search row */}
              <div className="flex items-center gap-3 px-4 h-14 border-b border-white/[0.07]">
                <Search className="h-4 w-4 text-white/25 flex-shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Go to…"
                  className="flex-1 bg-transparent text-sm text-white placeholder-white/20 outline-none"
                />
                {query ? (
                  <button
                    onClick={() => setQuery('')}
                    className="text-white/25 hover:text-white/60 transition-colors p-1"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <kbd className="hidden sm:flex items-center px-1.5 py-0.5 rounded border border-white/[0.08] bg-white/[0.04] text-[10px] font-medium text-white/25 select-none">
                    esc
                  </kbd>
                )}
              </div>

              {/* Results */}
              <div ref={listRef} className="py-1.5 max-h-72 overflow-y-auto">
                {filtered.length === 0 ? (
                  <p className="px-4 py-10 text-center text-sm text-white/25">
                    No results for &quot;{query}&quot;
                  </p>
                ) : (
                  filtered.map((item, i) => {
                    const Icon = item.icon
                    const isActive = i === active
                    return (
                      <button
                        key={item.to}
                        onClick={() => go(item.to)}
                        onMouseEnter={() => setActive(i)}
                        className="w-full flex items-center gap-3 px-4 py-2.5 transition-colors text-left"
                        style={{ background: isActive ? 'rgba(139,92,246,0.09)' : undefined }}
                      >
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform duration-150"
                          style={{
                            background: `${item.accent}18`,
                            transform: isActive ? 'scale(1.08)' : 'scale(1)',
                          }}
                        >
                          <Icon className="h-3.5 w-3.5" style={{ color: item.accent }} />
                        </div>
                        <span
                          className="flex-1 text-sm transition-colors duration-150"
                          style={{ color: isActive ? '#fff' : 'rgba(255,255,255,0.6)' }}
                        >
                          {item.label}
                        </span>
                        <ArrowRight
                          className="h-3.5 w-3.5 flex-shrink-0 transition-all duration-150"
                          style={{
                            color: isActive ? item.accent : 'transparent',
                            transform: isActive ? 'translateX(0)' : 'translateX(-4px)',
                          }}
                        />
                      </button>
                    )
                  })
                )}
              </div>

              {/* Footer hints */}
              <div className="px-4 py-2.5 border-t border-white/[0.06] flex items-center gap-4 text-[10px] text-white/20 select-none">
                <span className="flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded border border-white/[0.1] bg-white/[0.04]">↑</kbd>
                  <kbd className="px-1 py-0.5 rounded border border-white/[0.1] bg-white/[0.04]">↓</kbd>
                  navigate
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded border border-white/[0.1] bg-white/[0.04]">↵</kbd>
                  open
                </span>
                <span className="ml-auto flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded border border-white/[0.1] bg-white/[0.04]">esc</kbd>
                  close
                </span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
