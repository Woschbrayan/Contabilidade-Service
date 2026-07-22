import { motion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { Plus, Users } from 'lucide-react'

import { ClientRowActionsMenu } from '@/components/ClientRowActionsMenu'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DataTable } from '@/components/DataTable'
import { tributacaoLabel } from '@/pages/clients/clientLabels'
import { clientService } from '@/services/clientService'
import type { Client } from '@/types/client'
import { formatDateBR } from '@/utils/dates'
import { maskCpfCnpj } from '@/utils/masks'

function formatCnpj(digits: string): string {
  return maskCpfCnpj(digits)
}

export function ClientsListPage() {
  const location = useLocation()
  const [rev, setRev] = useState(0)
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const rows = useMemo(() => {
    void location.pathname
    void location.key
    void rev
    return clientService.list()
  }, [location.pathname, location.key, rev])

  const tableRows: Record<string, unknown>[] = useMemo(
    () => rows as unknown as Record<string, unknown>[],
    [rows],
  )

  return (
    <div className="mx-auto max-w-[1200px] space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-fos-dim">Carteira</p>
          <h1 className="mt-2 flex items-center gap-3 text-2xl font-bold tracking-tight text-fos-text sm:text-3xl">
            <span className="flex size-10 items-center justify-center rounded-xl border border-fos-border bg-fos-surface text-fos-purple-light">
              <Users className="size-5" strokeWidth={1.75} />
            </span>
            Clientes
          </h1>
          <p className="mt-2 max-w-xl text-sm text-fos-muted">
            Cadastro completo com dados fiscais, contrato, exclusões e período de levantamento. Os dados
            ficam no navegador até integrarmos a API.
          </p>
        </div>
        <Link to="/clientes/novo">
          <Button type="button" className="w-full sm:w-auto">
            <Plus className="size-4" strokeWidth={2} />
            Novo cliente
          </Button>
        </Link>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <Card className="overflow-hidden p-0">
          <DataTable<Record<string, unknown>>
            getRowKey={(row) => String((row as Client).id)}
            columns={[
              {
                key: 'nome',
                header: 'Cliente',
                className: 'min-w-[200px] font-medium text-fos-text',
              },
              {
                key: 'cnpj',
                header: 'CNPJ',
                className: 'whitespace-nowrap font-mono text-xs text-fos-muted',
                render: (row) => formatCnpj((row as Client).cnpj),
              },
              {
                key: 'dataIngresso',
                header: 'Ingresso',
                className: 'whitespace-nowrap text-fos-muted',
                render: (row) => formatDateBR((row as Client).dataIngresso),
              },
              {
                key: 'contratoPercentual',
                header: 'Contrato',
                render: (row) => `${(row as Client).contratoPercentual}%`,
              },
              {
                key: 'tributacao',
                header: 'Tributação',
                className: 'text-fos-muted',
                render: (row) => tributacaoLabel((row as Client).tributacao),
              },
              {
                key: 'contratado',
                header: 'Contratado',
                render: (row) =>
                  (row as Client).contratado === 'sim' ? (
                    <span className="inline-flex rounded-full border border-fos-done-border bg-fos-done-bg px-2.5 py-0.5 text-xs font-medium text-fos-done-text">
                      Sim
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full border border-fos-queue-border bg-fos-queue-bg px-2.5 py-0.5 text-xs font-medium text-fos-muted">
                      Não
                    </span>
                  ),
              },
              {
                key: 'actions',
                header: '',
                className: 'w-14 text-right',
                render: (row) => {
                  const c = row as Client
                  return (
                    <ClientRowActionsMenu
                      client={c}
                      isOpen={menuOpenId === c.id}
                      onToggle={() =>
                        setMenuOpenId((cur) => (cur === c.id ? null : c.id))
                      }
                      onClose={() => setMenuOpenId(null)}
                      onDeleted={() => setRev((x) => x + 1)}
                    />
                  )
                },
              },
            ]}
            rows={tableRows}
            empty="Nenhum cliente cadastrado. Clique em «Novo cliente» para começar."
          />
        </Card>
      </motion.div>
    </div>
  )
}
