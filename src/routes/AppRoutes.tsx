import { Navigate, Route, Routes } from 'react-router-dom'

import { useAuth } from '@/hooks/useAuth'
import { AuthLayout } from '@/layouts/AuthLayout'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { ClientDocumentsPage } from '@/pages/clients/ClientDocumentsPage'
import { ClientFormPage } from '@/pages/clients/ClientFormPage'
import { ClientsListPage } from '@/pages/clients/ClientsListPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { EfdContribAuditClientPage } from '@/pages/efd-contrib-audit/EfdContribAuditClientPage'
import { EfdContribAuditListPage } from '@/pages/efd-contrib-audit/EfdContribAuditListPage'
import { LoginPage } from '@/pages/LoginPage'
import { ModulePage } from '@/pages/ModulePage'
import { RegisterPage } from '@/pages/RegisterPage'
import { IcmsExclusaoClientPage } from '@/pages/icms-exclusao/IcmsExclusaoClientPage'
import { IcmsExclusaoListPage } from '@/pages/icms-exclusao/IcmsExclusaoListPage'
import { LevantamentoFiscalClientPage } from '@/pages/levantamento-fiscal/LevantamentoFiscalClientPage'
import { LevantamentoFiscalListPage } from '@/pages/levantamento-fiscal/LevantamentoFiscalListPage'
import { NfeXmlImportClientPage } from '@/pages/nfe-xml-import/NfeXmlImportClientPage'
import { NfeXmlImportListPage } from '@/pages/nfe-xml-import/NfeXmlImportListPage'
import { SpedImportClientPage } from '@/pages/sped-import/SpedImportClientPage'
import { SpedImportListPage } from '@/pages/sped-import/SpedImportListPage'
import { TaxRecoveryClientPage } from '@/pages/tax-recovery/TaxRecoveryClientPage'
import { TaxRecoveryListPage } from '@/pages/tax-recovery/TaxRecoveryListPage'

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
  )
}
