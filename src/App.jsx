import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Menu from './components/Menu.jsx'
import BotaoAdicionar from './components/BotaoAdicionar.jsx'
import { AvisoProvider } from './components/Aviso.jsx'
import Inicio from './pages/Inicio.jsx'
import Lancamentos from './pages/Lancamentos.jsx'
import Investimentos from './pages/Investimentos.jsx'
import Contas from './pages/Contas.jsx'
import { DadosProvider } from './utils/DadosContext.jsx'
import { PrivacidadeContext, definirValoresOcultos, valoresOcultos } from './utils/privacidade.js'
import { atualizarOcultarNosAvisos } from './utils/avisos.js'

export default function App() {
  // Fica aqui no topo para que, ao esconder/mostrar os valores, todas as telas
  // sejam desenhadas de novo com o formato certo.
  const [oculto, setOculto] = useState(valoresOcultos)
  const privacidade = {
    oculto,
    alternar() {
      definirValoresOcultos(!oculto)
      atualizarOcultarNosAvisos(!oculto) // o aviso de vencimento também esconde o valor
      setOculto(!oculto)
    },
  }

  return (
    <PrivacidadeContext.Provider value={privacidade}>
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
    </PrivacidadeContext.Provider>
  )
}
