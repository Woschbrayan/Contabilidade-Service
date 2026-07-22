import { motion } from 'framer-motion'
import { FileUp } from 'lucide-react'
import { useCallback, useState } from 'react'

import { cn } from '@/utils/cn'

type EfdContribAuditDropzoneProps = {
  onPick: (files: File[]) => void
  disabled?: boolean
  className?: string
}

export function EfdContribAuditDropzone({ onPick, disabled, className }: EfdContribAuditDropzoneProps) {
  const [drag, setDrag] = useState(false)

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDrag(false)
      if (disabled) return
      const list = e.dataTransfer?.files
      if (list?.length) onPick(Array.from(list))
    },
    [disabled, onPick],
  )

  return (
    <motion.div
      layout
      onDragEnter={(e) => {
        e.preventDefault()
        if (!disabled) setDrag(true)
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        e.preventDefault()
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false)
      }}
      onDrop={onDrop}
      className={cn(
        'relative rounded-2xl border-2 border-dashed transition-colors',
        drag
          ? 'border-fos-purple bg-fos-purple-bg/30'
          : 'border-fos-border bg-fos-navy/20 hover:border-fos-purple/40',
        disabled && 'pointer-events-none opacity-45',
        className,
      )}
    >
      <label className="flex cursor-pointer flex-col items-center gap-3 px-6 py-12 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border border-fos-border bg-fos-surface text-fos-purple-light shadow-none ring-1 ring-fos-border/70">
          <FileUp className="size-7" strokeWidth={1.5} />
        </span>
        <div>
          <p className="text-sm font-semibold text-fos-text">
            Arraste a EFD ou <span className="text-fos-purple-light">clique para selecionar</span>
          </p>
          <p className="mt-1 text-xs text-fos-muted">
            Arquivo .txt (EFD Contribuições). Consolidação: M200/M600. Detalhes: M210/M220/M610/M620.
          </p>
        </div>
        <input
          type="file"
          className="sr-only"
          multiple
          accept=".txt,text/plain"
          disabled={disabled}
          onChange={(e) => {
            const list = e.target.files
            if (list?.length) onPick(Array.from(list))
            e.target.value = ''
          }}
        />
      </label>
    </motion.div>
  )
}

