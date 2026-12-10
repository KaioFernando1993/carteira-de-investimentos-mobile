import { useEffect, useRef, useState } from 'react'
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
  const dialogo = useRef(null)
  const [aberto, setAberto] = useState(false)
  const [vez, setVez] = useState(0) // muda a cada abertura para o formulário começar vazio

  useEffect(() => {
    const d = dialogo.current
    if (aberto && !d.open) {
      d.showModal()
      // Já deixa o primeiro campo pronto para digitar (o valor, no gasto).
      d.querySelector('[data-foco], input[type="text"]')?.focus()
    }
    if (!aberto && d.open) d.close()
  }, [aberto])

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

      <dialog
        ref={dialogo}
        className="gaveta"
        aria-labelledby="gaveta-titulo"
        onClose={() => setAberto(false)}
        // Tocar fora da gaveta (no fundo escuro) fecha.
        onClick={(e) => e.target === e.currentTarget && setAberto(false)}
      >
        <div className="gaveta-conteudo">
          <div className="gaveta-topo">
            <h2 id="gaveta-titulo">Novo lançamento</h2>
            <button className="gaveta-fechar" onClick={() => setAberto(false)} aria-label="Fechar">
              ✕
            </button>
          </div>
          {aberto && (
            <Formulario
              key={vez}
              tipoInicial="gasto"
              onSalvarGasto={salvarGasto}
              onSalvarConta={salvarConta}
              onSalvarInvestimento={salvarInvestimento}
            />
          )}
        </div>
      </dialog>
    </>
  )
}
