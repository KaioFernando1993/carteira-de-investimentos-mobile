import { useState } from 'react'
import { Link } from 'react-router-dom'
import Card from './Card.jsx'
import CampoReais from './CampoReais.jsx'
import { useAviso } from './Aviso.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { formatarReais, formatarTempo, nomeDoMes, simularAporteExtra } from '../utils/calculos.js'
import { useIndices } from '../utils/taxas.js'
import { vibrar } from '../utils/vibrar.js'
import './Simulador.css'

const mesCurto = (mes) => nomeDoMes(mes).toLowerCase()

// Simulador "E se…?": quanto as metas e a aposentadoria adiantam com um aporte a mais por mês.
// Só mostra a conta; o botão "Usar este aporte" grava o novo aporte no investimento.
export default function Simulador() {
  const { dados, editarInvestimento } = useDados()
  const { indices } = useIndices()
  const avisar = useAviso()
  const opcoes = dados.investimentos.filter((i) => i.meta || i.paraAposentadoria)
  const [extra, setExtra] = useState('200')
  const [escolhido, setEscolhido] = useState(opcoes[0]?.id || '')
  if (opcoes.length === 0) return null

  const inv = opcoes.find((i) => i.id === escolhido) || opcoes[0]
  const valorExtra = Number(extra) || 0
  const sim = valorExtra > 0 ? simularAporteExtra(dados, inv, valorExtra, indices) : null
  const aporteAtual = Number(inv.aporteMensal || 0)

  function usar() {
    const anterior = inv.aporteMensal
    editarInvestimento(inv.id, { aporteMensal: Math.round((aporteAtual + valorExtra) * 100) / 100 })
    vibrar()
    avisar(`Aporte de ${inv.nome} agora é ${formatarReais(aporteAtual + valorExtra)} por mês`, {
      rotulo: 'Desfazer',
      acao: () => editarInvestimento(inv.id, { aporteMensal: anterior }),
    })
    setExtra('')
  }

  return (
    <Card titulo="E se…?" className="secao simulador">
      <div className="sim-campos">
        <label className="campo">
          Aportar a mais por mês
          <CampoReais value={extra} onChange={setExtra} />
        </label>
        <label className="campo">
          Em qual investimento
          <select value={inv.id} onChange={(e) => setEscolhido(e.target.value)}>
            {opcoes.map((i) => (
              <option key={i.id} value={i.id}>
                {i.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="sim-det">
        Hoje: {formatarReais(aporteAtual)} por mês → simulando <strong>{formatarReais(aporteAtual + valorExtra)}</strong>
      </p>

      {sim && (
        <ul className="sim-resultados" aria-live="polite">
          {sim.meta && <ResultadoMeta nome={inv.nome} {...sim.meta} />}
          {sim.aposentadoria && <ResultadoAposentadoria {...sim.aposentadoria} />}
        </ul>
      )}

      {sim && (
        <div className="form-acoes">
          <button type="button" className="botao" onClick={usar}>
            Usar este aporte
          </button>
        </div>
      )}
      <p className="sim-nota">É só uma simulação: nada muda até você tocar em "Usar este aporte". Supõe as taxas de hoje.</p>
    </Card>
  )
}

function ResultadoMeta({ nome, antes, depois }) {
  const linhas = []
  if (antes.concluida) {
    linhas.push(<>A meta de {nome} já foi alcançada. ✓</>)
  } else if (antes.alvo) {
    if (depois.mesAlvo && antes.mesAlvo) {
      const ganho = antes.mesesAteAlvo - depois.mesesAteAlvo
      linhas.push(
        ganho > 0 ? (
          <>
            Chega na meta em <strong>{mesCurto(depois.mesAlvo)}</strong> em vez de {mesCurto(antes.mesAlvo)}:{' '}
            <strong className="valor-positivo">{formatarTempo(ganho)} antes</strong>
          </>
        ) : (
          <>Chega na meta no mesmo mês ({mesCurto(antes.mesAlvo)}): o valor a mais é pequeno para adiantar um mês.</>
        ),
      )
    } else if (depois.mesAlvo) {
      linhas.push(
        <>
          Passa a chegar na meta em <strong>{mesCurto(depois.mesAlvo)}</strong> (hoje não chega com o aporte atual).
        </>,
      )
    } else {
      linhas.push(<>Mesmo assim não chega na meta em 100 anos.</>)
    }
  }
  if (antes.data && !antes.vencida && !antes.concluida) {
    linhas.push(
      <>
        Em {mesCurto(antes.data)}: <strong>{formatarReais(depois.valorNaData)}</strong> em vez de {formatarReais(antes.valorNaData)} (
        <span className="valor-positivo">+{formatarReais(depois.valorNaData - antes.valorNaData)}</span>)
      </>,
    )
    if (antes.alvo && antes.atingeNoPrazo !== depois.atingeNoPrazo && depois.atingeNoPrazo) {
      linhas.push(<strong className="valor-positivo">Com isso, dá para chegar na meta no prazo. ✓</strong>)
    }
  }
  return (
    <li>
      <span className="sim-titulo">🎯 Meta: {nome}</span>
      {linhas.map((l, i) => (
        <span key={i} className="sim-linha">
          {l}
        </span>
      ))}
    </li>
  )
}

function ResultadoAposentadoria({ semDados, antes, depois, mesPrevisto, diferenca, aportes, juros }) {
  return (
    <li>
      <span className="sim-titulo">🏖️ Aposentadoria</span>
      {semDados ? (
        <span className="sim-linha">
          Complete os dados da aposentadoria em <Link to="/ajustes">Ajustes</Link> para simular.
        </span>
      ) : (
        <>
          <span className="sim-linha">
            Em {mesCurto(mesPrevisto)}: <strong>{formatarReais(depois)}</strong> em vez de {formatarReais(antes)}
          </span>
          <span className="sim-linha">
            <strong className="valor-positivo">+{formatarReais(diferenca)}</strong>: {formatarReais(aportes)} de aportes a mais e{' '}
            {formatarReais(juros)} de juros
          </span>
        </>
      )}
    </li>
  )
}
