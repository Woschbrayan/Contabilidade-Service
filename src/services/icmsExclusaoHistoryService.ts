import type { IcmsExclusaoRun } from '@/types/icmsExclusaoPisSped'
import type { TaxRecoveryListStatus } from '@/types/taxRecovery'

const STORAGE_KEY = 'fiscalos_icms_exclusao_runs'

type Store = Record<string, IcmsExclusaoRun[]>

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

function sortRuns(a: IcmsExclusaoRun, b: IcmsExclusaoRun): number {
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
}

function getLast(clientId: string): IcmsExclusaoRun | undefined {
  const list = readStore()[clientId]
  if (!list?.length) return undefined
  return [...list].sort(sortRuns)[0]
}

export const icmsExclusaoHistoryService = {
  listByClient(clientId: string): IcmsExclusaoRun[] {
    return [...(readStore()[clientId] ?? [])].sort(sortRuns)
  },

  getLastRun(clientId: string): IcmsExclusaoRun | undefined {
    return getLast(clientId)
  },

  listStatusForClient(clientId: string): TaxRecoveryListStatus {
    const last = getLast(clientId)
    if (!last) return 'sem_processamento'
    if (last.status === 'failed') return 'erro'
    if (!last.report) return 'atencao'
    if (last.report.totalIcmsIdentificado <= 0 && last.report.detalhamento.length === 0) return 'atencao'
    if (last.report.inconsistencias.length > 0) return 'atencao'
    return 'sucesso'
  },

  /** @returns false se o navegador recusar gravar (quota, modo privado etc.). */
  appendRun(run: IcmsExclusaoRun): boolean {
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
