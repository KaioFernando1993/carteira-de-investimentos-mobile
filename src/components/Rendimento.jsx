import { formatarPct, rendimentoAtual } from '../utils/rendimento.js'
import './Rendimento.css'

// % ao ano em destaque e, menor, a conta que gerou o número.
export default function Rendimento({ inv, indices }) {
  const r = rendimentoAtual(inv, indices)
  if (r.taxaAno === null) return <span className="item-rendimento"><small>{r.motivo}</small></span>
  return (
    <span className="item-rendimento">
      <strong>{formatarPct(r.taxaAno)}</strong>
      <small>
        {r.calculo}
        {r.usouPadrao && ' · padrão'}
      </small>
    </span>
  )
}
