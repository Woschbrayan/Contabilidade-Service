import type { EfdContribAuditReport } from '@/types/efdContribAudit'

function downloadBlob(filename: string, mime: string, parts: BlobPart[]) {
  const blob = new Blob(parts, { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function slugify(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 48)
    .toLowerCase()
}

function row(cells: string[]): string {
  return cells.map((x) => `"${(x ?? '').replace(/"/g, '""')}"`).join(';')
}

export function exportEfdContribAuditCsv(report: EfdContribAuditReport, clientName?: string) {
  const nome = clientName ?? report.clienteNome ?? 'Cliente'
  const lines: string[] = []
  lines.push(row(['Relatório — Auditoria EFD Contribuições']))
  lines.push(row(['Cliente', nome]))
  lines.push(row(['CNPJ matriz (cadastro)', report.clienteCnpj ?? '']))
  lines.push(row(['Período cadastro', `${report.periodoCliente.inicioLabel} até ${report.periodoCliente.fimLabel}`]))
  lines.push(row(['Período detectado', `${report.periodoDetectado.inicioLabel} — ${report.periodoDetectado.fimLabel}`]))
  lines.push(row(['Gerado em', new Date(report.geradoEm).toLocaleString('pt-BR')]))
  lines.push('')
  lines.push(row(['Resumo']))
  lines.push(row(['Descrição', 'Valor']))
  lines.push(row(['Total arquivos', String(report.resumo.totalArquivos)]))
  lines.push(row(['Total consolidados', String(report.resumo.totalConsolidados)]))
  lines.push(row(['Total diferença base', String(report.resumo.totalDiferencaBase)]))
  lines.push(row(['Total ICMS confrontado', String(report.resumo.totalIcmsConfrontado)]))
  lines.push(row(['Total base remanescente', String(report.resumo.totalBaseRemanescente)]))
  lines.push(row(['Total ajustes redução', String(report.resumo.totalAjustesReducao)]))
  lines.push('')
  lines.push(
    row([
      'Período',
      'Registro',
      'Receita Bruta',
      'Base de Cálculo',
      'Diferença',
      'ICMS Encontrado',
      'Base Remanescente',
      'Total Ajustes Redução',
      'Status',
    ]),
  )
  for (const l of report.linhas) {
    lines.push(
      row([
        l.periodo,
        l.registro,
        String(l.receitaBruta),
        String(l.baseCalculo),
        String(l.diferencaBase),
        String(l.icmsEncontrado),
        String(l.baseRemanescente),
        String(l.totalAjustesReducao),
        l.status,
      ]),
    )
  }
  downloadBlob(
    `auditoria_efd_contribuicoes_${slugify(nome)}.csv`,
    'text/csv;charset=utf-8;',
    ['\uFEFF', lines.join('\n')],
  )
}

export function exportEfdContribAuditJson(report: EfdContribAuditReport, clientName?: string) {
  const nome = clientName ?? report.clienteNome ?? 'Cliente'
  downloadBlob(
    `auditoria_efd_contribuicoes_${slugify(nome)}.json`,
    'application/json;charset=utf-8;',
    [JSON.stringify(report, null, 2)],
  )
}

export function printEfdContribAuditArea() {
  window.print()
}

