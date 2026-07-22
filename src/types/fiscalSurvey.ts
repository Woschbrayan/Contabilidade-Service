import type { TaxDocKind } from '@/types/taxRecovery'

export type MovimentacaoDirecao = 'entrada' | 'saida'

export type FiscalSurveyReport = {
  periodoAnalisado: { inicioLabel: string; fimLabel: string }
  movimentacao: {
    totalEntradas: number
    totalSaidas: number
    qtdNotasEntrada: number
    qtdNotasSaida: number
  }
  resumoFiscal: {
    icms: number
    pis: number
    cofins: number
    baseIcmsTotal: number
    basePisCofinsTotal: number
  }
  consolidadoPorMes: {
    mesLabel: string
    entradas: number
    saidas: number
    icms: number
    pis: number
    cofins: number
    notas: number
    produtosLinhas: number
    inconsistencias: number
  }[]
  detalhesDocumento: {
    arquivo: string
    tipo: TaxDocKind
    direcao: MovimentacaoDirecao
    cfop: string
    cst: string
    icms: number
    pis: number
    cofins: number
    baseCalculo: number
    notasRef: string
    produtoResumo: string
    observacao?: string
  }[]
  inconsistenciasTotal: number
  geradoEm: string
}

export type FiscalSurveyRun = {
  id: string
  clientId: string
  createdAt: string
  userName: string
  userEmail: string
  files: { name: string; size: number; detectedType: TaxDocKind; label: string }[]
  status: 'completed' | 'failed'
  report: FiscalSurveyReport | null
  errorMessage?: string
}

export const FISCAL_SURVEY_PHASES = [
  { key: 'reading', label: 'Lendo documentos enviados', until: 0.14 },
  { key: 'movement', label: 'Identificando entradas e saídas', until: 0.32 },
  { key: 'extract', label: 'Extraindo ICMS, PIS, COFINS e bases', until: 0.52 },
  { key: 'consolidate', label: 'Consolidando dados por período', until: 0.72 },
  { key: 'validate', label: 'Validando inconsistências', until: 0.88 },
  { key: 'report', label: 'Gerando relatório consolidado', until: 1 },
] as const
