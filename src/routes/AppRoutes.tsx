import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { useAuth } from '@/hooks/useAuth'
import { AuthLayout } from '@/layouts/AuthLayout'
import { DashboardLayout } from '@/layouts/DashboardLayout'

const ClientDocumentsPage = lazy(() => import('@/pages/clients/ClientDocumentsPage').then((m) => ({ default: m.ClientDocumentsPage })))
const ClientFormPage = lazy(() => import('@/pages/clients/ClientFormPage').then((m) => ({ default: m.ClientFormPage })))
const ClientsListPage = lazy(() => import('@/pages/clients/ClientsListPage').then((m) => ({ default: m.ClientsListPage })))
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const EfdContribAuditClientPage = lazy(() => import('@/pages/efd-contrib-audit/EfdContribAuditClientPage').then((m) => ({ default: m.EfdContribAuditClientPage })))
const EfdContribAuditListPage = lazy(() => import('@/pages/efd-contrib-audit/EfdContribAuditListPage').then((m) => ({ default: m.EfdContribAuditListPage })))
const LoginPage = lazy(() => import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const ModulePage = lazy(() => import('@/pages/ModulePage').then((m) => ({ default: m.ModulePage })))
const RegisterPage = lazy(() => import('@/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })))
const IcmsExclusaoClientPage = lazy(() => import('@/pages/icms-exclusao/IcmsExclusaoClientPage').then((m) => ({ default: m.IcmsExclusaoClientPage })))
const IcmsExclusaoListPage = lazy(() => import('@/pages/icms-exclusao/IcmsExclusaoListPage').then((m) => ({ default: m.IcmsExclusaoListPage })))
const LevantamentoFiscalClientPage = lazy(() => import('@/pages/levantamento-fiscal/LevantamentoFiscalClientPage').then((m) => ({ default: m.LevantamentoFiscalClientPage })))
const LevantamentoFiscalListPage = lazy(() => import('@/pages/levantamento-fiscal/LevantamentoFiscalListPage').then((m) => ({ default: m.LevantamentoFiscalListPage })))
const NfeXmlImportClientPage = lazy(() => import('@/pages/nfe-xml-import/NfeXmlImportClientPage').then((m) => ({ default: m.NfeXmlImportClientPage })))
const NfeXmlImportListPage = lazy(() => import('@/pages/nfe-xml-import/NfeXmlImportListPage').then((m) => ({ default: m.NfeXmlImportListPage })))
const SpedImportClientPage = lazy(() => import('@/pages/sped-import/SpedImportClientPage').then((m) => ({ default: m.SpedImportClientPage })))
const SpedImportListPage = lazy(() => import('@/pages/sped-import/SpedImportListPage').then((m) => ({ default: m.SpedImportListPage })))
const TaxRecoveryClientPage = lazy(() => import('@/pages/tax-recovery/TaxRecoveryClientPage').then((m) => ({ default: m.TaxRecoveryClientPage })))
const TaxRecoveryListPage = lazy(() => import('@/pages/tax-recovery/TaxRecoveryListPage').then((m) => ({ default: m.TaxRecoveryListPage })))

function ProtectedLayout() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <DashboardLayout />
}

function GuestLayout() {
  const { user } = useAuth()
  if (user) return <Navigate to="/dashboard" replace />
  return <AuthLayout />
}

export function AppRoutes() {
  return (
    <Suspense fallback={<p role="status" className="p-8 text-sm text-fos-muted">Carregando…</p>}>
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route element={<GuestLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/clientes" element={<ClientsListPage />} />
        <Route path="/clientes/novo" element={<ClientFormPage />} />
        <Route path="/clientes/:id/editar" element={<ClientFormPage />} />
        <Route path="/clientes/:id/documentos" element={<ClientDocumentsPage />} />
        <Route path="/importacao-sped" element={<SpedImportListPage />} />
        <Route path="/importacao-sped/:clientId" element={<SpedImportClientPage />} />
        <Route path="/importacao-nfe-xml" element={<NfeXmlImportListPage />} />
        <Route path="/importacao-nfe-xml/:clientId" element={<NfeXmlImportClientPage />} />
        <Route path="/exclusao-icms-pis-cofins" element={<IcmsExclusaoListPage />} />
        <Route path="/exclusao-icms-pis-cofins/:clientId" element={<IcmsExclusaoClientPage />} />
        <Route path="/auditoria-efd-contribuicoes" element={<EfdContribAuditListPage />} />
        <Route path="/auditoria-efd-contribuicoes/:clientId" element={<EfdContribAuditClientPage />} />
        <Route path="/levantamento-fiscal" element={<LevantamentoFiscalListPage />} />
        <Route path="/levantamento-fiscal/:clientId" element={<LevantamentoFiscalClientPage />} />
        <Route path="/recuperacao-tributaria" element={<TaxRecoveryListPage />} />
        <Route path="/recuperacao-tributaria/:clientId" element={<TaxRecoveryClientPage />} />
        <Route
          path="/extracao"
          element={
            <ModulePage
              title="Extração de Dados"
              subtitle="Pipelines inteligentes para captura, normalização e enriquecimento de documentos."
            />
          }
        />
        <Route
          path="/uploads"
          element={
            <ModulePage
              title="Uploads"
              subtitle="Área segura de ingestão com rastreabilidade e checksum por arquivo."
            />
          }
        />
        <Route
          path="/processamentos"
          element={
            <ModulePage
              title="Processamentos"
              subtitle="Fila distribuída com observabilidade ponta a ponta."
            />
          }
        />
        <Route
          path="/relatorios"
          element={
            <ModulePage title="Relatórios" subtitle="Indicadores executivos e exportações auditáveis." />
          }
        />
        <Route
          path="/auditoria"
          element={
            <ModulePage title="Auditoria" subtitle="Trilhas imutáveis e evidências para governança." />
          }
        />
        <Route
          path="/documentos"
          element={
            <ModulePage title="Documentos" subtitle="Repositório corporativo com classificação fiscal." />
          }
        />
        <Route
          path="/configuracoes"
          element={
            <ModulePage
              title="Configurações"
              subtitle="Preferências do escritório, perfis e integrações (stub)."
            />
          }
        />
        <Route path="/ajuda" element={<ModulePage title="Ajuda" subtitle="Central de suporte e documentação." />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
    </Suspense>
  )
}
