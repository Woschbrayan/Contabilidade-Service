import ExcelJS from 'exceljs'

import type { IcmsExclusaoReport } from '@/types/icmsExclusaoPisSped'
import {
  mesCompetenciaLabel,
  resolveEmpresasForSaidas,
  sumsPorMesPorCnpj,
} from '@/utils/icmsExclusaoSaidasMatrix'
import { maskCpfCnpj } from '@/utils/masks'

const BLACK = { argb: 'FF000000' } as const
const BORDER_THICK: ExcelJS.Border = { style: 'thick', color: BLACK }
const BORDER_THIN: ExcelJS.Border = { style: 'thin', color: BLACK }

/** Formato numérico pt-BR no arquivo (milhar `.` e decimal `,`), ex.: 1.468.957,67 */
const NUM_FMT_PT_BR = '#.##0,00'

const ROW_TITLE = 42
const ROW_SUBTITLE = 34
const ROW_HEADER_MAIN = 30
const ROW_HEADER_CNPJ = 28
const ROW_DATA = 28

const ALIGN_CELL: Partial<ExcelJS.Alignment> = {
  horizontal: 'center',
  vertical: 'middle',
  wrapText: false,
}

/** Borda fina em todos os lados (tabela “fechada”, estilo planilha). */
function setCellBorderAllThin(cell: ExcelJS.Cell) {
  cell.border = {
    top: BORDER_THIN,
    bottom: BORDER_THIN,
    left: BORDER_THIN,
    right: BORDER_THIN,
  }
}

/** Reforça o contorno externo da área (mais espesso). */
function thickenOuterBorder(sheet: ExcelJS.Worksheet, r1: number, c1: number, r2: number, c2: number) {
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      const cell = sheet.getCell(r, c)
      const b = { ...(cell.border ?? {}) }
      if (r === r1) b.top = BORDER_THICK
      if (r === r2) b.bottom = BORDER_THICK
      if (c === c1) b.left = BORDER_THICK
      if (c === c2) b.right = BORDER_THICK
      cell.border = b
    }
  }
}

/** Aplica borda fina em todo o retângulo e depois contorno grosso. */
function frameDataGrid(sheet: ExcelJS.Worksheet, r1: number, c1: number, r2: number, c2: number) {
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      setCellBorderAllThin(sheet.getCell(r, c))
    }
  }
  thickenOuterBorder(sheet, r1, c1, r2, c2)
}

/**
 * Planilha no modelo “ICMS SOBRE SAÍDAS”: título empresa, subtítulo,
 * cabeçalho duplo (estabelecimentos × CNPJ), linhas por competência e coluna Total.
 */
export async function buildIcmsSaidasWorkbook(
  report: IcmsExclusaoReport,
  clientLabel: string,
): Promise<ArrayBuffer> {
  const nomeEmpresa = clientLabel || report.clienteNome || 'Cliente'
  const sums = sumsPorMesPorCnpj(report.detalhamento)
  const empresas = resolveEmpresasForSaidas(report)
  const aliquotas = report.aliquotasRecuperacao ?? { pis: 0, cofins: 0 }

  const nEmp = empresas.length
  const colTotal = 1 + nEmp + 1
  const colPis = colTotal + 1
  const colCofins = colTotal + 2
  const lastCol = colCofins

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('ICMS SOBRE SAÍDAS', {
    views: [{ showGridLines: false }],
  })

  sheet.getColumn(1).width = 18
  for (let c = 2; c < colTotal; c++) {
    sheet.getColumn(c).width = 24
  }
  sheet.getColumn(colTotal).width = 20
  sheet.getColumn(colPis).width = 20
  sheet.getColumn(colCofins).width = 20

  sheet.mergeCells(1, 1, 1, lastCol)
  const titulo = sheet.getCell(1, 1)
  titulo.value = nomeEmpresa
  titulo.font = { name: 'Arial', size: 18, bold: true }
  titulo.alignment = { ...ALIGN_CELL, wrapText: true }
  sheet.getRow(1).height = ROW_TITLE

  sheet.mergeCells(2, 1, 2, lastCol)
  const subtitulo = sheet.getCell(2, 1)
  subtitulo.value = 'ICMS SOBRE SAÍDAS'
  subtitulo.font = { name: 'Arial', size: 13, bold: true }
  subtitulo.alignment = { ...ALIGN_CELL }
  sheet.getRow(2).height = ROW_SUBTITLE

  sheet.mergeCells(3, 1, 4, 1)
  const cabComp = sheet.getCell(3, 1)
  cabComp.value = 'Competencia'
  cabComp.font = { name: 'Arial', size: 11, bold: true }
  cabComp.alignment = { ...ALIGN_CELL, wrapText: true }
  sheet.getRow(3).height = ROW_HEADER_MAIN
  sheet.getRow(4).height = ROW_HEADER_CNPJ

  for (let i = 0; i < nEmp; i++) {
    const c = i + 2
    const e = empresas[i]!
    const rotulo = e.rotulo ?? 'Matriz'
    const cNome = sheet.getCell(3, c)
    cNome.value = rotulo
    cNome.font = { name: 'Arial', size: 11, bold: true }
    cNome.alignment = { ...ALIGN_CELL }

    const cnpjMasked = e.cnpj && e.cnpj !== '—' ? maskCpfCnpj(e.cnpj) : ''
    const cCnpj = sheet.getCell(4, c)
    cCnpj.value = cnpjMasked
    cCnpj.font = { name: 'Arial', size: 10, bold: false }
    cCnpj.alignment = { ...ALIGN_CELL, wrapText: true }
  }

  sheet.mergeCells(3, colTotal, 4, colTotal)
  const cabTotal = sheet.getCell(3, colTotal)
  cabTotal.value = 'Total'
  cabTotal.font = { name: 'Arial', size: 11, bold: true }
  cabTotal.alignment = { ...ALIGN_CELL }

  sheet.mergeCells(3, colPis, 4, colPis)
  const cabPis = sheet.getCell(3, colPis)
  cabPis.value = 'PIS'
  cabPis.font = { name: 'Arial', size: 11, bold: true }
  cabPis.alignment = { ...ALIGN_CELL }

  sheet.mergeCells(3, colCofins, 4, colCofins)
  const cabCof = sheet.getCell(3, colCofins)
  cabCof.value = 'COFINS'
  cabCof.font = { name: 'Arial', size: 11, bold: true }
  cabCof.alignment = { ...ALIGN_CELL }

  const mesesRows = [...report.consolidadoPorMes]
  let dataRow = 5

  for (const mes of mesesRows) {
    const byCnpj = sums.get(mes.mesKey) ?? new Map()
    const row = sheet.getRow(dataRow)
    row.height = ROW_DATA

    const c0 = row.getCell(1)
    c0.value = mesCompetenciaLabel(mes.mesKey)
    c0.font = { name: 'Arial', size: 11 }
    c0.alignment = { ...ALIGN_CELL }

    let linhaSoma = 0
    for (let i = 0; i < nEmp; i++) {
      const c = i + 2
      const e = empresas[i]!
      const key = e.cnpj || '—'
      const v = byCnpj.get(key) ?? 0
      linhaSoma += v
      const cell = row.getCell(c)
      cell.value = v
      cell.numFmt = NUM_FMT_PT_BR
      cell.font = { name: 'Arial', size: 11 }
      cell.alignment = { ...ALIGN_CELL }
    }

    const cTot = row.getCell(colTotal)
    cTot.value = linhaSoma
    cTot.numFmt = NUM_FMT_PT_BR
    cTot.font = { name: 'Arial', size: 11, bold: true }
    cTot.alignment = { ...ALIGN_CELL }

    const cPis = row.getCell(colPis)
    cPis.value = linhaSoma * aliquotas.pis
    cPis.numFmt = NUM_FMT_PT_BR
    cPis.font = { name: 'Arial', size: 11, bold: true }
    cPis.alignment = { ...ALIGN_CELL }

    const cCof = row.getCell(colCofins)
    cCof.value = linhaSoma * aliquotas.cofins
    cCof.numFmt = NUM_FMT_PT_BR
    cCof.font = { name: 'Arial', size: 11, bold: true }
    cCof.alignment = { ...ALIGN_CELL }

    dataRow += 1
  }

  const lastDataRow = mesesRows.length === 0 ? 5 : dataRow - 1
  if (mesesRows.length === 0) {
    const row = sheet.getRow(5)
    row.height = ROW_DATA
    row.getCell(1).value = '—'
    row.getCell(1).font = { name: 'Arial', size: 11 }
    row.getCell(1).alignment = { ...ALIGN_CELL }
    for (let c = 2; c <= lastCol; c++) {
      row.getCell(c).value = 0
      row.getCell(c).numFmt = NUM_FMT_PT_BR
      row.getCell(c).alignment = { ...ALIGN_CELL }
    }
  }

  frameDataGrid(sheet, 1, 1, lastDataRow, lastCol)

  return (await workbook.xlsx.writeBuffer()) as ArrayBuffer
}
