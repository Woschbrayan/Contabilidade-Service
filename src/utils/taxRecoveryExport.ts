import type { TaxRecoveryReport } from '@/types/taxRecovery'

function downloadBlob(filename: string, mime: string, parts: BlobPart[]) {
  const blob = new Blob(parts, { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function exportTaxRecoveryCsv(report: TaxRecoveryReport, clientName: string) {
  const sep = ';'
  const lines: string[][] = [
    ['Relatório — Recuperação Tributária'],
    ['ATENÇÃO: demonstração com valores fictícios, sem uso fiscal'],
    ['Cliente', clientName],
    [
      'Período analisado',
      `${report.periodoAnalisado.inicioLabel} a ${report.periodoAnalisado.fimLabel}`,
    ],
    ['Gerado em', new Date(report.geradoEm).toLocaleString('pt-BR')],
    [],
    ['Resumo'],
    ['ICMS identificado (R$)', String(report.resumo.icmsIdentificado)],
    ['PIS identificado (R$)', String(report.resumo.pisIdentificado)],
    ['COFINS identificado (R$)', String(report.resumo.cofinsIdentificado)],
    ['Créditos recuperáveis estimados (R$)', String(report.resumo.creditosRecuperaveisTotal)],
    ['Inconsistências', String(report.resumo.inconsistencias)],
    [],
    ['Detalhamento por documento'],
    ['Arquivo', 'CFOP', 'CST', 'ICMS', 'PIS', 'COFINS', 'Observação'],
  ]
  for (const d of report.detalhesDocumento) {
    lines.push([
      d.arquivo,
      d.cfop,
      d.cst,
      String(d.icms),
      String(d.pis),
      String(d.cofins),
      d.observacao ?? '',
    ])
  }
  const text = lines.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(sep)).join('\n')
  downloadBlob(
    `recuperacao_tributaria_${slugify(clientName)}.csv`,
    'text/csv;charset=utf-8;',
    ['\uFEFF', text],
  )
}

/** Planilha compatível com Excel (CSV separado por ponto e vírgula + BOM). */
export function exportTaxRecoveryExcel(report: TaxRecoveryReport, clientName: string) {
  exportTaxRecoveryCsv(report, clientName)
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

export function printTaxReportArea() {
  window.print()
}
