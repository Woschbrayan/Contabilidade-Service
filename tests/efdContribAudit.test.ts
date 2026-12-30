import { expect, it } from 'vitest'

import type { Client } from '@/types/client'
import { parseEfdContribAuditFromSpedAsync } from '@/utils/efdContribAuditParser'
import { buildEfdContribAuditReport } from '@/utils/efdContribAuditReportBuilder'

import example from '../efd_contrib_audit/examples/efd_exemplo.txt?raw'

const client = { nome: 'Demo', cnpj: '11222333000181', inicioLevantamento: '2026-01-01', finalLevantamento: '2026-01-31' } as Client
const HEADER = '|0000|006|0|||01122018|31122018|EMPRESA|11222333000181|SP|'

async function audit(text: string, icms: Record<string, number> = {}) {
  return buildEfdContribAuditReport(client, await parseEfdContribAuditFromSpedAsync(text, 'efd.txt'), ['efd.txt'], icms)
}

it('reads revenue and base from M210/M610 in the layout used since 2019', async () => {
  const { linhas, detalhes } = await audit(example, { '2026-01': 7000 })

  expect(linhas[0]).toMatchObject({
    periodo: '2026-01',
    registro: 'M200',
    receitaBruta: 100000,
    baseCalculo: 90000,
    diferencaBase: 10000,
    baseRemanescente: 3000,
    totalAjustesReducao: 5000,
    status: 'DIFERENCA_NAO_JUSTIFICADA',
  })
  expect(detalhes[0].detalhes[0]).toMatchObject({ codCont: '51', aliquota: 0.65, vlContApur: 585 })
})

it('finds the ICMS exclusion declared as a base adjustment', async () => {
  const { linhas, alertas } = await audit(example)

  expect(linhas[1]).toMatchObject({ registro: 'M600', status: 'ICMS_JA_TRATADO', totalAjustesReducao: 0 })
  expect(alertas).toHaveLength(1)
})

it('sums several details of the layout used until 2018', async () => {
  const { linhas } = await audit(
    [
      HEADER,
      '|M200|0|0|0|0|0|0|0|0|0|0|0|0|',
      '|M210|51|1000,00|900,00|0,65|0|0|5,85|0|0|0|0|5,85|',
      '|M210|52|500,00|400,00|0,65|0|0|2,60|0|0|0|0|2,60|',
    ].join('\r\n'),
    { '2018-12': 200 },
  )

  expect(linhas).toHaveLength(1)
  expect(linhas[0]).toMatchObject({ receitaBruta: 1500, baseCalculo: 1300, status: 'DIFERENCA_COBERTA_PELO_ICMS' })
})

it('warns when there is nothing to audit', async () => {
  const codes = async (text: string) => (await audit(text)).inconsistencias.map(({ codigo }) => codigo)

  expect(await codes(HEADER)).toEqual(['SEM_CONSOLIDADO'])
  expect(await codes(`${HEADER}\n|M200|0|0|0|0|0|0|0|0|0|0|0|0|`)).toEqual(['SEM_DETALHE'])
})
