import { useState } from 'react'
import Card from './Card.jsx'
import { formatarReais, mesDe } from '../utils/calculos.js'
import './Calendario.css'

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const NOMES_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

// Situação de uma conta no dia: paga, atrasada (venceu e não foi paga) ou a vencer.
function situacao(c, hoje) {
  if (c.pago) return 'paga'
  return c.vencimento < hoje ? 'atrasada' : 'avencer'
}
const ROTULO = { paga: 'Paga', atrasada: 'Atrasada', avencer: 'A vencer' }

// Minimizar o calendário: a escolha fica guardada no aparelho.
const CHAVE_MINIMIZADO = 'financas-pessoais:calendario-minimizado'
function lerMinimizado() {
  try {
    return localStorage.getItem(CHAVE_MINIMIZADO) === '1'
  } catch {
    return false
  }
}

// "2 a vencer · 1 atrasada · 3 pagas", para mostrar com o calendário minimizado.
function resumoDoMes(contas, hoje) {
  if (contas.length === 0) return 'Nenhuma conta neste mês.'
  const n = { avencer: 0, atrasada: 0, paga: 0 }
  for (const c of contas) n[situacao(c, hoje)]++
  const partes = []
  if (n.avencer) partes.push(`${n.avencer} a vencer`)
  if (n.atrasada) partes.push(`${n.atrasada} ${n.atrasada === 1 ? 'atrasada' : 'atrasadas'}`)
  if (n.paga) partes.push(`${n.paga} ${n.paga === 1 ? 'paga' : 'pagas'}`)
  return partes.join(' · ')
}

// Calendário do mês com as contas marcadas no dia de vencimento.
// Tocar num dia mostra as contas dele, com a caixa para marcar como paga.
export default function Calendario({ mes, contas, onMarcarPaga }) {
  const hoje = new Date(new Date().toDateString())
  const ehMesAtual = mes === mesDe()
  const [escolhido, setEscolhido] = useState(ehMesAtual ? hoje.getDate() : null)
  const [mesDoEscolhido, setMesDoEscolhido] = useState(mes)
  const [minimizado, setMinimizado] = useState(lerMinimizado)

  function alternarMinimizado() {
    const novo = !minimizado
    setMinimizado(novo)
    try {
      localStorage.setItem(CHAVE_MINIMIZADO, novo ? '1' : '0')
    } catch {
      // sem espaço: vale só até fechar o app
    }
  }
  // Trocou de mês: começa no dia de hoje (mês atual) ou sem dia escolhido.
  if (mesDoEscolhido !== mes) {
    setMesDoEscolhido(mes)
    setEscolhido(ehMesAtual ? hoje.getDate() : null)
  }

  const [ano, m] = mes.split('-').map(Number)
  const diasNoMes = new Date(ano, m, 0).getDate()
  const primeiroDiaSemana = new Date(ano, m - 1, 1).getDay()

  // Contas agrupadas pelo dia de vencimento (o dia 31 em mês curto já vem ajustado).
  const porDia = {}
  for (const c of contas) (porDia[c.vencimento.getDate()] ??= []).push(c)

  const celulas = [...Array(primeiroDiaSemana).fill(null), ...Array.from({ length: diasNoMes }, (_, i) => i + 1)]
  const doDia = escolhido ? porDia[escolhido] || [] : []

  const topo = (
    <div className="calendario-topo">
      <h2 className="card-titulo">Calendário de vencimentos</h2>
      <button
        type="button"
        className="botao-secundario calendario-alternar"
        onClick={alternarMinimizado}
        aria-expanded={!minimizado}
        aria-controls="calendario-conteudo"
      >
        {minimizado ? 'Mostrar' : 'Minimizar'}
        <span aria-hidden="true">{minimizado ? ' ▾' : ' ▴'}</span>
      </button>
    </div>
  )

  if (minimizado) {
    return (
      <Card className="secao calendario-card">
        {topo}
        <p className="calendario-resumo">{resumoDoMes(contas, hoje)}</p>
      </Card>
    )
  }

  return (
    <Card className="secao calendario-card">
      {topo}
      <div id="calendario-conteudo">
        <div className="calendario">
          {DIAS_SEMANA.map((d, i) => (
            <span key={i} className="calendario-semana" aria-hidden="true">
              {d}
            </span>
          ))}
          {celulas.map((dia, i) => {
            if (!dia) return <span key={`v${i}`} />
            const lista = porDia[dia] || []
            const situacoes = lista.map((c) => situacao(c, hoje))
            // A cor do dia segue a situação mais urgente: atrasada > a vencer > paga.
            const principal = situacoes.includes('atrasada') ? 'atrasada' : situacoes.includes('avencer') ? 'avencer' : situacoes.length ? 'paga' : ''
            const ehHoje = ehMesAtual && dia === hoje.getDate()
            const nome = `${dia}${ehHoje ? ', hoje' : ''}${lista.length ? `, ${lista.length} ${lista.length === 1 ? 'conta' : 'contas'}` : ''}`
            return (
              <button
                key={dia}
                type="button"
                className={['calendario-dia', principal && `tem-${principal}`, ehHoje && 'hoje', escolhido === dia && 'escolhido'].filter(Boolean).join(' ')}
                onClick={() => setEscolhido(dia)}
                aria-label={nome}
                aria-pressed={escolhido === dia}
              >
                <span className="calendario-numero">{dia}</span>
                <span className="calendario-marcas" aria-hidden="true">
                  {situacoes.slice(0, 3).map((s, j) => (
                    <span key={j} className={`marca marca-${s}`} />
                  ))}
                </span>
              </button>
            )
          })}
        </div>

        <div className="calendario-legenda" aria-hidden="true">
          <span><span className="marca marca-avencer" /> A vencer</span>
          <span><span className="marca marca-atrasada" /> Atrasada</span>
          <span><span className="marca marca-paga" /> Paga</span>
        </div>

        {escolhido && (
          <div className="calendario-detalhe" aria-live="polite">
            <strong>
              Dia {escolhido} ({NOMES_SEMANA[new Date(ano, m - 1, escolhido).getDay()]})
            </strong>
            {doDia.length === 0 ? (
              <p className="vazio">Nenhuma conta vence neste dia.</p>
            ) : (
              <ul>
                {doDia.map((c) => {
                  const s = situacao(c, hoje)
                  return (
                    <li key={c.conta.id}>
                      <label>
                        <input type="checkbox" checked={c.pago} onChange={(e) => onMarcarPaga(c.conta.id, e.target.checked)} />
                        <span className="calendario-conta">{c.conta.nome}</span>
                      </label>
                      <span className={`calendario-situacao situacao-${s}`}>{ROTULO[s]}</span>
                      <span className="calendario-valor">{formatarReais(c.valor)}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}
