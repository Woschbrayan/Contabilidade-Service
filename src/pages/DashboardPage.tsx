import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Building2,
  Clock3,
  FileCheck2,
} from 'lucide-react'

import { DataTable } from '@/components/DataTable'
import { MetricCard } from '@/components/MetricCard'
import { StatusBadge } from '@/components/StatusBadge'
import type { ProcessStatus } from '@/components/StatusBadge'

type Row = {
  file: string
  client: string
  type: string
  status: ProcessStatus
  date: string
}

const ROWS: Row[] = [
  {
    file: 'sped_efd_mai2026.txt',
    client: 'Horizonte Distribuidora',
    type: 'SPED EFD',
    status: 'processing',
    date: '06/05/2026 09:14',
  },
  {
    file: 'lote_nfe_019.zip',
    client: 'Vértice Serviços',
    type: 'NF-e',
    status: 'validating',
    date: '06/05/2026 09:02',
  },
  {
    file: 'ecf_consolidado.xlsx',
    client: 'Atlas Tech',
    type: 'ECF',
    status: 'queue',
    date: '06/05/2026 08:51',
  },
  {
    file: 'obrigacoes_abril.xml',
    client: 'Lótus Holding',
    type: 'Obrigações',
    status: 'done',
    date: '05/05/2026 22:40',
  },
  {
    file: 'import_rps_batch.csv',
    client: 'Neo Capital',
    type: 'RPS',
    status: 'error',
    date: '05/05/2026 19:08',
  },
]

export function DashboardPage() {
  return (
    <div className="mx-auto max-w-[1280px] space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-fos-dim">
          Visão geral
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-fos-text sm:text-3xl">
          Dashboard
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-fos-muted">
          Monitore filas, validações e entregas com transparência enterprise — a FiscalOS orquestra
          o ciclo fiscal com automação confiável.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.45 }}
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Arquivos processados"
          value="1.284"
          trend="+12,4% vs. semana anterior"
          trendTone="up"
          icon={FileCheck2}
        />
        <MetricCard
          label="Processamentos pendentes"
          value="37"
          trend="3 priorizados pelo motor de regras"
          trendTone="warn"
          icon={Clock3}
          accent
        />
        <MetricCard
          label="Clientes ativos"
          value="86"
          trend="SLA médio 2h12"
          trendTone="neutral"
          icon={Building2}
        />
        <MetricCard
          label="Inconsistências"
          value="09"
          trend="2 exigem revisão manual"
          trendTone="down"
          icon={AlertTriangle}
        />
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="space-y-4"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-fos-text">Processamentos recentes</h2>
            <p className="text-sm text-fos-muted">Últimos jobs orquestrados pelo motor FiscalOS.</p>
          </div>
          <span className="text-[11px] font-medium uppercase tracking-wider text-fos-dim">
            Tempo real · mock
          </span>
        </div>

        <DataTable<Row>
          columns={[
            { key: 'file', header: 'Arquivo', className: 'font-medium text-fos-text' },
            { key: 'client', header: 'Cliente' },
            { key: 'type', header: 'Tipo', className: 'font-mono text-xs text-fos-muted' },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'date',
              header: 'Data',
              className: 'text-fos-muted text-xs sm:text-sm',
            },
          ]}
          rows={ROWS}
        />
      </motion.section>
    </div>
  )
}
