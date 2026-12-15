import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import TituloPagina from '../components/TituloPagina.jsx'
import Calendario from '../components/Calendario.jsx'
import Card, { CardValor } from '../components/Card.jsx'
import GavetaHoras from '../components/GavetaHoras.jsx'
import { BotoesItem, useEdicaoItens } from '../components/EdicaoItens.jsx'
import { useAviso } from '../components/Aviso.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import {
  categoriaEntrada,
  categoriaGasto,
  contasEncerradas,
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
  const [horasAberta, setHorasAberta] = useState(false)
  const [parametros, setParametros] = useSearchParams()

  // Atalho do ícone (8.5): "#/contas?horas=1" já abre as horas do mês atual.
  const pedeHoras = parametros.get('horas')
  useEffect(() => {
    if (!pedeHoras) return
    setMes(mesDe())
    setHorasAberta(true)
    setParametros((p) => {
      p.delete('horas')
      return p
    }, { replace: true })
  }, [pedeHoras]) // eslint-disable-line react-hooks/exhaustive-deps
  const edicao = useEdicaoItens()
  const resumo = resumoDoMes(dados, mes)
  const encerradas = contasEncerradas(dados, mes)
  const hoje = new Date(new Date().toDateString())

  // Últimos 6 meses até o mês escolhido: renda (salário + entradas extras) × saídas.
  const historico = Array.from({ length: 6 }, (_, i) => {
    const m = somarMeses(mes, i - 5)
    const r = resumoDoMes(dados, m)
    return {
      mes: `${nomeDoMes(m).slice(0, 3)}/${m.slice(2, 4)}`,
      Renda: round2(r.salario + r.totalEntradas),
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
        <CardValor
          rotulo="Salário do mês"
          valor={formatarReais(resumo.salario)}
          onClick={() => setHorasAberta(true)}
          dica={resumo.salarioInformado ? 'Editar horas' : 'Informar horas'}
        />
        {resumo.totalEntradas > 0 && <CardValor rotulo="Entradas extras" valor={formatarReais(resumo.totalEntradas)} tom="positivo" />}
        <CardValor rotulo="Total de contas" valor={formatarReais(resumo.totalContas)} />
        <CardValor rotulo="Gastos do dia a dia" valor={formatarReais(resumo.totalGastos)} />
        <CardValor rotulo="Aportes" valor={formatarReais(resumo.aportes)} />
        <CardValor rotulo="Saldo" valor={formatarReais(resumo.saldo)} tom={resumo.saldo >= 0 ? 'positivo' : 'negativo'} className="card-largo" />
      </div>
      {!resumo.salarioInformado && (
        <p className="aviso">
          Horas deste mês não informadas, então o salário conta como R$ 0,00.{' '}
          <button type="button" className="link-botao" onClick={() => setHorasAberta(true)}>
            Informar horas
          </button>
        </p>
      )}
      <GavetaHoras aberto={horasAberta} onFechar={() => setHorasAberta(false)} mes={mes} />

      <Calendario mes={mes} contas={resumo.contas} onMarcarPaga={(id, pago) => atualizarContaMes(id, mes, { pago })} />

      <Card titulo={`Contas de ${nomeDoMes(mes).toLowerCase()}`} className="secao">
        {resumo.contas.length === 0 && encerradas.length === 0 ? (
          <p className="vazio">Nenhuma conta neste mês. Toque no + para cadastrar.</p>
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
                  <span className="conta-valor">{formatarReais(c.valor)}</span>
                  <BotoesItem nome={c.conta.nome} onEditar={() => edicao.editarConta(c.conta)} onExcluir={() => edicao.excluirConta(c.conta)} />
                </li>
              )
            })}
            {encerradas.map(({ conta, fim }) => (
              <li key={conta.id} className="encerrada">
                <span className="conta-info">
                  <strong>{conta.nome}</strong>
                  <span className="conta-det">
                    <span className="etiqueta">Encerrada em {fim.slice(5)}/{fim.slice(0, 4)}</span>
                    <span>{conta.totalParcelas} parcelas</span>
                  </span>
                </span>
                <span className="conta-valor">{formatarReais(conta.valor)}</span>
                <BotoesItem nome={conta.nome} onEditar={() => edicao.editarConta(conta)} onExcluir={() => edicao.excluirConta(conta)} />
              </li>
            ))}
          </ul>
        )}
        {encerradas.length > 0 && <p className="aviso">As contas encerradas aparecem em cinza e não entram na soma do mês.</p>}
      </Card>
      {edicao.gaveta}

      <GastosDoMes mes={mes} gastos={resumo.gastos} total={resumo.totalGastos} />
      {resumo.entradas.length > 0 && <EntradasDoMes mes={mes} entradas={resumo.entradas} total={resumo.totalEntradas} />}

      <Card titulo="Renda × saídas (últimos 6 meses)">
        <div className="grafico">
          <ResponsiveContainer>
            <BarChart data={historico} barGap={2} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="mes" tickLine={false} />
              <YAxis tickFormatter={formatarReaisCurto} width={72} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => formatarReais(v)} cursor={{ fill: 'var(--grade)', opacity: 0.5 }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
              <Bar dataKey="Renda" fill="var(--serie-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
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

// Entradas extras do mês (freela, 13º, venda...): a lista, com opção de excluir.
function EntradasDoMes({ mes, entradas, total }) {
  const { excluirEntrada, restaurarEntrada } = useDados()
  const avisar = useAviso()

  function excluir(entrada) {
    excluirEntrada(entrada.id)
    avisar('Entrada excluída', { rotulo: 'Desfazer', acao: () => restaurarEntrada(entrada) })
  }

  return (
    <Card titulo={`Entradas extras de ${nomeDoMes(mes).toLowerCase()}`} className="secao">
      <p className="gastos-total">
        Total: <strong className="valor-positivo">+ {formatarReais(total)}</strong>
      </p>
      <ul className="lista-gastos">
        {entradas.map((e) => {
          const cat = categoriaEntrada(e.categoria)
          return (
            <li key={e.id}>
              <span className="gasto-icone" aria-hidden="true">
                {cat.icone}
              </span>
              <span className="gasto-info">
                <strong>{e.descricao || cat.nome}</strong>
                <span className="conta-det">
                  {formatarData(dataDoDia(e.data))}
                  {e.descricao && ` · ${cat.nome}`}
                </span>
              </span>
              <span className="conta-valor valor-positivo">+ {formatarReais(e.valor)}</span>
              <button className="gasto-excluir" onClick={() => excluir(e)} aria-label={`Excluir entrada ${e.descricao || cat.nome}`}>
                ✕
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function round2(n) {
  return Math.round(n * 100) / 100
}
