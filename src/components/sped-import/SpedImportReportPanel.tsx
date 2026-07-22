import { motion } from 'framer-motion'
import {
  AlertTriangle,
  FileDown,
  FileSpreadsheet,
  FileText,
  Table2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'

import { DataTable } from '@/components/DataTable'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { SpedImportReport } from '@/types/spedImport'
import { cn } from '@/utils/cn'
import {
  exportSpedImportCsv,
  exportSpedImportExcel,
  printSpedImportArea,
} from '@/utils/spedImportExport'

function money(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

type SpedImportReportPanelProps = {
  report: SpedImportReport
  clientName: string
  className?: string
}

export function SpedImportReportPanel({
  report,
  clientName,
  className,
}: SpedImportReportPanelProps) {
  const rowsMes = report.consolidadoPorMes.map((m) => ({
    mes: m.mesLabel,
    entradas: money(m.entradas),
    saidas: money(m.saidas),
    icms: money(m.icms),
    pis: money(m.pis),
    cofins: money(m.cofins),
    notas: String(m.qtdNotas),
  }))

  const rowsNotas = report.notas.map((n) => ({
    doc: n.numDoc,
    data: n.data,
    mov: n.direcao === 'entrada' ? 'Entrada' : 'Saída',
    cfop: n.cfop,
    cst: n.cst,
    valor: money(n.vlDocumento),
    icms: money(n.vlIcms),
    pis: money(n.vlPis),
    cofins: money(n.vlCofins),
    base: money(n.baseIcms),
    chave: n.chave?.length === 44 ? `${n.chave.slice(0, 8)}…` : n.chave || '—',
  }))

  const rowsRegs = report.registrosResumo.map((r) => ({
    tipo: r.tipo,
    qtd: String(r.quantidade),
  }))

  return (
    <div id="sped-import-print" className={cn('space-y-6 print:shadow-none', className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h3 className="text-lg font-bold text-fos-text">Importação SPED — relatório</h3>
          <p className="text-xs text-fos-muted">
            Dados extraídos do arquivo .txt (blocos C100/C170/0150). Versões do layout EFD podem variar;
            valide valores críticos no PVA.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="exportCsv"
            className="gap-2"
            onClick={() => exportSpedImportCsv(report, clientName)}
          >
            <FileText className="size-4 shrink-0 opacity-95" />
            CSV
          </Button>
          <Button
            type="button"
            variant="exportXlsx"
            className="gap-2"
            onClick={() => exportSpedImportExcel(report, clientName)}
          >
            <FileSpreadsheet className="size-4 shrink-0 opacity-95" />
            Excel
          </Button>
          <Button type="button" variant="exportPdf" className="gap-2" onClick={() => printSpedImportArea()}>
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
          Arquivo: {report.arquivoNome} · {report.linhasProcessadas.toLocaleString('pt-BR')} linhas
        </p>
        <p className="mt-1 text-xs text-fos-muted print:text-gray-600">
          Período no arquivo: {report.periodoDetectado.inicioLabel} — {report.periodoDetectado.fimLabel} ·
          Cliente (cadastro): {report.periodoCliente.inicioLabel} — {report.periodoCliente.fimLabel}
        </p>
        <p className="mt-1 text-xs text-fos-dim print:text-gray-500">
          Gerado em: {new Date(report.geradoEm).toLocaleString('pt-BR')}
        </p>
      </div>

      {report.avisosParse.length > 0 ? (
        <div className="rounded-xl border border-fos-warning/40 bg-fos-warning/10 px-4 py-3 text-sm text-fos-warning">
          <p className="font-semibold">Avisos de leitura</p>
          <ul className="mt-2 list-inside list-disc text-xs">
            {report.avisosParse.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50"
        >
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-fos-dim">
            <TrendingUp className="size-3.5 text-emerald-500" />
            Entradas
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-fos-text">{money(report.movimentacao.totalEntradas)}</p>
          <p className="text-[11px] text-fos-muted">{report.movimentacao.qtdNotasEntrada} documentos</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.03 }}
          className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50"
        >
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-fos-dim">
            <TrendingDown className="size-3.5 text-amber-600" />
            Saídas
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-fos-text">{money(report.movimentacao.totalSaidas)}</p>
          <p className="text-[11px] text-fos-muted">{report.movimentacao.qtdNotasSaida} documentos</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="rounded-xl border border-fos-purple/35 bg-fos-purple-bg/45 px-4 py-3 sm:col-span-2 print:bg-violet-50"
        >
          <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim">Impostos identificados</p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm font-mono font-semibold">
            <span>ICMS {money(report.resumoFiscal.icms)}</span>
            <span>PIS {money(report.resumoFiscal.pis)}</span>
            <span>COFINS {money(report.resumoFiscal.cofins)}</span>
          </div>
        </motion.div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50">
          <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim">Base ICMS</p>
          <p className="mt-1 font-mono text-lg font-bold">{money(report.resumoFiscal.baseIcms)}</p>
        </div>
        <div className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50">
          <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim">Base PIS/COFINS (est.)</p>
          <p className="mt-1 font-mono text-lg font-bold">{money(report.resumoFiscal.basePisCofins)}</p>
        </div>
        <div
          className={cn(
            'rounded-xl border px-4 py-3',
            report.inconsistencias.length > 0
              ? 'border-fos-warning/45 bg-fos-warning/10'
              : 'border-fos-border bg-fos-surface/80 print:bg-gray-50',
          )}
        >
          <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim">Inconsistências</p>
          <p className="mt-1 flex items-center gap-1.5 font-mono text-lg font-bold">
            {report.inconsistencias.length > 0 ? (
              <AlertTriangle className="size-4 text-fos-warning" />
            ) : null}
            {report.inconsistencias.length}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-fos-border bg-fos-surface/60 px-4 py-3 text-sm text-fos-text">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-fos-dim">Cadastros SPED</p>
        <p className="mt-1">
          Fornecedores/clientes (reg. 0150):{' '}
          <span className="font-mono font-semibold">{report.cadastros.participantes0150}</span>
          {' · '}
          Linhas de itens (C170):{' '}
          <span className="font-mono font-semibold">{report.cadastros.linhasItensC170}</span>
        </p>
      </div>

      {report.inconsistencias.length > 0 ? (
        <Card flat className="border-fos-warning/35 p-4">
          <p className="text-sm font-semibold text-fos-text">Inconsistências encontradas</p>
          <ul className="mt-2 space-y-2 text-xs text-fos-muted">
            {report.inconsistencias.map((inc, i) => (
              <li key={i}>
                <span className="font-mono text-fos-purple-light">{inc.codigo}</span> — {inc.mensagem}
                {inc.detalhe ? ` (${inc.detalhe})` : ''}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card flat className="overflow-hidden p-0 print:border-gray-200">
        <div className="flex items-center gap-2 border-b border-fos-border px-4 py-3">
          <Table2 className="size-4 text-fos-purple-light" />
          <span className="text-sm font-semibold text-fos-text">Registros SPED (contagem)</span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'tipo', header: 'Registro', className: 'font-mono text-xs' },
            { key: 'qtd', header: 'Quantidade' },
          ]}
          rows={rowsRegs as Record<string, unknown>[]}
        />
      </Card>

      <Card flat className="overflow-hidden p-0 print:border-gray-200">
        <div className="border-b border-fos-border px-4 py-3">
          <span className="text-sm font-semibold text-fos-text">Consolidado por período fiscal (mês)</span>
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
          ]}
          rows={rowsMes as Record<string, unknown>[]}
        />
      </Card>

      <Card flat className="overflow-hidden p-0 print:border-gray-200">
        <div className="flex items-center gap-2 border-b border-fos-border px-4 py-3">
          <FileText className="size-4 text-fos-purple-light" />
          <span className="text-sm font-semibold text-fos-text">
            Relação de notas fiscais ({report.notas.length})
          </span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'doc', header: 'Doc.', className: 'font-mono text-xs' },
            { key: 'data', header: 'Data' },
            { key: 'mov', header: 'Mov.' },
            { key: 'cfop', header: 'CFOP', className: 'font-mono text-xs' },
            { key: 'cst', header: 'CST', className: 'font-mono text-xs' },
            { key: 'valor', header: 'Valor' },
            { key: 'icms', header: 'ICMS' },
            { key: 'pis', header: 'PIS' },
            { key: 'cofins', header: 'COFINS' },
            { key: 'base', header: 'BC ICMS' },
            { key: 'chave', header: 'Chave', className: 'font-mono text-[10px]' },
          ]}
          rows={rowsNotas as Record<string, unknown>[]}
        />
      </Card>

      <p className="hidden print:block text-xs text-gray-600">
        FiscalOS — Importação SPED Fiscal. Documento gerado para arquivo do cliente.
      </p>
    </div>
  )
}
