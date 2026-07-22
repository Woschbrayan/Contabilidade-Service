import type { Client } from '@/types/client'
import type { IcmsExclusaoParseResult, IcmsExclusaoReport } from '@/types/icmsExclusaoPisSped'
import { formatDateBR } from '@/utils/dates'

const MAX_DETALHE_LOCAL_STORAGE = 600

/** Reduz tamanho do JSON gravado no navegador (quota ~5MB). O relatório completo segue na tela após o processamento. */
export function slimIcmsExclusaoReportForStorage(report: IcmsExclusaoReport): IcmsExclusaoReport {
  if (report.detalhamento.length <= MAX_DETALHE_LOCAL_STORAGE) return report
  return { ...report, detalhamento: report.detalhamento.slice(0, MAX_DETALHE_LOCAL_STORAGE) }
}

function mesKeyToReferencia(mk: string): string {
  if (!mk || mk.length < 7) return mk
  const [y, m] = mk.split('-')
  if (!y || !m) return mk
  return `${m}/${y}`
}

function resolveAliquotasByTributacao(client: Client): { pis: number; cofins: number; regimeLabel: string } {
  if (client.tributacao === 'presumido') {
    return { pis: 0.0065, cofins: 0.03, regimeLabel: 'Lucro Presumido' }
  }
  if (client.tributacao === 'real_trimestral' || client.tributacao === 'real_anual') {
    return { pis: 0.0165, cofins: 0.076, regimeLabel: 'Lucro Real' }
  }
  return { pis: 0, cofins: 0, regimeLabel: 'Regime sem alíquota definida para este cálculo' }
}

export function buildIcmsExclusaoReport(
  client: Client,
  merged: IcmsExclusaoParseResult,
  arquivos: string[],
): IcmsExclusaoReport {
  const linhas = merged.linhas
  const aliquotasRecuperacao = resolveAliquotasByTributacao(client)
  const totalIcmsIdentificado = linhas.reduce((a, x) => a + x.vlIcms, 0)
  const totalPisEstimado = totalIcmsIdentificado * aliquotasRecuperacao.pis
  const totalCofinsEstimado = totalIcmsIdentificado * aliquotasRecuperacao.cofins
  const registrosComIcmsPositivo = linhas.filter((x) => x.vlIcms > 0).length

  const ign =
    merged.stats.c190IgnoradosBloqueados +
    merged.stats.c190IgnoradosFora51_61 +
    merged.stats.c190CfopInvalido

  const resumoGeral = {
    totalArquivos: arquivos.length,
    totalC190Analisados: merged.stats.c190Analisados,
    totalRegistrosElegiveis: linhas.length,
    totalRegistrosIgnorados: ign,
    registrosComIcmsPositivo,
    totalIcmsIdentificado,
    totalPisEstimado,
    totalCofinsEstimado,
  }

  const empMap = new Map<
    string,
    {
      cnpj: string
      tipo: 'matriz' | 'filial'
      totalIcms: number
      totalPisEstimado: number
      totalCofinsEstimado: number
      linhas: number
    }
  >()
  for (const L of linhas) {
    const key = L.cnpjCompleto || '—'
    const cur = empMap.get(key) ?? {
      cnpj: L.cnpjCompleto,
      tipo: L.tipoEstabelecimento,
      totalIcms: 0,
      totalPisEstimado: 0,
      totalCofinsEstimado: 0,
      linhas: 0,
    }
    cur.totalIcms += L.vlIcms
    cur.totalPisEstimado += L.vlIcms * aliquotasRecuperacao.pis
    cur.totalCofinsEstimado += L.vlIcms * aliquotasRecuperacao.cofins
    cur.linhas += 1
    empMap.set(key, cur)
  }
  const empSorted = [...empMap.values()].sort((a, b) =>
    a.tipo !== b.tipo ? (a.tipo === 'matriz' ? -1 : 1) : a.cnpj.localeCompare(b.cnpj),
  )
  let filialN = 0
  const porEmpresa = empSorted.map((e) => ({
    ...e,
    rotulo: e.tipo === 'matriz' ? 'Matriz' : `Filial ${String(++filialN).padStart(2, '0')}`,
  }))

  const mesKeys = [...new Set(linhas.map((L) => L.mesKey).filter(Boolean))].sort()
  const consolidadoPorMes = mesKeys.map((mk) => {
    const inMes = linhas.filter((L) => L.mesKey === mk)
    const matrizIcms = inMes
      .filter((L) => L.tipoEstabelecimento === 'matriz')
      .reduce((a, x) => a + x.vlIcms, 0)
    const filialIcms = inMes
      .filter((L) => L.tipoEstabelecimento === 'filial')
      .reduce((a, x) => a + x.vlIcms, 0)
    const notas = new Set(inMes.map((L) => `${L.numDoc}|${L.chaveNfe}`))
    const d = new Date(Number(mk.slice(0, 4)), Number(mk.slice(5, 7)) - 1, 1)
    return {
      mesKey: mk,
      mesLabel: d.toLocaleString('pt-BR', { month: 'short', year: 'numeric' }),
      mesReferencia: mesKeyToReferencia(mk),
      matrizIcms,
      filialIcms,
      totalIcms: matrizIcms + filialIcms,
      notasDistintas: notas.size,
    }
  })

  const cfopAgg = new Map<string, { ocorrencias: number; vIcms: number }>()
  for (const L of linhas) {
    const cur = cfopAgg.get(L.cfop) ?? { ocorrencias: 0, vIcms: 0 }
    cur.ocorrencias += 1
    cur.vIcms += L.vlIcms
    cfopAgg.set(L.cfop, cur)
  }
  const cfopsUtilizados = [...cfopAgg.entries()]
    .map(([cfop, v]) => ({ cfop, ocorrencias: v.ocorrencias, vIcms: v.vIcms }))
    .sort((a, b) => b.vIcms - a.vIcms)

  const periodoDetectado =
    consolidadoPorMes.length > 0
      ? {
          inicioLabel: consolidadoPorMes[0].mesReferencia,
          fimLabel: consolidadoPorMes[consolidadoPorMes.length - 1].mesReferencia,
        }
      : { inicioLabel: '—', fimLabel: '—' }

  const regraResumo =
    `CFOP (campo 3) iniciados em 51xx ou 61xx; excluídos 5151, 5152, 6151 e 6152. ICMS do C190 (campo 7, VL_ICMS). Matriz = ordem 0001 no CNPJ (0000). PIS = ICMS × ${(aliquotasRecuperacao.pis * 100).toFixed(2).replace('.', ',')}% e COFINS = ICMS × ${(aliquotasRecuperacao.cofins * 100).toFixed(2).replace('.', ',')}% (${aliquotasRecuperacao.regimeLabel}).`

  const inconsistenciasResumo: string[] = [
    'O arquivo SPED é percorrido por completo: totais de ICMS, contadores e “Registros identificados” refletem 100% das linhas elegíveis. A seção “Detalhe das divergências” guarda só uma amostra por tipo (evita travar o navegador); em produção com API/worker ou filas dá para gravar cada ocorrência.',
  ]
  const foraFamilia = merged.stats.c190IgnoradosFora51_61 + merged.stats.c190CfopInvalido
  if (foraFamilia > 0) {
    inconsistenciasResumo.push(
      `${foraFamilia.toLocaleString('pt-BR')} registro(s) C190 com CFOP fora das famílias 51xx/61xx ou CFOP inválido`,
    )
  }
  if (merged.stats.c190IgnoradosBloqueados > 0) {
    inconsistenciasResumo.push(
      `${merged.stats.c190IgnoradosBloqueados.toLocaleString('pt-BR')} registro(s) com CFOP bloqueado (5151, 5152, 6151, 6152)`,
    )
  }
  const semIcms = linhas.filter((x) => x.vlIcms <= 0).length
  if (semIcms > 0) {
    inconsistenciasResumo.push(
      `${semIcms.toLocaleString('pt-BR')} registro(s) elegíveis com valor de ICMS zerado`,
    )
  }
  if (merged.stats.c190SemC100 > 0) {
    inconsistenciasResumo.push(
      `${merged.stats.c190SemC100.toLocaleString('pt-BR')} registro(s) C190 sem C100 pai no fluxo`,
    )
  }
  if (merged.stats.c190CamposInsuficientes > 0) {
    inconsistenciasResumo.push(
      `${merged.stats.c190CamposInsuficientes.toLocaleString('pt-BR')} linha(s) C190 com estrutura divergente (campos insuficientes)`,
    )
  }

  return {
    clienteNome: client.nome,
    clienteCnpj: client.cnpj,
    clienteTributacao: client.tributacao,
    arquivosProcessados: arquivos,
    aliquotasRecuperacao,
    regraResumo,
    regrasAplicadas: {
      cfopConsiderados: ['51xx (saídas / operações prefixadas em 51)', '61xx (prefixo 61)'],
      cfopIgnorados: ['5151', '5152', '6151', '6152', 'demais CFOP (ex.: 11xx, 21xx, 54xx)'],
      registroSped: 'C190',
      campoIcmsDescricao: 'Campo 7 · VL_ICMS',
    },
    resumoGeral,
    inconsistenciasResumo,
    totalIcmsIdentificado,
    totalPisEstimado,
    totalCofinsEstimado,
    periodoDetectado,
    periodoCliente: {
      inicioLabel: formatDateBR(client.inicioLevantamento),
      fimLabel: formatDateBR(client.finalLevantamento),
    },
    porEmpresa,
    consolidadoPorMes: consolidadoPorMes.map((mes) => ({
      ...mes,
      totalPisEstimado: mes.totalIcms * aliquotasRecuperacao.pis,
      totalCofinsEstimado: mes.totalIcms * aliquotasRecuperacao.cofins,
    })),
    cfopsUtilizados,
    detalhamento: linhas,
    inconsistencias: merged.inconsistencias,
    avisos: merged.warnings,
    geradoEm: new Date().toISOString(),
  }
}
