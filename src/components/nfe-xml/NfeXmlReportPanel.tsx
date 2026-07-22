import { motion } from 'framer-motion'
import {
  AlertTriangle,
  FileDown,
  FileSpreadsheet,
  FileText,
  Package,
  Receipt,
  Table2,
} from 'lucide-react'

import { DataTable } from '@/components/DataTable'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { NfeXmlImportReport } from '@/types/nfeXmlImport'
import { cn } from '@/utils/cn'
import {
  exportNfeXmlImportCsv,
  exportNfeXmlImportExcel,
  printNfeXmlImportArea,
} from '@/utils/nfeXmlExport'

function money(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

type NfeXmlReportPanelProps = {
  report: NfeXmlImportReport
  clientName: string
  className?: string
}

export function NfeXmlReportPanel({ report, clientName, className }: NfeXmlReportPanelProps) {
  const rowsMes = report.consolidadoPorMes.map((m) => ({
    mes: m.mesLabel,
    notas: String(m.notas),
    vnf: money(m.vNF),
    vprod: money(m.vProd),
    icms: money(m.icms),
    pis: money(m.pis),
    cofins: money(m.cofins),
  }))

  const rowsNotas = report.notas.map((n) => ({
    chave: n.chave.length === 44 ? `${n.chave.slice(0, 10)}…` : n.chave || '—',
    numero: n.numero,
    serie: n.serie,
    dhEmi: n.dhEmi,
    emit: n.emitente,
    emitDoc: n.emitDoc,
    dest: n.destinatario,
    destDoc: n.destDoc,
    vnf: money(n.vNF),
    itens: String(n.itens),
    icms: money(n.vIcms),
    arquivo: n.arquivo,
  }))

  const rowsProd = report.produtos.map((p) => ({
    nNF: p.nNF,
    item: p.nItem,
    cProd: p.cProd,
    xProd: p.xProd,
    ncm: p.ncm,
    cfop: p.cfop,
    q: String(p.qCom),
    vun: money(p.vUnCom),
    vprod: money(p.vProd),
    cst: p.cstIcms,
    vicms: money(p.vIcms),
    vpis: money(p.vPis),
    vcof: money(p.vCofins),
  }))

  return (
    <div id="nfe-xml-import-print" className={cn('space-y-6 print:shadow-none', className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h3 className="text-lg font-bold text-fos-text">Importação XML NF-e</h3>
          <p className="text-xs text-fos-muted">
            Resumo das notas, totais de produtos e tributos consolidados por período de emissão.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="exportCsv"
            className="gap-2"
            onClick={() => exportNfeXmlImportCsv(report, clientName)}
          >
            <FileText className="size-4 shrink-0 opacity-95" />
            CSV
          </Button>
          <Button
            type="button"
            variant="exportXlsx"
            className="gap-2"
            onClick={() => exportNfeXmlImportExcel(report, clientName)}
          >
            <FileSpreadsheet className="size-4 shrink-0 opacity-95" />
            Excel
          </Button>
          <Button type="button" variant="exportPdf" className="gap-2" onClick={() => printNfeXmlImportArea()}>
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
          {report.qtdNotas} NF-e · {report.qtdLinhasProduto} linhas de produto ·{' '}
          {report.arquivos.length} arquivo(s)
        </p>
        <p className="mt-1 text-xs text-fos-muted print:text-gray-600">
          Período (emissão nos XML): {report.periodoDetectado.inicioLabel} —{' '}
          {report.periodoDetectado.fimLabel} · Cadastro cliente: {report.periodoCliente.inicioLabel} —{' '}
          {report.periodoCliente.fimLabel}
        </p>
        <p className="mt-1 text-xs text-fos-dim print:text-gray-500">
          Gerado em: {new Date(report.geradoEm).toLocaleString('pt-BR')}
        </p>
      </div>

      {report.avisos.length > 0 ? (
        <div className="rounded-xl border border-fos-warning/40 bg-fos-warning/10 px-4 py-3 text-sm text-fos-warning">
          <p className="font-semibold">Avisos</p>
          <ul className="mt-2 list-inside list-disc text-xs">
            {report.avisos.map((w, i) => (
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
            <Receipt className="size-3.5 text-fos-purple-light" />
            NF-e importadas
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-fos-text">{report.qtdNotas}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.03 }}
          className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50"
        >
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-fos-dim">
            <Package className="size-3.5 text-emerald-500" />
            Linhas de produto
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-fos-text">{report.qtdLinhasProduto}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="rounded-xl border border-fos-purple/35 bg-fos-purple-bg/45 px-4 py-3 sm:col-span-2 print:bg-violet-50"
        >
          <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim">
            Totais tributários (soma XML)
          </p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm font-mono font-semibold">
            <span>ICMS {money(report.resumoFiscal.icms)}</span>
            <span>PIS {money(report.resumoFiscal.pis)}</span>
            <span>COFINS {money(report.resumoFiscal.cofins)}</span>
          </div>
        </motion.div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50">
          <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim">Valor total NF-e</p>
          <p className="mt-1 font-mono text-xl font-bold">{money(report.resumoFiscal.vNFTotal)}</p>
        </div>
        <div className="rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3 print:bg-gray-50">
          <p className="text-[10px] font-medium uppercase tracking-wider text-fos-dim">Soma vProd (itens)</p>
          <p className="mt-1 font-mono text-xl font-bold">{money(report.resumoFiscal.vProdSum)}</p>
        </div>
      </div>

      <div
        className={cn(
          'rounded-xl border px-4 py-3',
          report.inconsistencias.length > 0
            ? 'border-fos-warning/45 bg-fos-warning/10'
            : 'border-fos-border bg-fos-surface/60',
        )}
      >
        <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-fos-dim">
          {report.inconsistencias.length > 0 ? (
            <AlertTriangle className="size-3.5 text-fos-warning" />
          ) : null}
          Inconsistências: {report.inconsistencias.length}
        </p>
        {report.inconsistencias.length > 0 ? (
          <ul className="mt-2 max-h-40 overflow-y-auto text-xs text-fos-muted">
            {report.inconsistencias.slice(0, 40).map((inc, i) => (
              <li key={i} className="border-b border-fos-border/40 py-1 last:border-0">
                <span className="font-mono text-fos-purple-light">{inc.codigo}</span> — {inc.mensagem}
                {inc.detalhe ? <span className="block text-fos-dim">{inc.detalhe}</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs text-fos-muted">Nenhuma divergência fiscal detectada nas regras básicas.</p>
        )}
      </div>

      <Card flat className="overflow-hidden p-0 print:border-gray-200">
        <div className="flex items-center gap-2 border-b border-fos-border px-4 py-3">
          <Table2 className="size-4 text-fos-purple-light" />
          <span className="text-sm font-semibold text-fos-text">Consolidação fiscal por período</span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'mes', header: 'Mês', className: 'font-medium' },
            { key: 'notas', header: 'NF-e' },
            { key: 'vnf', header: 'Total NF' },
            { key: 'vprod', header: 'vProd' },
            { key: 'icms', header: 'ICMS' },
            { key: 'pis', header: 'PIS' },
            { key: 'cofins', header: 'COFINS' },
          ]}
          rows={rowsMes as Record<string, unknown>[]}
        />
      </Card>

      <Card flat className="overflow-hidden p-0 print:border-gray-200">
        <div className="border-b border-fos-border px-4 py-3">
          <span className="text-sm font-semibold text-fos-text">Relação de NF-es ({report.notas.length})</span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'chave', header: 'Chave', className: 'font-mono text-[10px]' },
            { key: 'numero', header: 'Nº', className: 'font-mono text-xs' },
            { key: 'serie', header: 'Sér.', className: 'font-mono text-xs' },
            { key: 'dhEmi', header: 'Emissão' },
            { key: 'emit', header: 'Emitente', className: 'max-w-[120px] truncate text-xs' },
            { key: 'emitDoc', header: 'CNPJ emit.', className: 'font-mono text-[10px]' },
            { key: 'dest', header: 'Destinatário', className: 'max-w-[120px] truncate text-xs' },
            { key: 'destDoc', header: 'CNPJ dest.', className: 'font-mono text-[10px]' },
            { key: 'vnf', header: 'vNF' },
            { key: 'itens', header: 'Itens' },
            { key: 'icms', header: 'ICMS' },
            { key: 'arquivo', header: 'Arq.', className: 'max-w-[80px] truncate text-[10px]' },
          ]}
          rows={rowsNotas as Record<string, unknown>[]}
        />
      </Card>

      <Card flat className="overflow-hidden p-0 print:border-gray-200">
        <div className="border-b border-fos-border px-4 py-3">
          <span className="text-sm font-semibold text-fos-text">Produtos e tributos ({report.produtos.length} linhas)</span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'nNF', header: 'NF', className: 'font-mono text-xs' },
            { key: 'item', header: '#' },
            { key: 'cProd', header: 'cProd', className: 'font-mono text-xs' },
            { key: 'xProd', header: 'Descrição', className: 'max-w-[160px] text-xs' },
            { key: 'ncm', header: 'NCM', className: 'font-mono text-xs' },
            { key: 'cfop', header: 'CFOP', className: 'font-mono text-xs' },
            { key: 'q', header: 'Qtd' },
            { key: 'vun', header: 'vUn' },
            { key: 'vprod', header: 'vProd' },
            { key: 'cst', header: 'CST', className: 'font-mono text-xs' },
            { key: 'vicms', header: 'ICMS' },
            { key: 'vpis', header: 'PIS' },
            { key: 'vcof', header: 'COFINS' },
          ]}
          rows={rowsProd as Record<string, unknown>[]}
        />
      </Card>

      <p className="hidden print:block text-xs text-gray-600">
        FiscalOS — Importação XML NF-e. Documento gerado para arquivo do cliente.
      </p>
    </div>
  )
}
