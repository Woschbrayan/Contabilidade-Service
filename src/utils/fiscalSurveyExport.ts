import type { FiscalSurveyReport } from '@/types/fiscalSurvey'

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
  const sep = ';'
  return cells.map((x) => `"${x.replace(/"/g, '""')}"`).join(sep)
}

export function exportFiscalSurveyCsv(report: FiscalSurveyReport, clientName: string) {
  const lines: string[] = []
  lines.push(row(['ATENÇÃO: demonstração com valores fictícios, sem uso fiscal']))
  lines.push(row(['Levantamento Fiscal — Relatório consolidado']))
  lines.push(row(['Cliente', clientName]))
  lines.push(
    row([
      'Período analisado',
      `${report.periodoAnalisado.inicioLabel} a ${report.periodoAnalisado.fimLabel}`,
    ]),
  )
  lines.push(row(['Gerado em', new Date(report.geradoEm).toLocaleString('pt-BR')]))
  lines.push('')
  lines.push(row(['Movimentação']))
  lines.push(row(['Total entradas (R$)', String(report.movimentacao.totalEntradas)]))
  lines.push(row(['Total saídas (R$)', String(report.movimentacao.totalSaidas)]))
  lines.push(row(['Qtd. notas entrada', String(report.movimentacao.qtdNotasEntrada)]))
  lines.push(row(['Qtd. notas saída', String(report.movimentacao.qtdNotasSaida)]))
  lines.push('')
  lines.push(row(['Totais tributários']))
  lines.push(row(['ICMS (R$)', String(report.resumoFiscal.icms)]))
  lines.push(row(['PIS (R$)', String(report.resumoFiscal.pis)]))
  lines.push(row(['COFINS (R$)', String(report.resumoFiscal.cofins)]))
  lines.push(row(['Base ICMS total (R$)', String(report.resumoFiscal.baseIcmsTotal)]))
  lines.push(row(['Base PIS/COFINS total (R$)', String(report.resumoFiscal.basePisCofinsTotal)]))
  lines.push(row(['Inconsistências (total)', String(report.inconsistenciasTotal)]))
  lines.push('')
  lines.push(row(['Consolidado por mês']))
  lines.push(
    row([
      'Mês',
      'Entradas',
      'Saídas',
      'ICMS',
      'PIS',
      'COFINS',
      'Notas',
      'Linhas produto',
      'Inconsistências',
    ]),
  )
  for (const m of report.consolidadoPorMes) {
    lines.push(
      row([
        m.mesLabel,
        String(m.entradas),
        String(m.saidas),
        String(m.icms),
        String(m.pis),
        String(m.cofins),
        String(m.notas),
        String(m.produtosLinhas),
        String(m.inconsistencias),
      ]),
    )
  }
  lines.push('')
  lines.push(row(['Detalhamento por documento']))
  lines.push(
    row([
      'Arquivo',
      'Direção',
      'CFOP',
      'CST',
      'ICMS',
      'PIS',
      'COFINS',
      'Base cálculo',
      'Notas',
      'Produtos',
      'Obs.',
    ]),
  )
  for (const d of report.detalhesDocumento) {
    lines.push(
      row([
        d.arquivo,
        d.direcao === 'entrada' ? 'Entrada' : 'Saída',
        d.cfop,
        d.cst,
        String(d.icms),
        String(d.pis),
        String(d.cofins),
        String(d.baseCalculo),
        d.notasRef,
        d.produtoResumo,
        d.observacao ?? '',
      ]),
    )
  }

  const text = lines.join('\n')
  downloadBlob(
    `levantamento_fiscal_${slugify(clientName)}.csv`,
    'text/csv;charset=utf-8;',
    ['\uFEFF', text],
  )
}

export function exportFiscalSurveyExcel(report: FiscalSurveyReport, clientName: string) {
  exportFiscalSurveyCsv(report, clientName)
}

export function printLevantamentoFiscalArea() {
  window.print()
}
