import { motion } from 'framer-motion'

import { cn } from '@/utils/cn'

export type ProcessStatus =
  | 'queue'
  | 'processing'
  | 'validating'
  | 'done'
  | 'error'

const LABELS: Record<ProcessStatus, string> = {
  queue: 'Em fila',
  processing: 'Processando',
  validating: 'Validando',
  done: 'Concluído',
  error: 'Erro',
}

const STYLES: Record<
  ProcessStatus,
  { box: string; dot: string; glow: string; pulse: boolean }
> = {
  queue: {
    box: 'border-fos-queue-border bg-fos-queue-bg text-fos-muted',
    dot: 'bg-fos-muted',
    glow: 'shadow-[0_0_20px_-6px_rgba(148,163,184,0.35)]',
    pulse: true,
  },
  processing: {
    box: 'border-fos-proc-border bg-fos-proc-bg text-fos-purple-light',
    dot: 'bg-fos-purple-light',
    glow: 'shadow-[0_0_22px_-5px_rgba(124,58,237,0.55)]',
    pulse: true,
  },
  validating: {
    box: 'border-fos-val-border bg-fos-val-bg text-fos-val-text',
    dot: 'bg-fos-info',
    glow: 'shadow-[0_0_22px_-5px_rgba(59,130,246,0.45)]',
    pulse: true,
  },
  done: {
    box: 'border-fos-done-border bg-fos-done-bg text-fos-done-text',
    dot: 'bg-fos-success',
    glow: 'shadow-[0_0_22px_-5px_rgba(16,185,129,0.35)]',
    pulse: false,
  },
  error: {
    box: 'border-fos-err-border bg-fos-err-bg text-fos-err-text',
    dot: 'bg-fos-error',
    glow: 'shadow-[0_0_22px_-5px_rgba(239,68,68,0.4)]',
    pulse: false,
  },
}

export function StatusBadge({ status }: { status: ProcessStatus }) {
  const cfg = STYLES[status]
  return (
    <motion.span
      layout
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold',
        cfg.box,
        cfg.glow,
      )}
    >
      <motion.span
        className={cn('size-1.5 rounded-full', cfg.dot)}
        animate={
          cfg.pulse
            ? { opacity: [1, 0.45, 1], scale: [1, 1.2, 1] }
            : { opacity: 1, scale: 1 }
        }
        transition={{ repeat: cfg.pulse ? Infinity : 0, duration: 1.8, ease: 'easeInOut' }}
      />
      {LABELS[status]}
    </motion.span>
  )
}
