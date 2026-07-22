import { motion } from 'framer-motion'
import { Outlet } from 'react-router-dom'

import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'

export function AuthLayout() {
  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden bg-fos-bg px-4 py-10 sm:px-6">
      <div className="pointer-events-none absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <div
        aria-hidden
        className="auth-hero-mesh pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(124,58,237,0.14),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(59,130,246,0.08),_transparent_50%)]"
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-1/4 size-[420px] rounded-full bg-fos-purple/20 blur-[120px]"
        animate={{ opacity: [0.35, 0.55, 0.35], scale: [1, 1.05, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-20 bottom-10 size-[380px] rounded-full bg-fos-purple-secondary/15 blur-[100px]"
        animate={{ opacity: [0.25, 0.45, 0.25], y: [0, 16, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div
        aria-hidden
        className="auth-grid-lines pointer-events-none absolute inset-0 opacity-[0.035]"
      />

      <div className="relative z-10 w-full max-w-[440px]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 flex justify-center"
        >
          <Logo />
        </motion.div>
        <Outlet />
      </div>
    </div>
  )
}
