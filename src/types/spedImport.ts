/** Resultado do parse de arquivo texto EFD ICMS/IPI (layout pipe |). Foco em C100, C170 e 0150. */

export type SpedNotaInterna = {
  indOper: '0' | '1'
  numDoc: string
  chvNfe: string
  dtDocRaw: string
  dtDocLabel: string
  vlDoc: number
  vlBcIcms: number
  vlIcms: number
  vlPis: number
  vlCofins: number
  cfop: string
  cstIcms: string
}

export type SpedInconsistencia = { codigo: string; mensagem: string; detalhe?: string }

export type SpedParseResult = {
  ok: boolean
  linhasTotal: number
  registrosPorTipo: Record<string, number>
  notas: SpedNotaInterna[]
  participantes0150: number
  linhasC170: number
  warnings: string[]
  inconsistencias: SpedInconsistencia[]
}

export type SpedImportReport = {
  arquivoNome: string
  linhasProcessadas: number
  registrosResumo: { tipo: string; quantidade: number }[]
  periodoDetectado: { inicioLabel: string; fimLabel: string }
  periodoCliente: { inicioLabel: string; fimLabel: string }
  resumoFiscal: {
    icms: number
    pis: number
    cofins: number
    baseIcms: number
    basePisCofins: number
  }
  movimentacao: {
    totalEntradas: number
    totalSaidas: number
    qtdNotasEntrada: number
    qtdNotasSaida: number
  }
  consolidadoPorMes: {
    mesKey: string
    mesLabel: string
    entradas: number
    saidas: number
    icms: number
    pis: number
    cofins: number
    qtdNotas: number
  }[]
  notas: {
    numDoc: string
    chave: string
    data: string
    direcao: 'entrada' | 'saida'
    cfop: string
    cst: string
    vlDocumento: number
    vlIcms: number
    vlPis: number
    vlCofins: number
    baseIcms: number
  }[]
  inconsistencias: SpedInconsistencia[]
  avisosParse: string[]
  cadastros: {
    participantes0150: number
    linhasItensC170: number
  }
  geradoEm: string
}

export type SpedImportRun = {
  id: string
  clientId: string
  createdAt: string
  userName: string
  userEmail: string
  arquivo: { name: string; size: number }
  status: 'completed' | 'failed'
  report: SpedImportReport | null
  errorMessage?: string
}

export const SPED_IMPORT_PHASES = [
  { key: 'read', label: 'Lendo arquivo SPED (EFD ICMS/IPI)', until: 0.11 },
  { key: 'map', label: 'Mapeando registros e blocos', until: 0.26 },
  { key: 'notes', label: 'Extraindo notas e movimentações', until: 0.44 },
  { key: 'tax', label: 'Consolidando ICMS, PIS e COFINS', until: 0.62 },
  { key: 'period', label: 'Organizando por período fiscal', until: 0.78 },
  { key: 'validate', label: 'Validando consistência do arquivo', until: 0.9 },
  { key: 'report', label: 'Gerando relatório consolidado', until: 1 },
] as const
