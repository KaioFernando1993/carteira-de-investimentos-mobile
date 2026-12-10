import { useEffect, useRef, useState } from 'react'
import Formulario from './Formulario.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import './BotaoAdicionar.css'

// Botão "+" flutuante, presente em todas as telas. Abre o formulário numa gaveta
// que sobe de baixo, para lançar uma conta ou investimento sem trocar de tela.
export default function BotaoAdicionar() {
  const { adicionarConta, adicionarInvestimento } = useDados()
  const dialogo = useRef(null)
  const [aberto, setAberto] = useState(false)
  const [vez, setVez] = useState(0) // muda a cada abertura para o formulário começar vazio
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    const d = dialogo.current
    if (aberto && !d.open) {
      d.showModal()
      // Já deixa o campo Nome pronto para digitar.
      d.querySelector('input[type="text"]')?.focus()
    }
    if (!aberto && d.open) d.close()
  }, [aberto])

  // Some com o aviso "adicionada" depois de alguns segundos.
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 2500)
    return () => clearTimeout(t)
  }, [aviso])

  function abrir() {
    setVez((v) => v + 1)
    setAberto(true)
  }

  function salvarConta(conta) {
    adicionarConta(conta)
    setAberto(false)
    setAviso(`Conta "${conta.nome}" adicionada`)
  }

  function salvarInvestimento(inv) {
    adicionarInvestimento(inv)
    setAberto(false)
    setAviso(`Investimento "${inv.nome}" adicionado`)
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
          {aberto && <Formulario key={vez} onSalvarConta={salvarConta} onSalvarInvestimento={salvarInvestimento} />}
        </div>
      </dialog>

      <div className="aviso-flutuante" role="status" aria-live="polite">
        {aviso && <span>✓ {aviso}</span>}
      </div>
    </>
  )
}
