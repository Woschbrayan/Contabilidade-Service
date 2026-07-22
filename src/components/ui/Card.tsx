import type { ReactNode } from 'react'

import { cn } from '@/utils/cn'

export function Card({
  children,
  className,
  glow,
  /** Sem elevação — útil em relatórios densos impressos ou na tela. */
  flat,
}: {
  children: ReactNode
  className?: string
  glow?: boolean
  flat?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-fos-border/90 bg-fos-surface/85 backdrop-blur-xl',
        flat ? 'shadow-none backdrop-blur-none' : glow ? 'shadow-fos-premium' : 'shadow-fos-card',
        className,
      )}
    >
      {children}
    </div>
  )
}
