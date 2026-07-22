import { motion } from 'framer-motion'
import {
  FileDown,
  FileSpreadsheet,
  FileText,
} from 'lucide-react'

import { DataTable } from '@/components/DataTable'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { TaxRecoveryReport } from '@/types/taxRecovery'
import { cn } from '@/utils/cn'
import { taxDocTypeLabel } from '@/utils/taxDocDetection'
import {
  exportTaxRecoveryCsv,
  exportTaxRecoveryExcel,
  printTaxReportArea,
} from '@/utils/taxRecoveryExport'

function money(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

type TaxRecoveryReportPanelProps = {
  report: TaxRecoveryReport
  clientName: string
  className?: string
}

export function TaxRecoveryReportPanel({
  report,
  clientName,
  className,
}: TaxRecoveryReportPanelProps) {
  const rows = report.detalhesDocumento.map((d) => ({
    arquivo: d.arquivo,
    tipo: taxDocTypeLabel(d.tipo),
    cfop: d.cfop,
    cst: d.cst,
    icms: money(d.icms),
    pis: money(d.pis),
    cofins: money(d.cofins),
    obs: d.observacao ?? '—',
  }))

  return (
    <div
      id="tax-recovery-report-print"
      className={cn('space-y-6 print:shadow-none', className)}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h3 className="text-lg font-bold text-fos-text">Relatório tributário</h3>
          <p className="text-xs text-fos-muted">
            Valores simulados para demonstração — conecte a engine fiscal para dados reais.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="exportCsv"
            className="gap-2"
            onClick={() => exportTaxRecoveryCsv(report, clientName)}
          >
            <FileText className="size-4 shrink-0 opacity-95" />
            CSV
          </Button>
          <Button
            type="button"
            variant="exportXlsx"
            className="gap-2"
            onClick={() => exportTaxRecoveryExcel(report, clientName)}
          >
            <FileSpreadsheet className="size-4 shrink-0 opacity-95" />
            Excel
          </Button>
          <Button type="button" variant="exportPdf" className="gap-2" onClick={() => printTaxReportArea()}>
            <FileDown className="size-4 shrink-0 opacity-95" />
            PDF
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-fos-border bg-fos-navy/20 p-4 print:border-gray-300 print:bg-white">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-fos-dim print:text-gray-600">
          Identificação
        </p>
        <p className="mt-1 text-sm font-semibold text-fos-text print:text-gray-900">{clientName}</p>
        <p className="mt-1 text-xs text-fos-muted print:text-gray-600">
          Período analisado: {report.periodoAnalisado.inicioLabel} — {report.periodoAnalisado.fimLabel}
        </p>
        <p className="mt-1 text-xs text-fos-dim print:text-gray-500">
          Gerado em: {new Date(report.geradoEm).toLocaleString('pt-BR')}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'ICMS identificado', value: money(report.resumo.icmsIdentificado), accent: false },
          { label: 'PIS identificado', value: money(report.resumo.pisIdentificado), accent: false },
          { label: 'COFINS identificado', value: money(report.resumo.cofinsIdentificado), accent: false },
          {
            label: 'Créditos recuperáveis (est.)',
            value: money(report.resumo.creditosRecuperaveisTotal),
            accent: true,
          },
        ].map((m) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              'rounded-xl border px-4 py-3 print:border-gray-200',
              m.accent
                ? 'border-fos-purple/40 bg-fos-purple-bg/50 print:bg-violet-50'
                : 'border-fos-border bg-fos-surface/80 print:bg-gray-50',
            )}
          >
            <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim print:text-gray-600">
              {m.label}
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-fos-text print:text-gray-900">{m.value}</p>
          </motion.div>
        ))}
        <div className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50">
          <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim print:text-gray-600">
            Inconsistências
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-fos-warning">{report.resumo.inconsistencias}</p>
        </div>
      </div>

      <Card flat className="overflow-hidden p-0 print:border-gray-200">
        <div className="flex items-center gap-2 border-b border-fos-border px-4 py-3 print:border-gray-200">
          <FileText className="size-4 text-fos-purple-light" />
          <span className="text-sm font-semibold text-fos-text print:text-gray-900">
            Detalhamento por documento
          </span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'arquivo', header: 'Arquivo', className: 'font-medium' },
            { key: 'tipo', header: 'Tipo' },
            { key: 'cfop', header: 'CFOP', className: 'font-mono text-xs' },
            { key: 'cst', header: 'CST', className: 'font-mono text-xs' },
            { key: 'icms', header: 'ICMS' },
            { key: 'pis', header: 'PIS' },
            { key: 'cofins', header: 'COFINS' },
            { key: 'obs', header: 'Obs.', className: 'max-w-[180px] text-xs text-fos-muted' },
          ]}
          rows={rows as Record<string, unknown>[]}
        />
      </Card>

      <p className="hidden print:block text-xs text-gray-600">
        FiscalOS — Recuperação Tributária. Documento gerado para arquivo do cliente.
      </p>
    </div>
  )
}
