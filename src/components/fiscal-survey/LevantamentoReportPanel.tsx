import { motion } from 'framer-motion'
import {
  AlertTriangle,
  FileDown,
  FileSpreadsheet,
  FileText,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'

import { DataTable } from '@/components/DataTable'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { FiscalSurveyReport } from '@/types/fiscalSurvey'
import { cn } from '@/utils/cn'
import { taxDocTypeLabel } from '@/utils/taxDocDetection'
import {
  exportFiscalSurveyCsv,
  exportFiscalSurveyExcel,
  printLevantamentoFiscalArea,
} from '@/utils/fiscalSurveyExport'

function money(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

type LevantamentoReportPanelProps = {
  report: FiscalSurveyReport
  clientName: string
  className?: string
}

export function LevantamentoReportPanel({
  report,
  clientName,
  className,
}: LevantamentoReportPanelProps) {
  const rowsMes = report.consolidadoPorMes.map((m) => ({
    mes: m.mesLabel,
    entradas: money(m.entradas),
    saidas: money(m.saidas),
    icms: money(m.icms),
    pis: money(m.pis),
    cofins: money(m.cofins),
    notas: String(m.notas),
    produtos: String(m.produtosLinhas),
    inc: String(m.inconsistencias),
  }))

  const rowsDoc = report.detalhesDocumento.map((d) => ({
    arquivo: d.arquivo,
    tipo: taxDocTypeLabel(d.tipo),
    direcao: d.direcao === 'entrada' ? 'Entrada' : 'Saída',
    cfop: d.cfop,
    cst: d.cst,
    icms: money(d.icms),
    pis: money(d.pis),
    cofins: money(d.cofins),
    base: money(d.baseCalculo),
    notas: d.notasRef,
    produtos: d.produtoResumo,
    obs: d.observacao ?? '—',
  }))

  return (
    <div
      id="levantamento-fiscal-print"
      className={cn('space-y-6 print:shadow-none', className)}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h3 className="text-lg font-bold text-fos-text">Levantamento fiscal</h3>
          <p className="text-xs text-fos-muted">
            Resumo do período, movimentação e consolidado mensal — valores simulados para demonstração.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="exportCsv"
            className="gap-2"
            onClick={() => exportFiscalSurveyCsv(report, clientName)}
          >
            <FileText className="size-4 shrink-0 opacity-95" />
            CSV
          </Button>
          <Button
            type="button"
            variant="exportXlsx"
            className="gap-2"
            onClick={() => exportFiscalSurveyExcel(report, clientName)}
          >
            <FileSpreadsheet className="size-4 shrink-0 opacity-95" />
            Excel
          </Button>
          <Button
            type="button"
            variant="exportPdf"
            className="gap-2"
            onClick={() => printLevantamentoFiscalArea()}
          >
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
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50"
        >
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-fos-dim print:text-gray-600">
            <TrendingUp className="size-3.5 text-emerald-500" />
            Total entradas
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-fos-text print:text-gray-900">
            {money(report.movimentacao.totalEntradas)}
          </p>
          <p className="mt-0.5 text-[11px] text-fos-muted">
            {report.movimentacao.qtdNotasEntrada} notas (entrada)
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.03 }}
          className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50"
        >
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-fos-dim print:text-gray-600">
            <TrendingDown className="size-3.5 text-amber-600" />
            Total saídas
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-fos-text print:text-gray-900">
            {money(report.movimentacao.totalSaidas)}
          </p>
          <p className="mt-0.5 text-[11px] text-fos-muted">
            {report.movimentacao.qtdNotasSaida} notas (saída)
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="rounded-xl border border-fos-purple/35 bg-fos-purple-bg/45 px-4 py-3 sm:col-span-2 print:bg-violet-50"
        >
          <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim print:text-gray-600">
            Impostos identificados (período)
          </p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm font-mono font-semibold text-fos-text print:text-gray-900">
            <span>ICMS {money(report.resumoFiscal.icms)}</span>
            <span>PIS {money(report.resumoFiscal.pis)}</span>
            <span>COFINS {money(report.resumoFiscal.cofins)}</span>
          </div>
        </motion.div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Base ICMS total', value: money(report.resumoFiscal.baseIcmsTotal) },
          { label: 'Base PIS/COFINS total', value: money(report.resumoFiscal.basePisCofinsTotal) },
          {
            label: 'Inconsistências',
            value: String(report.inconsistenciasTotal),
            warn: report.inconsistenciasTotal > 0,
          },
        ].map((x) => (
          <div
            key={x.label}
            className={cn(
              'rounded-xl border px-4 py-3',
              x.warn
                ? 'border-fos-warning/45 bg-fos-warning/10'
                : 'border-fos-border bg-fos-surface/80 print:bg-gray-50',
            )}
          >
            <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim">{x.label}</p>
            <p
              className={cn(
                'mt-1 flex items-center gap-1.5 font-mono text-lg font-bold',
                x.warn ? 'text-fos-warning' : 'text-fos-text print:text-gray-900',
              )}
            >
              {x.warn ? <AlertTriangle className="size-4 shrink-0" /> : null}
              {x.value}
            </p>
          </div>
        ))}
      </div>

      <Card flat className="overflow-hidden p-0 print:border-gray-200">
        <div className="border-b border-fos-border px-4 py-3 print:border-gray-200">
          <span className="text-sm font-semibold text-fos-text print:text-gray-900">
            Relatório consolidado por mês
          </span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'mes', header: 'Mês', className: 'font-medium' },
            { key: 'entradas', header: 'Entradas' },
            { key: 'saidas', header: 'Saídas' },
            { key: 'icms', header: 'ICMS' },
            { key: 'pis', header: 'PIS' },
            { key: 'cofins', header: 'COFINS' },
            { key: 'notas', header: 'Notas' },
            { key: 'produtos', header: 'Produtos (linhas)' },
            { key: 'inc', header: 'Inc.' },
          ]}
          rows={rowsMes as Record<string, unknown>[]}
        />
      </Card>

      <Card flat className="overflow-hidden p-0 print:border-gray-200">
        <div className="border-b border-fos-border px-4 py-3 print:border-gray-200">
          <span className="text-sm font-semibold text-fos-text print:text-gray-900">
            Detalhamento por documento
          </span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'arquivo', header: 'Arquivo', className: 'max-w-[140px] font-medium' },
            { key: 'tipo', header: 'Tipo' },
            { key: 'direcao', header: 'Mov.' },
            { key: 'cfop', header: 'CFOP', className: 'font-mono text-xs' },
            { key: 'cst', header: 'CST', className: 'font-mono text-xs' },
            { key: 'icms', header: 'ICMS' },
            { key: 'pis', header: 'PIS' },
            { key: 'cofins', header: 'COFINS' },
            { key: 'base', header: 'Base' },
            { key: 'notas', header: 'Nota', className: 'font-mono text-xs' },
            { key: 'produtos', header: 'Produtos', className: 'max-w-[160px] text-xs text-fos-muted' },
            { key: 'obs', header: 'Obs.', className: 'max-w-[120px] text-xs' },
          ]}
          rows={rowsDoc as Record<string, unknown>[]}
        />
      </Card>

      <p className="hidden print:block text-xs text-gray-600">
        FiscalOS — Levantamento fiscal. Documento gerado para arquivo do cliente.
      </p>
    </div>
  )
}
