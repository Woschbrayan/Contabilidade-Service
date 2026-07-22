/** Tipo inferido pelo nome/MIME do arquivo */
export type TaxDocKind =
  | 'sped_txt'
  | 'nfe_xml'
  | 'excel'
  | 'csv'
  | 'pdf'
  | 'compactado'
  | 'desconhecido'

/** Status exibido na listagem de clientes (último processamento) */
export type TaxRecoveryListStatus =
  | 'sem_processamento'
  | 'sucesso'
  | 'atencao'
  | 'erro'

export type TaxRecoveryReport = {
  periodoAnalisado: { inicioLabel: string; fimLabel: string }
  resumo: {
    icmsIdentificado: number
    pisIdentificado: number
    cofinsIdentificado: number
    creditosRecuperaveisTotal: number
    inconsistencias: number
  }
  detalhesDocumento: {
    arquivo: string
    tipo: TaxDocKind
    cfop: string
    cst: string
    icms: number
    pis: number
    cofins: number
    observacao?: string
  }[]
  geradoEm: string
}

export type TaxRecoveryRun = {
  id: string
  clientId: string
  createdAt: string
  userName: string
  userEmail: string
  files: { name: string; size: number; detectedType: TaxDocKind; label: string }[]
  status: 'completed' | 'failed'
  report: TaxRecoveryReport | null
  errorMessage?: string
}

export const TAX_RECOVERY_PHASES = [
  { key: 'validating', label: 'Validando arquivos', until: 0.18 },
  { key: 'extracting', label: 'Extraindo dados fiscais', until: 0.48 },
  { key: 'calculating', label: 'Executando cálculos tributários', until: 0.78 },
  { key: 'report', label: 'Gerando relatório final', until: 1 },
] as const
