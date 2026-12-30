export type EfdContribAuditStatus =
  | 'ICMS_JA_TRATADO'
  | 'DIFERENCA_COBERTA_PELO_ICMS'
  | 'DIFERENCA_NAO_JUSTIFICADA'

export type EfdContribDetalhe = {
  registro: 'M210' | 'M610'
  /** Código da contribuição apurada (tabela 4.3.5). */
  codCont: string
  aliquota: number
  vlRecBrt: number
  /** Base já ajustada, quando o leiaute informa. */
  vlBcCont: number
  vlContApur: number
}

export type EfdContribAjuste = {
  registro: 'M215' | 'M220' | 'M615' | 'M620'
  tpAj: '0' | '1' | string
  vlAj: number
  codAj: string
  numDoc: string
  descrAj: string
  ajusteIcms: boolean
}

export type EfdContribConsolidado = {
  periodo: string
  registro: 'M200' | 'M600'
  receitaBruta: number
  baseCalculo: number
  diferencaBase: number
  detalhes: EfdContribDetalhe[]
  ajustes: EfdContribAjuste[]
}

export type EfdContribParseStats = {
  linhasLidas: number
  registrosM200: number
  registrosM600: number
  registrosDetalhe: number
  registrosAjuste: number
  invalidas: number
}

export type EfdContribParseResult = {
  itens: EfdContribConsolidado[]
  warnings: string[]
  inconsistencias: { codigo: string; mensagem: string; detalhe?: string }[]
  stats: EfdContribParseStats
}

export type EfdContribAuditLinha = {
  periodo: string
  registro: 'M200' | 'M600'
  receitaBruta: number
  baseCalculo: number
  diferencaBase: number
  icmsEncontrado: number
  baseRemanescente: number
  totalAjustesReducao: number
  status: EfdContribAuditStatus
}

export type EfdContribAlerta = {
  periodo: string
  registro: string
  mensagem: string
}

export type EfdConfrontoIcmsValor = {
  periodo: string
  valorIcms: number
  origem: 'banco' | 'local' | 'ausente'
  dbUpdatedAt?: string
  dbSourceRunId?: string
}

export type EfdConfrontoIcmsInfo = {
  apiEnabled: boolean
  modo: 'banco' | 'local' | 'hibrido' | 'indisponivel'
  periodosSolicitados: string[]
  valores: EfdConfrontoIcmsValor[]
  ultimaExecucaoExclusaoIcms?: {
    runId: string
    createdAt: string
    totalArquivos: number
  }
  observacoes: string[]
}

export type EfdContribAuditReport = {
  clienteNome?: string
  clienteCnpj?: string
  arquivosProcessados: string[]
  periodoCliente: { inicioLabel: string; fimLabel: string }
  periodoDetectado: { inicioLabel: string; fimLabel: string }
  resumo: {
    totalArquivos: number
    totalConsolidados: number
    totalDiferencaBase: number
    totalIcmsConfrontado: number
    totalBaseRemanescente: number
    totalAjustesReducao: number
    statusCounts: Record<EfdContribAuditStatus, number>
  }
  linhas: EfdContribAuditLinha[]
  confrontoIcms?: EfdConfrontoIcmsInfo
  alertas: EfdContribAlerta[]
  detalhes: EfdContribConsolidado[]
  inconsistencias: { codigo: string; mensagem: string; detalhe?: string }[]
  warnings: string[]
  geradoEm: string
}

export type EfdContribAuditRun = {
  id: string
  clientId: string
  createdAt: string
  userName: string
  userEmail: string
  arquivos: { name: string; size: number }[]
  status: 'completed' | 'failed'
  report: EfdContribAuditReport | null
  errorMessage?: string
}

