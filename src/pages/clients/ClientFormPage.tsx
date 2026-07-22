import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { clientService, defaultClientInput } from '@/services/clientService'
import type { ClientInput, SimNao, TributacaoTipo } from '@/types/client'
import { TRIBUTACAO_OPTIONS } from '@/types/client'
import { monthsBetweenInclusive } from '@/utils/dates'
import { maskCpfCnpj, onlyDigits } from '@/utils/masks'

const SIM_NAO = [
  { value: 'sim', label: 'Sim' },
  { value: 'nao', label: 'Não' },
] as { value: SimNao; label: string }[]

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="border-b border-fos-border pb-2 text-sm font-semibold text-fos-text">{children}</h2>
  )
}

function loadFormState(id: string | undefined): ClientInput {
  if (!id) return defaultClientInput()
  const c = clientService.getById(id)
  if (!c) return defaultClientInput()
  return {
    nome: c.nome,
    cnpj: c.cnpj,
    dataIngresso: c.dataIngresso,
    contratoPercentual: c.contratoPercentual,
    exclusaoPisCofins: c.exclusaoPisCofins,
    exclusaoIcms: c.exclusaoIcms,
    aliquotaZero: c.aliquotaZero,
    previdencia: c.previdencia,
    irpjCsll: c.irpjCsll,
    tributacao: c.tributacao,
    inicioLevantamento: c.inicioLevantamento,
    finalLevantamento: c.finalLevantamento,
    quantidadeMeses: c.quantidadeMeses,
    contratado: c.contratado,
  }
}

function withLevantamentoMonths(
  f: ClientInput,
  patch: Partial<Pick<ClientInput, 'inicioLevantamento' | 'finalLevantamento'>>,
): ClientInput {
  const next = { ...f, ...patch }
  const m = monthsBetweenInclusive(next.inicioLevantamento, next.finalLevantamento)
  return m != null ? { ...next, quantidadeMeses: m } : next
}

export function ClientFormPage() {
  const { id } = useParams<{ id: string }>()
  return <ClientFormFields key={id ?? 'novo'} routeId={id} />
}

function ClientFormFields({ routeId }: { routeId: string | undefined }) {
  const id = routeId
  const nav = useNavigate()
  const isEdit = Boolean(id)
  const [form, setForm] = useState<ClientInput>(() => loadFormState(id))

  useEffect(() => {
    if (id && !clientService.getById(id)) {
      nav('/clientes', { replace: true })
    }
  }, [id, nav])

  const [touched, setTouched] = useState(false)

  const docDigits = onlyDigits(form.cnpj)
  const errors = {
    nome: touched && form.nome.trim().length < 3 ? 'Informe o nome ou razão social.' : undefined,
    cnpj: touched && docDigits.length !== 14 ? 'CNPJ deve ter 14 dígitos.' : undefined,
    dataIngresso: touched && !form.dataIngresso ? 'Informe a data de ingresso.' : undefined,
    contratoPercentual:
      touched && (form.contratoPercentual < 0 || form.contratoPercentual > 100)
        ? 'Percentual entre 0 e 100.'
        : undefined,
    inicioLevantamento:
      touched && !form.inicioLevantamento ? 'Informe o início do levantamento.' : undefined,
    finalLevantamento:
      touched && !form.finalLevantamento ? 'Informe o final do levantamento.' : undefined,
    datasOrdem:
      touched &&
      form.inicioLevantamento &&
      form.finalLevantamento &&
      form.finalLevantamento < form.inicioLevantamento
        ? 'A data final deve ser igual ou posterior à inicial.'
        : undefined,
  }

  const valid =
    form.nome.trim().length >= 3 &&
    docDigits.length === 14 &&
    Boolean(form.dataIngresso) &&
    form.contratoPercentual >= 0 &&
    form.contratoPercentual <= 100 &&
    Boolean(form.inicioLevantamento) &&
    Boolean(form.finalLevantamento) &&
    form.finalLevantamento >= form.inicioLevantamento

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!valid) return

    const payload: ClientInput = {
      ...form,
      nome: form.nome.trim(),
      cnpj: docDigits,
      contratoPercentual: Number(form.contratoPercentual),
      quantidadeMeses: Math.max(1, Number(form.quantidadeMeses) || 1),
    }

    if (isEdit && id) {
      clientService.update(id, payload)
    } else {
      clientService.create(payload)
    }
    nav('/clientes')
  }

  return (
    <div className="mx-auto max-w-[900px] space-y-6 pb-10">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <Link
            to="/clientes"
            className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-fos-muted transition-colors hover:text-fos-purple-light"
          >
            <ArrowLeft className="size-3.5" />
            Voltar à lista
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-fos-text sm:text-3xl">
            {isEdit ? 'Editar cliente' : 'Novo cliente'}
          </h1>
          <p className="mt-2 text-sm text-fos-muted">
            Preencha os campos conforme o contrato e o regime de tributação do cliente.
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04 }}
      >
        <form onSubmit={onSubmit}>
          <Card className="space-y-8 p-6 sm:p-8">
            <section className="space-y-4">
              <SectionTitle>Identificação</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Input
                    label="Cliente (nome / razão social)"
                    name="nome"
                    placeholder="Ex.: Willian Wendl da Rosa Godoy Viana"
                    value={form.nome}
                    onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
                    error={errors.nome}
                  />
                </div>
                <Input
                  label="CNPJ"
                  name="cnpj"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="00.000.000/0000-00"
                  value={maskCpfCnpj(form.cnpj)}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cnpj: onlyDigits(e.target.value).slice(0, 14) }))
                  }
                  hint="14 dígitos."
                  error={errors.cnpj}
                />
                <Input
                  label="Data de ingresso"
                  name="dataIngresso"
                  type="date"
                  value={form.dataIngresso}
                  onChange={(e) => setForm((f) => ({ ...f, dataIngresso: e.target.value }))}
                  error={errors.dataIngresso}
                />
                <Select
                  label="Contratado"
                  name="contratado"
                  value={form.contratado}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, contratado: e.target.value as SimNao }))
                  }
                  options={SIM_NAO}
                />
              </div>
            </section>

            <section className="space-y-4">
              <SectionTitle>Contrato e parâmetros fiscais</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Input
                  label="Contrato (%)"
                  name="contratoPercentual"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={form.contratoPercentual === 0 ? '' : String(form.contratoPercentual)}
                  onChange={(e) => {
                    const v = e.target.value
                    setForm((f) => ({
                      ...f,
                      contratoPercentual: v === '' ? 0 : Number(v),
                    }))
                  }}
                  error={errors.contratoPercentual}
                />
                <Select
                  label="Exclusão PIS/Cofins"
                  name="exclusaoPisCofins"
                  value={form.exclusaoPisCofins}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, exclusaoPisCofins: e.target.value as SimNao }))
                  }
                  options={SIM_NAO}
                />
                <Select
                  label="Exclusão ICMS"
                  name="exclusaoIcms"
                  value={form.exclusaoIcms}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, exclusaoIcms: e.target.value as SimNao }))
                  }
                  options={SIM_NAO}
                />
                <Select
                  label="Alíquota zero"
                  name="aliquotaZero"
                  value={form.aliquotaZero}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, aliquotaZero: e.target.value as SimNao }))
                  }
                  options={SIM_NAO}
                />
                <Select
                  label="Previdência"
                  name="previdencia"
                  value={form.previdencia}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, previdencia: e.target.value as SimNao }))
                  }
                  options={SIM_NAO}
                />
                <Select
                  label="IRPJ / CSLL"
                  name="irpjCsll"
                  value={form.irpjCsll}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, irpjCsll: e.target.value as SimNao }))
                  }
                  options={SIM_NAO}
                />
                <div className="md:col-span-2 lg:col-span-3">
                  <Select
                    label="Tributação"
                    name="tributacao"
                    value={form.tributacao}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        tributacao: e.target.value as TributacaoTipo,
                      }))
                    }
                    options={[...TRIBUTACAO_OPTIONS]}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <SectionTitle>Levantamento</SectionTitle>
              <div className="grid gap-4 md:grid-cols-3">
                <Input
                  label="Início do levantamento"
                  name="inicioLevantamento"
                  type="date"
                  value={form.inicioLevantamento}
                  onChange={(e) =>
                    setForm((f) => withLevantamentoMonths(f, { inicioLevantamento: e.target.value }))
                  }
                  error={errors.inicioLevantamento ?? errors.datasOrdem}
                />
                <Input
                  label="Final do levantamento"
                  name="finalLevantamento"
                  type="date"
                  value={form.finalLevantamento}
                  onChange={(e) =>
                    setForm((f) => withLevantamentoMonths(f, { finalLevantamento: e.target.value }))
                  }
                  error={errors.finalLevantamento}
                />
                <Input
                  label="Quantidade de meses"
                  name="quantidadeMeses"
                  type="number"
                  min={1}
                  step={1}
                  value={form.quantidadeMeses}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      quantidadeMeses: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  hint="Atualiza automaticamente pelas datas; você pode ajustar manualmente."
                />
              </div>
            </section>

            <div className="flex flex-col gap-3 border-t border-fos-border pt-6 sm:flex-row sm:justify-end">
              <Link to="/clientes" className="sm:mr-auto">
                <Button type="button" variant="outline" className="w-full sm:w-auto">
                  Cancelar
                </Button>
              </Link>
              <Button type="submit" className="w-full sm:w-auto">
                {isEdit ? 'Salvar alterações' : 'Cadastrar cliente'}
              </Button>
            </div>
          </Card>
        </form>
      </motion.div>
    </div>
  )
}
