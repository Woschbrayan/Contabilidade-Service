import type { TaxDocKind } from '@/types/taxRecovery'

const EXT: Record<string, TaxDocKind> = {
  txt: 'sped_txt',
  xml: 'nfe_xml',
  xlsx: 'excel',
  xls: 'excel',
  csv: 'csv',
  pdf: 'pdf',
  zip: 'compactado',
  rar: 'compactado',
  '7z': 'compactado',
  tar: 'compactado',
  gz: 'compactado',
  tgz: 'compactado',
}

const LABEL: Record<TaxDocKind, string> = {
  sped_txt: 'SPED / TXT Fiscal',
  nfe_xml: 'NF-e (XML)',
  excel: 'Planilha Excel',
  csv: 'CSV',
  pdf: 'Documento PDF',
  compactado: 'Arquivo compactado (ZIP/RAR etc.)',
  desconhecido: 'Outro arquivo',
}

export function detectTaxDocType(fileName: string, mime: string): TaxDocKind {
  const lower = fileName.toLowerCase()
  const ext = fileName.includes('.') ? (fileName.split('.').pop()?.toLowerCase() ?? '') : ''
  if (ext && EXT[ext]) return EXT[ext]
  if (lower.endsWith('.tar.gz') || lower.endsWith('.tar.bz2')) return 'compactado'
  if (mime.includes('spreadsheet') || mime.includes('excel')) return 'excel'
  if (mime.includes('csv')) return 'csv'
  if (mime.includes('pdf')) return 'pdf'
  if (mime.includes('xml')) return 'nfe_xml'
  if (mime.includes('zip') || mime.includes('rar') || mime.includes('7z')) return 'compactado'
  if (mime.includes('x-tar') || mime.includes('gzip')) return 'compactado'
  if (mime.includes('text/plain')) return 'sped_txt'
  return 'desconhecido'
}

export function taxDocTypeLabel(kind: TaxDocKind): string {
  return LABEL[kind]
}

/** Valida apenas tamanho máximo; qualquer extensão/MIME é aceito. */
export function validateTaxUpload(
  file: File,
  maxBytes = 50 * 1024 * 1024,
): { ok: true } | { ok: false; message: string } {
  if (file.size > maxBytes) {
    return { ok: false, message: `Arquivo maior que ${(maxBytes / (1024 * 1024)).toFixed(0)} MB.` }
  }
  if (file.size === 0) {
    return { ok: false, message: 'Arquivo vazio não pode ser enviado.' }
  }
  return { ok: true }
}
