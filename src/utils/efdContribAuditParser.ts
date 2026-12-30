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

/** M200/M600 abre a apuração; receita e base são somadas dos registros M210/M610 filhos. */
function abrirConsolidado(registro: 'M200' | 'M600', periodo: string): EfdContribConsolidado {
  return { periodo, registro, receitaBruta: 0, baseCalculo: 0, diferencaBase: 0, detalhes: [], ajustes: [] }
}

/** Quantidade de campos do registro, incluindo REG. */
function contarCampos(parts: string[], base: number): number {
  return parts.length - base - (parts[parts.length - 1] === '' ? 1 : 0)
}

/**
 * M210/M610. Os fatos geradores a partir de 01/01/2019 usam 16 campos, com os
 * ajustes da base (05 e 06) e a base ajustada (07); antes eram 13 campos.
 */
const CAMPOS_LEIAUTE_2019 = 16

function parseDetalhe(parts: string[], base: number, registro: 'M210' | 'M610'): EfdContribDetalhe {
  const leiaute2019 = contarCampos(parts, base) >= CAMPOS_LEIAUTE_2019
  const valor = (campo: number) => parseSpedDecimal(field(parts, base, campo))
  return {
    registro,
    codCont: field(parts, base, 2),
    vlRecBrt: valor(3),
    vlBcCont: valor(leiaute2019 ? 7 : 4),
    aliquota: valor(leiaute2019 ? 8 : 5),
    vlContApur: valor(leiaute2019 ? 11 : 8),
  }
}

function somarDetalhe(consolidado: EfdContribConsolidado, detalhe: EfdContribDetalhe) {
  consolidado.detalhes.push(detalhe)
  consolidado.receitaBruta += detalhe.vlRecBrt
  consolidado.baseCalculo += detalhe.vlBcCont
  consolidado.diferencaBase = consolidado.receitaBruta - consolidado.baseCalculo
}

/** M220/M620 ajustam a contribuição; M215/M615 ajustam a base. Os campos 02 a 06 são iguais. */
function parseAjuste(parts: string[], base: number, registro: EfdContribAjuste['registro']): EfdContribAjuste {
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
  let atual: EfdContribConsolidado | null = null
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
    const b = parts[0] === '' ? 1 : 0

    switch (reg) {
      case '0000':
        periodoAtual = periodFrom0000(parts, b) || periodoAtual
        atual = null
        break
      case 'M200':
      case 'M600':
        atual = abrirConsolidado(reg, periodoAtual)
        itens.push(atual)
        if (reg === 'M200') stats.registrosM200 += 1
        else stats.registrosM600 += 1
        break
      case 'M210':
      case 'M610':
        if (atual?.registro !== (reg === 'M210' ? 'M200' : 'M600')) {
          stats.invalidas += 1
          break
        }
        somarDetalhe(atual, parseDetalhe(parts, b, reg))
        stats.registrosDetalhe += 1
        break
      case 'M215':
      case 'M220':
      case 'M615':
      case 'M620':
        if (atual?.registro !== (reg < 'M600' ? 'M200' : 'M600')) {
          stats.invalidas += 1
          break
        }
        atual.ajustes.push(parseAjuste(parts, b, reg))
        stats.registrosAjuste += 1
        break
    }
  }

  opts?.onLineProgress?.(1)

  if (!periodoAtual) warnings.push(`Arquivo ${arquivoNome}: período 0000 não identificado com segurança.`)
  if (itens.length === 0) {
    inconsistencias.push({
      codigo: 'SEM_CONSOLIDADO',
      mensagem: 'Nenhum registro M200/M600 encontrado para auditoria.',
      detalhe: arquivoNome,
    })
  }
  for (const item of itens) {
    if (item.detalhes.length > 0) continue
    inconsistencias.push({
      codigo: 'SEM_DETALHE',
      mensagem: `Registro ${item.registro} sem ${item.registro === 'M200' ? 'M210' : 'M610'}: não há receita nem base para auditar.`,
      detalhe: `${arquivoNome} · ${item.periodo || 'período não identificado'}`,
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

