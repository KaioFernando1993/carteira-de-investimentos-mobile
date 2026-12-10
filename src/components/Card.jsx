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
export function CardValor({ rotulo, valor, tom, className = '' }) {
  return (
    <div className={`card card-valor ${className}`}>
      <span className="card-valor-rotulo">{rotulo}</span>
      <strong className={`card-valor-numero ${tom ? `valor-${tom}` : ''}`}>{valor}</strong>
    </div>
  )
}
