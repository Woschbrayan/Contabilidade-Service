/** Upload exclusivo para importação SPED (.txt), com limite maior que o fluxo genérico. */
export function validateSpedImportUpload(
  file: File,
  maxBytes = 80 * 1024 * 1024,
): { ok: true } | { ok: false; message: string } {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (ext !== 'txt') {
    return { ok: false, message: 'Envie o arquivo SPED no formato .txt (EFD ICMS/IPI).' }
  }
  if (file.size > maxBytes) {
    return { ok: false, message: `Arquivo maior que ${(maxBytes / (1024 * 1024)).toFixed(0)} MB.` }
  }
  if (file.size === 0) {
    return { ok: false, message: 'Arquivo vazio.' }
  }
  return { ok: true }
}
