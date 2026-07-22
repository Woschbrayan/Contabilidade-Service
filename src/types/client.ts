export type SimNao = 'sim' | 'nao'

export type TributacaoTipo =
  | 'real_trimestral'
  | 'real_anual'
  | 'presumido'
  | 'arbitrado'
  | 'lucro_normal'
  | 'imune_isento'
  | 'outro'

export const TRIBUTACAO_OPTIONS: { value: TributacaoTipo; label: string }[] = [
  { value: 'real_trimestral', label: 'Real Trimestral' },
  { value: 'real_anual', label: 'Real Anual' },
  { value: 'presumido', label: 'Presumido' },
  { value: 'arbitrado', label: 'Arbitrado' },
  { value: 'lucro_normal', label: 'Lucro Normal' },
  { value: 'imune_isento', label: 'Imune / Isento' },
  { value: 'outro', label: 'Outro' },
]

export type Client = {
  id: string
  /** Nome / razão social */
  nome: string
  /** Somente dígitos, 14 posições */
  cnpj: string
  /** ISO yyyy-mm-dd */
  dataIngresso: string
  /** Percentual do contrato (ex.: 30 = 30%) */
  contratoPercentual: number
  exclusaoPisCofins: SimNao
  exclusaoIcms: SimNao
  aliquotaZero: SimNao
  previdencia: SimNao
  irpjCsll: SimNao
  tributacao: TributacaoTipo
  /** ISO yyyy-mm-dd */
  inicioLevantamento: string
  /** ISO yyyy-mm-dd */
  finalLevantamento: string
  quantidadeMeses: number
  contratado: SimNao
  createdAt: string
  updatedAt: string
}

export type ClientInput = Omit<Client, 'id' | 'createdAt' | 'updatedAt'>
