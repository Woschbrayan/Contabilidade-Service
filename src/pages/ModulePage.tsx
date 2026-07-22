import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'

import { Card } from '@/components/ui/Card'

export function ModulePage({
  title,
  subtitle,
}: {
  title: string
  subtitle?: string
}) {
  return (
    <div className="mx-auto max-w-[960px] space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-2"
      >
        <h1 className="text-2xl font-bold tracking-tight text-fos-text sm:text-3xl">{title}</h1>
        <p className="text-sm text-fos-muted">
          {subtitle ??
            'Módulo em construção — a arquitetura de rotas e layout enterprise já está pronta para o backend.'}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06 }}
      >
        <Card className="flex items-start gap-4 p-6">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-fos-purple/35 bg-fos-purple-bg text-fos-purple-light">
            <Sparkles className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <p className="text-sm font-semibold text-fos-text">Experiência premium carregada</p>
            <p className="mt-2 text-sm leading-relaxed text-fos-muted">
              Esta seção será conectada aos serviços de domínio (clientes, extração, auditoria,
              etc.). O shell SaaS — sidebar, topbar, tokens visuais e autenticação mock — já segue a
              identidade oficial FiscalOS.
            </p>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}
