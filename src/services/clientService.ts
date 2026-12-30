import type { Client, ClientInput } from '@/types/client'
import { clientDocumentService } from '@/services/clientDocumentService'
import { efdContribAuditHistoryService } from '@/services/efdContribAuditHistoryService'
import { icmsExclusaoHistoryService } from '@/services/icmsExclusaoHistoryService'
import { levantamentoHistoryService } from '@/services/levantamentoHistoryService'
import { nfeXmlImportHistoryService } from '@/services/nfeXmlImportHistoryService'
import { spedImportHistoryService } from '@/services/spedImportHistoryService'
import { taxRecoveryHistoryService } from '@/services/taxRecoveryHistoryService'
import { monthsBetweenInclusive } from '@/utils/dates'

const STORAGE_KEY = 'fiscalos_clients'

function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `c_${Math.random().toString(36).slice(2)}`
}

function nowIso(): string {
  return new Date().toISOString()
}

function readAll(): Client[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return []
    const parsed = JSON.parse(raw) as Client[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAll(clients: Client[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clients))
}

function ensureQuantidadeMeses(
  input: Omit<ClientInput, 'quantidadeMeses'> & { quantidadeMeses: number },
) {
  const auto = monthsBetweenInclusive(input.inicioLevantamento, input.finalLevantamento)
  if (auto != null) return auto
  return input.quantidadeMeses > 0 ? input.quantidadeMeses : 1
}

function initialSeed(): Client[] {
  const t = nowIso()
  return [
    {
      id: uid(),
      nome: 'Empresa Demonstração Ltda.',
      cnpj: '11222333000181',
      dataIngresso: '2025-11-27',
      contratoPercentual: 30,
      exclusaoPisCofins: 'sim',
      exclusaoIcms: 'sim',
      aliquotaZero: 'nao',
      previdencia: 'nao',
      irpjCsll: 'nao',
      tributacao: 'real_trimestral',
      inicioLevantamento: '2022-03-01',
      finalLevantamento: '2025-10-31',
      quantidadeMeses: 43,
      contratado: 'sim',
      createdAt: t,
      updatedAt: t,
    },
  ]
}

export const clientService = {
  /** Primeira carga sem chave no storage insere o cliente de exemplo; lista vazia explícita é respeitada. */
  list(): Client[] {
    if (!localStorage.getItem(STORAGE_KEY)) {
      const seed = initialSeed()
      writeAll(seed)
      return seed
    }
    return readAll()
  },

  getById(id: string): Client | undefined {
    return readAll().find((c) => c.id === id)
  },

  create(input: ClientInput): Client {
    const clients = readAll()
    const t = nowIso()
    const quantidadeMeses = ensureQuantidadeMeses({
      ...input,
      quantidadeMeses: input.quantidadeMeses,
    })
    const row: Client = {
      ...input,
      quantidadeMeses,
      id: uid(),
      createdAt: t,
      updatedAt: t,
    }
    clients.push(row)
    writeAll(clients)
    return row
  },

  update(id: string, input: ClientInput): Client | null {
    const clients = readAll()
    const i = clients.findIndex((c) => c.id === id)
    if (i === -1) return null
    const quantidadeMeses = ensureQuantidadeMeses({
      ...input,
      quantidadeMeses: input.quantidadeMeses,
    })
    const next: Client = {
      ...input,
      quantidadeMeses,
      id,
      createdAt: clients[i].createdAt,
      updatedAt: nowIso(),
    }
    clients[i] = next
    writeAll(clients)
    return next
  },

  delete(id: string): boolean {
    const clients = readAll()
    const next = clients.filter((c) => c.id !== id)
    if (next.length === clients.length) return false
    writeAll(next)
    clientDocumentService.removeAllForClient(id)
    taxRecoveryHistoryService.removeClient(id)
    levantamentoHistoryService.removeClient(id)
    spedImportHistoryService.removeClient(id)
    nfeXmlImportHistoryService.removeClient(id)
    icmsExclusaoHistoryService.removeClient(id)
    efdContribAuditHistoryService.removeClient(id)
    return true
  },
}

export function defaultClientInput(): ClientInput {
  return {
    nome: '',
    cnpj: '',
    dataIngresso: '',
    contratoPercentual: 0,
    exclusaoPisCofins: 'nao',
    exclusaoIcms: 'nao',
    aliquotaZero: 'nao',
    previdencia: 'nao',
    irpjCsll: 'nao',
    tributacao: 'real_trimestral',
    inicioLevantamento: '',
    finalLevantamento: '',
    quantidadeMeses: 1,
    contratado: 'sim',
  }
}
