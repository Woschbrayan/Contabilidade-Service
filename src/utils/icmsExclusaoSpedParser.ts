import type {
  IcmsExclusaoInconsistencia,
  IcmsExclusaoLinhaDetalhe,
  IcmsExclusaoParseResult,
  IcmsExclusaoParseStats,
} from '@/types/icmsExclusaoPisSped'
import { formatSpedDate8, parseSpedDecimal, spedDateToMonthKey } from '@/utils/spedFiscalParser'

/** CFOPs excluídos da regra (não entram no cálculo). */
const CFOP_BLOQUEADOS = new Set(['5151', '5152', '6151', '6152'])

function emptyStats(): IcmsExclusaoParseStats {
  return {
    c190Analisados: 0,
    c190SemC100: 0,
    c190CamposInsuficientes: 0,
    c190CfopInvalido: 0,
    c190IgnoradosBloqueados: 0,
    c190IgnoradosFora51_61: 0,
  }
}

function normalizaCfop(raw: string): string {
  const d = raw.replace(/\D/g, '')
  return d.slice(-4).padStart(4, '0').slice(0, 4)
}

export function cfopQualificaExclusaoIcmsBasePis(cfop: string): boolean {
  const c = normalizaCfop(cfop)
  if (c.length !== 4) return false
  if (CFOP_BLOQUEADOS.has(c)) return false
  const p = c.slice(0, 2)
  return p === '51' || p === '61'
}

/** Divide a linha SPED e remove espaços nas células (evita | C190 | não ser reconhecido). */
function splitSpedPipeLine(line: string): string[] {
  return line.split('|').map((p) => p.trim())
}

function regFromParts(parts: string[]): string {
  if (parts.length >= 2 && parts[0] === '') return (parts[1] ?? '').toUpperCase()
  return (parts[0] ?? '').toUpperCase()
}

function onlyDigits(s: string): string {
  return s.replace(/\D/g, '')
}

/** Heurística: matriz quando ordem do CNPJ é 0001 (pos. 9–12). */
export function classificarEstabelecimentoPeloCnpj(cnpj: string): 'matriz' | 'filial' {
  const d = onlyDigits(cnpj)
  if (d.length !== 14) return 'filial'
  const ordem = d.slice(8, 12)
  return ordem === '0001' ? 'matriz' : 'filial'
}

function parse0000Cnpj(parts: string[], base: number): string {
  return onlyDigits(parts[base + 6] ?? '')
}

function c100Base(parts: string[]): number | null {
  if (parts.length >= 2 && parts[1] === 'C100') return 1
  if (parts.length >= 1 && parts[0] === 'C100') return 0
  return null
}

function c190Base(parts: string[]): number | null {
  if (parts.length >= 2 && parts[1] === 'C190') return 1
  if (parts.length >= 1 && parts[0] === 'C190') return 0
  return null
}

/** CFOP = campo 3; VL_ICMS = campo 7 (registro C190, EFD ICMS/IPI). */
function parseC190CfopVlIcms(parts: string[], base: number): { cfop: string; vlIcms: number } {
  const cfop = parts[base + 2] ?? ''
  const vlIcms = parseSpedDecimal(parts[base + 6] ?? '0')
  return { cfop, vlIcms }
}

/**
 * A lista "inconsistências" é só para leitura humana. Não armazenar dezenas de milhares
 * de linhas repetidas — totais vêm de `stats` e de `linhas` (100% processado).
 */
const MAX_AMOSTRA_SEM_C100 = 80
const MAX_AMOSTRA_LAYOUT = 80
const MAX_AMOSTRA_ICMS_ZERO = 200

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0)
  })
}

export type IcmsExclusaoParseAsyncOpts = {
  /**
   * A cada N linhas, devolve a thread ao navegador.
   * Evita “carregar infinito” e fechamento da aba em SPEDs muito grandes.
   */
  yieldEvery?: number
  /** 0–1, após leitura do texto; durante o loop por arquivo. */
  onLineProgress?: (fraction: number) => void
}

/** Versão assíncrona: use em arquivos grandes para não travar a interface. */
export async function parseIcmsExclusaoBasePisCofinsFromSpedAsync(
  text: string,
  arquivoNome: string,
  opts?: IcmsExclusaoParseAsyncOpts,
): Promise<IcmsExclusaoParseResult> {
  const yieldEvery = Math.max(2_000, opts?.yieldEvery ?? 8_000)
  const onLineProgress = opts?.onLineProgress

  const body = text.replace(/^\uFEFF/, '')
  onLineProgress?.(0.03)
  await yieldToMain()

  const lines = body.split(/\r?\n/)
  const lineCount = lines.length
  const linhas: IcmsExclusaoLinhaDetalhe[] = []
  const contagemPorCfop: Record<string, number> = {}
  const warnings: string[] = []
  const inconsistencias: IcmsExclusaoInconsistencia[] = []
  const stats = emptyStats()
  let amostraSemC100 = 0
  let amostraLayout = 0
  let amostraIcmsZero = 0

  let cnpjDeclarante = ''
  let c100Ctx: {
    indOper: '0' | '1'
    numDoc: string
    chvNfe: string
    dtRaw: string
  } | null = null
  const cfopC190ForaDaRegra: Record<string, number> = {}

  for (let li = 0; li < lineCount; li++) {
    if (li > 0 && li % yieldEvery === 0) {
      onLineProgress?.(0.06 + (li / lineCount) * 0.93)
      await yieldToMain()
    }

    const trimmed = lines[li].trim()
    if (!trimmed) continue
    const parts = splitSpedPipeLine(trimmed)
    const reg = regFromParts(parts)

    if (reg === '0000') {
      const base = parts[1] === '0000' ? 1 : 0
      const cnpj = parse0000Cnpj(parts, base)
      if (cnpj.length === 14) cnpjDeclarante = cnpj
      continue
    }

    if (reg === 'C100') {
      const b = c100Base(parts)
      if (b == null) continue
      const ind = (parts[b + 1] ?? '').trim() as '0' | '1'
      if (ind !== '0' && ind !== '1') {
        c100Ctx = null
        continue
      }
      c100Ctx = {
        indOper: ind,
        numDoc: parts[b + 7] ?? '',
        chvNfe: parts[b + 8] ?? '',
        dtRaw: parts[b + 9] ?? '',
      }
      continue
    }

    if (reg === 'C190') {
      const b = c190Base(parts)
      if (b == null) continue

      if (!c100Ctx) {
        stats.c190SemC100 += 1
        if (amostraSemC100 < MAX_AMOSTRA_SEM_C100) {
          inconsistencias.push({
            codigo: 'C190_SEM_C100',
            mensagem: 'Registro C190 sem documento C100 anterior no fluxo.',
            detalhe: arquivoNome,
          })
          amostraSemC100 += 1
        }
        continue
      }

      if (parts.length < b + 7) {
        stats.c190CamposInsuficientes += 1
        if (amostraLayout < MAX_AMOSTRA_LAYOUT) {
          inconsistencias.push({
            codigo: 'C190_LAYOUT',
            mensagem: 'Linha C190 com campos insuficientes para CFOP (3) e VL_ICMS (7).',
            detalhe: `${arquivoNome} · linha ~${li + 1}`,
          })
          amostraLayout += 1
        }
        continue
      }

      stats.c190Analisados += 1
      const { cfop, vlIcms } = parseC190CfopVlIcms(parts, b)
      const cNorm = normalizaCfop(cfop)

      if (cNorm.length !== 4) {
        stats.c190CfopInvalido += 1
        continue
      }

      if (CFOP_BLOQUEADOS.has(cNorm)) {
        stats.c190IgnoradosBloqueados += 1
        continue
      }

      const p2 = cNorm.slice(0, 2)
      if (p2 !== '51' && p2 !== '61') {
        stats.c190IgnoradosFora51_61 += 1
        cfopC190ForaDaRegra[cNorm] = (cfopC190ForaDaRegra[cNorm] ?? 0) + 1
        continue
      }

      const cfopN = cNorm
      contagemPorCfop[cfopN] = (contagemPorCfop[cfopN] ?? 0) + 1

      if (vlIcms <= 0) {
        if (amostraIcmsZero < MAX_AMOSTRA_ICMS_ZERO) {
          inconsistencias.push({
            codigo: 'ICMS_ZERO',
            mensagem: 'Linha C190 qualificada com VL_ICMS zerado no arquivo.',
            detalhe: `NF ${c100Ctx.numDoc} · CFOP ${cfopN} · ${arquivoNome}`,
          })
          amostraIcmsZero += 1
        }
      }

      const cnpj = cnpjDeclarante
      const cnpjRaiz = cnpj.length >= 8 ? cnpj.slice(0, 8) : cnpj
      const tipo = cnpj ? classificarEstabelecimentoPeloCnpj(cnpj) : 'matriz'
      const mk = spedDateToMonthKey(c100Ctx.dtRaw) ?? ''

      linhas.push({
        arquivo: arquivoNome,
        cnpjCompleto: cnpj,
        cnpjRaiz,
        tipoEstabelecimento: tipo,
        cfop: cfopN,
        vlIcms,
        numDoc: c100Ctx.numDoc,
        chaveNfe: c100Ctx.chvNfe,
        dataDocLabel: formatSpedDate8(c100Ctx.dtRaw),
        mesKey: mk,
        indOper: c100Ctx.indOper,
      })
    }
  }

  onLineProgress?.(1)

  if (!cnpjDeclarante) {
    warnings.push(
      `Arquivo ${arquivoNome}: CNPJ do declarante (0000) não localizado — consolidado por empresa pode ficar incompleto.`,
    )
  }
  if (linhas.length === 0) {
    if (stats.c190Analisados === 0 && stats.c190SemC100 === 0 && stats.c190CamposInsuficientes === 0) {
      warnings.push(
        `Arquivo ${arquivoNome}: não há registros C190 após C100 no fluxo do arquivo — confira se o SPED está completo (bloco C).`,
      )
    } else if (stats.c190Analisados === 0) {
      warnings.push(
        `Arquivo ${arquivoNome}: nenhum C190 com estrutura válida para leitura de CFOP/ICMS.`,
      )
    } else {
      const topFora = Object.entries(cfopC190ForaDaRegra)
        .sort((x, y) => y[1] - x[1])
        .slice(0, 8)
        .map(([c, n]) => `${c} (${n}×)`)
        .join(', ')
      warnings.push(
        `Arquivo ${arquivoNome}: ${stats.c190Analisados} registro(s) C190 analisado(s), mas nenhum com CFOP 51xx ou 61xx (exceto 5151, 5152, 6151, 6152). ` +
          `CFOPs 11xx/21xx (compras) não entram nesta regra. ` +
          (topFora ? `CFOPs mais frequentes fora da regra: ${topFora}.` : ''),
      )
    }
  }

  return {
    cnpjDeclarante,
    stats,
    linhas,
    contagemPorCfop,
    warnings,
    inconsistencias,
  }
}

export function parseIcmsExclusaoBasePisCofinsFromSped(
  text: string,
  arquivoNome: string,
): IcmsExclusaoParseResult {
  // Implementação síncrona para testes / pequenos trechos (evita overhead de async).
  const body = text.replace(/^\uFEFF/, '')
  const lines = body.split(/\r?\n/)
  const linhas: IcmsExclusaoLinhaDetalhe[] = []
  const contagemPorCfop: Record<string, number> = {}
  const warnings: string[] = []
  const inconsistencias: IcmsExclusaoInconsistencia[] = []
  const stats = emptyStats()
  let amostraSemC100 = 0
  let amostraLayout = 0
  let amostraIcmsZero = 0

  let cnpjDeclarante = ''
  let c100Ctx: {
    indOper: '0' | '1'
    numDoc: string
    chvNfe: string
    dtRaw: string
  } | null = null
  const cfopC190ForaDaRegra: Record<string, number> = {}

  for (let li = 0; li < lines.length; li++) {
    const trimmed = lines[li].trim()
    if (!trimmed) continue
    const parts = splitSpedPipeLine(trimmed)
    const reg = regFromParts(parts)

    if (reg === '0000') {
      const base = parts[1] === '0000' ? 1 : 0
      const cnpj = parse0000Cnpj(parts, base)
      if (cnpj.length === 14) cnpjDeclarante = cnpj
      continue
    }

    if (reg === 'C100') {
      const b = c100Base(parts)
      if (b == null) continue
      const ind = (parts[b + 1] ?? '').trim() as '0' | '1'
      if (ind !== '0' && ind !== '1') {
        c100Ctx = null
        continue
      }
      c100Ctx = {
        indOper: ind,
        numDoc: parts[b + 7] ?? '',
        chvNfe: parts[b + 8] ?? '',
        dtRaw: parts[b + 9] ?? '',
      }
      continue
    }

    if (reg === 'C190') {
      const b = c190Base(parts)
      if (b == null) continue

      if (!c100Ctx) {
        stats.c190SemC100 += 1
        if (amostraSemC100 < MAX_AMOSTRA_SEM_C100) {
          inconsistencias.push({
            codigo: 'C190_SEM_C100',
            mensagem: 'Registro C190 sem documento C100 anterior no fluxo.',
            detalhe: arquivoNome,
          })
          amostraSemC100 += 1
        }
        continue
      }

      if (parts.length < b + 7) {
        stats.c190CamposInsuficientes += 1
        if (amostraLayout < MAX_AMOSTRA_LAYOUT) {
          inconsistencias.push({
            codigo: 'C190_LAYOUT',
            mensagem: 'Linha C190 com campos insuficientes para CFOP (3) e VL_ICMS (7).',
            detalhe: `${arquivoNome} · linha ~${li + 1}`,
          })
          amostraLayout += 1
        }
        continue
      }

      stats.c190Analisados += 1
      const { cfop, vlIcms } = parseC190CfopVlIcms(parts, b)
      const cNorm = normalizaCfop(cfop)

      if (cNorm.length !== 4) {
        stats.c190CfopInvalido += 1
        continue
      }

      if (CFOP_BLOQUEADOS.has(cNorm)) {
        stats.c190IgnoradosBloqueados += 1
        continue
      }

      const p2 = cNorm.slice(0, 2)
      if (p2 !== '51' && p2 !== '61') {
        stats.c190IgnoradosFora51_61 += 1
        cfopC190ForaDaRegra[cNorm] = (cfopC190ForaDaRegra[cNorm] ?? 0) + 1
        continue
      }

      const cfopN = cNorm
      contagemPorCfop[cfopN] = (contagemPorCfop[cfopN] ?? 0) + 1

      if (vlIcms <= 0) {
        if (amostraIcmsZero < MAX_AMOSTRA_ICMS_ZERO) {
          inconsistencias.push({
            codigo: 'ICMS_ZERO',
            mensagem: 'Linha C190 qualificada com VL_ICMS zerado no arquivo.',
            detalhe: `NF ${c100Ctx.numDoc} · CFOP ${cfopN} · ${arquivoNome}`,
          })
          amostraIcmsZero += 1
        }
      }

      const cnpj = cnpjDeclarante
      const cnpjRaiz = cnpj.length >= 8 ? cnpj.slice(0, 8) : cnpj
      const tipo = cnpj ? classificarEstabelecimentoPeloCnpj(cnpj) : 'matriz'
      const mk = spedDateToMonthKey(c100Ctx.dtRaw) ?? ''

      linhas.push({
        arquivo: arquivoNome,
        cnpjCompleto: cnpj,
        cnpjRaiz,
        tipoEstabelecimento: tipo,
        cfop: cfopN,
        vlIcms,
        numDoc: c100Ctx.numDoc,
        chaveNfe: c100Ctx.chvNfe,
        dataDocLabel: formatSpedDate8(c100Ctx.dtRaw),
        mesKey: mk,
        indOper: c100Ctx.indOper,
      })
    }
  }

  if (!cnpjDeclarante) {
    warnings.push(
      `Arquivo ${arquivoNome}: CNPJ do declarante (0000) não localizado — consolidado por empresa pode ficar incompleto.`,
    )
  }
  if (linhas.length === 0) {
    if (stats.c190Analisados === 0 && stats.c190SemC100 === 0 && stats.c190CamposInsuficientes === 0) {
      warnings.push(
        `Arquivo ${arquivoNome}: não há registros C190 após C100 no fluxo do arquivo — confira se o SPED está completo (bloco C).`,
      )
    } else if (stats.c190Analisados === 0) {
      warnings.push(
        `Arquivo ${arquivoNome}: nenhum C190 com estrutura válida para leitura de CFOP/ICMS.`,
      )
    } else {
      const topFora = Object.entries(cfopC190ForaDaRegra)
        .sort((x, y) => y[1] - x[1])
        .slice(0, 8)
        .map(([c, n]) => `${c} (${n}×)`)
        .join(', ')
      warnings.push(
        `Arquivo ${arquivoNome}: ${stats.c190Analisados} registro(s) C190 analisado(s), mas nenhum com CFOP 51xx ou 61xx (exceto 5151, 5152, 6151, 6152). ` +
          `CFOPs 11xx/21xx (compras) não entram nesta regra. ` +
          (topFora ? `CFOPs mais frequentes fora da regra: ${topFora}.` : ''),
      )
    }
  }

  return {
    cnpjDeclarante,
    stats,
    linhas,
    contagemPorCfop,
    warnings,
    inconsistencias,
  }
}

export function mergeIcmsExclusaoParseResults(
  a: IcmsExclusaoParseResult,
  b: IcmsExclusaoParseResult,
): IcmsExclusaoParseResult {
  const contagemPorCfop = { ...a.contagemPorCfop }
  for (const [k, v] of Object.entries(b.contagemPorCfop)) {
    contagemPorCfop[k] = (contagemPorCfop[k] ?? 0) + v
  }
  const stats: IcmsExclusaoParseStats = {
    c190Analisados: a.stats.c190Analisados + b.stats.c190Analisados,
    c190SemC100: a.stats.c190SemC100 + b.stats.c190SemC100,
    c190CamposInsuficientes: a.stats.c190CamposInsuficientes + b.stats.c190CamposInsuficientes,
    c190CfopInvalido: a.stats.c190CfopInvalido + b.stats.c190CfopInvalido,
    c190IgnoradosBloqueados: a.stats.c190IgnoradosBloqueados + b.stats.c190IgnoradosBloqueados,
    c190IgnoradosFora51_61: a.stats.c190IgnoradosFora51_61 + b.stats.c190IgnoradosFora51_61,
  }
  return {
    cnpjDeclarante: a.cnpjDeclarante || b.cnpjDeclarante,
    stats,
    linhas: [...a.linhas, ...b.linhas],
    contagemPorCfop,
    warnings: [...a.warnings, ...b.warnings],
    inconsistencias: [...a.inconsistencias, ...b.inconsistencias],
  }
}
