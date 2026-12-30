import { motion } from 'framer-motion'
import { ArrowLeft, FileWarning, Loader2, Trash2, Zap } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { EfdContribAuditDropzone } from '@/components/efd-contrib-audit/EfdContribAuditDropzone'
import { EfdContribAuditReportPanel } from '@/components/efd-contrib-audit/EfdContribAuditReportPanel'
import { TaxRecoveryProcessingOverlay } from '@/components/tax-recovery/TaxRecoveryProcessingOverlay'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useAuth } from '@/hooks/useAuth'
import { tributacaoLabel } from '@/pages/clients/clientLabels'
import { clientService } from '@/services/clientService'
import { efdContribAuditHistoryService } from '@/services/efdContribAuditHistoryService'
import { icmsConfrontoApiService } from '@/services/icmsConfrontoApiService'
import { icmsExclusaoHistoryService } from '@/services/icmsExclusaoHistoryService'
import type { EfdConfrontoIcmsInfo, EfdContribAuditReport, EfdContribAuditRun } from '@/types/efdContribAudit'
import { validateEfdContribUpload } from '@/utils/efdContribImportValidation'
import { mergeEfdContribParseResults, parseEfdContribAuditFromSpedAsync } from '@/utils/efdContribAuditParser'
import { buildEfdContribAuditReport, slimEfdContribAuditReportForStorage } from '@/utils/efdContribAuditReportBuilder'
import { formatDateBR } from '@/utils/dates'
import { maskCpfCnpj } from '@/utils/masks'

type Staged = {
  id: string
  file: File
  progress: number
  status: 'uploading' | 'ready' | 'error'
  label: string
  error?: string
}

function rid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `x_${Math.random().toString(36).slice(2)}`
}

function icmsMapByPeriodo(clientId: string): Record<string, number> {
  const run = icmsExclusaoHistoryService.getLastRun(clientId)
  const map: Record<string, number> = {}
  const meses = run?.report?.consolidadoPorMes ?? []
  for (const m of meses) map[m.mesKey] = (map[m.mesKey] ?? 0) + m.totalIcms
  return map
}

async function resolveIcmsMap(
  clientId: string,
  periodos: string[],
): Promise<{ map: Record<string, number>; info: EfdConfrontoIcmsInfo }> {
  const local = icmsMapByPeriodo(clientId)
  const lastIcmsRun = icmsExclusaoHistoryService.getLastRun(clientId)
  const apiEnabled = icmsConfrontoApiService.isEnabled()

  if (!apiEnabled) {
    const values = periodos.map((p) => ({
      periodo: p,
      valorIcms: local[p] ?? 0,
      origem: (local[p] ?? 0) > 0 ? ('local' as const) : ('ausente' as const),
    }))
    return {
      map: local,
      info: {
        apiEnabled: false,
        modo: 'local',
        periodosSolicitados: periodos,
        valores: values,
        ultimaExecucaoExclusaoIcms: lastIcmsRun
          ? {
              runId: lastIcmsRun.id,
              createdAt: lastIcmsRun.createdAt,
              totalArquivos: lastIcmsRun.arquivos.length,
            }
          : undefined,
        observacoes: ['Confronto usando histórico local (API de banco desativada).'],
      },
    }
  }

  const db = await icmsConfrontoApiService.fetchClientPeriodsDetailed(clientId, periodos)
  const dbMap = db.values
  const merged = { ...local, ...dbMap }
  const dbByPeriod = Object.fromEntries(db.entries.map((e) => [e.period, e]))
  const valores = periodos.map((p) => {
    if (p in dbMap) {
      return {
        periodo: p,
        valorIcms: dbMap[p] ?? 0,
        origem: 'banco' as const,
        dbUpdatedAt: dbByPeriod[p]?.updatedAt,
        dbSourceRunId: dbByPeriod[p]?.sourceRunId,
      }
    }
    if (p in local) {
      return {
        periodo: p,
        valorIcms: local[p] ?? 0,
        origem: 'local' as const,
      }
    }
    return { periodo: p, valorIcms: 0, origem: 'ausente' as const }
  })
  const hasDb = Object.keys(dbMap).length > 0
  const hasLocal = Object.keys(local).length > 0
  const modo = hasDb && hasLocal ? 'hibrido' : hasDb ? 'banco' : hasLocal ? 'local' : 'indisponivel'
  const observacoes: string[] = []
  if (!hasDb) observacoes.push('API de banco ativa, mas sem ICMS encontrado para os períodos consultados.')
  const semIcms = valores.filter((v) => v.valorIcms <= 0).map((v) => v.periodo)
  if (semIcms.length > 0) observacoes.push(`Períodos sem ICMS para confronto: ${semIcms.join(', ')}.`)
  return {
    map: merged,
    info: {
      apiEnabled: true,
      modo,
      periodosSolicitados: periodos,
      valores,
      ultimaExecucaoExclusaoIcms: lastIcmsRun
        ? {
            runId: lastIcmsRun.id,
            createdAt: lastIcmsRun.createdAt,
            totalArquivos: lastIcmsRun.arquivos.length,
          }
        : undefined,
      observacoes,
    },
  }
}

export function EfdContribAuditClientPage() {
  const { clientId } = useParams<{ clientId: string }>()
  const { user } = useAuth()
  const client = clientId ? clientService.getById(clientId) : undefined

  const [staged, setStaged] = useState<Staged[]>([])
  const [report, setReport] = useState<EfdContribAuditReport | null>(null)
  const [banner, setBanner] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [busyProgress, setBusyProgress] = useState(0)
  const [busyPhase, setBusyPhase] = useState('')
  const [busyEtaSec, setBusyEtaSec] = useState(0)
  const [busyFiles, setBusyFiles] = useState({ done: 0, total: 1 })
  const reportAnchorRef = useRef<HTMLDivElement>(null)

  const addFiles = useCallback((files: File[]) => {
    setBanner(null)
    for (const file of files) {
      const v = validateEfdContribUpload(file)
      const id = rid()
      if (!v.ok) {
        setStaged((s) => [...s, { id, file, progress: 0, status: 'error', label: 'EFD', error: v.message }])
        continue
      }
      setStaged((s) => [...s, { id, file, progress: 100, status: 'ready', label: 'EFD Contribuições .txt' }])
    }
  }, [])

  async function processar() {
    if (!client) return
    if (!user) {
      setBanner('Sessão inválida ou expirada. Faça login novamente e tente processar.')
      return
    }
    const ready = staged.filter((s) => s.status === 'ready')
    if (ready.length === 0) {
      setBanner('Inclua ao menos um .txt da EFD Contribuições.')
      return
    }

    setBanner(null)
    setReport(null)
    const bytes = ready.reduce((a, r) => a + r.file.size, 0)
    const etaGuess = Math.max(12, Math.min(220, Math.ceil(bytes / (768 * 1024))))
    setBusy(true)
    setBusyProgress(2)
    setBusyPhase('Lendo arquivos .txt da EFD Contribuições…')
    setBusyEtaSec(etaGuess)
    setBusyFiles({ done: 0, total: ready.length })

    try {
      await new Promise<void>((r) => setTimeout(r, 0))
      const total = ready.length
      setBusyPhase('Lendo e analisando arquivo 1…')
      let merged = await parseEfdContribAuditFromSpedAsync(await ready[0].file.text(), ready[0].file.name, {
        onLineProgress: (f) => {
          const p = ((0 + f) / total) * 82 + 5
          setBusyProgress(Math.min(90, Math.round(p)))
          setBusyEtaSec(Math.max(0, Math.round(etaGuess * (1 - (0 + f) / total))))
        },
      })
      setBusyFiles({ done: 1, total })
      setBusyProgress(Math.round((1 / total) * 82 + 5))

      for (let i = 1; i < total; i++) {
        setBusyPhase(`Lendo e analisando arquivo ${i + 1} de ${total}…`)
        await new Promise<void>((r) => setTimeout(r, 0))
        const next = await parseEfdContribAuditFromSpedAsync(await ready[i].file.text(), ready[i].file.name, {
          onLineProgress: (f) => {
            const p = ((i + f) / total) * 82 + 5
            setBusyProgress(Math.min(92, Math.round(p)))
            setBusyEtaSec(Math.max(0, Math.round(etaGuess * (1 - (i + f) / total))))
          },
        })
        merged = mergeEfdContribParseResults(merged, next)
        setBusyFiles({ done: i + 1, total })
      }

      setBusyPhase('Consolidando decisões tributárias…')
      setBusyProgress(93)
      setBusyEtaSec(5)
      const periodos = [...new Set(merged.itens.map((x) => x.periodo).filter(Boolean))]
      const resolvedIcms = await resolveIcmsMap(client.id, periodos)
      const rep = buildEfdContribAuditReport(
        client,
        merged,
        ready.map((r) => r.file.name),
        resolvedIcms.map,
        resolvedIcms.info,
      )

      setReport(rep)
      setBusyProgress(100)
      setBusyPhase('Concluído')
      setBusyEtaSec(0)
      setStaged([])
      requestAnimationFrame(() => reportAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))

      const run: EfdContribAuditRun = {
        id: rid(),
        clientId: client.id,
        createdAt: new Date().toISOString(),
        userName: user.name,
        userEmail: user.email,
        arquivos: ready.map((r) => ({ name: r.file.name, size: r.file.size })),
        status: 'completed',
        report: slimEfdContribAuditReportForStorage(rep),
      }
      const saved = efdContribAuditHistoryService.appendRun(run)
      if (!saved) {
        setBanner('Relatório exibido, mas o histórico não pôde ser salvo no navegador. Exporte CSV/JSON.')
      }
    } catch (e) {
      console.error(e)
      setBanner(`Falha ao processar a EFD${e instanceof Error ? `: ${e.message}` : ''}.`)
    } finally {
      setBusy(false)
      setBusyProgress(0)
      setBusyPhase('')
      setBusyEtaSec(0)
    }
  }

  function removeStaged(id: string) {
    setStaged((s) => s.filter((x) => x.id !== id))
  }

  if (!clientId || !client) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-fos-muted">Cliente não encontrado.</p>
        <Link to="/auditoria-efd-contribuicoes" className="mt-4 inline-block text-sm text-fos-purple-light">
          Voltar
        </Link>
      </div>
    )
  }

  const readyN = staged.filter((s) => s.status === 'ready').length

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-12 print:max-w-none print:space-y-0 print:pb-0">
      <div className="print:hidden">
        <TaxRecoveryProcessingOverlay
          open={busy}
          progress={busyProgress}
          phaseLabel={busyPhase || 'Preparando…'}
          etaSec={busyEtaSec}
          filesProcessed={busyFiles.done}
          totalFiles={busyFiles.total}
          title="Auditoria EFD Contribuições — processamento"
          subtitle="Lendo M200/M600 e sub-registros M210/M220/M610/M620 para decisões de diferença de base e confronto ICMS."
        />
      </div>

      <div className="print:hidden space-y-6">
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <Link to="/auditoria-efd-contribuicoes" className="inline-flex items-center gap-2 text-xs font-medium text-fos-muted hover:text-fos-purple-light">
            <ArrowLeft className="size-3.5" />
            Lista
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-fos-text sm:text-3xl">Auditoria EFD Contribuições (M200/M600)</h1>
            <p className="mt-2 text-lg font-semibold leading-snug text-fos-text">{client.nome}</p>
            <p className="mt-1 font-mono text-sm text-fos-muted">{maskCpfCnpj(client.cnpj)}</p>
          </div>
        </motion.div>

        <Card flat className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,1fr)] lg:items-start">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-fos-text">Contexto</h2>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-fos-dim">Tributação</dt>
                <dd className="font-medium text-fos-text">{tributacaoLabel(client.tributacao)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-fos-dim">Período levantamento</dt>
                <dd className="font-medium text-fos-text">
                  {formatDateBR(client.inicioLevantamento)} a {formatDateBR(client.finalLevantamento)}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-fos-muted">
              Regras: receita e base dos registros M210/M610, ajustes M215/M220/M615/M620, detecção de ICMS por descrição/código e confronto com módulo externo de ICMS por período.
            </p>
          </div>

          <div className="min-w-0 space-y-3 rounded-xl border border-fos-border/60 bg-fos-navy/15 p-4">
            <h2 className="text-sm font-semibold text-fos-text">EFD Contribuições (.txt)</h2>
            <EfdContribAuditDropzone onPick={addFiles} disabled={busy} className="[&_label]:py-8" />
            {banner ? <p className="rounded-lg border border-fos-warning/35 bg-fos-warning/10 px-3 py-2 text-xs font-medium text-fos-warning">{banner}</p> : null}
            {staged.length > 0 ? (
              <Card flat className="max-h-44 divide-y divide-fos-border/80 overflow-y-auto p-0">
                {staged.map((row) => (
                  <div key={row.id} className="flex items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-fos-text">{row.file.name}</p>
                      <p className="text-xs text-fos-dim">
                        {(row.file.size / 1024).toFixed(1)} KB
                        {row.error ? ` · ${row.error}` : ''}
                      </p>
                    </div>
                    {row.error ? <FileWarning className="size-4 text-fos-error" /> : null}
                    <Button type="button" variant="ghost" className="!size-8 shrink-0 !p-0" aria-label="Remover" onClick={() => removeStaged(row.id)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </Card>
            ) : null}
            <Button type="button" className="w-full gap-2" disabled={busy || readyN === 0} onClick={() => void processar()}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Zap className="size-4" />}
              Processar auditoria EFD
            </Button>
          </div>
        </Card>
      </div>

      <section ref={reportAnchorRef} className="space-y-4 scroll-mt-24 print:space-y-0">
        {report ? (
          <motion.div className="print:contents" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <EfdContribAuditReportPanel key={report.geradoEm} report={report} />
            <Button type="button" variant="outline" className="mt-4 print:hidden" onClick={() => setReport(null)}>
              Limpar relatório na tela
            </Button>
          </motion.div>
        ) : (
          <div className="print:hidden">
            <h2 className="text-sm font-semibold text-fos-text">Relatório</h2>
            <div className="rounded-2xl border border-dashed border-fos-border/80 bg-fos-surface/40 px-6 py-14 text-center text-sm text-fos-muted">
              A tabela final de auditoria (M200/M600) aparecerá após o processamento.
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

