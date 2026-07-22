import type { Client } from '@/types/client'
import type { FiscalSurveyReport, MovimentacaoDirecao } from '@/types/fiscalSurvey'
import type { TaxDocKind } from '@/types/taxRecovery'
import { formatDateBR } from '@/utils/dates'

function hashSeed(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

function rnd(seed: number, i: number): number {
  const x = Math.sin(seed * 9999 + i * 777) * 10000
  return x - Math.floor(x)
}

type MonthSlot = { y: number; m: number; label: string }

function monthsInPeriod(isoStart: string, isoEnd: string): MonthSlot[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoStart) || !/^\d{4}-\d{2}-\d{2}$/.test(isoEnd)) {
    const d = new Date()
    return [
      {
        y: d.getFullYear(),
        m: d.getMonth() + 1,
        label: d.toLocaleString('pt-BR', { month: 'short', year: 'numeric' }),
      },
    ]
  }
  const [ys, ms] = isoStart.split('-').map(Number)
  const [ye, me] = isoEnd.split('-').map(Number)
  const out: MonthSlot[] = []
  let y = ys
  let m = ms
  for (;;) {
    if (y > ye || (y === ye && m > me)) break
    const label = new Date(y, m - 1, 1).toLocaleString('pt-BR', { month: 'short', year: 'numeric' })
    out.push({ y, m, label })
    m += 1
    if (m > 12) {
      m = 1
      y += 1
    }
  }
  return out.length ? out : [{ y: ys, m: ms, label: formatDateBR(isoStart) }]
}

export function buildMockFiscalSurveyReport(
  client: Client,
  files: { name: string; detectedType: TaxDocKind }[],
): FiscalSurveyReport {
  const seed = hashSeed(`${client.id}|${files.map((f) => f.name).join('|')}`)
  const months = monthsInPeriod(client.inicioLevantamento, client.finalLevantamento)

  const detalhesDocumento = files.map((f, i) => {
    const r1 = rnd(seed, i * 5)
    const entrada = rnd(seed, i + 50) > 0.45
    const icms = Math.round(5000 + r1 * 95000)
    const base = Math.round(icms * (2.8 + rnd(seed, i + 51) * 2))
    return {
      arquivo: f.name,
      tipo: f.detectedType,
      direcao: (entrada ? 'entrada' : 'saida') as MovimentacaoDirecao,
      cfop: entrada ? `${1100 + Math.floor(rnd(seed, i + 1) * 35)}` : `${5100 + Math.floor(rnd(seed, i + 2) * 40)}`,
      cst: `${Math.floor(rnd(seed, i + 3) * 89)}`,
      icms,
      pis: Math.round(200 + rnd(seed, i + 4) * 6000),
      cofins: Math.round(900 + rnd(seed, i + 5) * 18000),
      baseCalculo: base,
      notasRef: `NF ${String(1200 + Math.floor(rnd(seed, i + 6) * 8800)).padStart(6, '0')}`,
      produtoResumo:
        rnd(seed, i + 7) > 0.35
          ? `${Math.floor(3 + rnd(seed, i + 8) * 40)} itens / mix de mercadorias`
          : 'Serviços e materiais diversos',
      observacao:
        rnd(seed, i + 200) > 0.88
          ? 'Base de cálculo divergente — conferir anexo.'
          : undefined,
    }
  })

  const consolidadoPorMes = months.map((slot, mi) => {
    const r = rnd(seed, 1000 + mi)
    const entradas = Math.round(40000 + r * 520000)
    const saidas = Math.round(35000 + rnd(seed, 1001 + mi) * 480000)
    const icmsM = Math.round(8000 + rnd(seed, 1002 + mi) * 95000)
    const inconsistencias = rnd(seed, 1003 + mi) > 0.82 ? 1 : 0
    return {
      mesLabel: slot.label,
      entradas,
      saidas,
      icms: icmsM,
      pis: Math.round(400 + rnd(seed, 1004 + mi) * 7000),
      cofins: Math.round(1800 + rnd(seed, 1005 + mi) * 20000),
      notas: Math.floor(8 + rnd(seed, 1006 + mi) * 220),
      produtosLinhas: Math.floor(20 + rnd(seed, 1007 + mi) * 800),
      inconsistencias,
    }
  })

  const somaIcms = consolidadoPorMes.reduce((a, x) => a + x.icms, 0)
  const somaPis = consolidadoPorMes.reduce((a, x) => a + x.pis, 0)
  const somaCof = consolidadoPorMes.reduce((a, x) => a + x.cofins, 0)
  const totalEntradas = consolidadoPorMes.reduce((a, x) => a + x.entradas, 0)
  const totalSaidas = consolidadoPorMes.reduce((a, x) => a + x.saidas, 0)

  const qtdNotasEntrada = Math.floor(
    consolidadoPorMes.reduce((a, x) => a + x.notas, 0) * (0.48 + rnd(seed, 3000) * 0.12),
  )
  const qtdNotasSaida = Math.max(
    1,
    consolidadoPorMes.reduce((a, x) => a + x.notas, 0) - qtdNotasEntrada,
  )

  const inconsistenciasTotal =
    consolidadoPorMes.reduce((a, x) => a + x.inconsistencias, 0) +
    detalhesDocumento.filter((d) => d.observacao).length

  return {
    periodoAnalisado: {
      inicioLabel: formatDateBR(client.inicioLevantamento),
      fimLabel: formatDateBR(client.finalLevantamento),
    },
    movimentacao: {
      totalEntradas,
      totalSaidas,
      qtdNotasEntrada,
      qtdNotasSaida,
    },
    resumoFiscal: {
      icms: somaIcms,
      pis: somaPis,
      cofins: somaCof,
      baseIcmsTotal: Math.round(somaIcms * (3.1 + rnd(seed, 4000) * 1.4)),
      basePisCofinsTotal: Math.round((somaPis + somaCof) * (14 + rnd(seed, 4001) * 6)),
    },
    consolidadoPorMes,
    detalhesDocumento,
    inconsistenciasTotal,
    geradoEm: new Date().toISOString(),
  }
}
