import type { HTMLMotionProps } from 'framer-motion'
import { motion } from 'framer-motion'
import { forwardRef } from 'react'

import { cn } from '@/utils/cn'

type ButtonProps = HTMLMotionProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'exportCsv' | 'exportXlsx' | 'exportPdf'
  loading?: boolean
}

const exportToolbar =
  'min-w-[5.75rem] justify-center gap-2.5 px-5 py-[0.65rem] text-white shadow-[inset_0_1px_0_0_rgb(255_255_255_/_0.18)] hover:brightness-[1.07] active:brightness-[0.94] hover:shadow-[inset_0_1px_0_0_rgb(255_255_255_/_0.26)]'

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', loading, disabled, children, ...props },
  ref,
) {
  const isExport =
    variant === 'exportCsv' || variant === 'exportXlsx' || variant === 'exportPdf'

  const base =
    'relative inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-fos-focus-ring-offset disabled:pointer-events-none disabled:opacity-45'

  const styles: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-fos-purple text-white shadow-none ring-1 ring-inset ring-white/15 hover:bg-fos-purple-secondary hover:ring-white/22 hover:brightness-[1.03] active:scale-[0.99]',
    secondary:
      'bg-fos-surface text-fos-text shadow-[inset_0_0_0_1px_rgba(30,42,74,0.9)] hover:border-fos-border hover:bg-fos-navy/80',
    outline:
      'bg-transparent text-fos-text shadow-[inset_0_0_0_1px_rgba(30,42,74,1)] hover:shadow-[inset_0_0_0_1px_rgba(124,58,237,0.55),0_0_24px_-8px_rgba(124,58,237,0.45)] hover:text-fos-text',
    ghost:
      'bg-transparent text-fos-muted hover:bg-fos-hover hover:text-fos-text',
    exportCsv: cn(
      exportToolbar,
      'bg-[color:var(--color-fos-export-csv-btn)] focus-visible:ring-[color:var(--color-fos-export-csv-ring)]',
    ),
    exportXlsx: cn(
      exportToolbar,
      'bg-[color:var(--color-fos-export-xlsx-btn)] focus-visible:ring-[color:var(--color-fos-export-xlsx-ring)]',
    ),
    exportPdf: cn(
      exportToolbar,
      'bg-[color:var(--color-fos-export-pdf-btn)] focus-visible:ring-[color:var(--color-fos-export-pdf-ring)]',
    ),
  }

  return (
    <motion.button
      ref={ref}
      whileHover={{ y: variant === 'ghost' || isExport ? 0 : -1 }}
      whileTap={{ scale: isExport ? 0.985 : 0.98 }}
      className={cn(base, styles[variant], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="pointer-events-none flex items-center gap-2">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/25 border-t-white" />
          Carregando…
        </span>
      ) : (
        children
      )}
    </motion.button>
  )
})
