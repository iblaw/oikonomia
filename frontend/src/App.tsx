import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { DataIntegrationsPage } from '@/pages/DataIntegrationsPage'
import { MethodPage } from '@/pages/MethodPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { ResourcePlanningPage } from '@/pages/ResourcePlanningPage'

export function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/planning" element={<ResourcePlanningPage />} />
          <Route path="/method" element={<MethodPage />} />
          <Route path="/data" element={<DataIntegrationsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  )
}

export default App
