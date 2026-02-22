import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "sonner"
import { Layout } from "@/components/layout/Layout"
import Dashboard from "@/pages/Dashboard"
import Controls from "@/pages/Controls"
import ControlDetail from "@/pages/ControlDetail"
import EvidenceDashboard from "@/pages/EvidenceDashboard"
import Risks from "@/pages/Risks"
import People from "@/pages/People"
import Assets from "@/pages/Assets"
import Vendors from "@/pages/Vendors"
import Documents from "@/pages/Documents"
import SoA from "@/pages/SoA"
import Audits from "@/pages/Audits"
import AuditDetail from "@/pages/AuditDetail"
import NonConformities from "@/pages/NonConformities"
import Incidents from "@/pages/Incidents"
import Training from "@/pages/Training"
import BusinessContinuity from "@/pages/BusinessContinuity"
import ManagementReviews from "@/pages/ManagementReviews"
import ManagementReviewDetail from "@/pages/ManagementReviewDetail"
import GapAnalysis from "@/pages/GapAnalysis"
import ComplianceTimeline from "@/pages/ComplianceTimeline"
import CertificationGuide from "@/pages/CertificationGuide"
import CsvImport from "@/pages/CsvImport"
import Backup from "@/pages/Backup"
import Reports from "@/pages/Reports"
import KnowledgeBase from "@/pages/KnowledgeBase"
import PolicyDrafter from "@/pages/PolicyDrafter"
import Login from "@/pages/Login"
import UserManagement from "@/pages/UserManagement"
import RiskCategorySettings from "@/pages/settings/RiskCategories"
import RiskOwnerSettings from "@/pages/settings/RiskOwners"
import GeneralSettings from "@/pages/settings/General"
import IntegrationSettingsPage from "@/pages/settings/Integrations"
import SecuritySettingsPage from "@/pages/settings/Security"
import { useAuth } from "@/hooks/useAuth"
import { ThemeProvider } from "@/components/theme-provider"

const queryClient = new QueryClient()

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }>
              <Route index element={<Dashboard />} />
              <Route path="controls" element={<Controls />} />
              <Route path="controls/:id" element={<ControlDetail />} />
              <Route path="evidence" element={<EvidenceDashboard />} />
              <Route path="risks" element={<Risks />} />
              <Route path="people" element={<People />} />
              <Route path="assets" element={<Assets />} />
              <Route path="vendors" element={<Vendors />} />
              <Route path="documents" element={<Documents />} />
              <Route path="soa" element={<SoA />} />
              <Route path="audits" element={<Audits />} />
              <Route path="audits/:id" element={<AuditDetail />} />
              <Route path="non-conformities" element={<NonConformities />} />
              <Route path="incidents" element={<Incidents />} />
              <Route path="training" element={<Training />} />
              <Route path="business-continuity" element={<BusinessContinuity />} />
              <Route path="management-reviews" element={<ManagementReviews />} />
              <Route path="management-reviews/:id" element={<ManagementReviewDetail />} />
              <Route path="gap-analysis" element={<GapAnalysis />} />
              <Route path="timeline" element={<Navigate to="/certification-guide" replace />} />
              <Route path="certification-guide" element={<CertificationGuide />} />
              <Route path="import" element={<CsvImport />} />
              <Route path="backup" element={<Backup />} />
              <Route path="reports" element={<Reports />} />
              <Route path="guide" element={<KnowledgeBase />} />
              <Route path="policy-drafter" element={<PolicyDrafter />} />
              <Route path="integrations" element={<Navigate to="/settings/integrations" replace />} />
              <Route path="users" element={<UserManagement />} />
              <Route path="settings/risk-categories" element={<RiskCategorySettings />} />
              <Route path="settings/risk-owners" element={<RiskOwnerSettings />} />
              <Route path="settings/general" element={<GeneralSettings />} />
              <Route path="settings/integrations" element={<IntegrationSettingsPage />} />
              <Route path="settings/security" element={<SecuritySettingsPage />} />
              {/* Other routes will be added later */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster richColors position="bottom-right" />
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default App
