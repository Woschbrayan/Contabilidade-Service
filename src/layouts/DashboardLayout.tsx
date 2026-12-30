import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { Outlet } from 'react-router-dom'

import { Sidebar } from '@/components/Sidebar'
import { Topbar } from '@/components/Topbar'

export function DashboardLayout() {
  const [open, setOpen] = useState(false)

  return (
    <div className="flex min-h-svh bg-fos-bg print:min-h-0 print:bg-white">
      <div className="sticky top-0 hidden h-svh lg:flex print:hidden">
        <Sidebar />
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="mobile-nav"
            className="fixed inset-0 z-40 flex print:hidden lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <button
              type="button"
              aria-label="Fechar menu"
              className="absolute inset-0 bg-black/55 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <motion.div
              className="relative z-10 h-full"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            >
              <Sidebar onNavigate={() => setOpen(false)} className="h-full shadow-fos-card" />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col print:block print:w-full">
        <Topbar onMenu={() => setOpen(true)} />
        <main className="relative flex-1 px-4 py-6 print:px-6 print:py-6 sm:px-6 lg:px-8 lg:py-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_rgba(124,58,237,0.07),_transparent_55%)] print:hidden"
          />
          <Outlet />
        </main>
      </div>
    </div>
  )
}
