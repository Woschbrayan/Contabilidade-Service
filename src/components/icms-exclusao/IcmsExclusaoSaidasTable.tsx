import { useMemo } from 'react'

import type { IcmsExclusaoReport } from '@/types/icmsExclusaoPisSped'
import { cn } from '@/utils/cn'
import { buildIcmsSaidasMesLinhas, resolveEmpresasForSaidas } from '@/utils/icmsExclusaoSaidasMatrix'
import { maskCpfCnpj } from '@/utils/masks'

function valorCelula(n: number): string {
  return n.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

/** Borda celular na paleta FiscalOS (`fos-border`). */
const cell =
  'border border-fos-border/70 px-4 py-3.5 text-center align-middle text-[13px] leading-snug sm:px-5 print:border-gray-400'

type IcmsExclusaoSaidasTableProps = {
  report: IcmsExclusaoReport
  clientLabel: string
  className?: string
}

/**
 * Quadro “ICMS SOBRE SAÍDAS”: mesmos números do Excel, cores alinhadas ao restante do app (`fos-*`).
 */
export function IcmsExclusaoSaidasTable({ report, clientLabel, className }: IcmsExclusaoSaidasTableProps) {
  const { empresas, linhas } = useMemo(() => {
    const emp = resolveEmpresasForSaidas(report)
    return { empresas: emp, linhas: buildIcmsSaidasMesLinhas(report, emp) }
  }, [report])

  const colCount = 4 + empresas.length
  const aliquotas = report.aliquotasRecuperacao ?? { pis: 0, cofins: 0 }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-fos-border bg-fos-navy/25 shadow-[inset_0_1px_0_0_rgb(124_58_237_/_0.06)]',
        'print:break-inside-avoid print:border-gray-400 print:bg-white print:shadow-none',
        className,
      )}
    >
      <p className="border-b border-fos-border/80 px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-fos-dim print:hidden">
        Demonstrativo principal (espelha o Excel)
      </p>
      <div className="overflow-x-auto print:overflow-visible">
        <table
          className={cn(
            'w-full min-w-[720px] border-collapse bg-fos-navy/[0.07] dark:bg-transparent print:min-w-0 print:bg-white',
          )}
        >
          <thead>
            <tr>
              <td
                colSpan={colCount}
                className={cn(
                  cell,
                  'border-b-2 border-fos-border bg-fos-surface/85 px-5 py-4 text-[15px] font-bold tracking-tight text-fos-text',
                  'print:bg-white print:text-black',
                )}
              >
                {clientLabel}
              </td>
            </tr>
            <tr>
              <td
                colSpan={colCount}
                className={cn(
                  cell,
                  'border-b-2 border-fos-border bg-fos-navy/50 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.12em]',
                  'text-fos-purple-light',
                  'print:border-gray-300 print:bg-purple-50 print:text-violet-900',
                )}
              >
                ICMS SOBRE SAÍDAS
              </td>
            </tr>
            <tr className="bg-fos-surface/85 text-[11px] font-semibold uppercase tracking-wider text-fos-dim print:bg-slate-100 print:text-gray-800">
              <th rowSpan={2} scope="col" className={cn(cell, 'w-[7rem] bg-fos-surface/85 print:bg-slate-100')}>
                Competencia
              </th>
              {empresas.map((e) => (
                <th
                  key={`${e.cnpj}-${e.rotulo ?? ''}`}
                  scope="col"
                  className={cn(
                    cell,
                    'min-w-[7.25rem] bg-fos-surface/85 py-4 text-[12px] font-bold text-fos-text normal-case tracking-normal',
                    'print:bg-slate-100 print:text-black',
                  )}
                >
                  {e.rotulo ?? 'Matriz'}
                </th>
              ))}
              <th
                rowSpan={2}
                scope="col"
                className={cn(
                  cell,
                  'w-[9rem] bg-fos-purple-bg/60 text-fos-accent-value print:bg-violet-100 print:text-violet-950',
                )}
              >
                Total
              </th>
              <th
                rowSpan={2}
                scope="col"
                className={cn(
                  cell,
                  'w-[9rem] bg-fos-purple-bg/30 text-fos-accent-value print:bg-violet-50 print:text-violet-950',
                )}
              >
                PIS
              </th>
              <th
                rowSpan={2}
                scope="col"
                className={cn(
                  cell,
                  'w-[9rem] bg-fos-purple-bg/30 text-fos-accent-value print:bg-violet-50 print:text-violet-950',
                )}
              >
                COFINS
              </th>
            </tr>
            <tr className="border-b border-fos-border bg-fos-bg/30 text-[10px] font-medium text-fos-muted normal-case tracking-normal print:border-gray-300 print:bg-slate-50 print:text-gray-700">
              {empresas.map((e) => (
                <th
                  key={`cnpj-${e.cnpj}`}
                  scope="col"
                  className={cn(cell, 'py-3 font-mono text-[11px] text-fos-text print:text-black')}
                >
                  {e.cnpj && e.cnpj !== '—' ? maskCpfCnpj(e.cnpj) : '—'}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-fos-border/60 print:divide-gray-300">
            {linhas.length === 0 ? (
              <tr>
                <td colSpan={colCount} className={cn(cell, 'py-12 text-sm text-fos-muted print:text-gray-600')}>
                  —
                </td>
              </tr>
            ) : (
              linhas.map((row) => (
                <tr
                  key={row.mesKey}
                  className="bg-fos-bg/15 transition-colors hover:bg-fos-row-hover print:bg-white print:hover:bg-transparent"
                >
                  <td className={cn(cell, 'font-semibold text-fos-text print:text-black')}>{row.label}</td>
                  {row.valoresPorEmpresa.map((v, i) => (
                    <td
                      key={`${row.mesKey}-${i}`}
                      className={cn(cell, 'font-mono tabular-nums text-fos-text print:text-black')}
                    >
                      {valorCelula(v)}
                    </td>
                  ))}
                  <td
                    className={cn(
                      cell,
                      'border-l-2 border-l-fos-purple/40 bg-fos-purple-bg/45 font-mono text-[13px] font-bold tabular-nums text-fos-accent-value',
                      'print:border-l-purple-300 print:bg-violet-50 print:text-violet-950',
                    )}
                  >
                    {valorCelula(row.totalLinha)}
                  </td>
                  <td className={cn(cell, 'bg-fos-purple-bg/20 font-mono tabular-nums text-fos-text print:bg-violet-50 print:text-black')}>
                    {valorCelula(row.totalLinha * aliquotas.pis)}
                  </td>
                  <td className={cn(cell, 'bg-fos-purple-bg/20 font-mono tabular-nums text-fos-text print:bg-violet-50 print:text-black')}>
                    {valorCelula(row.totalLinha * aliquotas.cofins)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
