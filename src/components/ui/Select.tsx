import { forwardRef, type SelectHTMLAttributes } from 'react'

import { cn } from '@/utils/cn'

export type SelectOption = { value: string; label: string }

export type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> & {
  label: string
  hint?: string
  error?: string
  options: SelectOption[]
  placeholder?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, id, className, options, placeholder, ...props },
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
      <select
        ref={ref}
        id={fieldId}
        className={cn(
          'w-full cursor-pointer appearance-none rounded-xl border bg-fos-navy/40 px-4 py-3 text-sm text-fos-text shadow-inner transition-[border,box-shadow] focus:outline-none',
          'bg-[length:1rem_1rem] bg-[right_0.75rem_center] bg-no-repeat pr-10',
          '[background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2220%22%20height%3D%2220%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22M6%208l4%204%204-4%22%2F%3E%3C%2Fsvg%3E")]',
          error
            ? 'border-fos-error/55 ring-1 ring-fos-error/30 focus:border-fos-error'
            : 'border-fos-border/90 hover:border-fos-border focus:border-fos-purple/55 focus:ring-1 focus:ring-fos-purple/35',
          className,
        )}
        {...props}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="text-xs font-medium text-fos-error">{error}</p>
      ) : hint ? (
        <p className="text-xs text-fos-muted">{hint}</p>
      ) : null}
    </div>
  )
})
