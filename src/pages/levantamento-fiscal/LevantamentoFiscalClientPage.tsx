import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Briefcase,
  FileWarning,
  History,
  Loader2,
  Trash2,
  Zap,
} from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { LevantamentoReportPanel } from '@/components/fiscal-survey/LevantamentoReportPanel'
import { TaxRecoveryDropzone } from '@/components/tax-recovery/TaxRecoveryDropzone'
import { SimulatedDataNotice } from '@/components/SimulatedDataNotice'
import { TaxRecoveryProcessingOverlay } from '@/components/tax-recovery/TaxRecoveryProcessingOverlay'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { tributacaoLabel } from '@/pages/clients/clientLabels'
import { useAuth } from '@/hooks/useAuth'
import { useSimulatedFiscalSurveyProcessing } from '@/hooks/useSimulatedFiscalSurveyProcessing'
import { clientService } from '@/services/clientService'
import { levantamentoHistoryService } from '@/services/levantamentoHistoryService'
import type { FiscalSurveyReport, FiscalSurveyRun } from '@/types/fiscalSurvey'
import type { TaxDocKind } from '@/types/taxRecovery'
import { taxDocTypeLabel, detectTaxDocType, validateTaxUpload } from '@/utils/taxDocDetection'
import { buildMockFiscalSurveyReport } from '@/utils/fiscalSurveyMockReport'
import { formatDateBR } from '@/utils/dates'
import { maskCpfCnpj } from '@/utils/masks'
import { cn } from '@/utils/cn'

type StagedFile = {
  id: string
  file: File
  progress: number
  status: 'uploading' | 'ready' | 'error'
  detectedType: TaxDocKind
  label: string
  error?: string
}

function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `s_${Math.random().toString(36).slice(2)}`
}

export function LevantamentoFiscalClientPage() {
  const { clientId } = useParams<{ clientId: string }>()
  const nav = useNavigate()
  const { user } = useAuth()
  const client = clientId ? clientService.getById(clientId) : undefined

  const [staged, setStaged] = useState<StagedFile[]>([])
  const [currentReport, setCurrentReport] = useState<FiscalSurveyReport | null>(null)
  const [histRev, setHistRev] = useState(0)
  const [banner, setBanner] = useState<string | null>(null)

  const proc = useSimulatedFiscalSurveyProcessing()

  const history = useMemo(() => {
    void histRev
    return clientId ? levantamentoHistoryService.listByClient(clientId) : []
  }, [clientId, histRev])

  const addFiles = useCallback((files: File[]) => {
    setBanner(null)
    for (const file of files) {
      const v = validateTaxUpload(file)
      const id = randomId()
      const kind = detectTaxDocType(file.name, file.type)
      if (!v.ok) {
        setStaged((s) => [
          ...s,
          {
            id,
            file,
            progress: 0,
            status: 'error',
            detectedType: kind,
            label: taxDocTypeLabel(kind),
            error: v.message,
          },
        ])
        continue
      }
      setStaged((s) => [
        ...s,
        {
          id,
          file,
          progress: 0,
          status: 'uploading',
          detectedType: kind,
          label: taxDocTypeLabel(kind),
        },
      ])
      window.setTimeout(() => {
        setStaged((s) =>
          s.map((row) =>
            row.id === id ? { ...row, progress: 100, status: 'ready' } : row,
          ),
        )
      }, 400 + Math.random() * 400)
    }
  }, [])

  async function startProcessing() {
    if (!client || !user) return
    const ready = staged.filter((s) => s.status === 'ready')
    if (ready.length === 0) {
      setBanner('Adicione ao menos um arquivo válido para processar.')
      return
    }
    setBanner(null)
    setCurrentReport(null)
    await proc.run(ready.length)
    const report = buildMockFiscalSurveyReport(
      client,
      ready.map((r) => ({ name: r.file.name, detectedType: r.detectedType })),
    )
    const run: FiscalSurveyRun = {
      id: randomId(),
      clientId: client.id,
      createdAt: new Date().toISOString(),
      userName: user.name,
      userEmail: user.email,
      files: ready.map((r) => ({
        name: r.file.name,
        size: r.file.size,
        detectedType: r.detectedType,
        label: r.label,
      })),
      status: 'completed',
      report,
    }
    levantamentoHistoryService.appendRun(run)
    setCurrentReport(report)
    setStaged([])
    setHistRev((x) => x + 1)
  }

  function removeStaged(id: string) {
    setStaged((s) => s.filter((x) => x.id !== id))
  }

  if (!clientId || !client) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-fos-muted">Cliente não encontrado.</p>
        <Link to="/levantamento-fiscal" className="mt-4 inline-block text-sm text-fos-purple-light">
          Voltar à listagem
        </Link>
      </div>
    )
  }

  const readyCount = staged.filter((s) => s.status === 'ready').length

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-12">
      <TaxRecoveryProcessingOverlay
        open={proc.running}
        progress={proc.progress}
        phaseLabel={proc.phaseLabel}
        etaSec={proc.etaSec}
        filesProcessed={proc.filesProcessed}
        totalFiles={proc.totalFiles}
        title="Levantamento fiscal em andamento"
        subtitle="Lendo documentos, classificando movimentação e consolidando tributos por período — não feche esta janela."
      />

      <SimulatedDataNotice />

      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        <Link
          to="/levantamento-fiscal"
          className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-fos-muted transition-colors hover:text-fos-purple-light"
        >
          <ArrowLeft className="size-3.5" />
          Lista de clientes
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-fos-text sm:text-3xl">
              Levantamento fiscal
            </h1>
            <p className="mt-1 text-lg font-semibold text-fos-text">{client.nome}</p>
            <p className="mt-1 font-mono text-sm text-fos-muted">{maskCpfCnpj(client.cnpj)}</p>
          </div>
          <Button type="button" variant="outline" onClick={() => nav(`/clientes/${client.id}/editar`)}>
            <Briefcase className="size-4" />
            Ficha cadastral
          </Button>
        </div>
      </motion.div>

      <Card className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,1fr)] lg:items-start">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-fos-text">Perfil tributário</h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-fos-dim">Tributação</dt>
              <dd className="font-medium text-fos-text">{tributacaoLabel(client.tributacao)}</dd>
            </div>
            <div>
              <dt className="text-xs text-fos-dim">Contrato</dt>
              <dd className="font-medium text-fos-text">{client.contratoPercentual}%</dd>
            </div>
            <div>
              <dt className="text-xs text-fos-dim">Exclusão PIS/Cofins</dt>
              <dd className="font-medium capitalize text-fos-muted">{client.exclusaoPisCofins}</dd>
            </div>
            <div>
              <dt className="text-xs text-fos-dim">Exclusão ICMS</dt>
              <dd className="font-medium capitalize text-fos-muted">{client.exclusaoIcms}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-fos-dim">Período do levantamento</dt>
              <dd className="font-medium text-fos-text">
                {formatDateBR(client.inicioLevantamento)} a {formatDateBR(client.finalLevantamento)} ·{' '}
                {client.quantidadeMeses} meses
              </dd>
            </div>
          </dl>
        </div>
        <div className="min-w-0 space-y-3 rounded-xl border border-fos-border/60 bg-fos-navy/15 p-4">
          <h2 className="text-sm font-semibold text-fos-text">Envio de documentos</h2>
          <TaxRecoveryDropzone
            onPick={addFiles}
            disabled={proc.running}
            className="[&_label]:py-8"
          />
          {banner ? (
            <p className="rounded-lg border border-fos-warning/35 bg-fos-warning/10 px-3 py-2 text-xs font-medium text-fos-warning">
              {banner}
            </p>
          ) : null}
          {staged.length > 0 ? (
            <Card className="max-h-48 divide-y divide-fos-border/80 overflow-y-auto p-0">
              {staged.map((row) => (
                <div key={row.id} className="flex items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-fos-text">{row.file.name}</p>
                    <p className="text-xs text-fos-dim">
                      {row.label} · {(row.file.size / 1024).toFixed(1)} KB
                    </p>
                    {row.error ? (
                      <p className="mt-1 flex items-center gap-1 text-xs text-fos-error">
                        <FileWarning className="size-3 shrink-0" />
                        {row.error}
                      </p>
                    ) : null}
                    {row.status === 'uploading' ? (
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-fos-navy/60">
                        <div
                          className="h-full rounded-full bg-fos-purple transition-all"
                          style={{ width: `${row.progress}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    className="!size-8 shrink-0 !p-0 text-fos-dim"
                    aria-label="Remover"
                    onClick={() => removeStaged(row.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </Card>
          ) : null}
          <Button
            type="button"
            className="w-full gap-2"
            disabled={proc.running || readyCount === 0}
            onClick={() => void startProcessing()}
          >
            {proc.running ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Zap className="size-4" />
            )}
            Processar levantamento
          </Button>
        </div>
      </Card>

      <section className="space-y-4">
        {currentReport ? (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <LevantamentoReportPanel report={currentReport} clientName={client.nome} />
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() => setCurrentReport(null)}
            >
              Novo levantamento (limpar relatório na tela)
            </Button>
          </motion.div>
        ) : (
          <>
            <h2 className="text-sm font-semibold text-fos-text">Relatório do período</h2>
            <div className="rounded-2xl border border-dashed border-fos-border/80 bg-fos-surface/40 px-6 py-14 text-center text-sm text-fos-muted">
              O relatório consolidado (resumo, movimentação, totais tributários e visão mensal) aparecerá aqui
              após o processamento.
            </div>
          </>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2 text-fos-text">
          <History className="size-4 text-fos-purple-light" />
          <h2 className="text-sm font-semibold">Histórico no prontuário</h2>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-fos-muted">Nenhum levantamento registrado ainda.</p>
        ) : (
          <ul className="space-y-2">
            {history.map((run) => (
              <li key={run.id}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-fos-text">
                        {new Date(run.createdAt).toLocaleString('pt-BR')}
                      </p>
                      <p className="text-xs text-fos-dim">
                        Por {run.userName} · {run.userEmail}
                      </p>
                      <p className="mt-2 text-xs text-fos-muted">
                        {run.files.length} arquivo(s): {run.files.map((f) => f.name).join(', ')}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase',
                        run.status === 'completed'
                          ? 'border-fos-done-border bg-fos-done-bg text-fos-done-text'
                          : 'border-fos-err-border bg-fos-err-bg text-fos-err-text',
                      )}
                    >
                      {run.status === 'completed' ? 'Concluído' : 'Falhou'}
                    </span>
                  </div>
                  {run.report ? (
                    <Button
                      type="button"
                      variant="ghost"
                      className="mt-3 !h-auto !justify-start !px-0 text-xs text-fos-purple-light"
                      onClick={() => setCurrentReport(run.report)}
                    >
                      Ver este relatório na tela
                    </Button>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
