import { cn } from '@/utils/cn'

type LogoProps = {
  compact?: boolean
  className?: string
}

/** Wordmark alinhado à identidade visual Fiscal + OS */
export function Logo({ compact, className }: LogoProps) {
  return (
    <div className={cn('flex select-none items-center gap-3', className)}>
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-lg bg-fos-purple font-bold text-white shadow-[0_0_28px_-4px_rgba(124,58,237,0.65)]',
          compact ? 'size-8 text-xs' : 'size-11 text-sm md:size-12 md:text-base',
        )}
      >
        F
      </div>
      <div className="min-w-0 leading-none">
        <span
          className={cn(
            'block font-bold tracking-tight text-fos-text',
            compact ? 'text-base' : 'text-xl md:text-2xl',
          )}
        >
          Fiscal<span className="font-light text-fos-purple-secondary">OS</span>
        </span>
        {!compact ? (
          <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.28em] text-fos-dim">
            Plataforma Contábil Inteligente
          </span>
        ) : null}
      </div>
    </div>
  )
}
