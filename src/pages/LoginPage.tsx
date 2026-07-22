import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'

export function LoginPage() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(null)

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    if (!email.trim() || !password) {
      setErr('Preencha e-mail e senha.')
      return
    }
    login(email, password)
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
          className="pointer-events-none absolute -right-16 -top-24 size-48 rounded-full bg-fos-purple/25 blur-3xl"
        />
        <div className="relative">
          <div className="mb-6 text-center lg:hidden">
            <Logo />
          </div>
          <div className="mb-2 text-center">
            <h1 className="text-xl font-bold tracking-tight text-fos-text sm:text-2xl">
              Bem-vindo de volta
            </h1>
            <p className="mt-2 text-sm text-fos-muted">
              Acesse o painel inteligente de automação fiscal.
            </p>
          </div>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <Input
              label="E-mail"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="voce@empresa.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Senha"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {err ? (
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-fos-error/35 bg-fos-error/10 px-3 py-2 text-center text-xs font-medium text-red-200"
              >
                {err}
              </motion.p>
            ) : null}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <Button type="submit" className="w-full sm:flex-1">
                Entrar
              </Button>
              <Link to="/register" className="w-full sm:w-auto sm:flex-1">
                <Button type="button" variant="outline" className="w-full">
                  Criar conta
                </Button>
              </Link>
            </div>
          </form>

          <p className="mt-6 text-center text-[11px] text-fos-dim">
            Ambiente de demonstração — autenticação simulada no navegador.
          </p>
        </div>
      </Card>
    </motion.div>
  )
}
