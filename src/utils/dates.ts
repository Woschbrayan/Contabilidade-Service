/** Converte yyyy-mm-dd → dd/mm/aaaa */
export function formatDateBR(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

/** Converte dd/mm/aaaa → yyyy-mm-dd ou null */
export function parseDateBR(br: string): string | null {
  const t = br.trim()
  const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!m) return null
  const day = Number(m[1])
  const month = Number(m[2])
  const year = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const dt = new Date(year, month - 1, day)
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return null
  const mm = String(month).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}

/** Quantidade de meses no intervalo (regra alinhada ao exemplo: 03/2022 → 10/2025 = 43). */
export function monthsBetweenInclusive(isoStart: string, isoEnd: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoStart) || !/^\d{4}-\d{2}-\d{2}$/.test(isoEnd)) return null
  const [ys, ms, ds] = isoStart.split('-').map(Number)
  const [ye, me, de] = isoEnd.split('-').map(Number)
  const start = new Date(ys, ms - 1, ds)
  const end = new Date(ye, me - 1, de)
  if (end < start) return null
  const m = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth())
  return m <= 0 ? 1 : m
}
