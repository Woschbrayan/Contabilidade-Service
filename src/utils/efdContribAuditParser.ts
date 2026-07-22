import type {
  EfdContribAjuste,
  EfdContribConsolidado,
  EfdContribDetalhe,
  EfdContribParseResult,
  EfdContribParseStats,
} from '@/types/efdContribAudit'
import { parseSpedDecimal } from '@/utils/spedFiscalParser'

const DATE8 = /^\d{8}$/

function emptyStats(): EfdContribParseStats {
  return {
    linhasLidas: 0,
    registrosM200: 0,
    registrosM600: 0,
    registrosDetalhe: 0,
    registrosAjuste: 0,
    invalidas: 0,
  }
}

function splitSpedPipeLine(line: string): string[] {
  return line.split('|').map((p) => p.trim())
}

function regFromParts(parts: string[]): string {
  if (parts.length >= 2 && parts[0] === '') return (parts[1] ?? '').toUpperCase()
  return (parts[0] ?? '').toUpperCase()
}

function baseIndex(parts: string[], reg: string): number | null {
  if (parts.length >= 2 && parts[1] === reg) return 1
  if (parts.length >= 1 && parts[0] === reg) return 0
  return null
}

function field(parts: string[], base: number, fieldNumber: number): string {
  const idx = base + (fieldNumber - 1)
  return parts[idx] ?? ''
}

function periodFrom0000(parts: string[], base: number): string {
  const candidates = parts.slice(base + 1).filter((x) => DATE8.test(x))
  if (candidates.length === 0) return ''
  const dtIni = candidates[0]
  const mm = dtIni.slice(2, 4)
  const yyyy = dtIni.slice(4)
  return `${yyyy}-${mm}`
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

function hasIcmsPattern(codAj: string, descrAj: string): boolean {
  const text = normalizeText(`${codAj} ${descrAj}`)
  if (text.includes('exclusao icms') || text.includes('tema 69') || text.includes('stf')) return true
  if (/\bsem icms\b/.test(text) || /\bnao\b.{0,16}\bicms\b/.test(text)) return false
  return text.includes('icms')
}

function parseConsolidado(
  parts: string[],
  base: number,
  registro: 'M200' | 'M600',
  periodo: string,
): EfdContribConsolidado {
  const receitaBruta = parseSpedDecimal(field(parts, base, 2))
  const baseCalculo = parseSpedDecimal(field(parts, base, 4))
  return {
    periodo,
    registro,
    receitaBruta,
    baseCalculo,
    diferencaBase: receitaBruta - baseCalculo,
    detalhes: [],
    ajustes: [],
  }
}

function parseDetalhe(parts: string[], base: number, registro: 'M210' | 'M610'): EfdContribDetalhe {
  return {
    registro,
    cst: field(parts, base, 2),
    aliquota: parseSpedDecimal(field(parts, base, 4)),
    vlRecBrt: parseSpedDecimal(field(parts, base, 5)),
    vlBcCont: parseSpedDecimal(field(parts, base, 6)),
    vlContApur: parseSpedDecimal(field(parts, base, 8)),
  }
}

function parseAjuste(parts: string[], base: number, registro: 'M220' | 'M620'): EfdContribAjuste {
  const codAj = field(parts, base, 4)
  const descrAj = field(parts, base, 6)
  return {
    registro,
    tpAj: field(parts, base, 2),
    vlAj: parseSpedDecimal(field(parts, base, 3)),
    codAj,
    numDoc: field(parts, base, 5),
    descrAj,
    ajusteIcms: hasIcmsPattern(codAj, descrAj),
  }
}

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

export type EfdContribParseAsyncOpts = {
  yieldEvery?: number
  onLineProgress?: (fraction: number) => void
}

export async function parseEfdContribAuditFromSpedAsync(
  text: string,
  arquivoNome: string,
  opts?: EfdContribParseAsyncOpts,
): Promise<EfdContribParseResult> {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  const yieldEvery = Math.max(2000, opts?.yieldEvery ?? 8000)
  const stats = emptyStats()
  const warnings: string[] = []
  const inconsistencias: { codigo: string; mensagem: string; detalhe?: string }[] = []

  let periodoAtual = ''
  let m200Ctx: EfdContribConsolidado | null = null
  let m600Ctx: EfdContribConsolidado | null = null
  const itens: EfdContribConsolidado[] = []

  for (let i = 0; i < lines.length; i++) {
    if (i > 0 && i % yieldEvery === 0) {
      opts?.onLineProgress?.(i / lines.length)
      await yieldToMain()
    }
    const trimmed = lines[i].trim()
    if (!trimmed) continue

    stats.linhasLidas += 1
    const parts = splitSpedPipeLine(trimmed)
    const reg = regFromParts(parts)

    if (reg === '0000') {
      const b = baseIndex(parts, '0000')
      if (b != null) periodoAtual = periodFrom0000(parts, b) || periodoAtual
      continue
    }

    if (reg === 'M200') {
      if (m200Ctx) itens.push(m200Ctx)
      const b = baseIndex(parts, 'M200')
      if (b == null) {
        stats.invalidas += 1
        continue
      }
      m200Ctx = parseConsolidado(parts, b, 'M200', periodoAtual)
      stats.registrosM200 += 1
      continue
    }

    if (reg === 'M600') {
      if (m600Ctx) itens.push(m600Ctx)
      const b = baseIndex(parts, 'M600')
      if (b == null) {
        stats.invalidas += 1
        continue
      }
      m600Ctx = parseConsolidado(parts, b, 'M600', periodoAtual)
      stats.registrosM600 += 1
      continue
    }

    if (m200Ctx && reg !== 'M210' && reg !== 'M220') {
      itens.push(m200Ctx)
      m200Ctx = null
    }
    if (m600Ctx && reg !== 'M610' && reg !== 'M620') {
      itens.push(m600Ctx)
      m600Ctx = null
    }

    if (reg === 'M210' && m200Ctx) {
      const b = baseIndex(parts, 'M210')
      if (b == null) {
        stats.invalidas += 1
        continue
      }
      m200Ctx.detalhes.push(parseDetalhe(parts, b, 'M210'))
      stats.registrosDetalhe += 1
      continue
    }

    if (reg === 'M610' && m600Ctx) {
      const b = baseIndex(parts, 'M610')
      if (b == null) {
        stats.invalidas += 1
        continue
      }
      m600Ctx.detalhes.push(parseDetalhe(parts, b, 'M610'))
      stats.registrosDetalhe += 1
      continue
    }

    if (reg === 'M220' && m200Ctx) {
      const b = baseIndex(parts, 'M220')
      if (b == null) {
        stats.invalidas += 1
        continue
      }
      m200Ctx.ajustes.push(parseAjuste(parts, b, 'M220'))
      stats.registrosAjuste += 1
      continue
    }

    if (reg === 'M620' && m600Ctx) {
      const b = baseIndex(parts, 'M620')
      if (b == null) {
        stats.invalidas += 1
        continue
      }
      m600Ctx.ajustes.push(parseAjuste(parts, b, 'M620'))
      stats.registrosAjuste += 1
      continue
    }
  }

  if (m200Ctx) itens.push(m200Ctx)
  if (m600Ctx) itens.push(m600Ctx)
  opts?.onLineProgress?.(1)

  if (!periodoAtual) warnings.push(`Arquivo ${arquivoNome}: período 0000 não identificado com segurança.`)
  if (itens.length === 0) {
    inconsistencias.push({
      codigo: 'SEM_CONSOLIDADO',
      mensagem: 'Nenhum registro M200/M600 encontrado para auditoria.',
      detalhe: arquivoNome,
    })
  }

  return { itens, warnings, inconsistencias, stats }
}

export function mergeEfdContribParseResults(
  a: EfdContribParseResult,
  b: EfdContribParseResult,
): EfdContribParseResult {
  return {
    itens: [...a.itens, ...b.itens],
    warnings: [...a.warnings, ...b.warnings],
    inconsistencias: [...a.inconsistencias, ...b.inconsistencias],
    stats: {
      linhasLidas: a.stats.linhasLidas + b.stats.linhasLidas,
      registrosM200: a.stats.registrosM200 + b.stats.registrosM200,
      registrosM600: a.stats.registrosM600 + b.stats.registrosM600,
      registrosDetalhe: a.stats.registrosDetalhe + b.stats.registrosDetalhe,
      registrosAjuste: a.stats.registrosAjuste + b.stats.registrosAjuste,
      invalidas: a.stats.invalidas + b.stats.invalidas,
    },
  }
}

