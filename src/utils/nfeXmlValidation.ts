export function validateNfeXmlUpload(
  file: File,
  maxBytes = 30 * 1024 * 1024,
): { ok: true } | { ok: false; message: string } {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (ext !== 'xml') {
    return { ok: false, message: 'Envie arquivos XML de NF-e (.xml).' }
  }
  if (file.size > maxBytes) {
    return { ok: false, message: `Arquivo maior que ${(maxBytes / (1024 * 1024)).toFixed(0)} MB.` }
  }
  if (file.size === 0) {
    return { ok: false, message: 'Arquivo vazio.' }
  }
  return { ok: true }
}
