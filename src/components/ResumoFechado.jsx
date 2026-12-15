import { useState } from 'react'
import Card from './Card.jsx'
import { formatarReais, nomeDoMes, resumoMesFechado } from '../utils/calculos.js'
import './ResumoFechado.css'

// Resumo do mês que fechou: aparece no Início do dia 1 ao dia 7. O ✕ esconde até o mês seguinte.
const CHAVE = 'financas-pessoais:resumo-fechado' // mês (AAAA-MM) cujo resumo foi fechado

function lerFechado() {
  try {
    return localStorage.getItem(CHAVE)
  } catch {
    return null
  }
}

const nomeCurto = (mes) => nomeDoMes(mes).split(' ')[0].toLowerCase()
const pct = (n) => `${Math.round(Math.abs(n) * 100)}%`

export default function ResumoFechado({ dados, onInformarHoras }) {
  const [fechado, setFechado] = useState(lerFechado)
  const r = resumoMesFechado(dados)
  if (!r || fechado === r.mes) return null

  function fechar() {
    try {
      localStorage.setItem(CHAVE, r.mes)
    } catch {
      // sem espaço ou modo privado: some só até fechar o app
    }
    setFechado(r.mes)
  }

  const sobrou = r.saldo >= 0
  const c = r.comparacao
  const antes = nomeCurto(r.mesAnterior)

  return (
    <Card titulo={`Como foi ${nomeCurto(r.mes)}`} className="secao resumo-fechado">
      <button type="button" className="rf-fechar" onClick={fechar} aria-label="Fechar o resumo">
        ✕
      </button>
      <p className="rf-rotulo">{sobrou ? 'Sobrou' : 'Faltou'}</p>
      <strong className={`rf-valor ${sobrou ? 'valor-positivo' : 'valor-negativo'}`}>{formatarReais(Math.abs(r.saldo))}</strong>
      {!r.salarioInformado && (
        <p className="aviso">
          As horas de {nomeCurto(r.mes)} não foram informadas, então o salário entrou como R$ 0,00.{' '}
          <button type="button" className="link-botao" onClick={() => onInformarHoras(r.mes)}>
            Informar horas
          </button>
        </p>
      )}
      <ul className="rf-lista">
        {r.maiorCategoria && (
          <li>
            <span className="rf-icone" aria-hidden="true">{r.maiorCategoria.categoria.icone}</span>
            <span>
              Onde mais gastou: <strong>{r.maiorCategoria.categoria.nome}</strong>, {formatarReais(r.maiorCategoria.total)} (
              {pct(r.maiorCategoria.parte)} dos gastos do dia a dia)
            </span>
          </li>
        )}
        {c && (
          <li>
            <span className="rf-icone" aria-hidden="true">{c.saldo >= 0 ? '↑' : '↓'}</span>
            <span>
              {c.saldo === 0 ? (
                <>Sobrou o mesmo que em {antes}</>
              ) : (
                <>
                  Sobrou <strong>{formatarReais(Math.abs(c.saldo))} {c.saldo > 0 ? 'a mais' : 'a menos'}</strong> que em {antes}
                </>
              )}
            </span>
          </li>
        )}
        {c && c.gastos !== null && (
          <li>
            <span className="rf-icone" aria-hidden="true">{c.gastos <= 0 ? '↓' : '↑'}</span>
            <span>
              {Math.round(c.gastos * 100) === 0 ? (
                <>Gastos do dia a dia iguais aos de {antes}</>
              ) : (
                <>
                  Gastou <strong>{pct(c.gastos)} {c.gastos < 0 ? 'menos' : 'mais'}</strong> no dia a dia que em {antes}
                </>
              )}
            </span>
          </li>
        )}
        {r.totalContas > 0 && (
          <li>
            <span className="rf-icone" aria-hidden="true">✓</span>
            <span>
              {r.contasPagas} de {r.totalContas} contas marcadas como pagas
            </span>
          </li>
        )}
      </ul>
    </Card>
  )
}
