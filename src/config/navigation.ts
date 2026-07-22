import { FileSearch, LayoutDashboard, Scale, Users } from 'lucide-react'

/**
 * Itens da sidebar (`Sidebar.tsx`).
 *
 * Temporário: só Dashboard, Clientes e Exclusão ICMS. O restante do menu está comentado
 * abaixo dentro de `APP_NAV`; para voltar os módulos, descomente as linhas e recoloque
 * os imports dos ícones em `lucide-react` (vide bloco no final deste arquivo).
 */
export const APP_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/exclusao-icms-pis-cofins', label: 'Exclusão ICMS (PIS)', icon: Scale },
  { to: '/auditoria-efd-contribuicoes', label: 'Auditoria EFD (PIS/COFINS)', icon: FileSearch },

  /*
   * ─── Reativar: descomentar + adicionar de volta ao array acima os imports ───
   *
   * import {
   *   Activity,
   *   CircleDollarSign,
   *   ClipboardList,
   *   FileStack,
   *   FileType,
   *   HelpCircle,
   *   LayoutDashboard,
   *   LineChart,
   *   Receipt,
   *   Scale,
   *   ScanLine,
   *   Settings,
   *   ShieldCheck,
   *   Upload,
   *   Users,
   * } from 'lucide-react'
   *
   * { to: '/importacao-sped', label: 'Importação SPED', icon: FileType },
   * { to: '/importacao-nfe-xml', label: 'Importação NF-e (XML)', icon: Receipt },
   * { to: '/levantamento-fiscal', label: 'Levantamento Fiscal', icon: LineChart },
   * { to: '/recuperacao-tributaria', label: 'Recuperação Tributária', icon: CircleDollarSign },
   * { to: '/extracao', label: 'Extração de Dados', icon: ScanLine },
   * { to: '/uploads', label: 'Uploads', icon: Upload },
   * { to: '/processamentos', label: 'Processamentos', icon: Activity },
   * { to: '/relatorios', label: 'Relatórios', icon: ClipboardList },
   * { to: '/auditoria', label: 'Auditoria', icon: ShieldCheck },
   * { to: '/documentos', label: 'Documentos', icon: FileStack },
   * { to: '/configuracoes', label: 'Configurações', icon: Settings },
   * { to: '/ajuda', label: 'Ajuda', icon: HelpCircle },
   */
] as const
