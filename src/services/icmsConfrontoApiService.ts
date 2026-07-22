type IcmsValueInput = { period: string; totalIcms: number }
export type IcmsDbEntry = {
  period: string
  totalIcms: number
  sourceRunId?: string
  updatedAt?: string
}

const API_BASE = (import.meta.env.VITE_ICMS_DB_API_URL as string | undefined)?.trim() ?? ''

function endpoint(path: string): string {
  return `${API_BASE}${path}`
}

function withTimeout(ms: number): AbortSignal {
  const c = new AbortController()
  setTimeout(() => c.abort(), ms)
  return c.signal
}

export const icmsConfrontoApiService = {
  isEnabled(): boolean {
    return API_BASE.length > 0
  },

  async upsertClientPeriods(clientId: string, values: IcmsValueInput[], sourceRunId?: string): Promise<boolean> {
    if (!this.isEnabled()) return false
    try {
      const res = await fetch(endpoint('/api/icms-values/upsert'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, values, sourceRunId }),
        signal: withTimeout(8000),
      })
      if (!res.ok) return false
      const data = (await res.json()) as { ok?: boolean }
      return !!data.ok
    } catch {
      return false
    }
  },

  async fetchClientPeriods(clientId: string, periods: string[]): Promise<Record<string, number>> {
    if (!this.isEnabled()) return {}
    try {
      const qs = encodeURIComponent(periods.join(','))
      const res = await fetch(endpoint(`/api/icms-values/${encodeURIComponent(clientId)}?periods=${qs}`), {
        method: 'GET',
        signal: withTimeout(8000),
      })
      if (!res.ok) return {}
      const data = (await res.json()) as { values?: Record<string, unknown> }
      const out: Record<string, number> = {}
      for (const [k, v] of Object.entries(data.values ?? {})) {
        const n = Number(v)
        if (Number.isFinite(n)) out[k] = n
      }
      return out
    } catch {
      return {}
    }
  },

  async fetchClientPeriodsDetailed(
    clientId: string,
    periods: string[],
  ): Promise<{ values: Record<string, number>; entries: IcmsDbEntry[] }> {
    if (!this.isEnabled()) return { values: {}, entries: [] }
    try {
      const qs = encodeURIComponent(periods.join(','))
      const res = await fetch(endpoint(`/api/icms-values/${encodeURIComponent(clientId)}?periods=${qs}`), {
        method: 'GET',
        signal: withTimeout(8000),
      })
      if (!res.ok) return { values: {}, entries: [] }
      const data = (await res.json()) as {
        values?: Record<string, unknown>
        entries?: Array<Record<string, unknown>>
      }
      const values: Record<string, number> = {}
      for (const [k, v] of Object.entries(data.values ?? {})) {
        const n = Number(v)
        if (Number.isFinite(n)) values[k] = n
      }
      const entries: IcmsDbEntry[] = (data.entries ?? [])
        .map((x) => ({
          period: String(x.period ?? ''),
          totalIcms: Number(x.totalIcms ?? 0),
          sourceRunId: x.sourceRunId ? String(x.sourceRunId) : undefined,
          updatedAt: x.updatedAt ? String(x.updatedAt) : undefined,
        }))
        .filter((x) => x.period && Number.isFinite(x.totalIcms))
      return { values, entries }
    } catch {
      return { values: {}, entries: [] }
    }
  },
}

