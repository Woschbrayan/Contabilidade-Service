import { forwardRef, type InputHTMLAttributes } from 'react'

import { cn } from '@/utils/cn'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, id, className, ...props },
  ref,
) {
  const fieldId = id ?? props.name

  return (
    <div className="flex w-full flex-col gap-1.5 text-left">
      <label
        htmlFor={fieldId}
        className="text-xs font-medium uppercase tracking-wider text-fos-dim"
      >
        {label}
      </label>
      <input
        ref={ref}
        id={fieldId}
        className={cn(
          'w-full rounded-xl border bg-fos-navy/40 px-4 py-3 text-sm text-fos-text caret-fos-purple-light shadow-inner transition-[border,box-shadow] placeholder:text-fos-dim/80',
          error
            ? 'border-fos-error/55 ring-1 ring-fos-error/30 focus:border-fos-error'
            : 'border-fos-border/90 hover:border-fos-border focus:border-fos-purple/55 focus:ring-1 focus:ring-fos-purple/35',
          className,
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs font-medium text-fos-error">{error}</p>
      ) : hint ? (
        <p className="text-xs text-fos-muted">{hint}</p>
      ) : null}
    </div>
  )
})
