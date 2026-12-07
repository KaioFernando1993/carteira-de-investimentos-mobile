import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { pedirArmazenamentoPersistente } from './utils/backup.js'
import './styles/global.css'

// Pede ao navegador para não apagar os dados do app quando faltar espaço.
pedirArmazenamentoPersistente()

// Rotas com "#": funcionam em qualquer endereço (inclusive subpasta) e offline.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
