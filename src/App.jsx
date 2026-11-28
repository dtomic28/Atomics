import { Routes, Route } from 'react-router-dom'
import Intro from './pages/Intro.jsx'
import SandboxPage from './pages/SandboxPage.jsx'
import EquationsPage from './pages/EquationsPage.jsx'
import StoichiometryPage from './pages/StoichiometryPage.jsx'
import StructurePage from './pages/StructurePage.jsx'
import './App.css'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Intro />} />
      <Route path="/sandbox" element={<SandboxPage />} />
      <Route path="/enacbe" element={<EquationsPage />} />
      <Route path="/naloge" element={<StoichiometryPage />} />
      <Route path="/zgradba" element={<StructurePage />} />
    </Routes>
  )
}

export default App
