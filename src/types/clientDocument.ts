export type ClientDocument = {
  id: string
  clientId: string
  titulo: string
  tipo: string
  observacao: string
  nomeArquivo: string | null
  tamanhoBytes: number | null
  mimeType: string | null
  arquivoDataUrl: string | null
  createdAt: string
}

export const DOCUMENTO_TIPOS = [
  'Contrato',
  'Cadastro / CNPJ',
  'Declaração',
  'Certidão',
  'NF-e / Sped',
  'Parecer / Laudo',
  'Outro',
] as const
