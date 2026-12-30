import type { Client } from '@/types/client'
import type {
  EfdConfrontoIcmsInfo,
  EfdContribAuditLinha,
  EfdContribAuditReport,
  EfdContribAuditStatus,
  EfdContribParseResult,
} from '@/types/efdContribAudit'
import { formatDateBR } from '@/utils/dates'

const EMPTY_STATUS_COUNTS: Record<EfdContribAuditStatus, number> = {
  ICMS_JA_TRATADO: 0,
  DIFERENCA_COBERTA_PELO_ICMS: 0,
  DIFERENCA_NAO_JUSTIFICADA: 0,
}

function monthKeyToReferencia(mk: string): string {
  if (!mk || mk.length < 7) return '—'
  const [y, m] = mk.split('-')
  if (!y || !m) return '—'
  return `${m}/${y}`
}

/** Só ajustes da contribuição (M220/M620); os da base (M215/M615) já estão na base ajustada. */
function totalAjustesReducao(ajustes: EfdContribParseResult['itens'][number]['ajustes']): number {
  return ajustes
    .filter((a) => a.tpAj === '0' && (a.registro === 'M220' || a.registro === 'M620'))
    .reduce((acc, x) => acc + x.vlAj, 0)
}

export function buildEfdContribAuditReport(
  client: Client,
  merged: EfdContribParseResult,
  arquivos: string[],
  icmsByPeriodo: Record<string, number>,
  confrontoIcms?: EfdConfrontoIcmsInfo,
): EfdContribAuditReport {
  const linhas: EfdContribAuditLinha[] = merged.itens.map((item) => {
    const ajusteIcmsEncontrado = item.ajustes.some((a) => a.ajusteIcms)
    const diferencaBase = item.receitaBruta - item.baseCalculo
    const diferencaPositiva = Math.max(diferencaBase, 0)
    const ajustesReducao = totalAjustesReducao(item.ajustes)

    if (ajusteIcmsEncontrado) {
      return {
        periodo: item.periodo || '—',
        registro: item.registro,
        receitaBruta: item.receitaBruta,
        baseCalculo: item.baseCalculo,
        diferencaBase,
        icmsEncontrado: 0,
        baseRemanescente: 0,
        totalAjustesReducao: ajustesReducao,
        status: 'ICMS_JA_TRATADO',
      }
    }

    const icmsEncontrado = icmsByPeriodo[item.periodo] ?? 0
    if (icmsEncontrado >= diferencaPositiva) {
      return {
        periodo: item.periodo || '—',
        registro: item.registro,
        receitaBruta: item.receitaBruta,
        baseCalculo: item.baseCalculo,
        diferencaBase,
        icmsEncontrado,
        baseRemanescente: 0,
        totalAjustesReducao: ajustesReducao,
        status: 'DIFERENCA_COBERTA_PELO_ICMS',
      }
    }

    return {
      periodo: item.periodo || '—',
      registro: item.registro,
      receitaBruta: item.receitaBruta,
      baseCalculo: item.baseCalculo,
      diferencaBase,
      icmsEncontrado,
      baseRemanescente: Math.max(diferencaPositiva - icmsEncontrado, 0),
      totalAjustesReducao: ajustesReducao,
      status: 'DIFERENCA_NAO_JUSTIFICADA',
    }
  })

  const statusCounts = { ...EMPTY_STATUS_COUNTS }
  for (const row of linhas) statusCounts[row.status] += 1

  const alertas = linhas
    .filter((x) => x.status === 'DIFERENCA_NAO_JUSTIFICADA')
    .map((x) => ({
      periodo: x.periodo,
      registro: x.registro,
      mensagem: 'ALERTA: Diferença de base não justificada pelo ICMS',
    }))

  const periodos = linhas.map((x) => x.periodo).filter((x) => x && x !== '—').sort()
  const periodoDetectado =
    periodos.length > 0
      ? {
          inicioLabel: monthKeyToReferencia(periodos[0]),
          fimLabel: monthKeyToReferencia(periodos[periodos.length - 1]),
        }
      : { inicioLabel: '—', fimLabel: '—' }

  return {
    clienteNome: client.nome,
    clienteCnpj: client.cnpj,
    arquivosProcessados: arquivos,
    periodoCliente: {
      inicioLabel: formatDateBR(client.inicioLevantamento),
      fimLabel: formatDateBR(client.finalLevantamento),
    },
    periodoDetectado,
    resumo: {
      totalArquivos: arquivos.length,
      totalConsolidados: linhas.length,
      totalDiferencaBase: linhas.reduce((acc, x) => acc + x.diferencaBase, 0),
      totalIcmsConfrontado: linhas.reduce((acc, x) => acc + x.icmsEncontrado, 0),
      totalBaseRemanescente: linhas.reduce((acc, x) => acc + x.baseRemanescente, 0),
      totalAjustesReducao: linhas.reduce((acc, x) => acc + x.totalAjustesReducao, 0),
      statusCounts,
    },
    linhas,
    confrontoIcms,
    alertas,
    detalhes: merged.itens,
    inconsistencias: merged.inconsistencias,
    warnings: merged.warnings,
    geradoEm: new Date().toISOString(),
  }
}

export function slimEfdContribAuditReportForStorage(report: EfdContribAuditReport): EfdContribAuditReport {
  if (report.detalhes.length <= 3000) return report
  return { ...report, detalhes: report.detalhes.slice(0, 3000) }
}

