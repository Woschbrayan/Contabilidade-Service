import type { EfdContribAuditRun } from '@/types/efdContribAudit'
import type { TaxRecoveryListStatus } from '@/types/taxRecovery'

const STORAGE_KEY = 'fiscalos_efd_contrib_audit_runs'

type Store = Record<string, EfdContribAuditRun[]>

function readStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const p = JSON.parse(raw) as Store
    return p && typeof p === 'object' ? p : {}
  } catch {
    return {}
  }
}

function writeStore(s: Store): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}

function sortRuns(a: EfdContribAuditRun, b: EfdContribAuditRun): number {
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
}

function getLast(clientId: string): EfdContribAuditRun | undefined {
  const list = readStore()[clientId]
  if (!list?.length) return undefined
  return [...list].sort(sortRuns)[0]
}

export const efdContribAuditHistoryService = {
  listByClient(clientId: string): EfdContribAuditRun[] {
    return [...(readStore()[clientId] ?? [])].sort(sortRuns)
  },

  getLastRun(clientId: string): EfdContribAuditRun | undefined {
    return getLast(clientId)
  },

  listStatusForClient(clientId: string): TaxRecoveryListStatus {
    const last = getLast(clientId)
    if (!last) return 'sem_processamento'
    if (last.status === 'failed') return 'erro'
    if (!last.report) return 'atencao'
    if (last.report.alertas.length > 0) return 'atencao'
    if (last.report.linhas.length === 0) return 'atencao'
    return 'sucesso'
  },

  appendRun(run: EfdContribAuditRun): boolean {
    const store = readStore()
    store[run.clientId] = [...(store[run.clientId] ?? []), run]
    return writeStore(store)
  },

  removeClient(clientId: string) {
    const store = readStore()
    if (!(clientId in store)) return
    delete store[clientId]
    writeStore(store)
  },
}

