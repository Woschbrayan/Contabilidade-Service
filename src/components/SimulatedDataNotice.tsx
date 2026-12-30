import { FlaskConical } from 'lucide-react'

/** Este módulo ainda não lê os documentos: os valores são gerados e não servem para uso fiscal. */
export function SimulatedDataNotice() {
  return (
    <p
      role="note"
      className="flex items-start gap-3 rounded-xl border border-fos-warning/35 bg-fos-warning/10 px-4 py-3 text-sm font-medium text-fos-warning"
    >
      <FlaskConical className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
      Demonstração: este módulo ainda não lê o conteúdo dos arquivos. Todos os valores são fictícios e não servem para
      uso fiscal.
    </p>
  )
}
