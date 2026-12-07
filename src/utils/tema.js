// Modo claro / escuro. A escolha fica no localStorage; sem escolha, segue o sistema.
import { useEffect, useState } from 'react'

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

export function useTema() {
  const [tema, setTema] = useState(() => temaSalvo() || temaDoSistema())

  useEffect(() => {
    aplicar(tema)
  }, [tema])

  // Enquanto o usuário não escolher, acompanha a mudança do sistema.
  useEffect(() => {
    const mq = consultaEscuro()
    const aoMudar = () => {
      if (!temaSalvo()) setTema(temaDoSistema())
    }
    mq.addEventListener('change', aoMudar)
    return () => mq.removeEventListener('change', aoMudar)
  }, [])

  function alternar() {
    const novo = tema === 'escuro' ? 'claro' : 'escuro'
    localStorage.setItem(CHAVE, novo)
    setTema(novo)
  }

  return { tema, alternar }
}
