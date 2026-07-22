import { motion } from 'framer-motion'
import { CircleDollarSign } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { tributacaoLabel } from '@/pages/clients/clientLabels'
import { clientService } from '@/services/clientService'
import { taxRecoveryHistoryService } from '@/services/taxRecoveryHistoryService'
import type { Client } from '@/types/client'
import { TRIBUTACAO_OPTIONS } from '@/types/client'
import type { TaxRecoveryListStatus } from '@/types/taxRecovery'
import { formatDateBR } from '@/utils/dates'
import { maskCpfCnpj, onlyDigits } from '@/utils/masks'
import { cn } from '@/utils/cn'

const STATUS_FILTERS: { value: TaxRecoveryListStatus | 'todos'; label: string }[] = [
  { value: 'todos', label: 'Todos os status' },
  { value: 'sem_processamento', label: 'Sem processamento' },
  { value: 'sucesso', label: 'Em dia / Sucesso' },
  { value: 'atencao', label: 'Atenção / revisões' },
  { value: 'erro', label: 'Erro na última execução' },
]

function statusMeta(s: TaxRecoveryListStatus): { label: string; className: string } {
  switch (s) {
    case 'sem_processamento':
      return {
        label: 'Sem processamento',
        className: 'border-fos-queue-border bg-fos-queue-bg text-fos-muted',
      }
    case 'sucesso':
      return {
        label: 'Operacional',
        className: 'border-fos-done-border bg-fos-done-bg text-fos-done-text',
      }
    case 'atencao':
      return {
        label: 'Revisar',
        className: 'border border-fos-warning/50 bg-fos-warning/15 text-fos-warning',
      }
    case 'erro':
      return {
        label: 'Erro',
        className: 'border-fos-err-border bg-fos-err-bg text-fos-err-text',
      }
  }
}

export function TaxRecoveryListPage() {
  const [q, setQ] = useState('')
  const [tribFilter, setTribFilter] = useState<string>('todos')
  const [statusFilter, setStatusFilter] = useState<TaxRecoveryListStatus | 'todos'>('todos')

  const clients = useMemo(() => clientService.list(), [])

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase()
    const qDigits = onlyDigits(q)
    return clients.filter((c) => {
      if (tribFilter !== 'todos' && c.tributacao !== tribFilter) return false
      const st = taxRecoveryHistoryService.listStatusForClient(c.id)
      if (statusFilter !== 'todos' && st !== statusFilter) return false
      if (!qq) return true
      if (c.nome.toLowerCase().includes(qq)) return true
      if (qDigits && c.cnpj.includes(qDigits)) return true
      return maskCpfCnpj(c.cnpj).includes(q)
    })
  }, [clients, q, tribFilter, statusFilter])

  const tribOptions = [
    { value: 'todos', label: 'Todas as tributações' },
    ...TRIBUTACAO_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
  ]

  return (
    <div className="mx-auto max-w-[1200px] space-y-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-fos-dim">
          Automação fiscal
        </p>
        <h1 className="mt-2 flex items-center gap-3 text-2xl font-bold tracking-tight text-fos-text sm:text-3xl">
          <span className="flex size-10 items-center justify-center rounded-xl border border-fos-border bg-fos-surface text-fos-purple-light">
            <CircleDollarSign className="size-5" strokeWidth={1.75} />
          </span>
          Recuperação Tributária
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-fos-muted">
          Selecione um cliente, envie SPED, NF-e, planilhas, ZIP/RAR ou qualquer arquivo — o motor simulado extrai ICMS, PIS/COFINS,
          valida inconsistências e gera relatório de créditos recuperáveis.
        </p>
      </motion.div>

      <Card className="space-y-4 p-5 sm:p-6">
        <div className="grid gap-4 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Input
              label="Busca em tempo real"
              name="search"
              placeholder="Nome, razão social ou CNPJ…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select
            label="Tributação"
            name="tributacao"
            value={tribFilter}
            onChange={(e) => setTribFilter(e.target.value)}
            options={tribOptions}
          />
          <Select
            label="Status"
            name="status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as TaxRecoveryListStatus | 'todos')
            }
            options={[...STATUS_FILTERS]}
          />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((c, i) => (
          <ClientRecoveryCard key={c.id} client={c} index={i} />
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-fos-muted">
          Nenhum cliente corresponde aos filtros. Ajuste a busca ou cadastre clientes em «Clientes».
        </p>
      ) : null}
    </div>
  )
}

function ClientRecoveryCard({ client, index }: { client: Client; index: number }) {
  const st = taxRecoveryHistoryService.listStatusForClient(client.id)
  const last = taxRecoveryHistoryService.getLastRun(client.id)
  const meta = statusMeta(st)
  const lastLabel = last
    ? new Date(last.createdAt).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <Link to={`/recuperacao-tributaria/${client.id}`} className="group block h-full">
        <Card className="h-full border border-fos-border/90 p-5 transition-colors group-hover:border-fos-purple/45 group-hover:shadow-[0_0_40px_-20px_rgba(124,58,237,0.45)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-fos-text group-hover:text-fos-purple-light">
                {client.nome}
              </p>
              <p className="mt-1 font-mono text-xs text-fos-muted">{maskCpfCnpj(client.cnpj)}</p>
            </div>
            <span
              className={cn(
                'shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                meta.className,
              )}
            >
              {meta.label}
            </span>
          </div>
          <div className="mt-4 space-y-2 border-t border-fos-border/60 pt-4 text-xs">
            <div className="flex justify-between gap-2 text-fos-dim">
              <span>Tributação</span>
              <span className="text-right font-medium text-fos-muted">
                {tributacaoLabel(client.tributacao)}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-fos-dim">
              <span>Último processamento</span>
              <span className="text-right font-medium text-fos-text">{lastLabel}</span>
            </div>
            <div className="flex justify-between gap-2 text-fos-dim">
              <span>Período levantamento</span>
              <span className="text-right font-medium text-fos-muted">
                {formatDateBR(client.inicioLevantamento)} – {formatDateBR(client.finalLevantamento)}
              </span>
            </div>
          </div>
          <p className="mt-4 text-[11px] font-medium uppercase tracking-wider text-fos-purple-light">
            Abrir área de processamento →
          </p>
        </Card>
      </Link>
    </motion.div>
  )
}
