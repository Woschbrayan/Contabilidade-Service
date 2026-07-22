import type { Client } from '@/types/client'
import type { NfeParsed, NfeXmlImportReport, NfeXmlInconsistencia } from '@/types/nfeXmlImport'
import { formatDateBR } from '@/utils/dates'

export function buildNfeXmlImportReport(
  client: Client,
  notas: NfeParsed[],
  nomesArquivos: string[],
): NfeXmlImportReport {
  const chaves = new Set<string>()
  const dup: NfeXmlInconsistencia[] = []
  for (const n of notas) {
    if (n.chave && n.chave.length === 44) {
      if (chaves.has(n.chave)) {
        dup.push({
          codigo: 'DUP_CHAVE',
          mensagem: 'Chave de NF-e repetida no lote de importação.',
          detalhe: n.chave,
        })
      }
      chaves.add(n.chave)
    }
  }

  const qtdLinhasProduto = notas.reduce((a, n) => a + n.produtos.length, 0)
  const vNFTotal = notas.reduce((a, n) => a + n.vNF, 0)
  const vProdSum = notas.reduce((a, n) => a + n.totaisXml.vProd, 0)
  const icms = notas.reduce((a, n) => a + n.totaisXml.vICMS, 0)
  const pis = notas.reduce((a, n) => a + n.totaisXml.vPIS, 0)
  const cofins = notas.reduce((a, n) => a + n.totaisXml.vCOFINS, 0)

  const mesKeys = [...new Set(notas.map((n) => n.mesKey).filter(Boolean))].sort()
  const consolidadoPorMes = mesKeys.map((k) => {
    const inMes = notas.filter((n) => n.mesKey === k)
    const d = new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, 1)
    return {
      mesKey: k,
      mesLabel: d.toLocaleString('pt-BR', { month: 'short', year: 'numeric' }),
      notas: inMes.length,
      vNF: inMes.reduce((a, n) => a + n.vNF, 0),
      vProd: inMes.reduce((a, n) => a + n.totaisXml.vProd, 0),
      icms: inMes.reduce((a, n) => a + n.totaisXml.vICMS, 0),
      pis: inMes.reduce((a, n) => a + n.totaisXml.vPIS, 0),
      cofins: inMes.reduce((a, n) => a + n.totaisXml.vCOFINS, 0),
    }
  })

  const periodoDetectado =
    consolidadoPorMes.length > 0
      ? {
          inicioLabel: consolidadoPorMes[0].mesLabel,
          fimLabel: consolidadoPorMes[consolidadoPorMes.length - 1].mesLabel,
        }
      : { inicioLabel: '—', fimLabel: '—' }

  const notasRows = notas.map((n) => ({
    chave: n.chave,
    numero: n.numero,
    serie: n.serie,
    dhEmi: n.dhEmiLabel,
    emitente: n.emitNome,
    emitDoc: n.emitDoc,
    destinatario: n.destNome,
    destDoc: n.destDoc,
    vNF: n.vNF,
    itens: n.produtos.length,
    vIcms: n.totaisXml.vICMS,
    vPis: n.totaisXml.vPIS,
    vCofins: n.totaisXml.vCOFINS,
    arquivo: n.arquivoNome,
  }))

  const produtos: NfeXmlImportReport['produtos'] = []
  for (const n of notas) {
    for (const p of n.produtos) {
      produtos.push({
        chaveNf: n.chave,
        nNF: n.numero,
        nItem: p.nItem,
        cProd: p.cProd,
        xProd: p.xProd,
        ncm: p.ncm,
        cfop: p.cfop,
        qCom: p.qCom,
        vUnCom: p.vUnCom,
        vProd: p.vProd,
        cstIcms: p.cstIcms,
        vIcms: p.vIcms,
        vPis: p.vPis,
        vCofins: p.vCofins,
      })
    }
  }

  const inconsistencias: NfeXmlInconsistencia[] = [
    ...dup,
    ...notas.flatMap((n) =>
      n.inconsistencias.map((i) => ({
        ...i,
        detalhe: i.detalhe ? `${i.detalhe} (${n.arquivoNome})` : n.arquivoNome,
      })),
    ),
  ]

  const avisos: string[] = []
  if (notas.length === 0) {
    avisos.push('Nenhuma NF-e válida foi interpretada. Verifique se os XMLs contêm infNFe.')
  }

  return {
    arquivos: nomesArquivos,
    qtdNotas: notas.length,
    qtdLinhasProduto,
    periodoDetectado,
    periodoCliente: {
      inicioLabel: formatDateBR(client.inicioLevantamento),
      fimLabel: formatDateBR(client.finalLevantamento),
    },
    resumoFiscal: {
      vNFTotal,
      vProdSum,
      icms,
      pis,
      cofins,
    },
    consolidadoPorMes,
    notas: notasRows,
    produtos,
    inconsistencias,
    avisos,
    geradoEm: new Date().toISOString(),
  }
}
