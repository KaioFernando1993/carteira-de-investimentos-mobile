import { formatarReais, formatarTempo, nomeDoMes } from '../utils/calculos.js'
import './ResumoMeta.css'

// Resumo da situação de uma meta (resultado de situacaoMeta).
// Mostra progresso, quando atinge o valor, quanto terá na data e o aporte necessário.
export default function ResumoMeta({ s, compacto = false }) {
  const linhas = []

  if (s.concluida) {
    linhas.push({ tom: 'positivo', texto: <>Meta atingida! Você já tem {formatarReais(s.saldo)}.</> })
  } else {
    // Só valor (ou valor + data): quando chega lá com o aporte atual.
    if (s.alvo) {
      if (s.mesesAteAlvo !== undefined) {
        linhas.push({
          texto: (
            <>
              Com o aporte atual, chega em <b>{formatarReais(s.alvo)}</b> em <b>{nomeDoMes(s.mesAlvo).toLowerCase()}</b>{' '}
              ({formatarTempo(s.mesesAteAlvo)}).
            </>
          ),
        })
      } else {
        linhas.push({ tom: 'negativo', texto: <>Com o aporte e a taxa atuais, não chega em {formatarReais(s.alvo)}. Aumente o aporte.</> })
      }
    }

    // Data: quanto terá até lá.
    if (s.data) {
      if (s.vencida) {
        linhas.push({ tom: 'negativo', texto: <>O prazo ({nomeDoMes(s.data).toLowerCase()}) já passou.</> })
      } else {
        linhas.push({
          texto: (
            <>
              Em <b>{nomeDoMes(s.data).toLowerCase()}</b> terá cerca de <b>{formatarReais(s.valorNaData)}</b>.
            </>
          ),
        })
      }
    }

    // Valor + data: dá tempo? Se não, qual aporte precisa.
    if (s.alvo && s.data && !s.vencida) {
      if (s.atingeNoPrazo) {
        linhas.push({ tom: 'positivo', texto: <>Dá tempo de atingir a meta no prazo.</> })
      } else {
        linhas.push({
          tom: 'negativo',
          texto: (
            <>
              Para chegar no prazo, aporte <b>{formatarReais(s.aporteNecessario)}/mês</b> (hoje: {formatarReais(s.aporte)}).
            </>
          ),
        })
      }
    }
  }

  return (
    <div className={`resumo-meta ${compacto ? 'compacto' : ''}`}>
      {s.alvo > 0 && (
        <div className="meta-progresso">
          <div className="meta-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.progresso * 100)} aria-label="Progresso da meta">
            <div style={{ width: `${s.progresso * 100}%` }} />
          </div>
          <span>
            {formatarReais(s.saldo)} de {formatarReais(s.alvo)} · <b>{Math.round(s.progresso * 100)}%</b>
          </span>
        </div>
      )}
      <ul>
        {linhas.map((l, i) => (
          <li key={i} className={l.tom ? `tom-${l.tom}` : ''}>
            {l.texto}
          </li>
        ))}
      </ul>
    </div>
  )
}
