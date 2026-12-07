import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card, { CardValor } from '../components/Card.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { formatarData, formatarReais, mesDe, nomeDoMes, resumoDoMes, somarMeses } from '../utils/calculos.js'
import './Contas.css'

const reaisCurto = (v) => (Math.abs(v) >= 1000 ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `R$ ${v}`)

export default function Contas() {
  const { dados, atualizarContaMes } = useDados()
  const [mes, setMes] = useState(mesDe())
  const resumo = resumoDoMes(dados, mes)
  const hoje = new Date(new Date().toDateString())

  // Últimos 6 meses até o mês escolhido: salário × saídas.
  const historico = Array.from({ length: 6 }, (_, i) => {
    const m = somarMeses(mes, i - 5)
    const r = resumoDoMes(dados, m)
    return {
      mes: `${nomeDoMes(m).slice(0, 3)}/${m.slice(2, 4)}`,
      Salário: round2(r.salario),
      Contas: round2(r.totalContas),
      Aportes: round2(r.aportes),
    }
  })

  return (
    <div>
      <h1>Contas</h1>

      <div className="seletor-mes">
        <button className="botao-secundario" onClick={() => setMes(somarMeses(mes, -1))} aria-label="Mês anterior">‹</button>
        <strong>{nomeDoMes(mes)}</strong>
        <button className="botao-secundario" onClick={() => setMes(somarMeses(mes, 1))} aria-label="Próximo mês">›</button>
        {mes !== mesDe() && (
          <button className="botao-secundario" onClick={() => setMes(mesDe())}>Hoje</button>
        )}
      </div>

      <div className="grade-cards secao">
        <CardValor rotulo="Salário do mês" valor={formatarReais(resumo.salario)} />
        <CardValor rotulo="Total de contas" valor={formatarReais(resumo.totalContas)} />
        <CardValor rotulo="Aportes" valor={formatarReais(resumo.aportes)} />
        <CardValor rotulo="Saldo" valor={formatarReais(resumo.saldo)} tom={resumo.saldo >= 0 ? 'positivo' : 'negativo'} />
      </div>
      {!resumo.salarioInformado && <p className="aviso">Horas deste mês não informadas — salário considerado R$ 0,00.</p>}

      <Card titulo={`Contas de ${nomeDoMes(mes).toLowerCase()}`} className="secao">
        {resumo.contas.length === 0 ? (
          <p className="vazio">Nenhuma conta neste mês.</p>
        ) : (
          <ul className="lista-contas">
            {resumo.contas.map((c) => {
              const atrasada = !c.pago && c.vencimento < hoje
              return (
                <li key={c.conta.id} className={c.pago ? 'paga' : ''}>
                  <label className="conta-check">
                    <input
                      type="checkbox"
                      checked={c.pago}
                      onChange={(e) => atualizarContaMes(c.conta.id, mes, { pago: e.target.checked })}
                    />
                    <span className="conta-info">
                      <strong>{c.conta.nome}</strong>
                      <span className={`conta-det ${atrasada ? 'atrasada' : ''}`}>
                        {c.pago ? 'Paga' : atrasada ? 'Atrasada' : 'Vence'} · {formatarData(c.vencimento)}
                        {c.parcelaAtual && ` · parcela ${c.parcelaAtual}/${c.conta.totalParcelas}`}
                      </span>
                    </span>
                  </label>
                  {c.conta.variavel ? (
                    <label className="valor-real">
                      <span>Valor real (previsto {formatarReais(c.conta.valor)})</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={String(c.conta.valor)}
                        value={c.valorReal}
                        onChange={(e) => atualizarContaMes(c.conta.id, mes, { valorReal: e.target.value })}
                      />
                    </label>
                  ) : null}
                  <span className="conta-valor">{formatarReais(c.valor)}</span>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Card titulo="Salário × contas e aportes (últimos 6 meses)">
        <div className="grafico">
          <ResponsiveContainer>
            <BarChart data={historico} barGap={2} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="mes" tickLine={false} />
              <YAxis tickFormatter={reaisCurto} width={72} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => formatarReais(v)} cursor={{ fill: 'var(--grade)', opacity: 0.5 }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
              <Bar dataKey="Salário" fill="var(--serie-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="Contas" stackId="saidas" fill="var(--serie-2)" stroke="var(--superficie)" strokeWidth={1} maxBarSize={28} />
              <Bar dataKey="Aportes" stackId="saidas" fill="var(--serie-3)" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}

function round2(n) {
  return Math.round(n * 100) / 100
}
