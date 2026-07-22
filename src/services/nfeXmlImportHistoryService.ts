import type { NfeXmlImportRun } from '@/types/nfeXmlImport'
import type { TaxRecoveryListStatus } from '@/types/taxRecovery'

const STORAGE_KEY = 'fiscalos_nfe_xml_import_runs'

type Store = Record<string, NfeXmlImportRun[]>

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

function sortRuns(a: NfeXmlImportRun, b: NfeXmlImportRun): number {
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
}

function getLastFromStore(clientId: string): NfeXmlImportRun | undefined {
  const list = readStore()[clientId]
  if (!list?.length) return undefined
  return [...list].sort(sortRuns)[0]
}

export const nfeXmlImportHistoryService = {
  listByClient(clientId: string): NfeXmlImportRun[] {
    return [...(readStore()[clientId] ?? [])].sort(sortRuns)
  },

  getLastRun(clientId: string): NfeXmlImportRun | undefined {
    return getLastFromStore(clientId)
  },

  listStatusForClient(clientId: string): TaxRecoveryListStatus {
    const last = getLastFromStore(clientId)
    if (!last) return 'sem_processamento'
    if (last.status === 'failed') return 'erro'
    if (!last.report) return 'atencao'
    if (last.report.inconsistencias.length > 0) return 'atencao'
    if (last.report.qtdNotas === 0) return 'atencao'
    return 'sucesso'
  },

  appendRun(run: NfeXmlImportRun) {
    const store = readStore()
    store[run.clientId] = [...(store[run.clientId] ?? []), run]
    writeStore(store)
  },

  removeClient(clientId: string) {
    const store = readStore()
    if (!(clientId in store)) return
    delete store[clientId]
    writeStore(store)
  },
}
