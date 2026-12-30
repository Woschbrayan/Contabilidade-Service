import { AlertTriangle, Building2, FileCheck2, History } from 'lucide-react'
import { useState } from 'react'

import { DataTable } from '@/components/DataTable'
import { MetricCard } from '@/components/MetricCard'
import { StatusBadge } from '@/components/StatusBadge'
import { getDashboardResumo, type ProcessamentoRecente } from '@/services/dashboardService'

export function DashboardPage() {
  const [resumo] = useState(getDashboardResumo)

  return (
    <div className="mx-auto max-w-[1280px] space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-fos-text sm:text-3xl">Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm text-fos-muted">
          Resumo dos clientes e dos arquivos processados neste navegador.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Clientes" value={resumo.clientes.toLocaleString('pt-BR')} icon={Building2} />
        <MetricCard label="Processamentos" value={resumo.processamentos.toLocaleString('pt-BR')} icon={History} />
        <MetricCard label="Arquivos lidos" value={resumo.arquivos.toLocaleString('pt-BR')} icon={FileCheck2} />
        <MetricCard
          label="Clientes para revisar"
          value={resumo.clientesComAtencao.toLocaleString('pt-BR')}
          trend={resumo.clientesComAtencao > 0 ? 'Último processamento com erro ou divergência' : undefined}
          trendTone="warn"
          icon={AlertTriangle}
        />
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-fos-text">Processamentos recentes</h2>
        <DataTable<ProcessamentoRecente>
          empty="Nenhum arquivo processado ainda. Escolha um módulo no menu para começar."
          getRowKey={(row) => row.id}
          columns={[
            { key: 'arquivos', header: 'Arquivos', className: 'font-medium text-fos-text' },
            { key: 'cliente', header: 'Cliente' },
            { key: 'modulo', header: 'Módulo' },
            { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            { key: 'createdAt', header: 'Data', render: (row) => new Date(row.createdAt).toLocaleString('pt-BR') },
          ]}
          rows={resumo.recentes}
        />
      </section>
    </div>
  )
}
