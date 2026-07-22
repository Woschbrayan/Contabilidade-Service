import type { Client } from '@/types/client'
import type { TaxDocKind, TaxRecoveryReport } from '@/types/taxRecovery'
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

export function buildMockTaxReport(
  client: Client,
  files: { name: string; detectedType: TaxDocKind }[],
): TaxRecoveryReport {
  const seed = hashSeed(client.id + files.map((f) => f.name).join('|'))
  const n = Math.max(1, files.length)

  const detalhesDocumento = files.map((f, i) => {
    const r1 = rnd(seed, i * 4)
    const r2 = rnd(seed, i * 4 + 1)
    const icms = Math.round(8000 + r1 * 120000)
    const pis = Math.round(400 + r2 * 8000)
    const cofins = Math.round(1800 + rnd(seed, i * 4 + 2) * 22000)
    return {
      arquivo: f.name,
      tipo: f.detectedType,
      cfop: `${1100 + Math.floor(rnd(seed, i * 4 + 3) * 40)}`,
      cst: `${Math.floor(rnd(seed, i + 99) * 90)}`,
      icms,
      pis,
      cofins,
      observacao:
        rnd(seed, i + 200) > 0.82
          ? 'Divergência leve de base de cálculo — sugerida revisão manual.'
          : undefined,
    }
  })

  const icmsIdentificado = detalhesDocumento.reduce((a, d) => a + d.icms, 0)
  const pisIdentificado = detalhesDocumento.reduce((a, d) => a + d.pis, 0)
  const cofinsIdentificado = detalhesDocumento.reduce((a, d) => a + d.cofins, 0)
  const inconsistencias = detalhesDocumento.filter((d) => d.observacao).length
  const fat = 0.08 + rnd(seed, 500) * 0.06
  const creditosRecuperaveisTotal = Math.round(
    (icmsIdentificado + pisIdentificado + cofinsIdentificado) * fat,
  )

  return {
    periodoAnalisado: {
      inicioLabel: formatDateBR(client.inicioLevantamento),
      fimLabel: formatDateBR(client.finalLevantamento),
    },
    resumo: {
      icmsIdentificado,
      pisIdentificado,
      cofinsIdentificado,
      creditosRecuperaveisTotal,
      inconsistencias: inconsistencias + (n > 2 ? Math.floor(rnd(seed, 600) * 2) : 0),
    },
    detalhesDocumento,
    geradoEm: new Date().toISOString(),
  }
}
