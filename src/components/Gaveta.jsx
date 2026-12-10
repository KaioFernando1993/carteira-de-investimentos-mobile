import { useEffect, useId, useRef } from 'react'
import './Gaveta.css'

// Janela que sobe de baixo no celular (no computador, aparece no meio da tela).
// Usada pelo botão "+", pela edição de contas e investimentos e pelas horas do mês.
// Fecha no ✕, ao tocar no fundo escuro ou com o botão "voltar"/Esc.
export default function Gaveta({ aberto, onFechar, titulo, children, focoInicial = true }) {
  const dialogo = useRef(null)
  const idTitulo = useId()

  useEffect(() => {
    const d = dialogo.current
    if (aberto && !d.open) {
      d.showModal()
      // Já deixa o primeiro campo pronto para digitar (na edição, não: o teclado cobriria a gaveta).
      if (focoInicial) (d.querySelector('[data-foco]') || d.querySelector('input[type="text"], input[type="number"]'))?.focus()
    }
    if (!aberto && d.open) d.close()
  }, [aberto]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <dialog
      ref={dialogo}
      className="gaveta"
      aria-labelledby={idTitulo}
      onClose={onFechar}
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div className="gaveta-conteudo">
        <div className="gaveta-topo">
          <h2 id={idTitulo}>{titulo}</h2>
          <button className="gaveta-fechar" onClick={onFechar} aria-label="Fechar">
            ✕
          </button>
        </div>
        {aberto && children}
      </div>
    </dialog>
  )
}
