import type { SpedImportReport } from '@/types/spedImport'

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

export function exportSpedImportCsv(report: SpedImportReport, clientName: string) {
  const lines: string[] = []
  lines.push(row(['Importação SPED Fiscal — Relatório']))
  lines.push(row(['Cliente', clientName]))
  lines.push(row(['Arquivo', report.arquivoNome]))
  lines.push(row(['Linhas processadas', String(report.linhasProcessadas)]))
  lines.push(
    row([
      'Período (arquivo)',
      `${report.periodoDetectado.inicioLabel} a ${report.periodoDetectado.fimLabel}`,
    ]),
  )
  lines.push(
    row([
      'Período (cadastro cliente)',
      `${report.periodoCliente.inicioLabel} a ${report.periodoCliente.fimLabel}`,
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
  lines.push(row(['Base ICMS (R$)', String(report.resumoFiscal.baseIcms)]))
  lines.push(row(['Base PIS/COFINS (est.) (R$)', String(report.resumoFiscal.basePisCofins)]))
  lines.push(row(['Participantes 0150', String(report.cadastros.participantes0150)]))
  lines.push(row(['Linhas C170', String(report.cadastros.linhasItensC170)]))
  lines.push('')
  lines.push(row(['Registros (amostra)']))
  lines.push(row(['Tipo', 'Quantidade']))
  for (const r of report.registrosResumo) {
    lines.push(row([r.tipo, String(r.quantidade)]))
  }
  lines.push('')
  lines.push(row(['Consolidado por mês']))
  lines.push(
    row(['Mês', 'Entradas', 'Saídas', 'ICMS', 'PIS', 'COFINS', 'Qtd notas']),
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
        String(m.qtdNotas),
      ]),
    )
  }
  lines.push('')
  lines.push(row(['Notas fiscais (amostra — exporte completo na tela)']))
  lines.push(
    row(['Nº doc', 'Chave', 'Data', 'Mov.', 'CFOP', 'CST', 'Valor', 'ICMS', 'PIS', 'COFINS', 'BC ICMS']),
  )
  for (const n of report.notas.slice(0, 500)) {
    lines.push(
      row([
        n.numDoc,
        n.chave,
        n.data,
        n.direcao,
        n.cfop,
        n.cst,
        String(n.vlDocumento),
        String(n.vlIcms),
        String(n.vlPis),
        String(n.vlCofins),
        String(n.baseIcms),
      ]),
    )
  }
  if (report.notas.length > 500) {
    lines.push(row([`… e mais ${report.notas.length - 500} notas no aplicativo.`]))
  }
  lines.push('')
  lines.push(row(['Inconsistências']))
  for (const i of report.inconsistencias) {
    lines.push(row([i.codigo, i.mensagem, i.detalhe ?? '']))
  }
  lines.push('')
  lines.push(row(['Avisos de leitura']))
  for (const w of report.avisosParse) {
    lines.push(row([w]))
  }

  const text = lines.join('\n')
  downloadBlob(
    `importacao_sped_${slugify(clientName)}.csv`,
    'text/csv;charset=utf-8;',
    ['\uFEFF', text],
  )
}

export function exportSpedImportExcel(report: SpedImportReport, clientName: string) {
  exportSpedImportCsv(report, clientName)
}

export function printSpedImportArea() {
  window.print()
}
