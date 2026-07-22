import { AnimatePresence, motion } from 'framer-motion'
import { Activity, Clock, FileCheck } from 'lucide-react'

type TaxRecoveryProcessingOverlayProps = {
  open: boolean
  progress: number
  phaseLabel: string
  etaSec: number
  filesProcessed: number
  totalFiles: number
  title?: string
  subtitle?: string
}

export function TaxRecoveryProcessingOverlay({
  open,
  progress,
  phaseLabel,
  etaSec,
  filesProcessed,
  totalFiles,
  title = 'Processamento inteligente',
  subtitle = 'Analisando bases fiscais e aplicando regras de recuperação — não feche esta janela.',
}: TaxRecoveryProcessingOverlayProps) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[300] flex items-center justify-center bg-fos-bg/85 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-fos-border bg-fos-surface p-8 shadow-fos-premium"
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          >
            <div className="mb-6 flex justify-center">
              <motion.span
                className="relative flex size-16 items-center justify-center rounded-2xl border border-fos-purple/35 bg-fos-purple-bg"
                animate={{ rotate: [0, 360] }}
                transition={{ repeat: Infinity, duration: 2.8, ease: 'linear' }}
              >
                <Activity className="size-8 text-fos-purple-light" strokeWidth={1.5} />
              </motion.span>
            </div>
            <h2 className="text-center text-lg font-bold text-fos-text">{title}</h2>
            <p className="mt-2 text-center text-sm text-fos-muted">{subtitle}</p>

            <div className="mt-6 space-y-3">
              <div className="h-2 overflow-hidden rounded-full bg-fos-navy/80">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-fos-purple to-fos-purple-secondary"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.2 }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-fos-dim">
                <span className="font-medium text-fos-purple-light">{phaseLabel}</span>
                <span>{Math.round(progress)}%</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-fos-border bg-fos-navy/30 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-fos-dim">
                  <Clock className="size-3.5" />
                  Tempo estimado
                </div>
                <p className="mt-1 font-mono font-semibold text-fos-text">
                  {etaSec > 0 ? `~${etaSec}s` : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-fos-border bg-fos-navy/30 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-fos-dim">
                  <FileCheck className="size-3.5" />
                  Arquivos
                </div>
                <p className="mt-1 font-mono font-semibold text-fos-text">
                  {filesProcessed} / {totalFiles}
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
