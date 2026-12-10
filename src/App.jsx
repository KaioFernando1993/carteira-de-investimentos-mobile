import { Routes, Route, Navigate } from 'react-router-dom'
import Menu from './components/Menu.jsx'
import BotaoAdicionar from './components/BotaoAdicionar.jsx'
import { AvisoProvider } from './components/Aviso.jsx'
import Inicio from './pages/Inicio.jsx'
import Lancamentos from './pages/Lancamentos.jsx'
import Investimentos from './pages/Investimentos.jsx'
import Contas from './pages/Contas.jsx'
import { DadosProvider } from './utils/DadosContext.jsx'

export default function App() {
  return (
    <DadosProvider>
      <AvisoProvider>
        <div className="app">
          <Menu />
          <main className="conteudo">
            <Routes>
              <Route path="/" element={<Inicio />} />
              <Route path="/lancamentos" element={<Lancamentos />} />
              <Route path="/investimentos" element={<Investimentos />} />
              <Route path="/contas" element={<Contas />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <BotaoAdicionar />
        </div>
      </AvisoProvider>
    </DadosProvider>
  )
}
