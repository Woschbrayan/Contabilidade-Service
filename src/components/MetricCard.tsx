import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/utils/cn'

export type MetricCardProps = {
  label: string
  value: string
  trend?: string
  trendTone?: 'up' | 'down' | 'warn' | 'neutral'
  icon?: LucideIcon
  accent?: boolean
}

export function MetricCard({
  label,
  value,
  trend,
  trendTone = 'neutral',
  icon: Icon,
  accent,
}: MetricCardProps) {
  const trendCls =
    trendTone === 'up'
      ? 'text-fos-success'
      : trendTone === 'down'
        ? 'text-fos-error'
        : trendTone === 'warn'
          ? 'text-fos-warning'
          : 'text-fos-dim'

  return (
    <motion.div
      layout
      whileHover={{ y: -2 }}
      className={cn(
        'rounded-xl border px-4 py-4 transition-colors duration-200 sm:px-5 sm:py-5',
        accent
          ? 'border-fos-accent-border-strong bg-fos-purple-bg/90 shadow-[0_0_40px_-20px_rgba(124,58,237,0.55)]'
          : 'border-fos-border bg-fos-metric hover:border-fos-metric-border-hover',
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <p
          className={cn(
            'text-[11px] font-medium uppercase tracking-wide',
            accent ? 'text-fos-purple-light' : 'text-fos-dim',
          )}
        >
          {label}
        </p>
        {Icon ? (
          <span
            className={cn(
              'flex size-8 items-center justify-center rounded-lg border text-fos-muted',
              accent
                ? 'border-fos-purple/40 bg-fos-purple/15 text-fos-purple-light'
                : 'border-fos-border bg-fos-navy/60',
            )}
          >
            <Icon className="size-4" strokeWidth={1.75} />
          </span>
        ) : null}
      </div>
      <p
        className={cn(
          'font-mono text-2xl font-bold tabular-nums tracking-tight sm:text-[26px]',
          accent ? 'text-fos-accent-value' : 'text-fos-text',
        )}
      >
        {value}
      </p>
      {trend ? (
        <p className={cn('mt-2 text-[10px] font-medium', trendCls)}>{trend}</p>
      ) : null}
    </motion.div>
  )
}
