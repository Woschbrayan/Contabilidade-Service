import type { IcmsExclusaoReport } from '@/types/icmsExclusaoPisSped'

const MESES_CURTOS = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
] as const

/** Competência curta igual à planilha Excel (ex.: jan/26). */
export function mesCompetenciaLabel(mesKey: string): string {
  const y = mesKey.slice(0, 4)
  const mo = Number(mesKey.slice(5, 7))
  if (!y || mo < 1 || mo > 12) return mesKey
  return `${MESES_CURTOS[mo - 1]}/${y.slice(2)}`
}

/** Soma VL_ICMS por mês × CNPJ. */
export function sumsPorMesPorCnpj(
  detalhe: IcmsExclusaoReport['detalhamento'],
): Map<string, Map<string, number>> {
  const root = new Map<string, Map<string, number>>()
  for (const d of detalhe) {
    const mk = d.mesKey
    const cnpj = d.cnpjCompleto || '—'
    let byCnpj = root.get(mk)
    if (!byCnpj) {
      byCnpj = new Map()
      root.set(mk, byCnpj)
    }
    byCnpj.set(cnpj, (byCnpj.get(cnpj) ?? 0) + d.vlIcms)
  }
  return root
}

function ensureRotulos(empresas: IcmsExclusaoReport['porEmpresa']): IcmsExclusaoReport['porEmpresa'] {
  let filialN = 0
  return empresas.map((e) => ({
    ...e,
    rotulo:
      e.rotulo ?? (e.tipo === 'matriz' ? 'Matriz' : `Filial ${String(++filialN).padStart(2, '0')}`),
  }))
}

/**
 * Mesma ordem de colunas que o Excel (Matriz, Filial 01…) e o buildIcmsExclusaoReport.
 */
export function resolveEmpresasForSaidas(report: IcmsExclusaoReport): IcmsExclusaoReport['porEmpresa'] {
  let empresas = report.porEmpresa.slice()
  if (empresas.length === 0 && report.detalhamento.length > 0) {
    const uniq = [...new Map(report.detalhamento.map((d) => [d.cnpjCompleto || '—', true])).keys()]
    empresas = uniq.map((cnpj) => {
      const primeiro = report.detalhamento.find((d) => (d.cnpjCompleto || '—') === cnpj)
      const tipo = primeiro?.tipoEstabelecimento ?? 'filial'
      return {
        cnpj,
        tipo,
        totalIcms: 0,
        totalPisEstimado: 0,
        totalCofinsEstimado: 0,
        linhas: 0,
      }
    })
    empresas.sort((a, b) => (a.tipo !== b.tipo ? (a.tipo === 'matriz' ? -1 : 1) : a.cnpj.localeCompare(b.cnpj)))
  }
  if (empresas.length === 0) {
    empresas = [
      {
        rotulo: 'Matriz',
        cnpj: report.clienteCnpj ?? '—',
        tipo: 'matriz' as const,
        totalIcms: 0,
        totalPisEstimado: 0,
        totalCofinsEstimado: 0,
        linhas: 0,
      },
    ]
  }
  return ensureRotulos(empresas)
}

export type IcmsSaidasMesLinha = {
  mesKey: string
  label: string
  valoresPorEmpresa: number[]
  totalLinha: number
}

/** Linhas do quadro Competência × estabelecimentos × Total. */
export function buildIcmsSaidasMesLinhas(
  report: IcmsExclusaoReport,
  empresas: IcmsExclusaoReport['porEmpresa'],
): IcmsSaidasMesLinha[] {
  const sums = sumsPorMesPorCnpj(report.detalhamento)
  return report.consolidadoPorMes.map((m) => {
    const byCnpj = sums.get(m.mesKey) ?? new Map()
    const valoresPorEmpresa = empresas.map((e) => byCnpj.get(e.cnpj || '—') ?? 0)
    const totalLinha = valoresPorEmpresa.reduce((acc, x) => acc + x, 0)
    return {
      mesKey: m.mesKey,
      label: mesCompetenciaLabel(m.mesKey),
      valoresPorEmpresa,
      totalLinha,
    }
  })
}
