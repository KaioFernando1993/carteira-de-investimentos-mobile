import './Card.css'

// Cartão genérico. "destaque" muda o visual: 'alerta' para conta atrasada.
export default function Card({ titulo, children, destaque, className = '' }) {
  return (
    <section className={`card ${destaque ? `card-${destaque}` : ''} ${className}`}>
      {titulo && <h2 className="card-titulo">{titulo}</h2>}
      {children}
    </section>
  )
}

// Cartão pequeno com um número em destaque.
// Com "onClick", vira um botão e mostra a "dica" embaixo (ex.: "Informar horas").
export function CardValor({ rotulo, valor, tom, className = '', onClick, dica }) {
  const conteudo = (
    <>
      <span className="card-valor-rotulo">{rotulo}</span>
      <strong className={`card-valor-numero ${tom ? `valor-${tom}` : ''}`}>{valor}</strong>
      {dica && <span className="card-valor-dica">{dica}</span>}
    </>
  )
  if (onClick) {
    return (
      <button type="button" className={`card card-valor ${className}`} onClick={onClick}>
        {conteudo}
      </button>
    )
  }
  return <div className={`card card-valor ${className}`}>{conteudo}</div>
}
