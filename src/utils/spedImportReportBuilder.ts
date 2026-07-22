import type { Client } from '@/types/client'
import type { SpedImportReport, SpedParseResult } from '@/types/spedImport'
import { formatDateBR } from '@/utils/dates'
import { spedDateToMonthKey } from '@/utils/spedFiscalParser'

export function buildSpedImportReport(
  client: Client,
  arquivoNome: string,
  parse: SpedParseResult,
): SpedImportReport {
  const notas = parse.notas

  let entradas = 0
  let saidas = 0
  let qE = 0
  let qS = 0
  let icms = 0
  let pis = 0
  let cof = 0
  let baseIcms = 0

  const byMonth = new Map<
    string,
    { e: number; s: number; icms: number; pis: number; cof: number; n: number }
  >()

  for (const n of notas) {
    if (n.indOper === '0') {
      entradas += n.vlDoc
      qE += 1
    } else {
      saidas += n.vlDoc
      qS += 1
    }
    icms += n.vlIcms
    pis += n.vlPis
    cof += n.vlCofins
    baseIcms += n.vlBcIcms

    const mk = spedDateToMonthKey(n.dtDocRaw)
    if (mk) {
      const cur = byMonth.get(mk) ?? { e: 0, s: 0, icms: 0, pis: 0, cof: 0, n: 0 }
      if (n.indOper === '0') cur.e += n.vlDoc
      else cur.s += n.vlDoc
      cur.icms += n.vlIcms
      cur.pis += n.vlPis
      cur.cof += n.vlCofins
      cur.n += 1
      byMonth.set(mk, cur)
    }
  }

  const sortedMonths = [...byMonth.keys()].sort()
  const consolidadoPorMes = sortedMonths.map((k) => {
    const v = byMonth.get(k)!
    const [y, mo] = k.split('-')
    const d = new Date(Number(y), Number(mo) - 1, 1)
    return {
      mesKey: k,
      mesLabel: d.toLocaleString('pt-BR', { month: 'short', year: 'numeric' }),
      entradas: v.e,
      saidas: v.s,
      icms: v.icms,
      pis: v.pis,
      cofins: v.cof,
      qtdNotas: v.n,
    }
  })

  const periodoDetectado =
    consolidadoPorMes.length > 0
      ? {
          inicioLabel: consolidadoPorMes[0].mesLabel,
          fimLabel: consolidadoPorMes[consolidadoPorMes.length - 1].mesLabel,
        }
      : { inicioLabel: '—', fimLabel: '—' }

  const registrosResumo = Object.entries(parse.registrosPorTipo)
    .filter(([k]) => k.length > 0 && k.length <= 6)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 28)
    .map(([tipo, quantidade]) => ({ tipo, quantidade }))

  const vol = entradas + saidas
  const basePisCofins =
    pis + cof > 0.01 ? Math.round(baseIcms * 0.85) : vol > 0 ? Math.round(vol * 0.42) : 0

  const notasRel = notas.map((n) => ({
    numDoc: n.numDoc,
    chave: n.chvNfe,
    data: n.dtDocLabel,
    direcao: (n.indOper === '0' ? 'entrada' : 'saida') as 'entrada' | 'saida',
    cfop: n.cfop || '—',
    cst: n.cstIcms || '—',
    vlDocumento: n.vlDoc,
    vlIcms: n.vlIcms,
    vlPis: n.vlPis,
    vlCofins: n.vlCofins,
    baseIcms: n.vlBcIcms,
  }))

  const inconsistencias = [...parse.inconsistencias]
  if (parse.linhasC170 === 0 && notas.length > 0) {
    inconsistencias.push({
      codigo: 'ITENS',
      mensagem:
        'Nenhum registro C170 encontrado neste arquivo — itens/produtos podem estar ausentes ou em outro período.',
    })
  }

  return {
    arquivoNome,
    linhasProcessadas: parse.linhasTotal,
    registrosResumo,
    periodoDetectado,
    periodoCliente: {
      inicioLabel: formatDateBR(client.inicioLevantamento),
      fimLabel: formatDateBR(client.finalLevantamento),
    },
    resumoFiscal: {
      icms,
      pis,
      cofins: cof,
      baseIcms,
      basePisCofins,
    },
    movimentacao: {
      totalEntradas: entradas,
      totalSaidas: saidas,
      qtdNotasEntrada: qE,
      qtdNotasSaida: qS,
    },
    consolidadoPorMes,
    notas: notasRel,
    inconsistencias,
    avisosParse: parse.warnings,
    cadastros: {
      participantes0150: parse.participantes0150,
      linhasItensC170: parse.linhasC170,
    },
    geradoEm: new Date().toISOString(),
  }
}
