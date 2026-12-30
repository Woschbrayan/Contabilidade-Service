import type { IcmsExclusaoReport } from '@/types/icmsExclusaoPisSped'

function downloadBlob(filename: string, mime: string, parts: BlobPart[]) {
  const blob = new Blob(parts, { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function slugify(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 48)
    .toLowerCase()
}

function row(cells: string[]): string {
  return cells.map((x) => `"${(x ?? '').replace(/"/g, '""')}"`).join(';')
}

export function exportIcmsExclusaoCsv(report: IcmsExclusaoReport, clientName?: string) {
  const nome = clientName ?? report.clienteNome ?? 'Cliente'
  const aliquotas = report.aliquotasRecuperacao ?? { pis: 0, cofins: 0, regimeLabel: 'Regime não definido' }
  const rg =
    report.resumoGeral ?? {
      totalArquivos: report.arquivosProcessados.length,
      totalC190Analisados: 0,
      totalRegistrosElegiveis: report.detalhamento.length,
      totalRegistrosIgnorados: 0,
      registrosComIcmsPositivo: report.detalhamento.filter((x) => x.vlIcms > 0).length,
      totalIcmsIdentificado: report.totalIcmsIdentificado,
      totalPisEstimado: report.totalPisEstimado ?? 0,
      totalCofinsEstimado: report.totalCofinsEstimado ?? 0,
    }
  const lines: string[] = []
  lines.push(row(['Relatório Final — Exclusão ICMS da Base PIS/COFINS']))
  lines.push(row(['Cliente', nome]))
  lines.push(row(['CNPJ matriz (cadastro)', report.clienteCnpj ?? '']))
  lines.push(
    row([
      'Período cadastro',
      `${report.periodoCliente.inicioLabel} até ${report.periodoCliente.fimLabel}`,
    ]),
  )
  lines.push(row(['Período elegível no SPED', `${report.periodoDetectado.inicioLabel} — ${report.periodoDetectado.fimLabel}`]))
  lines.push(row(['Regra', report.regraResumo]))
  lines.push(row(['Tributação do cliente', report.clienteTributacao ?? '']))
  lines.push(row(['Regime considerado no cálculo', aliquotas.regimeLabel]))
  lines.push(row(['Alíquota PIS', `${(aliquotas.pis * 100).toFixed(2)}%`]))
  lines.push(row(['Alíquota COFINS', `${(aliquotas.cofins * 100).toFixed(2)}%`]))
  lines.push(row(['Gerado em', new Date(report.geradoEm).toLocaleString('pt-BR')]))
  lines.push('')
  lines.push(row(['Resumo geral']))
  lines.push(row(['Descrição', 'Valor']))
  lines.push(row(['Total de arquivos processados', String(rg.totalArquivos)]))
  lines.push(row(['Total de registros C190 analisados', String(rg.totalC190Analisados)]))
  lines.push(row(['Total de registros válidos (CFOP elegível)', String(rg.totalRegistrosElegiveis)]))
  lines.push(row(['Total de registros ignorados (filtro CFOP)', String(rg.totalRegistrosIgnorados)]))
  lines.push(row(['Registros elegíveis com ICMS > 0', String(rg.registrosComIcmsPositivo)]))
  lines.push(row(['Total ICMS identificado', String(rg.totalIcmsIdentificado)]))
  lines.push(row(['Total PIS estimado', String(rg.totalPisEstimado)]))
  lines.push(row(['Total COFINS estimado', String(rg.totalCofinsEstimado)]))
  lines.push('')
  lines.push(row(['Consolidação por empresa']))
  lines.push(row(['Empresa', 'CNPJ', 'Registros C190', 'ICMS', 'PIS', 'COFINS']))
  for (const e of report.porEmpresa) {
    lines.push(
      row([
        e.rotulo ?? (e.tipo === 'matriz' ? 'Matriz' : 'Filial'),
        e.cnpj,
        String(e.linhas),
        String(e.totalIcms),
        String(e.totalPisEstimado ?? e.totalIcms * aliquotas.pis),
        String(e.totalCofinsEstimado ?? e.totalIcms * aliquotas.cofins),
      ]),
    )
  }
  lines.push('')
  lines.push(row(['Por período']))
  lines.push(row(['Período', 'ICMS total', 'PIS', 'COFINS', 'ICMS matriz', 'ICMS filial', 'Docs (aprox.)']))
  for (const m of report.consolidadoPorMes) {
    lines.push(
      row([
        m.mesReferencia ?? m.mesLabel,
        String(m.totalIcms),
        String(m.totalPisEstimado ?? m.totalIcms * aliquotas.pis),
        String(m.totalCofinsEstimado ?? m.totalIcms * aliquotas.cofins),
        String(m.matrizIcms),
        String(m.filialIcms),
        String(m.notasDistintas),
      ]),
    )
  }
  lines.push('')
  lines.push(row(['CFOPs utilizados']))
  lines.push(row(['CFOP', 'Ocorrências', 'Soma ICMS']))
  for (const c of report.cfopsUtilizados) {
    lines.push(row([c.cfop, String(c.ocorrencias), String(c.vIcms)]))
  }
  lines.push('')
  lines.push(row(['Registros identificados (até 3000 linhas)']))
  lines.push(row(['Data', 'CFOP', 'Registro', 'ICMS', 'PIS', 'COFINS', 'NF', 'CNPJ emit./arq', 'Arquivo']))
  for (const d of report.detalhamento.slice(0, 3000)) {
    lines.push(
      row([
        d.dataDocLabel,
        d.cfop,
        'C190',
        String(d.vlIcms),
        String(d.vlIcms * aliquotas.pis),
        String(d.vlIcms * aliquotas.cofins),
        d.numDoc,
        d.cnpjCompleto,
        d.arquivo,
      ]),
    )
  }

  downloadBlob(
    `exclusao_icms_base_pis_${slugify(nome)}.csv`,
    'text/csv;charset=utf-8;',
    ['\uFEFF', lines.join('\n')],
  )
}

export async function exportIcmsExclusaoExcel(report: IcmsExclusaoReport, clientName?: string) {
  const nome = clientName ?? report.clienteNome ?? 'Cliente'
  // ExcelJS é pesado: só baixa quando alguém exporta.
  const { buildIcmsSaidasWorkbook } = await import('@/utils/icmsExclusaoSaidasWorkbook')
  const buf = await buildIcmsSaidasWorkbook(report, nome)
  downloadBlob(
    `icms_sobre_saidas_${slugify(nome)}.xlsx`,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    [buf],
  )
}

export function printIcmsExclusaoArea() {
  window.print()
}
