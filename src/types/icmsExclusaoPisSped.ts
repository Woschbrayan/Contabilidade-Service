import type { TributacaoTipo } from '@/types/client'

export type IcmsExclusaoInconsistencia = { codigo: string; mensagem: string; detalhe?: string }

/** Contadores por arquivo SPED (somados no merge). */
export type IcmsExclusaoParseStats = {
  c190Analisados: number
  c190SemC100: number
  c190CamposInsuficientes: number
  c190CfopInvalido: number
  c190IgnoradosBloqueados: number
  c190IgnoradosFora51_61: number
}

/** Linha qualificada (CFOP 51xx/61xx exceto exceções) com ICMS do C190 (campo 7). */
export type IcmsExclusaoLinhaDetalhe = {
  arquivo: string
  cnpjCompleto: string
  cnpjRaiz: string
  tipoEstabelecimento: 'matriz' | 'filial'
  cfop: string
  vlIcms: number
  numDoc: string
  chaveNfe: string
  dataDocLabel: string
  mesKey: string
  indOper: '0' | '1'
}

export type IcmsExclusaoParseResult = {
  cnpjDeclarante: string
  stats: IcmsExclusaoParseStats
  linhas: IcmsExclusaoLinhaDetalhe[]
  contagemPorCfop: Record<string, number>
  warnings: string[]
  inconsistencias: IcmsExclusaoInconsistencia[]
}

export type IcmsExclusaoResumoGeral = {
  totalArquivos: number
  totalC190Analisados: number
  totalRegistrosElegiveis: number
  totalRegistrosIgnorados: number
  registrosComIcmsPositivo: number
  totalIcmsIdentificado: number
  totalPisEstimado: number
  totalCofinsEstimado: number
}

export type IcmsExclusaoReport = {
  /** Presente a partir da v2 do relatório (histórico antigo pode omitir). */
  clienteNome?: string
  clienteCnpj?: string
  clienteTributacao?: TributacaoTipo
  arquivosProcessados: string[]
  aliquotasRecuperacao?: {
    pis: number
    cofins: number
    regimeLabel: string
  }
  regraResumo: string
  regrasAplicadas?: {
    cfopConsiderados: string[]
    cfopIgnorados: string[]
    registroSped: string
    campoIcmsDescricao: string
  }
  resumoGeral?: IcmsExclusaoResumoGeral
  inconsistenciasResumo?: string[]
  totalIcmsIdentificado: number
  totalPisEstimado: number
  totalCofinsEstimado: number
  periodoDetectado: { inicioLabel: string; fimLabel: string }
  periodoCliente: { inicioLabel: string; fimLabel: string }
  porEmpresa: {
    rotulo?: string
    cnpj: string
    tipo: 'matriz' | 'filial'
    totalIcms: number
    totalPisEstimado: number
    totalCofinsEstimado: number
    linhas: number
  }[]
  consolidadoPorMes: {
    mesKey: string
    mesLabel: string
    mesReferencia?: string
    matrizIcms: number
    filialIcms: number
    totalIcms: number
    totalPisEstimado: number
    totalCofinsEstimado: number
    notasDistintas: number
  }[]
  cfopsUtilizados: { cfop: string; ocorrencias: number; vIcms: number }[]
  detalhamento: IcmsExclusaoLinhaDetalhe[]
  inconsistencias: IcmsExclusaoInconsistencia[]
  avisos: string[]
  geradoEm: string
}

export type IcmsExclusaoRun = {
  id: string
  clientId: string
  createdAt: string
  userName: string
  userEmail: string
  arquivos: { name: string; size: number }[]
  status: 'completed' | 'failed'
  report: IcmsExclusaoReport | null
  errorMessage?: string
}

export const ICMS_EXCLUSAO_PHASES = [
  { key: 'read', label: 'Lendo arquivo SPED', until: 0.12 },
  { key: 'reg', label: 'Identificando registros C100/C190', until: 0.3 },
  { key: 'cfop', label: 'Aplicando filtros de CFOP (51xx/61xx)', until: 0.48 },
  { key: 'icms', label: 'Capturando valores de ICMS', until: 0.64 },
  { key: 'estab', label: 'Separando matriz e filiais', until: 0.78 },
  { key: 'validate', label: 'Validando consistência fiscal', until: 0.9 },
  { key: 'report', label: 'Gerando relatório de exclusão', until: 1 },
] as const
