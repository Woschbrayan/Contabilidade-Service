import type {
  SpedInconsistencia,
  SpedNotaInterna,
  SpedParseResult,
} from '@/types/spedImport'

/** Converte valor numérico no padrão SPED (vírgula decimal, ponto milhar opcional). */
export function parseSpedDecimal(raw: string): number {
  const s = raw?.trim() ?? ''
  if (!s) return 0
  if (s.includes(',')) {
    const n = s.replace(/\./g, '').replace(',', '.')
    const x = Number(n)
    return Number.isFinite(x) ? x : 0
  }
  const x = Number(s.replace(',', '.'))
  return Number.isFinite(x) ? x : 0
}

/** DDMMAAAA → rótulo dd/mm/aaaa */
export function formatSpedDate8(raw: string): string {
  const t = raw?.trim() ?? ''
  if (t.length === 8 && /^\d{8}$/.test(t)) {
    return `${t.slice(0, 2)}/${t.slice(2, 4)}/${t.slice(4)}`
  }
  return t || '—'
}

/** DDMMAAAA → chave yyyy-mm para agrupamento */
export function spedDateToMonthKey(raw: string): string | null {
  const t = raw?.trim() ?? ''
  if (t.length !== 8 || !/^\d{8}$/.test(t)) return null
  const mm = t.slice(2, 4)
  const yyyy = t.slice(4)
  return `${yyyy}-${mm}`
}

function monthKeyToLabel(key: string): string {
  const [y, m] = key.split('-')
  if (!y || !m) return key
  const d = new Date(Number(y), Number(m) - 1, 1)
  return d.toLocaleString('pt-BR', { month: 'short', year: 'numeric' })
}

function regFromParts(parts: string[]): string {
  if (parts.length >= 2 && parts[0] === '') return (parts[1] ?? '').toUpperCase()
  return (parts[0] ?? '').toUpperCase()
}

function c100Indices(parts: string[]): { base: number } | null {
  if (parts.length >= 2 && parts[1] === 'C100') return { base: 1 }
  if (parts.length >= 1 && parts[0] === 'C100') return { base: 0 }
  return null
}

function parseC100(parts: string[], base: number): SpedNotaInterna | null {
  const ind = parts[base + 1] as '0' | '1'
  if (ind !== '0' && ind !== '1') return null
  const numDoc = parts[base + 7] ?? ''
  const chvNfe = parts[base + 8] ?? ''
  const dtRaw = parts[base + 9] ?? ''
  const vlDoc = parseSpedDecimal(parts[base + 11] ?? '0')
  const vlBcIcms = parseSpedDecimal(parts[base + 20] ?? '0')
  const vlIcms = parseSpedDecimal(parts[base + 21] ?? '0')
  let vlPis = 0
  let vlCofins = 0
  if (parts.length > base + 27) {
    vlPis = parseSpedDecimal(parts[base + 26] ?? '0')
    vlCofins = parseSpedDecimal(parts[base + 27] ?? '0')
  }
  return {
    indOper: ind,
    numDoc,
    chvNfe,
    dtDocRaw: dtRaw,
    dtDocLabel: formatSpedDate8(dtRaw),
    vlDoc,
    vlBcIcms,
    vlIcms,
    vlPis,
    vlCofins,
    cfop: '',
    cstIcms: '',
  }
}

function parseC170CfopCst(parts: string[], base: number): { cfop: string; cst: string } | null {
  const reg = parts[base]
  if (reg !== 'C170') return null
  return {
    cst: parts[base + 10] ?? '',
    cfop: parts[base + 11] ?? '',
  }
}

/**
 * Interpreta texto de arquivo SPED (bloco C e cadastro 0150).
 * Layout referência: registro C100 — campos relativos ao registro no padrão EFD ICMS/IPI.
 */
export function parseSpedFiscalText(text: string): SpedParseResult {
  const lines = text.split(/\r?\n/)
  const registrosPorTipo: Record<string, number> = {}
  const notas: SpedNotaInterna[] = []
  const warnings: string[] = []
  const inconsistencias: SpedInconsistencia[] = []
  const participantes = new Set<string>()
  let linhasC170 = 0

  let current: SpedNotaInterna | null = null
  const chaves = new Set<string>()

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li]
    const trimmed = line.trim()
    if (!trimmed) continue

    const parts = trimmed.split('|')
    const reg = regFromParts(parts)

    registrosPorTipo[reg] = (registrosPorTipo[reg] ?? 0) + 1

    if (reg === 'C100') {
      if (current) notas.push(current)
      const idx = c100Indices(parts)
      if (!idx) {
        warnings.push(`Linha ${li + 1}: C100 com formato inesperado.`)
        current = null
        continue
      }
      const n = parseC100(parts, idx.base)
      if (!n) {
        warnings.push(`Linha ${li + 1}: C100 não pôde ser interpretado.`)
        current = null
        continue
      }
      current = n
      if (n.chvNfe && n.chvNfe.length === 44) {
        if (chaves.has(n.chvNfe)) {
          inconsistencias.push({
            codigo: 'DUP_CHV',
            mensagem: 'Chave de NF-e repetida no arquivo.',
            detalhe: n.chvNfe,
          })
        }
        chaves.add(n.chvNfe)
      }
      if (n.vlDoc <= 0 && n.indOper === '0') {
        inconsistencias.push({
          codigo: 'VL_DOC',
          mensagem: 'Documento de entrada com valor zerado ou inválido.',
          detalhe: n.numDoc,
        })
      }
      continue
    }

    if (reg === 'C170') {
      linhasC170 += 1
      let base = 1
      if (parts[0] === 'C170') base = 0
      const ext = parseC170CfopCst(parts, base)
      if (current && ext) {
        if (!current.cfop && ext.cfop) current.cfop = ext.cfop
        if (!current.cstIcms && ext.cst) current.cstIcms = ext.cst
      }
      continue
    }

    if (reg === '0150') {
      let cod = ''
      if (parts[0] === '' && parts[1] === '0150') cod = parts[2] ?? ''
      else if (parts[0] === '0150') cod = parts[1] ?? ''
      if (cod) participantes.add(cod)
    }
  }

  if (current) notas.push(current)

  const c100count = registrosPorTipo['C100'] ?? 0
  if (c100count === 0 && lines.filter((l) => l.trim()).length > 0) {
    warnings.push(
      'Nenhum registro C100 encontrado. Confirme se o arquivo é um SPED EFD ICMS/IPI (bloco C).',
    )
  }

  return {
    ok: c100count > 0,
    linhasTotal: lines.length,
    registrosPorTipo,
    notas,
    participantes0150: participantes.size,
    linhasC170,
    warnings,
    inconsistencias,
  }
}

export function monthLabelsFromNotas(notas: SpedNotaInterna[]): Map<string, string> {
  const keys = new Set<string>()
  for (const n of notas) {
    const k = spedDateToMonthKey(n.dtDocRaw)
    if (k) keys.add(k)
  }
  const sorted = [...keys].sort()
  const map = new Map<string, string>()
  for (const k of sorted) map.set(k, monthKeyToLabel(k))
  return map
}

export function mergeSpedParseResults(a: SpedParseResult, b: SpedParseResult): SpedParseResult {
  const registrosPorTipo = { ...a.registrosPorTipo }
  for (const [k, v] of Object.entries(b.registrosPorTipo)) {
    registrosPorTipo[k] = (registrosPorTipo[k] ?? 0) + v
  }
  return {
    ok: a.ok || b.ok,
    linhasTotal: a.linhasTotal + b.linhasTotal,
    registrosPorTipo,
    notas: [...a.notas, ...b.notas],
    participantes0150: a.participantes0150 + b.participantes0150,
    linhasC170: a.linhasC170 + b.linhasC170,
    warnings: [...a.warnings, ...b.warnings],
    inconsistencias: [...a.inconsistencias, ...b.inconsistencias],
  }
}
