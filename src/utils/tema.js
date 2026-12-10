// Modo claro / escuro. A escolha fica no localStorage; sem escolha ("automático"), segue o sistema.
// O index.html já aplica o tema salvo antes de desenhar a página, para não piscar.
import { createContext, useContext, useEffect, useState } from 'react'

const CHAVE = 'financas-pessoais:tema'
const consultaEscuro = () => window.matchMedia('(prefers-color-scheme: dark)')

function temaSalvo() {
  const t = localStorage.getItem(CHAVE)
  return t === 'claro' || t === 'escuro' ? t : null
}

function temaDoSistema() {
  return consultaEscuro().matches ? 'escuro' : 'claro'
}

function aplicar(tema) {
  document.documentElement.dataset.tema = tema
}

export const TemaContext = createContext(null)

// Usado uma vez, no App. As telas leem com useTema().
export function useTemaDoApp() {
  const [tema, setTema] = useState(() => temaSalvo() || temaDoSistema())
  const [escolha, setEscolha] = useState(() => temaSalvo() || 'sistema')

  useEffect(() => {
    aplicar(tema)
  }, [tema])

  // No automático, acompanha a mudança do sistema.
  useEffect(() => {
    const mq = consultaEscuro()
    const aoMudar = () => {
      if (!temaSalvo()) setTema(temaDoSistema())
    }
    mq.addEventListener('change', aoMudar)
    return () => mq.removeEventListener('change', aoMudar)
  }, [])

  // escolha: 'claro' | 'escuro' | 'sistema'
  function definir(nova) {
    if (nova === 'sistema') {
      localStorage.removeItem(CHAVE)
      setTema(temaDoSistema())
    } else {
      localStorage.setItem(CHAVE, nova)
      setTema(nova)
    }
    setEscolha(nova)
  }

  return { tema, escolha, definir }
}

export function useTema() {
  return useContext(TemaContext)
}
