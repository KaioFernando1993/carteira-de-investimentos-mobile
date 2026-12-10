import { usePrivacidade } from '../utils/privacidade.js'
import './TituloPagina.css'

// Título da tela com o botão 👁 ao lado, para esconder ou mostrar os valores
// de qualquer tela. A escolha vale para o app todo.
export default function TituloPagina({ children }) {
  return (
    <div className="titulo-pagina">
      <h1>{children}</h1>
      <BotaoOlho />
    </div>
  )
}

function BotaoOlho() {
  const { oculto, alternar } = usePrivacidade()
  const rotulo = oculto ? 'Mostrar valores' : 'Esconder valores'
  return (
    <button className="botao-olho" onClick={alternar} aria-label={rotulo} title={rotulo} aria-pressed={oculto}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        {oculto && <path d="M3 3l18 18" />}
      </svg>
    </button>
  )
}
