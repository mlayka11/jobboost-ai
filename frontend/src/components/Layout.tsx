import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Navbar } from './Navbar'
import { ExperienceBackground } from './ExperienceBackground'
import { CareerCopilotPanel } from './CareerCopilotPanel'
import { CareerSequence } from './CareerSequence'

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="experience-shell min-h-screen flex">
      <ExperienceBackground variant="app" />
      <Navbar
        mobileOpen={mobileOpen}
        onMobileToggle={() => setMobileOpen(v => !v)}
        onMobileClose={() => setMobileOpen(false)}
      />
      <main className="flex-1 md:ml-72 min-h-screen pt-14 md:pt-0">
        <div className="mx-auto grid max-w-[1540px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="mb-6">
              <CareerSequence />
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 18, scale: 0.985, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -12, scale: 0.99, filter: 'blur(6px)' }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="reveal-in"
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
          <CareerCopilotPanel />
        </div>
      </main>
    </div>
  )
}
