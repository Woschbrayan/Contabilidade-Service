import { TRIBUTACAO_OPTIONS, type TributacaoTipo } from '@/types/client'

export function tributacaoLabel(v: TributacaoTipo): string {
  return TRIBUTACAO_OPTIONS.find((o) => o.value === v)?.label ?? v
}
