import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import GameProvider from './context/GameProvider.jsx'
import { LearningProvider } from './context/LearningProvider.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LearningProvider>
        <GameProvider>
          <App />
        </GameProvider>
      </LearningProvider>
    </BrowserRouter>
  </StrictMode>,
)
