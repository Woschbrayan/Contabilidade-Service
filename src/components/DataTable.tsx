import type { ReactNode } from 'react'

import { cn } from '@/utils/cn'

export type Column<T> = {
  key: keyof T | string
  header: string
  className?: string
  render?: (row: T, index: number) => ReactNode
}

type DataTableProps<T extends Record<string, unknown>> = {
  columns: Column<T>[]
  rows: T[]
  empty?: string
  getRowKey?: (row: T, index: number) => string
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  rows,
  empty = 'Nenhum registro encontrado.',
  getRowKey,
}: DataTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-xl border border-fos-border bg-fos-navy/25">
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-fos-border bg-fos-surface/80 text-[11px] font-semibold uppercase tracking-wider text-fos-dim">
              {columns.map((col) => (
                <th key={String(col.key)} className={cn('px-4 py-3 sm:px-5', col.className)}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-fos-border/80">
            {rows.length === 0 ? (
              <tr>
                <td
                  className="px-5 py-10 text-center text-sm text-fos-muted"
                  colSpan={columns.length}
                >
                  {empty}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr
                  key={getRowKey ? getRowKey(row, i) : i}
                  className="bg-fos-bg/20 transition-colors hover:bg-fos-row-hover"
                >
                  {columns.map((col) => (
                    <td
                      key={String(col.key)}
                      className={cn('px-4 py-3.5 text-fos-text sm:px-5', col.className)}
                    >
                      {col.render
                        ? col.render(row, i)
                        : String(
                            (row as Record<string, unknown>)[col.key as string] ?? '—',
                          )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
