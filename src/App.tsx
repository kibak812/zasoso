import { useEffect } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { Shell } from './components/Shell'
import { ToastHost } from './components/Toast'
import { useStore } from './lib/store'
import { AnalysisPage } from './pages/AnalysisPage'
import { CompletePage } from './pages/CompletePage'
import { LibraryPage } from './pages/LibraryPage'
import { NewProjectPage } from './pages/NewProjectPage'
import { PlanPage } from './pages/PlanPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { SettingsPage } from './pages/SettingsPage'
import { StylePage } from './pages/StylePage'
import { WritePage } from './pages/WritePage'

export function App() {
  const hydrateApiKeys = useStore((s) => s.hydrateApiKeys)

  useEffect(() => {
    void hydrateApiKeys()
  }, [hydrateApiKeys])

  return (
    <HashRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<ProjectsPage />} />
          <Route path="/new" element={<NewProjectPage />} />
          <Route path="/project/:id/analyze" element={<AnalysisPage />} />
          <Route path="/project/:id/plan" element={<PlanPage />} />
          <Route path="/project/:id/write" element={<WritePage />} />
          <Route path="/project/:id/done" element={<CompletePage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/styles" element={<StylePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
      <ToastHost />
    </HashRouter>
  )
}
