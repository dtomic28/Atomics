import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Intro from './pages/Intro.jsx'
import SandboxPage from './pages/SandboxPage.jsx'
import MissionTracker from './components/MissionTracker.jsx'
import './App.css'

// Exercise pages are loaded on demand: the lab (the first screen after the intro) stays in the main
// bundle, the heavier chemistry pages each come in their own chunk.
const EquationsPage = lazy(() => import('./pages/EquationsPage.jsx'))
const StoichiometryPage = lazy(() => import('./pages/StoichiometryPage.jsx'))
const StructurePage = lazy(() => import('./pages/StructurePage.jsx'))
const OrganicPage = lazy(() => import('./pages/OrganicPage.jsx'))
const MissionsPage = lazy(() => import('./pages/MissionsPage.jsx'))
const NamesPage = lazy(() => import('./pages/NamesPage.jsx'))
const PeriodicTablePage = lazy(() => import('./pages/PeriodicTablePage.jsx'))

function App() {
  return (
    <Suspense fallback={<p className="page-loading">Nalaganje …</p>}>
      <Routes>
        <Route path="/" element={<Intro />} />
        <Route path="/sandbox" element={<SandboxPage />} />
        <Route path="/enacbe" element={<EquationsPage />} />
        <Route path="/naloge" element={<StoichiometryPage />} />
        <Route path="/zgradba" element={<StructurePage />} />
        <Route path="/organska" element={<OrganicPage />} />
        <Route path="/misije" element={<MissionsPage />} />
        <Route path="/imena" element={<NamesPage />} />
        <Route path="/periodni-sistem" element={<PeriodicTablePage />} />
      </Routes>
      <MissionTracker />
    </Suspense>
  )
}

export default App
