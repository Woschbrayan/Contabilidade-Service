import { beforeEach, expect, it } from 'vitest'

import { clientService } from '@/services/clientService'
import { getDashboardResumo } from '@/services/dashboardService'
import { icmsExclusaoHistoryService } from '@/services/icmsExclusaoHistoryService'
import type { IcmsExclusaoRun } from '@/types/icmsExclusaoPisSped'

beforeEach(() => localStorage.clear())

const run = (clientId: string, status: IcmsExclusaoRun['status']): IcmsExclusaoRun => ({
  id: crypto.randomUUID(),
  clientId,
  createdAt: new Date().toISOString(),
  userName: 'Ana',
  userEmail: 'ana@example.com',
  arquivos: [{ name: 'jan.txt', size: 1 }],
  status,
  report: null,
})

it('deletes a client and its history', () => {
  const [client] = clientService.list()
  icmsExclusaoHistoryService.appendRun(run(client.id, 'completed'))

  expect(clientService.delete(client.id)).toBe(true)
  expect(clientService.list()).toEqual([])
  expect(icmsExclusaoHistoryService.listByClient(client.id)).toEqual([])
})

it('shows only real numbers on the dashboard', () => {
  const [client] = clientService.list()
  expect(getDashboardResumo()).toMatchObject({ clientes: 1, processamentos: 0, arquivos: 0, clientesComAtencao: 0, recentes: [] })

  icmsExclusaoHistoryService.appendRun(run(client.id, 'failed'))
  expect(getDashboardResumo()).toMatchObject({
    processamentos: 1,
    arquivos: 1,
    clientesComAtencao: 1,
    recentes: [{ arquivos: 'jan.txt', cliente: client.nome, status: 'error' }],
  })
})
