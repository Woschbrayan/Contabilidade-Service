import { motion } from 'framer-motion'
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileSpreadsheet,
  FileText,
  Scale,
  Table2,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import { DataTable } from '@/components/DataTable'
import { IcmsExclusaoSaidasTable } from '@/components/icms-exclusao/IcmsExclusaoSaidasTable'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { IcmsExclusaoReport } from '@/types/icmsExclusaoPisSped'
import { cn } from '@/utils/cn'
import {
  exportIcmsExclusaoCsv,
  exportIcmsExclusaoExcel,
  printIcmsExclusaoArea,
} from '@/utils/icmsExclusaoExport'
import { maskCpfCnpj } from '@/utils/masks'

function money(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function intBR(n: number): string {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
}

function percentBR(n: number): string {
  return (n * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%'
}

/** Paginação da grade “Registros identificados” (evita renderizar 100k+ linhas de uma vez). */
const DETALHE_PAGE_SIZE = 50

type IcmsExclusaoReportPanelProps = {
  report: IcmsExclusaoReport
  className?: string
}

export function IcmsExclusaoReportPanel({ report, className }: IcmsExclusaoReportPanelProps) {
  const nome = report.clienteNome ?? 'Cliente'
  const [detalhePage, setDetalhePage] = useState(1)

  const totalDetLinhas = report.detalhamento.length
  const totalDetPages = Math.max(1, Math.ceil(totalDetLinhas / DETALHE_PAGE_SIZE))
  const detPage = Math.min(Math.max(1, detalhePage), totalDetPages)
  const detSliceStart = (detPage - 1) * DETALHE_PAGE_SIZE
  const detSliceEnd = Math.min(detSliceStart + DETALHE_PAGE_SIZE, totalDetLinhas)

  const resumoFallback = {
    totalArquivos: report.arquivosProcessados.length,
    totalC190Analisados: 0,
    totalRegistrosElegiveis: report.detalhamento.length,
    totalRegistrosIgnorados: 0,
    registrosComIcmsPositivo: report.detalhamento.filter((x) => x.vlIcms > 0).length,
    totalIcmsIdentificado: report.totalIcmsIdentificado,
    totalPisEstimado: report.totalPisEstimado ?? 0,
    totalCofinsEstimado: report.totalCofinsEstimado ?? 0,
  }
  const resumo = report.resumoGeral ?? resumoFallback
  const aliquotas = report.aliquotasRecuperacao ?? {
    pis: 0,
    cofins: 0,
    regimeLabel: 'Regime não definido',
  }
  let filialIdx = 0
  const rowsEmp = report.porEmpresa.map((e) => ({
    empresa:
      e.rotulo ??
      (e.tipo === 'matriz' ? 'Matriz' : `Filial ${String(++filialIdx).padStart(2, '0')}`),
    cnpj: e.cnpj ? maskCpfCnpj(e.cnpj) : '—',
    linhas: String(e.linhas),
    icms: money(e.totalIcms),
    pis: money(e.totalPisEstimado ?? 0),
    cofins: money(e.totalCofinsEstimado ?? 0),
  }))

  const rowsResumo = [
    {
      desc: 'Total de arquivos processados',
      valor: intBR(resumo.totalArquivos),
    },
    {
      desc: 'Total de registros C190 analisados',
      valor: intBR(resumo.totalC190Analisados),
    },
    {
      desc: 'Total de registros válidos (CFOP elegível)',
      valor: intBR(resumo.totalRegistrosElegiveis),
    },
    {
      desc: 'Total de registros ignorados (filtro CFOP)',
      valor: intBR(resumo.totalRegistrosIgnorados),
    },
    {
      desc: 'Registros elegíveis com ICMS > 0',
      valor: intBR(resumo.registrosComIcmsPositivo),
    },
    {
      desc: 'Total ICMS identificado',
      valor: money(resumo.totalIcmsIdentificado),
    },
    {
      desc: `Total PIS estimado (${percentBR(aliquotas.pis)})`,
      valor: money(resumo.totalPisEstimado ?? 0),
    },
    {
      desc: `Total COFINS estimado (${percentBR(aliquotas.cofins)})`,
      valor: money(resumo.totalCofinsEstimado ?? 0),
    },
  ]

  const rowsMes = report.consolidadoPorMes.map((m) => ({
    periodo: m.mesReferencia ?? m.mesLabel,
    total: money(m.totalIcms),
    pis: money(m.totalPisEstimado ?? 0),
    cofins: money(m.totalCofinsEstimado ?? 0),
    matriz: money(m.matrizIcms),
    filial: money(m.filialIcms),
    notas: String(m.notasDistintas),
  }))

  const rowsCfop = report.cfopsUtilizados.map((c) => ({
    cfop: c.cfop,
    n: String(c.ocorrencias),
    icms: money(c.vIcms),
  }))

  const rowsDet = useMemo(
    () =>
      report.detalhamento.slice(detSliceStart, detSliceEnd).map((d) => ({
        data: d.dataDocLabel,
        cfop: d.cfop,
        registro: 'C190',
        icms: money(d.vlIcms),
        nf: d.numDoc,
        pis: money(d.vlIcms * aliquotas.pis),
        cofins: money(d.vlIcms * aliquotas.cofins),
        tipo: d.tipoEstabelecimento === 'matriz' ? 'Matriz' : 'Filial',
        mov: d.indOper === '0' ? 'Ent' : 'Sai',
        cnpj: d.cnpjCompleto ? maskCpfCnpj(d.cnpjCompleto) : '—',
        arq: d.arquivo,
      })),
    [report.detalhamento, detSliceStart, detSliceEnd, aliquotas.pis, aliquotas.cofins],
  )

  return (
    <div id="icms-exclusao-print" className={cn('space-y-8 print:shadow-none', className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between print:hidden">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-fos-dim">
            Relatório final
          </p>
          <h3 className="mt-1 text-xl font-bold text-fos-text">
            Exclusão ICMS da base PIS/COFINS
          </h3>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="exportCsv"
            className="gap-2"
            onClick={() => exportIcmsExclusaoCsv(report, nome)}
          >
            <FileText className="size-4 shrink-0 opacity-95" />
            CSV
          </Button>
          <Button
            type="button"
            variant="exportXlsx"
            className="gap-2"
            onClick={() =>
              exportIcmsExclusaoExcel(report, nome).catch((err) =>
                console.error('Falha ao exportar Excel ICMS:', err),
              )
            }
          >
            <FileSpreadsheet className="size-4 shrink-0 opacity-95" />
            Excel
          </Button>
          <Button type="button" variant="exportPdf" className="gap-2" onClick={() => printIcmsExclusaoArea()}>
            <FileDown className="size-4 shrink-0 opacity-95" />
            PDF
          </Button>
        </div>
      </div>

      <IcmsExclusaoSaidasTable report={report} clientLabel={nome} />

      <div className="rounded-xl border border-dashed border-fos-border/80 bg-fos-surface/40 px-4 py-3 print:border-gray-300 print:bg-transparent">
        <p className="text-xs leading-relaxed text-fos-muted print:text-gray-700">
          <span className="font-semibold text-fos-text print:text-black">Informações complementares</span>
          {' — '}
          O quadro acima reproduz o modelo da planilha Excel (Matriz/Filiais e Total por competência). A seguir:
          período cadastrado, regras de CFOP, resumo do processamento SPED e tabelas de apoio.
        </p>
      </div>

      <Card flat className="border-fos-border bg-fos-navy/15 p-5 print:border-gray-300 print:bg-white">
        <h4 className="text-sm font-bold text-fos-text">Cliente</h4>
        <p className="mt-2 text-sm font-semibold text-fos-text">{nome}</p>
        <p className="mt-1 text-xs text-fos-muted">
          CNPJ matriz (cadastro):{' '}
          <span className="font-mono text-fos-text">
            {report.clienteCnpj ? maskCpfCnpj(report.clienteCnpj) : '—'}
          </span>
        </p>
        <p className="mt-2 text-xs text-fos-dim">
          Período analisado (cadastro): {report.periodoCliente.inicioLabel} até {report.periodoCliente.fimLabel}
        </p>
        <p className="mt-1 text-xs text-fos-dim">
          Movimento elegível no SPED enviado: {report.periodoDetectado.inicioLabel} —{' '}
          {report.periodoDetectado.fimLabel}
        </p>
        <p className="mt-2 text-[11px] text-fos-muted">{report.regraResumo}</p>
      </Card>

      <section>
        <h4 className="mb-3 text-sm font-bold text-fos-text">Resumo geral</h4>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'desc', header: 'Descrição', className: 'text-left text-xs' },
            { key: 'valor', header: 'Valor', className: 'text-right font-mono text-xs' },
          ]}
          rows={rowsResumo as Record<string, unknown>[]}
        />
      </section>

      {report.regrasAplicadas ? (
        <section className="grid gap-4 md:grid-cols-2">
          <Card flat className="p-4">
            <h4 className="text-sm font-bold text-fos-text">Regras aplicadas — CFOPs considerados</h4>
            <ul className="mt-2 list-inside list-disc text-xs text-fos-muted">
              {report.regrasAplicadas.cfopConsiderados.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Card>
          <Card flat className="p-4">
            <h4 className="text-sm font-bold text-fos-text">CFOPs ignorados pela regra</h4>
            <ul className="mt-2 list-inside list-disc text-xs text-fos-muted">
              {report.regrasAplicadas.cfopIgnorados.map((x) => (
                <li key={x} className="font-mono">
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-fos-dim">
              Registro SPED: <span className="font-mono">{report.regrasAplicadas.registroSped}</span> ·{' '}
              {report.regrasAplicadas.campoIcmsDescricao} (CFOP no campo 3).
            </p>
          </Card>
        </section>
      ) : null}

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-fos-purple/35 bg-fos-purple-bg/40 px-5 py-4 print:bg-violet-50"
      >
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-fos-dim">
          <Scale className="size-4 text-fos-purple-light" />
          Resultado final — exclusão do ICMS da base PIS/COFINS
        </div>
        <p className="mt-2 font-mono text-3xl font-bold text-fos-text">
          {money(report.totalIcmsIdentificado)}
        </p>
        <p className="mt-1 text-xs text-fos-muted">
          ICMS total identificado e estimativas de PIS/COFINS por tributação ({aliquotas.regimeLabel}).
        </p>
        <div className="mt-3 grid gap-2 text-xs text-fos-muted sm:grid-cols-2">
          <p>
            <span className="font-semibold text-fos-text">PIS ({percentBR(aliquotas.pis)}): </span>
            {money(report.totalPisEstimado ?? 0)}
          </p>
          <p>
            <span className="font-semibold text-fos-text">COFINS ({percentBR(aliquotas.cofins)}): </span>
            {money(report.totalCofinsEstimado ?? 0)}
          </p>
        </div>
      </motion.div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3">
          <Building2 className="size-5 shrink-0 text-fos-purple-light" />
          <div>
            <p className="text-xs font-semibold text-fos-text">Consolidação por empresa</p>
            <p className="mt-1 text-[11px] text-fos-muted">
              CNPJ do registro 0000 de cada arquivo; matriz quando ordem &quot;0001&quot;.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-fos-border bg-fos-surface/80 px-4 py-3">
          <Table2 className="size-5 shrink-0 text-fos-purple-light" />
          <div>
            <p className="text-xs font-semibold text-fos-text">Demonstrativo por período fiscal</p>
            <p className="mt-1 text-[11px] text-fos-muted">
              {report.consolidadoPorMes.length} mês(es) com movimento elegível no SPED analisado.
            </p>
          </div>
        </div>
      </div>

      <Card flat className="overflow-hidden p-0">
        <div className="border-b border-fos-border px-4 py-3">
          <span className="text-sm font-semibold text-fos-text">Consolidação por empresa</span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'empresa', header: 'Empresa', className: 'font-medium' },
            { key: 'cnpj', header: 'CNPJ', className: 'font-mono text-xs' },
            { key: 'linhas', header: 'Reg. C190' },
            { key: 'icms', header: 'Total ICMS' },
            { key: 'pis', header: 'PIS' },
            { key: 'cofins', header: 'COFINS' },
          ]}
          rows={rowsEmp as Record<string, unknown>[]}
        />
      </Card>

      <Card flat className="overflow-hidden p-0">
        <div className="border-b border-fos-border px-4 py-3">
          <span className="text-sm font-semibold text-fos-text">Consolidação por período</span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'periodo', header: 'Período', className: 'font-medium' },
            { key: 'total', header: 'Total ICMS' },
            { key: 'pis', header: 'PIS' },
            { key: 'cofins', header: 'COFINS' },
            { key: 'matriz', header: 'ICMS matriz' },
            { key: 'filial', header: 'ICMS filial' },
            { key: 'notas', header: 'Docs (aprox.)' },
          ]}
          rows={rowsMes as Record<string, unknown>[]}
        />
      </Card>

      <Card flat className="overflow-hidden p-0">
        <div className="border-b border-fos-border px-4 py-3">
          <span className="text-sm font-semibold text-fos-text">CFOPs utilizados (elegíveis)</span>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'cfop', header: 'CFOP', className: 'font-mono' },
            { key: 'n', header: 'Ocorrências' },
            { key: 'icms', header: 'Soma ICMS' },
          ]}
          rows={rowsCfop as Record<string, unknown>[]}
        />
      </Card>

      <Card flat className="overflow-hidden p-0">
        <div className="border-b border-fos-border px-4 py-3">
          <span className="text-sm font-semibold text-fos-text">
            Registros identificados ({totalDetLinhas.toLocaleString('pt-BR')} linhas · {DETALHE_PAGE_SIZE} por página na
            tela; exporte CSV para lista completa)
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fos-border/80 bg-fos-surface/50 px-4 py-2.5 print:hidden">
          <p className="text-xs text-fos-muted">
            {totalDetLinhas === 0 ? (
              'Nenhum registro elegível.'
            ) : (
              <>
                Mostrando{' '}
                <span className="font-medium text-fos-text">
                  {(detSliceStart + 1).toLocaleString('pt-BR')}–{detSliceEnd.toLocaleString('pt-BR')}
                </span>{' '}
                de {totalDetLinhas.toLocaleString('pt-BR')}
              </>
            )}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="!size-9 !p-0"
              disabled={detPage <= 1}
              aria-label="Página anterior"
              onClick={() => setDetalhePage(detPage - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-[8.5rem] text-center text-xs font-medium tabular-nums text-fos-text">
              Página {detPage} de {totalDetPages}
            </span>
            <Button
              type="button"
              variant="outline"
              className="!size-9 !p-0"
              disabled={detPage >= totalDetPages}
              aria-label="Próxima página"
              onClick={() => setDetalhePage(detPage + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'data', header: 'Data', className: 'text-xs' },
            { key: 'cfop', header: 'CFOP', className: 'font-mono text-xs' },
            { key: 'registro', header: 'Registro', className: 'font-mono text-xs' },
            { key: 'icms', header: 'Valor ICMS' },
            { key: 'pis', header: 'PIS' },
            { key: 'cofins', header: 'COFINS' },
            { key: 'nf', header: 'NF' },
            { key: 'tipo', header: 'Estab.' },
            { key: 'mov', header: 'Mov.' },
            { key: 'cnpj', header: 'CNPJ', className: 'font-mono text-[10px]' },
            { key: 'arq', header: 'Arquivo', className: 'max-w-[120px] truncate text-[10px]' },
          ]}
          rows={rowsDet as Record<string, unknown>[]}
        />
      </Card>

      <p className="text-xs text-fos-dim">
        Relatório gerado em {new Date(report.geradoEm).toLocaleString('pt-BR')}.
      </p>

      <p className="hidden print:block text-xs text-gray-600">
        FiscalOS — Exclusão ICMS base PIS/COFINS. Uso interno; conferir obrigações e versão do leiaute SPED.
      </p>
    </div>
  )
}
