import type { FiscalSurveyRun } from '@/types/fiscalSurvey'
import type { TaxRecoveryListStatus } from '@/types/taxRecovery'

const STORAGE_KEY = 'fiscalos_levantamento_runs'

type Store = Record<string, FiscalSurveyRun[]>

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

function writeStore(s: Store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}

function sortRuns(a: FiscalSurveyRun, b: FiscalSurveyRun): number {
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
}

function getLastRunFromStore(clientId: string): FiscalSurveyRun | undefined {
  const list = readStore()[clientId]
  if (!list?.length) return undefined
  return [...list].sort(sortRuns)[0]
}

export const levantamentoHistoryService = {
  listByClient(clientId: string): FiscalSurveyRun[] {
    return [...(readStore()[clientId] ?? [])].sort(sortRuns)
  },

  getLastRun(clientId: string): FiscalSurveyRun | undefined {
    return getLastRunFromStore(clientId)
  },

  listStatusForClient(clientId: string): TaxRecoveryListStatus {
    const last = getLastRunFromStore(clientId)
    if (!last) return 'sem_processamento'
    if (last.status === 'failed') return 'erro'
    if (!last.report) return 'atencao'
    if (last.report.inconsistenciasTotal > 0) return 'atencao'
    return 'sucesso'
  },

  appendRun(run: FiscalSurveyRun) {
    const store = readStore()
    const list = [...(store[run.clientId] ?? []), run]
    store[run.clientId] = list
    writeStore(store)
  },

  removeClient(clientId: string) {
    const store = readStore()
    if (!(clientId in store)) return
    delete store[clientId]
    writeStore(store)
  },
}
