import type { NfeXmlImportReport } from '@/types/nfeXmlImport'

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
  return cells.map((x) => `"${(x ?? '').replace(/"/g, '""')}"`).join(sep)
}

export function exportNfeXmlImportCsv(report: NfeXmlImportReport, clientName: string) {
  const lines: string[] = []
  lines.push(row(['Importação XML NF-e']))
  lines.push(row(['Cliente', clientName]))
  lines.push(row(['Arquivos', report.arquivos.join(' | ')]))
  lines.push(row(['Qtd. NF-e', String(report.qtdNotas)]))
  lines.push(row(['Qtd. linhas de produto', String(report.qtdLinhasProduto)]))
  lines.push(
    row([
      'Período (XML)',
      `${report.periodoDetectado.inicioLabel} a ${report.periodoDetectado.fimLabel}`,
    ]),
  )
  lines.push(row(['Gerado em', new Date(report.geradoEm).toLocaleString('pt-BR')]))
  lines.push('')
  lines.push(row(['Totais tributários (XML)']))
  lines.push(row(['Valor total NF-e', String(report.resumoFiscal.vNFTotal)]))
  lines.push(row(['Soma vProd', String(report.resumoFiscal.vProdSum)]))
  lines.push(row(['ICMS', String(report.resumoFiscal.icms)]))
  lines.push(row(['PIS', String(report.resumoFiscal.pis)]))
  lines.push(row(['COFINS', String(report.resumoFiscal.cofins)]))
  lines.push('')
  lines.push(row(['Consolidado por mês']))
  lines.push(row(['Mês', 'Notas', 'vNF', 'vProd', 'ICMS', 'PIS', 'COFINS']))
  for (const m of report.consolidadoPorMes) {
    lines.push(
      row([
        m.mesLabel,
        String(m.notas),
        String(m.vNF),
        String(m.vProd),
        String(m.icms),
        String(m.pis),
        String(m.cofins),
      ]),
    )
  }
  lines.push('')
  lines.push(row(['NF-es']))
  lines.push(
    row([
      'Chave',
      'Nº',
      'Série',
      'Emissão',
      'Emitente',
      'Emit. doc',
      'Destinatário',
      'Dest. doc',
      'vNF',
      'Itens',
      'Arquivo',
    ]),
  )
  for (const n of report.notas) {
    lines.push(
      row([
        n.chave,
        n.numero,
        n.serie,
        n.dhEmi,
        n.emitente,
        n.emitDoc,
        n.destinatario,
        n.destDoc,
        String(n.vNF),
        String(n.itens),
        n.arquivo,
      ]),
    )
  }
  lines.push('')
  lines.push(row(['Produtos (até 2000 linhas)']))
  lines.push(
    row([
      'Chave NF',
      'Nº NF',
      'Item',
      'cProd',
      'xProd',
      'NCM',
      'CFOP',
      'qCom',
      'vUnCom',
      'vProd',
      'CST ICMS',
      'vICMS',
      'vPIS',
      'vCOFINS',
    ]),
  )
  for (const p of report.produtos.slice(0, 2000)) {
    lines.push(
      row([
        p.chaveNf,
        p.nNF,
        p.nItem,
        p.cProd,
        p.xProd,
        p.ncm,
        p.cfop,
        String(p.qCom),
        String(p.vUnCom),
        String(p.vProd),
        p.cstIcms,
        String(p.vIcms),
        String(p.vPis),
        String(p.vCofins),
      ]),
    )
  }
  if (report.produtos.length > 2000) {
    lines.push(row([`… mais ${report.produtos.length - 2000} linhas no app.`]))
  }
  lines.push('')
  lines.push(row(['Inconsistências']))
  for (const i of report.inconsistencias) {
    lines.push(row([i.codigo, i.mensagem, i.detalhe ?? '']))
  }

  const text = lines.join('\n')
  downloadBlob(
    `importacao_nfe_xml_${slugify(clientName)}.csv`,
    'text/csv;charset=utf-8;',
    ['\uFEFF', text],
  )
}

export function exportNfeXmlImportExcel(report: NfeXmlImportReport, clientName: string) {
  exportNfeXmlImportCsv(report, clientName)
}

export function printNfeXmlImportArea() {
  window.print()
}
