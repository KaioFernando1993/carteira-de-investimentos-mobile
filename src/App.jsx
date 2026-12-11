import { useEffect, useRef, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Menu from './components/Menu.jsx'
import BotaoAdicionar from './components/BotaoAdicionar.jsx'
import { AvisoProvider, useAviso } from './components/Aviso.jsx'
import TelaCadastro, { precisaCadastro } from './components/TelaCadastro.jsx'
import TelaBloqueio from './components/TelaBloqueio.jsx'
import Inicio from './pages/Inicio.jsx'
import Ajustes from './pages/Ajustes.jsx'
import Investimentos from './pages/Investimentos.jsx'
import Contas from './pages/Contas.jsx'
import { DadosProvider, useDados } from './utils/DadosContext.jsx'
import { PrivacidadeContext, definirValoresOcultos, valoresOcultos } from './utils/privacidade.js'
import { atualizarOcultarNosAvisos } from './utils/avisos.js'
import { TemaContext, useTemaDoApp } from './utils/tema.js'
import { TEMPO_FORA, bloqueioAtivo } from './utils/bloqueio.js'

// Bloqueio (8.10): bloqueia ao abrir o app e ao voltar depois de mais de 1 minuto fora.
// Atualizar a tela (puxar para baixo) recarrega a página: para não pedir o PIN de novo,
// guarda no sessionStorage quando saiu desbloqueado. O sessionStorage some ao fechar o app.
const CHAVE_SESSAO = 'financas-pessoais:sessao'

function comecaBloqueado() {
  if (!bloqueioAtivo()) return false
  try {
    const saiuEm = Number(sessionStorage.getItem(CHAVE_SESSAO))
    sessionStorage.removeItem(CHAVE_SESSAO)
    return !(saiuEm && Date.now() - saiuEm < TEMPO_FORA)
  } catch {
    return true // sem sessionStorage: bloqueia, como antes
  }
}

function useBloqueio() {
  const [bloqueado, setBloqueado] = useState(comecaBloqueado)
  const bloqueadoRef = useRef(bloqueado)
  bloqueadoRef.current = bloqueado

  useEffect(() => {
    let saiuEm = null
    function guardarSessao() {
      try {
        if (bloqueioAtivo() && !bloqueadoRef.current) sessionStorage.setItem(CHAVE_SESSAO, String(Date.now()))
      } catch { /* sem sessionStorage: na próxima abertura pede o PIN */ }
    }
    function aoMudar() {
      if (!bloqueioAtivo()) return
      if (document.visibilityState === 'hidden') {
        saiuEm = Date.now()
        guardarSessao()
        // Esconde o conteúdo, para não aparecer na lista de apps abertos.
        document.documentElement.classList.add('app-escondido')
      } else {
        document.documentElement.classList.remove('app-escondido')
        if (saiuEm && Date.now() - saiuEm > TEMPO_FORA) setBloqueado(true)
        saiuEm = null
      }
    }
    document.addEventListener('visibilitychange', aoMudar)
    window.addEventListener('pagehide', guardarSessao)
    return () => {
      document.removeEventListener('visibilitychange', aoMudar)
      window.removeEventListener('pagehide', guardarSessao)
    }
  }, [])

  return { bloqueado, desbloquear: () => setBloqueado(false) }
}

export default function App() {
  const tema = useTemaDoApp()
  const { bloqueado, desbloquear } = useBloqueio()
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
    <TemaContext.Provider value={tema}>
      <PrivacidadeContext.Provider value={privacidade}>
        <DadosProvider>
          <AvisoProvider>
            {bloqueado ? <TelaBloqueio onDesbloquear={desbloquear} /> : <Conteudo />}
          </AvisoProvider>
        </DadosProvider>
      </PrivacidadeContext.Provider>
    </TemaContext.Provider>
  )
}

// O app em si. No primeiro acesso (ou se faltar nome, sexo ou nascimento), mostra antes o cadastro.
function Conteudo() {
  const { dados } = useDados()
  const avisar = useAviso()
  // Decide uma vez ao abrir: durante o cadastro os dados mudam, mas ele só some ao concluir.
  const [cadastrando, setCadastrando] = useState(() => precisaCadastro(dados))

  function concluir() {
    setCadastrando(false)
    avisar('Tudo pronto! Toque no + para lançar seus gastos e contas.')
  }

  if (cadastrando) return <TelaCadastro onConcluir={concluir} />

  return (
    <div className="app">
      <Menu />
      <main className="conteudo">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/contas" element={<Contas />} />
          <Route path="/investimentos" element={<Investimentos />} />
          <Route path="/ajustes" element={<Ajustes />} />
          {/* A antiga tela Lançamentos virou Ajustes (cadastros agora ficam no botão +). */}
          <Route path="/lancamentos" element={<Navigate to="/ajustes" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <BotaoAdicionar />
    </div>
  )
}
