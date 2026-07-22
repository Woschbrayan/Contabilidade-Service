import { AlertTriangle, FileDown, FileJson, FileText } from 'lucide-react'

import { DataTable } from '@/components/DataTable'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { EfdContribAuditReport } from '@/types/efdContribAudit'
import { exportEfdContribAuditCsv, exportEfdContribAuditJson, printEfdContribAuditArea } from '@/utils/efdContribAuditExport'
import { maskCpfCnpj } from '@/utils/masks'

function money(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

type EfdContribAuditReportPanelProps = {
  report: EfdContribAuditReport
}

export function EfdContribAuditReportPanel({ report }: EfdContribAuditReportPanelProps) {
  const rowsMain = report.linhas.map((l) => ({
    periodo: l.periodo,
    registro: l.registro,
    receita: money(l.receitaBruta),
    base: money(l.baseCalculo),
    diff: money(l.diferencaBase),
    icms: money(l.icmsEncontrado),
    rem: money(l.baseRemanescente),
    red: money(l.totalAjustesReducao),
    status: l.status,
  }))

  const rowsResumo = [
    ['Total arquivos', String(report.resumo.totalArquivos)],
    ['Total consolidados (M200/M600)', String(report.resumo.totalConsolidados)],
    ['Total diferença base', money(report.resumo.totalDiferencaBase)],
    ['Total ICMS confrontado', money(report.resumo.totalIcmsConfrontado)],
    ['Total base remanescente', money(report.resumo.totalBaseRemanescente)],
    ['Total ajustes de redução', money(report.resumo.totalAjustesReducao)],
    ['ICMS já tratado', String(report.resumo.statusCounts.ICMS_JA_TRATADO)],
    ['Diferença coberta pelo ICMS', String(report.resumo.statusCounts.DIFERENCA_COBERTA_PELO_ICMS)],
    ['Diferença não justificada', String(report.resumo.statusCounts.DIFERENCA_NAO_JUSTIFICADA)],
  ].map(([desc, valor]) => ({ desc, valor }))

  const rowsAlertas = report.alertas.map((a) => ({
    periodo: a.periodo,
    registro: a.registro,
    mensagem: a.mensagem,
  }))
  const confronto = report.confrontoIcms
  const rowsConfronto = (confronto?.valores ?? []).map((x) => ({
    periodo: x.periodo,
    valor: money(x.valorIcms),
    origem: x.origem,
    atualizado: x.dbUpdatedAt ? new Date(x.dbUpdatedAt).toLocaleString('pt-BR') : '—',
    runId: x.dbSourceRunId ?? '—',
  }))

  return (
    <div id="efd-contrib-audit-print" className="space-y-6 print:space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between print:hidden">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-fos-dim">Relatório final</p>
          <h3 className="mt-1 text-xl font-bold text-fos-text">Auditoria EFD Contribuições (M200/M600)</h3>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button type="button" variant="exportCsv" className="gap-2" onClick={() => exportEfdContribAuditCsv(report)}>
            <FileText className="size-4 shrink-0 opacity-95" />
            CSV
          </Button>
          <Button type="button" variant="outline" className="gap-2" onClick={() => exportEfdContribAuditJson(report)}>
            <FileJson className="size-4 shrink-0 opacity-95" />
            JSON
          </Button>
          <Button type="button" variant="exportPdf" className="gap-2" onClick={() => printEfdContribAuditArea()}>
            <FileDown className="size-4 shrink-0 opacity-95" />
            PDF
          </Button>
        </div>
      </div>

      <Card flat className="border-fos-border bg-fos-navy/15 p-5 print:border-gray-300 print:bg-white">
        <h4 className="text-sm font-bold text-fos-text">Cliente</h4>
        <p className="mt-2 text-sm font-semibold text-fos-text">{report.clienteNome ?? 'Cliente'}</p>
        <p className="mt-1 text-xs text-fos-muted">
          CNPJ matriz (cadastro):{' '}
          <span className="font-mono text-fos-text">{report.clienteCnpj ? maskCpfCnpj(report.clienteCnpj) : '—'}</span>
        </p>
        <p className="mt-2 text-xs text-fos-dim">
          Período analisado (cadastro): {report.periodoCliente.inicioLabel} até {report.periodoCliente.fimLabel}
        </p>
        <p className="mt-1 text-xs text-fos-dim">
          Período detectado na EFD: {report.periodoDetectado.inicioLabel} — {report.periodoDetectado.fimLabel}
        </p>
      </Card>

      <section>
        <h4 className="mb-3 text-sm font-bold text-fos-text">Resumo da auditoria</h4>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'desc', header: 'Descrição', className: 'text-left text-xs' },
            { key: 'valor', header: 'Valor', className: 'text-right font-mono text-xs' },
          ]}
          rows={rowsResumo as Record<string, unknown>[]}
        />
      </section>

      <section>
        <h4 className="mb-3 text-sm font-bold text-fos-text">Tabela de decisão fiscal</h4>
        <DataTable<Record<string, unknown>>
          columns={[
            { key: 'periodo', header: 'Período', className: 'font-mono text-xs' },
            { key: 'registro', header: 'Registro', className: 'font-mono text-xs' },
            { key: 'receita', header: 'Receita Bruta' },
            { key: 'base', header: 'Base de Cálculo' },
            { key: 'diff', header: 'Diferença' },
            { key: 'icms', header: 'ICMS Encontrado' },
            { key: 'rem', header: 'Base Remanescente' },
            { key: 'red', header: 'Total Ajustes Redução' },
            { key: 'status', header: 'Status', className: 'font-semibold text-xs' },
          ]}
          rows={rowsMain as Record<string, unknown>[]}
        />
      </section>

      {confronto ? (
        <section>
          <h4 className="mb-3 text-sm font-bold text-fos-text">Rastreabilidade do confronto ICMS</h4>
          <Card flat className="space-y-2 p-4 text-xs">
            <p>
              <span className="font-semibold text-fos-text">Modo de origem:</span> {confronto.modo}
            </p>
            <p>
              <span className="font-semibold text-fos-text">API de banco:</span> {confronto.apiEnabled ? 'Ativa' : 'Desativada'}
            </p>
            <p>
              <span className="font-semibold text-fos-text">Períodos consultados:</span>{' '}
              {confronto.periodosSolicitados.length > 0 ? confronto.periodosSolicitados.join(', ') : '—'}
            </p>
            {confronto.ultimaExecucaoExclusaoIcms ? (
              <p>
                <span className="font-semibold text-fos-text">Última Exclusão ICMS usada como referência:</span>{' '}
                {new Date(confronto.ultimaExecucaoExclusaoIcms.createdAt).toLocaleString('pt-BR')} · run{' '}
                <span className="font-mono">{confronto.ultimaExecucaoExclusaoIcms.runId.slice(0, 8)}</span> ·{' '}
                {confronto.ultimaExecucaoExclusaoIcms.totalArquivos} arquivo(s)
              </p>
            ) : (
              <p>
                <span className="font-semibold text-fos-text">Última Exclusão ICMS:</span> não encontrada para este cliente.
              </p>
            )}
          </Card>
          <div className="mt-3">
            <DataTable<Record<string, unknown>>
              columns={[
                { key: 'periodo', header: 'Período', className: 'font-mono text-xs' },
                { key: 'valor', header: 'ICMS usado no confronto' },
                { key: 'origem', header: 'Origem' },
                { key: 'atualizado', header: 'Atualizado em (banco)' },
                { key: 'runId', header: 'Run do banco' },
              ]}
              rows={rowsConfronto as Record<string, unknown>[]}
            />
          </div>
          {confronto.observacoes.length > 0 ? (
            <Card flat className="mt-3 space-y-1 p-3 text-xs text-fos-warning">
              {confronto.observacoes.map((o, i) => (
                <p key={`obs-${i}`}>- {o}</p>
              ))}
            </Card>
          ) : null}
        </section>
      ) : null}

      <section>
        <h4 className="mb-3 text-sm font-bold text-fos-text">Alertas tributários</h4>
        {rowsAlertas.length > 0 ? (
          <DataTable<Record<string, unknown>>
            columns={[
              { key: 'periodo', header: 'Período', className: 'font-mono text-xs' },
              { key: 'registro', header: 'Registro', className: 'font-mono text-xs' },
              { key: 'mensagem', header: 'Mensagem' },
            ]}
            rows={rowsAlertas as Record<string, unknown>[]}
          />
        ) : (
          <Card flat className="flex items-center gap-2 p-4 text-sm text-fos-muted">
            <AlertTriangle className="size-4 text-fos-done-text" />
            Sem alertas para os arquivos processados.
          </Card>
        )}
      </section>

      {report.inconsistencias.length > 0 || report.warnings.length > 0 ? (
        <Card flat className="space-y-2 p-4 text-xs text-fos-warning">
          <p className="font-semibold text-fos-text">Observações de auditoria</p>
          {report.warnings.map((w, i) => (
            <p key={`w-${i}`}>- {w}</p>
          ))}
          {report.inconsistencias.map((inc, i) => (
            <p key={`i-${i}`}>
              - [{inc.codigo}] {inc.mensagem}
              {inc.detalhe ? ` · ${inc.detalhe}` : ''}
            </p>
          ))}
        </Card>
      ) : null}
    </div>
  )
}

