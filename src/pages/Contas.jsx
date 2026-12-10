import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import TituloPagina from '../components/TituloPagina.jsx'
import CampoReais from '../components/CampoReais.jsx'
import Calendario from '../components/Calendario.jsx'
import Card, { CardValor } from '../components/Card.jsx'
import { useAviso } from '../components/Aviso.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import {
  categoriaGasto,
  dataDoDia,
  formatarData,
  formatarReais,
  formatarReaisCurto,
  gastosPorCategoria,
  mesDe,
  nomeDoMes,
  resumoDoMes,
  somarMeses,
} from '../utils/calculos.js'
import './Contas.css'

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
      Gastos: round2(r.totalGastos),
      Aportes: round2(r.aportes),
    }
  })

  return (
    <div>
      <TituloPagina>Contas</TituloPagina>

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
        <CardValor rotulo="Gastos do dia a dia" valor={formatarReais(resumo.totalGastos)} />
        <CardValor rotulo="Aportes" valor={formatarReais(resumo.aportes)} />
        <CardValor rotulo="Saldo" valor={formatarReais(resumo.saldo)} tom={resumo.saldo >= 0 ? 'positivo' : 'negativo'} className="card-largo" />
      </div>
      {!resumo.salarioInformado && <p className="aviso">Horas deste mês não informadas — salário considerado R$ 0,00.</p>}

      <Calendario mes={mes} contas={resumo.contas} onMarcarPaga={(id, pago) => atualizarContaMes(id, mes, { pago })} />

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
                      <CampoReais
                        placeholder={String(c.conta.valor)}
                        value={c.valorReal}
                        onChange={(v) => atualizarContaMes(c.conta.id, mes, { valorReal: v })}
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

      <GastosDoMes mes={mes} gastos={resumo.gastos} total={resumo.totalGastos} />

      <Card titulo="Salário × saídas (últimos 6 meses)">
        <div className="grafico">
          <ResponsiveContainer>
            <BarChart data={historico} barGap={2} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="mes" tickLine={false} />
              <YAxis tickFormatter={formatarReaisCurto} width={72} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => formatarReais(v)} cursor={{ fill: 'var(--grade)', opacity: 0.5 }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
              <Bar dataKey="Salário" fill="var(--serie-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="Contas" stackId="saidas" fill="var(--serie-2)" stroke="var(--superficie)" strokeWidth={1} maxBarSize={28} />
              <Bar dataKey="Gastos" stackId="saidas" fill="var(--serie-4)" stroke="var(--superficie)" strokeWidth={1} maxBarSize={28} />
              <Bar dataKey="Aportes" stackId="saidas" fill="var(--serie-3)" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}

// Gastos do dia a dia do mês: total por categoria e a lista, com opção de excluir.
function GastosDoMes({ mes, gastos, total }) {
  const { excluirGasto, restaurarGasto } = useDados()
  const avisar = useAviso()
  const porCategoria = gastosPorCategoria(gastos)
  const maior = porCategoria[0]?.total || 1

  function excluir(gasto) {
    excluirGasto(gasto.id)
    avisar('Gasto excluído', { rotulo: 'Desfazer', acao: () => restaurarGasto(gasto) })
  }

  return (
    <Card titulo={`Gastos do dia a dia de ${nomeDoMes(mes).toLowerCase()}`} className="secao">
      {gastos.length === 0 ? (
        <p className="vazio">Nenhum gasto neste mês. Toque no + para lançar.</p>
      ) : (
        <>
          <ul className="gastos-categorias">
            {porCategoria.map(({ categoria, total: valor }) => (
              <li key={categoria.id}>
                <span className="gastos-cat-nome">
                  <span aria-hidden="true">{categoria.icone}</span> {categoria.nome}
                </span>
                <span className="gastos-cat-valor">{formatarReais(valor)}</span>
                <span className="gastos-barra" aria-hidden="true">
                  <span style={{ width: `${(valor / maior) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="gastos-total">
            Total: <strong>{formatarReais(total)}</strong>
          </p>

          <ul className="lista-gastos">
            {gastos.map((g) => {
              const cat = categoriaGasto(g.categoria)
              return (
                <li key={g.id}>
                  <span className="gasto-icone" aria-hidden="true">
                    {cat.icone}
                  </span>
                  <span className="gasto-info">
                    <strong>{g.descricao || cat.nome}</strong>
                    <span className="conta-det">
                      {formatarData(dataDoDia(g.data))}
                      {g.descricao && ` · ${cat.nome}`}
                    </span>
                  </span>
                  <span className="conta-valor">{formatarReais(g.valor)}</span>
                  <button className="gasto-excluir" onClick={() => excluir(g)} aria-label={`Excluir gasto ${g.descricao || cat.nome}`}>
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Card>
  )
}

function round2(n) {
  return Math.round(n * 100) / 100
}
