// Esconder os valores (R$ •••••), para abrir o app perto de outras pessoas.
// A escolha fica guardada no aparelho e vale para todas as telas.
import { createContext, useContext } from 'react'

const CHAVE = 'financas-pessoais:ocultar-valores'

function lerEscolha() {
  try {
    return localStorage.getItem(CHAVE) === '1'
  } catch {
    return false
  }
}

let oculto = lerEscolha()

// Lido pelas funções de formatação (formatarReais), que não são componentes.
export function valoresOcultos() {
  return oculto
}

export function definirValoresOcultos(valor) {
  oculto = valor
  try {
    localStorage.setItem(CHAVE, valor ? '1' : '0')
  } catch {
    // Sem espaço ou modo privado: vale só até fechar o app.
  }
}

export const PrivacidadeContext = createContext({ oculto: false, alternar: () => {} })

export function usePrivacidade() {
  return useContext(PrivacidadeContext)
}
