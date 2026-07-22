import { motion } from 'framer-motion'
import { ArrowLeft, FileWarning, Loader2, Trash2, Zap } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { IcmsExclusaoDropzone } from '@/components/icms-exclusao/IcmsExclusaoDropzone'
import { IcmsExclusaoReportPanel } from '@/components/icms-exclusao/IcmsExclusaoReportPanel'
import { TaxRecoveryProcessingOverlay } from '@/components/tax-recovery/TaxRecoveryProcessingOverlay'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { tributacaoLabel } from '@/pages/clients/clientLabels'
import { useAuth } from '@/hooks/useAuth'
import { clientService } from '@/services/clientService'
import { icmsConfrontoApiService } from '@/services/icmsConfrontoApiService'
import { icmsExclusaoHistoryService } from '@/services/icmsExclusaoHistoryService'
import type { IcmsExclusaoReport, IcmsExclusaoRun } from '@/types/icmsExclusaoPisSped'
import { buildIcmsExclusaoReport, slimIcmsExclusaoReportForStorage } from '@/utils/icmsExclusaoReportBuilder'
import {
  mergeIcmsExclusaoParseResults,
  parseIcmsExclusaoBasePisCofinsFromSpedAsync,
} from '@/utils/icmsExclusaoSpedParser'
import { validateSpedImportUpload } from '@/utils/spedImportValidation'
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

export function IcmsExclusaoClientPage() {
  const { clientId } = useParams<{ clientId: string }>()
  const { user } = useAuth()
  const client = clientId ? clientService.getById(clientId) : undefined

  const [staged, setStaged] = useState<Staged[]>([])
  const [report, setReport] = useState<IcmsExclusaoReport | null>(null)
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
      const v = validateSpedImportUpload(file)
      const id = rid()
      if (!v.ok) {
        setStaged((s) => [
          ...s,
          {
            id,
            file,
            progress: 0,
            status: 'error',
            label: 'SPED',
            error: v.message,
          },
        ])
        continue
      }
      setStaged((s) => [...s, { id, file, progress: 100, status: 'ready', label: 'SPED .txt' }])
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
      setBanner('Inclua ao menos um .txt do SPED e aguarde o arquivo aparecer como pronto na lista.')
      return
    }
    setBanner(null)
    setReport(null)

    const bytes = ready.reduce((a, r) => a + r.file.size, 0)
    const etaGuess = Math.max(12, Math.min(180, Math.ceil(bytes / (768 * 1024))))
    setBusy(true)
    setBusyProgress(2)
    setBusyPhase('Lendo arquivos .txt do SPED…')
    setBusyEtaSec(etaGuess)
    setBusyFiles({ done: 0, total: ready.length })

    try {
      await new Promise<void>((r) => {
        setTimeout(r, 0)
      })
      const total = ready.length
      setBusyPhase('Lendo e analisando arquivo 1…')
      let merged = await parseIcmsExclusaoBasePisCofinsFromSpedAsync(
        await ready[0].file.text(),
        ready[0].file.name,
        {
          onLineProgress: (f) => {
            const p = ((0 + f) / total) * 82 + 5
            setBusyProgress(Math.min(90, Math.round(p)))
            setBusyEtaSec(Math.max(0, Math.round(etaGuess * (1 - (0 + f) / total))))
          },
        },
      )
      setBusyFiles({ done: 1, total })
      setBusyProgress(Math.round((1 / total) * 82 + 5))

      for (let i = 1; i < total; i++) {
        setBusyPhase(`Lendo e analisando arquivo ${i + 1} de ${total}…`)
        await new Promise<void>((r) => {
          setTimeout(r, 0)
        })
        const text = await ready[i].file.text()
        const next = await parseIcmsExclusaoBasePisCofinsFromSpedAsync(text, ready[i].file.name, {
          onLineProgress: (f) => {
            const p = ((i + f) / total) * 82 + 5
            setBusyProgress(Math.min(92, Math.round(p)))
            setBusyEtaSec(Math.max(0, Math.round(etaGuess * (1 - (i + f) / total))))
          },
        })
        merged = mergeIcmsExclusaoParseResults(merged, next)
        setBusyFiles({ done: i + 1, total })
      }

      setBusyPhase('Gerando relatório consolidado…')
      setBusyProgress(93)
      setBusyEtaSec(5)
      await new Promise<void>((r) => {
        setTimeout(r, 0)
      })

      const rep = buildIcmsExclusaoReport(
        client,
        merged,
        ready.map((r) => r.file.name),
      )

      setReport(rep)
      setBusyProgress(100)
      setBusyPhase('Concluído')
      setBusyEtaSec(0)
      setStaged([])

      requestAnimationFrame(() => {
        reportAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })

      const run: IcmsExclusaoRun = {
        id: rid(),
        clientId: client.id,
        createdAt: new Date().toISOString(),
        userName: user.name,
        userEmail: user.email,
        arquivos: ready.map((r) => ({ name: r.file.name, size: r.file.size })),
        status: 'completed',
        report: slimIcmsExclusaoReportForStorage(rep),
      }
      const saved = icmsExclusaoHistoryService.appendRun(run)
      if (!saved) {
        setBanner(
          'Relatório exibido abaixo, mas o histórico não pôde ser salvo (limite de armazenamento do navegador ou modo anônimo). Use exportar CSV/PDF.',
        )
      }

      const payload = rep.consolidadoPorMes.map((m) => ({ period: m.mesKey, totalIcms: m.totalIcms }))
      if (payload.length > 0) {
        const synced = await icmsConfrontoApiService.upsertClientPeriods(client.id, payload, run.id)
        if (!synced && icmsConfrontoApiService.isEnabled()) {
          setBanner(
            'Relatório gerado, mas não foi possível sincronizar ICMS no banco para confronto externo. Verifique API/credenciais.',
          )
        }
      }
    } catch (e) {
      console.error(e)
      setBanner(
        `Falha ao processar o SPED${e instanceof Error ? `: ${e.message}` : ''}. Se o arquivo for muito grande, tente um período menor por vez ou verifique o console (F12).`,
      )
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
        <Link to="/exclusao-icms-pis-cofins" className="mt-4 inline-block text-sm text-fos-purple-light">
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
          title="Exclusão ICMS — processamento SPED"
          subtitle="Lendo C100/C190, filtrando CFOP (campo 3) e consolidando VL_ICMS (campo 7). Arquivos grandes podem levar mais de um minuto."
        />
      </div>

      <div className="print:hidden">
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            <Link
              to="/exclusao-icms-pis-cofins"
              className="inline-flex items-center gap-2 text-xs font-medium text-fos-muted hover:text-fos-purple-light"
            >
              <ArrowLeft className="size-3.5" />
              Lista
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-fos-text sm:text-3xl">Exclusão ICMS (base PIS/COFINS)</h1>
              <p className="mt-2 text-lg font-semibold leading-snug text-fos-text">{client.nome}</p>
              <p className="mt-1 font-mono text-sm text-fos-muted">{maskCpfCnpj(client.cnpj)}</p>
            </div>
          </motion.div>

          <Card
            flat
            className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,1fr)] lg:items-start"
          >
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
                Inclui <strong className="text-fos-text">51xx</strong> e <strong className="text-fos-text">61xx</strong>{' '}
                (operações de saída típicas). <strong className="text-fos-text">Não inclui</strong> CFOP{' '}
                <span className="font-mono">11xx</span>/<span className="font-mono">21xx</span> (entradas/compras). Exclui
                obrigatoriamente <span className="font-mono">5151, 5152, 6151, 6152</span>. ICMS lido no{' '}
                <span className="font-mono">VL_ICMS</span> (campo 7) do <span className="font-mono">C190</span>; CFOP no campo 3. Matriz/filial
                pelo CNPJ do <span className="font-mono">0000</span> (ordem 0001 = matriz).
              </p>
            </div>
            <div className="min-w-0 space-y-3 rounded-xl border border-fos-border/60 bg-fos-navy/15 p-4">
              <h2 className="text-sm font-semibold text-fos-text">SPED Fiscal (.txt)</h2>
              <IcmsExclusaoDropzone onPick={addFiles} disabled={busy} className="[&_label]:py-8" />
              {banner ? (
                <p className="rounded-lg border border-fos-warning/35 bg-fos-warning/10 px-3 py-2 text-xs font-medium text-fos-warning">
                  {banner}
                </p>
              ) : null}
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
                        {row.status === 'uploading' ? (
                          <div className="mt-2 h-1 overflow-hidden rounded-full bg-fos-navy/60">
                            <div
                              className="h-full rounded-full bg-fos-purple transition-all"
                              style={{ width: `${row.progress}%` }}
                            />
                          </div>
                        ) : null}
                      </div>
                      {row.error ? <FileWarning className="size-4 text-fos-error" /> : null}
                      <Button
                        type="button"
                        variant="ghost"
                        className="!size-8 shrink-0 !p-0"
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
                disabled={busy || readyN === 0}
                onClick={() => void processar()}
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Zap className="size-4" />}
                Processar exclusão ICMS
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <section ref={reportAnchorRef} className="space-y-4 scroll-mt-24 print:space-y-0">
        {report ? (
          <motion.div
            className="print:contents"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <IcmsExclusaoReportPanel key={report.geradoEm} report={report} />
            <Button
              type="button"
              variant="outline"
              className="mt-4 print:hidden"
              onClick={() => setReport(null)}
            >
              Limpar relatório na tela
            </Button>
          </motion.div>
        ) : (
          <div className="print:hidden">
            <h2 className="text-sm font-semibold text-fos-text">Relatório</h2>
            <div className="rounded-2xl border border-dashed border-fos-border/80 bg-fos-surface/40 px-6 py-14 text-center text-sm text-fos-muted">
              Total de ICMS, consolidação por empresa e período, CFOPs e detalhamento aparecerão após o processamento.
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
