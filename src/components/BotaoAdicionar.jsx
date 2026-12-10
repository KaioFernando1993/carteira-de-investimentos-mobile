import { useState } from 'react'
import Gaveta from './Gaveta.jsx'
import Formulario from './Formulario.jsx'
import { useAviso } from './Aviso.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { categoriaGasto, formatarReais } from '../utils/calculos.js'
import './BotaoAdicionar.css'

// Botão "+" flutuante, presente em todas as telas. Abre o formulário numa gaveta
// que sobe de baixo, para lançar um gasto, uma conta ou um investimento sem trocar de tela.
export default function BotaoAdicionar() {
  const { adicionarConta, adicionarInvestimento, adicionarGasto } = useDados()
  const avisar = useAviso()
  const [aberto, setAberto] = useState(false)
  const [vez, setVez] = useState(0) // muda a cada abertura para o formulário começar vazio

  function abrir() {
    setVez((v) => v + 1)
    setAberto(true)
  }

  function salvarGasto(gasto) {
    adicionarGasto(gasto)
    setAberto(false)
    const cat = categoriaGasto(gasto.categoria)
    avisar(`Gasto de ${formatarReais(gasto.valor)} em ${cat.nome} adicionado`)
  }

  function salvarConta(conta) {
    adicionarConta(conta)
    setAberto(false)
    avisar(`Conta "${conta.nome}" adicionada`)
  }

  function salvarInvestimento(inv) {
    adicionarInvestimento(inv)
    setAberto(false)
    avisar(`Investimento "${inv.nome}" adicionado`)
  }

  return (
    <>
      <button className="fab" onClick={abrir} aria-label="Novo lançamento" title="Novo lançamento">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <Gaveta aberto={aberto} onFechar={() => setAberto(false)} titulo="Novo lançamento">
        <Formulario
          key={vez}
          tipoInicial="gasto"
          onSalvarGasto={salvarGasto}
          onSalvarConta={salvarConta}
          onSalvarInvestimento={salvarInvestimento}
        />
      </Gaveta>
    </>
  )
}
