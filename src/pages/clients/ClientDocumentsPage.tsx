import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Download, FileText, FolderOpen, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { clientDocumentService } from '@/services/clientDocumentService'
import { clientService } from '@/services/clientService'
import { DOCUMENTO_TIPOS } from '@/types/clientDocument'
import { cn } from '@/utils/cn'

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

function formatBytes(n: number | null): string {
  if (n == null) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

export function ClientDocumentsPage() {
  const { id } = useParams<{ id: string }>()
  const nav = useNavigate()
  const client = id ? clientService.getById(id) : undefined

  const [rev, setRev] = useState(0)
  const docs = useMemo(() => {
    void rev
    return id ? clientDocumentService.list(id) : []
  }, [id, rev])

  const [titulo, setTitulo] = useState('')
  const [tipo, setTipo] = useState<string>(DOCUMENTO_TIPOS[0])
  const [observacao, setObservacao] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  if (!id || !client) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-10 text-center">
        <p className="text-fos-muted">Cliente não encontrado.</p>
        <Link to="/clientes">
          <Button type="button" variant="outline">
            Voltar à lista
          </Button>
        </Link>
      </div>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!client) return
    setMsg(null)
    if (!titulo.trim()) {
      setMsg('Informe o título do documento.')
      return
    }
    setSubmitting(true)
    try {
      const { aviso } = await clientDocumentService.add(client.id, {
        titulo,
        tipo,
        observacao,
        arquivo,
      })
      setTitulo('')
      setObservacao('')
      setArquivo(null)
      setRev((x) => x + 1)
      setMsg(aviso ?? 'Documento registrado.')
    } finally {
      setSubmitting(false)
    }
  }

  const tipoOptions = DOCUMENTO_TIPOS.map((t) => ({ value: t, label: t }))

  return (
    <div className="mx-auto max-w-[960px] space-y-8 pb-10">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Link
          to="/clientes"
          className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-fos-muted transition-colors hover:text-fos-purple-light"
        >
          <ArrowLeft className="size-3.5" />
          Voltar à lista
        </Link>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-fos-text sm:text-3xl">
              Documentos do cliente
            </h1>
            <p className="mt-1 text-sm font-medium text-fos-text">{client.nome}</p>
            <p className="mt-2 max-w-2xl text-sm text-fos-muted">
              Centralize contratos, certidões e arquivos fiscais. Os metadatos e arquivos até 2 MB ficam
              salvos neste navegador (demo); para produção, conecte storage ou API.
            </p>
          </div>
          <Button type="button" variant="outline" className="shrink-0" onClick={() => nav(`/clientes/${client.id}/editar`)}>
            Editar cadastro
          </Button>
        </div>
      </motion.div>

      <div className="grid gap-8 lg:grid-cols-5">
        <motion.div
          className="lg:col-span-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
        >
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2 text-fos-text">
              <FolderOpen className="size-5 text-fos-purple-light" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold">Novo documento</h2>
            </div>
            <form className="space-y-4" onSubmit={onSubmit}>
              <Input
                label="Título"
                name="titulo"
                placeholder="Ex.: Contrato de prestação 2025"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
              />
              <Select
                label="Tipo"
                name="tipo"
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                options={tipoOptions}
              />
              <div className="flex flex-col gap-1.5 text-left">
                <label className="text-xs font-medium uppercase tracking-wider text-fos-dim">
                  Observações
                </label>
                <textarea
                  name="observacao"
                  rows={3}
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  className={cn(
                    'w-full resize-y rounded-xl border border-fos-border/90 bg-fos-navy/40 px-4 py-3 text-sm text-fos-text shadow-inner transition-[border,box-shadow] placeholder:text-fos-dim/80 focus:border-fos-purple/55 focus:outline-none focus:ring-1 focus:ring-fos-purple/35',
                  )}
                  placeholder="Notas internas, número do processo…"
                />
              </div>
              <div className="flex flex-col gap-1.5 text-left">
                <label
                  htmlFor="doc-file"
                  className="text-xs font-medium uppercase tracking-wider text-fos-dim"
                >
                  Arquivo (opcional)
                </label>
                <input
                  id="doc-file"
                  type="file"
                  className="text-sm text-fos-muted file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-fos-purple-bg file:px-3 file:py-2 file:text-xs file:font-semibold file:text-fos-purple-light"
                  onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
                />
                {arquivo ? (
                  <p className="text-xs text-fos-dim">
                    {arquivo.name} · {formatBytes(arquivo.size)}
                  </p>
                ) : null}
              </div>
              {msg ? (
                <p
                  className={cn(
                    'rounded-lg px-3 py-2 text-xs font-medium',
                    msg.includes('maior') || msg.includes('metadados')
                      ? 'border border-fos-warning/40 bg-fos-warning/10 text-fos-warning'
                      : 'border border-fos-purple/30 bg-fos-purple-bg/40 text-fos-purple-light',
                  )}
                >
                  {msg}
                </p>
              ) : null}
              <Button type="submit" className="w-full" loading={submitting}>
                Salvar documento
              </Button>
            </form>
          </Card>
        </motion.div>

        <motion.div
          className="lg:col-span-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
        >
          <Card className="overflow-hidden p-0">
            <div className="border-b border-fos-border bg-fos-surface/80 px-5 py-4">
              <h2 className="text-sm font-semibold text-fos-text">Arquivos registrados ({docs.length})</h2>
            </div>
            {docs.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
                <FileText className="size-10 text-fos-dim" strokeWidth={1.25} />
                <p className="text-sm text-fos-muted">Nenhum documento ainda para este cliente.</p>
              </div>
            ) : (
              <ul className="divide-y divide-fos-border/80">
                {docs
                  .slice()
                  .reverse()
                  .map((d) => (
                    <li
                      key={d.id}
                      className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-fos-row-hover sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-fos-text">{d.titulo}</p>
                        <p className="mt-1 text-xs text-fos-dim">
                          {d.tipo} · {formatShortDate(d.createdAt)}
                        </p>
                        {d.nomeArquivo ? (
                          <p className="mt-1 font-mono text-xs text-fos-muted">
                            {d.nomeArquivo}
                            {d.tamanhoBytes != null ? ` · ${formatBytes(d.tamanhoBytes)}` : ''}
                          </p>
                        ) : null}
                        {d.observacao ? (
                          <p className="mt-2 text-sm text-fos-muted">{d.observacao}</p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {d.arquivoDataUrl && d.nomeArquivo ? (
                          <a
                            href={d.arquivoDataUrl}
                            download={d.nomeArquivo}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-fos-border bg-fos-navy/30 px-3 text-xs font-semibold text-fos-text hover:border-fos-purple/35"
                          >
                            <Download className="size-3.5" />
                            Baixar
                          </a>
                        ) : null}
                        <Button
                          type="button"
                          variant="ghost"
                          className="!size-9 !p-0 text-fos-error hover:text-fos-error"
                          aria-label="Remover documento"
                          onClick={() => {
                            if (!window.confirm('Remover este documento da lista?')) return
                            clientDocumentService.remove(client.id, d.id)
                            setRev((x) => x + 1)
                          }}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
