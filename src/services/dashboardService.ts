import { clientService } from '@/services/clientService'
import { efdContribAuditHistoryService } from '@/services/efdContribAuditHistoryService'
import { icmsExclusaoHistoryService } from '@/services/icmsExclusaoHistoryService'
import { nfeXmlImportHistoryService } from '@/services/nfeXmlImportHistoryService'
import { spedImportHistoryService } from '@/services/spedImportHistoryService'

const LIMITE_RECENTES = 8

export type ProcessamentoRecente = {
  id: string
  arquivos: string
  cliente: string
  modulo: string
  status: 'done' | 'error'
  createdAt: string
}

export type DashboardResumo = {
  clientes: number
  processamentos: number
  arquivos: number
  clientesComAtencao: number
  recentes: ProcessamentoRecente[]
}

type Execucao = { id: string; createdAt: string; status: 'completed' | 'failed'; nomes: string[] }

/** Só módulos que leem os arquivos de verdade; os de demonstração ficam fora dos números. */
const MODULOS = [
  { nome: 'Exclusão ICMS', historico: icmsExclusaoHistoryService },
  { nome: 'Auditoria EFD', historico: efdContribAuditHistoryService },
  { nome: 'Importação SPED', historico: spedImportHistoryService },
  { nome: 'Importação NF-e', historico: nfeXmlImportHistoryService },
]

function execucoes(historico: (typeof MODULOS)[number]['historico'], clientId: string): Execucao[] {
  return historico.listByClient(clientId).map((run) => ({
    id: run.id,
    createdAt: run.createdAt,
    status: run.status,
    nomes: ('arquivos' in run ? run.arquivos : [run.arquivo]).map((arquivo) => arquivo.name),
  }))
}

export function getDashboardResumo(): DashboardResumo {
  const clientes = clientService.list()
  const todas = clientes.flatMap((cliente) =>
    MODULOS.flatMap(({ nome, historico }) =>
      execucoes(historico, cliente.id).map((run) => ({ ...run, cliente: cliente.nome, modulo: nome })),
    ),
  )

  return {
    clientes: clientes.length,
    processamentos: todas.length,
    arquivos: todas.reduce((total, run) => total + run.nomes.length, 0),
    clientesComAtencao: clientes.filter((cliente) =>
      MODULOS.some(({ historico }) => ['erro', 'atencao'].includes(historico.listStatusForClient(cliente.id))),
    ).length,
    recentes: todas
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, LIMITE_RECENTES)
      .map(({ id, nomes, cliente, modulo, status, createdAt }) => ({
        id,
        arquivos: nomes.join(', '),
        cliente,
        modulo,
        status: status === 'completed' ? 'done' : 'error',
        createdAt,
      })),
  }
}
