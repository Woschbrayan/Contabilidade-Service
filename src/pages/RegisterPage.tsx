import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { isCompleteCpfOrCnpj, maskCpfCnpj, onlyDigits } from '@/utils/masks'

export function RegisterPage() {
  const { register } = useAuth()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [document, setDocument] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [touched, setTouched] = useState(false)

  const docDigits = onlyDigits(document)
  const docOk = isCompleteCpfOrCnpj(document)
  const passOk = password.length >= 8
  const matchOk = password === confirm && confirm.length > 0

  const errors = {
    name: touched && name.trim().length < 3 ? 'Informe seu nome completo.' : undefined,
    email: touched && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? 'E-mail inválido.'
      : undefined,
    document: touched && !docOk ? 'CPF (11) ou CNPJ (14 dígitos) completo.' : undefined,
    password: touched && !passOk ? 'Mínimo de 8 caracteres.' : undefined,
    confirm: touched && !matchOk ? 'As senhas não conferem.' : undefined,
  }

  const valid =
    name.trim().length >= 3 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    docOk &&
    passOk &&
    matchOk

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!valid) return
    register({ name, email, document, password })
    nav('/dashboard', { replace: true })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <Card glow className="relative overflow-hidden p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-20 -top-28 size-56 rounded-full bg-fos-info/15 blur-3xl"
        />
        <div className="relative">
          <div className="mb-6 text-center lg:hidden">
            <Logo />
          </div>
          <div className="mb-2 text-center">
            <h1 className="text-xl font-bold tracking-tight text-fos-text sm:text-2xl">
              Crie sua conta
            </h1>
            <p className="mt-2 text-sm text-fos-muted">
              Onboarding rápido — seus dados ficam apenas neste dispositivo (demo).
            </p>
          </div>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <Input
              label="Nome completo"
              name="name"
              autoComplete="name"
              placeholder="Maria Silva / Contábil Alfa Ltda."
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
            />
            <Input
              label="E-mail corporativo"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="contato@empresa.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
            <Input
              label="CPF ou CNPJ"
              name="document"
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00 ou 00.000.000/0000-00"
              value={document}
              onChange={(e) => setDocument(maskCpfCnpj(e.target.value))}
              hint={`${docDigits.length} dígitos — completo com 11 (CPF) ou 14 (CNPJ).`}
              error={errors.document}
            />
            <Input
              label="Senha"
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />
            <Input
              label="Confirmar senha"
              type="password"
              name="confirm"
              autoComplete="new-password"
              placeholder="Repita a senha"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              error={errors.confirm}
            />

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Button type="submit" className="w-full sm:flex-1" disabled={touched && !valid}>
                Cadastrar e entrar
              </Button>
              <Link to="/login" className="w-full sm:w-auto sm:flex-1">
                <Button type="button" variant="ghost" className="w-full">
                  Já tenho conta
                </Button>
              </Link>
            </div>
          </form>
        </div>
      </Card>
    </motion.div>
  )
}
