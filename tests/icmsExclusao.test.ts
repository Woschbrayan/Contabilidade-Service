import { expect, it } from 'vitest'

import type { Client, TributacaoTipo } from '@/types/client'
import { buildIcmsExclusaoReport } from '@/utils/icmsExclusaoReportBuilder'
import {
  mergeIcmsExclusaoParseResults,
  parseIcmsExclusaoBasePisCofinsFromSped as parse,
  parseIcmsExclusaoBasePisCofinsFromSpedAsync as parseAsync,
} from '@/utils/icmsExclusaoSpedParser'

const header = (cnpj: string) => `|0000|019|0|01012025|31012025|EMPRESA|${cnpj}||SP|`
const invoice = (number: string, date = '15012025') => `|C100|1|0|C1|55|00|1|${number}|KEY${number}|${date}|${date}|1000,00|`
const summary = (cfop: string, icms: string) => `|C190|000|${cfop}|18,00|1000,00|1000,00|${icms}|0|0|0|0||`

const HEAD_OFFICE = [
  header('11222333000181'),
  invoice('1'),
  summary('5102', '1.180,50'),
  summary('6101', '100,00'),
  summary('5152', '999,00'),
  summary('1102', '999,00'),
  invoice('2', '10022025'),
  summary('5102', '0'),
].join('\n')
const BRANCH = [header('11222333000262'), invoice('3'), summary('5102', '50,00')].join('\n')

const client = (tributacao: TributacaoTipo) =>
  ({ nome: 'Demo', cnpj: '11222333000181', tributacao, inicioLevantamento: '2025-01-01', finalLevantamento: '2025-02-28' }) as Client

it('keeps only sales CFOPs and their ICMS', () => {
  const { linhas, stats } = parse(HEAD_OFFICE, 'a.txt')

  expect(linhas.map(({ cfop, vlIcms, mesKey }) => [cfop, vlIcms, mesKey])).toEqual([
    ['5102', 1180.5, '2025-01'],
    ['6101', 100, '2025-01'],
    ['5102', 0, '2025-02'],
  ])
  expect(stats).toMatchObject({ c190Analisados: 5, c190IgnoradosBloqueados: 1, c190IgnoradosFora51_61: 1 })
})

it('counts invalid CFOPs and orphan records', () => {
  const { stats, linhas } = parse([header('11222333000181'), summary('5102', '1'), invoice('1'), summary('', '1')].join('\n'), 'a.txt')

  expect(linhas).toEqual([])
  expect(stats).toMatchObject({ c190SemC100: 1, c190CfopInvalido: 1 })
})

it('gives the same result when it pauses for the browser', async () => {
  const long = [HEAD_OFFICE, ...Array.from({ length: 5000 }, (_, i) => `${invoice(String(i))}\n${summary('5102', '1,00')}`)].join('\n')
  const progress: number[] = []

  expect(await parseAsync(long, 'a.txt', { yieldEvery: 2000, onLineProgress: (value) => progress.push(value) })).toEqual(parse(long, 'a.txt'))
  expect(progress.length).toBeGreaterThan(3)
  expect(progress.at(-1)).toBe(1)
})

it('estimates PIS and COFINS by tax regime and splits branches', () => {
  const merged = mergeIcmsExclusaoParseResults(parse(HEAD_OFFICE, 'a.txt'), parse(BRANCH, 'b.txt'))
  const actual = buildIcmsExclusaoReport(client('real_anual'), merged, ['a.txt', 'b.txt'])
  const presumed = buildIcmsExclusaoReport(client('presumido'), merged, ['a.txt', 'b.txt'])

  expect(actual.totalIcmsIdentificado).toBeCloseTo(1330.5)
  expect(actual.totalPisEstimado).toBeCloseTo(1330.5 * 0.0165)
  expect(actual.totalCofinsEstimado).toBeCloseTo(1330.5 * 0.076)
  expect(presumed.totalPisEstimado).toBeCloseTo(1330.5 * 0.0065)
  expect(actual.porEmpresa.map(({ rotulo, totalIcms }) => [rotulo, totalIcms])).toEqual([
    ['Matriz', 1280.5],
    ['Filial 01', 50],
  ])
  expect(actual.consolidadoPorMes.map(({ mesKey, notasDistintas }) => [mesKey, notasDistintas])).toEqual([
    ['2025-01', 2],
    ['2025-02', 1],
  ])
})
