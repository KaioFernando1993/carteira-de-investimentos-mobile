import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import TituloPagina from '../components/TituloPagina.jsx'
import Card from '../components/Card.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { distribuicaoInvestimentos, estimativaAposentadoria, evolucaoDoMes, formatarReais, formatarReaisCurto, formatarTempo, mesDe, nomeDoMes, situacaoMeta, somarMeses, tempoAposentadoria } from '../utils/calculos.js'
import ResumoMeta from '../components/ResumoMeta.jsx'
import { formatarPct } from '../utils/rendimento.js'
import { useIndices } from '../utils/taxas.js'
import Rendimento from '../components/Rendimento.jsx'
import Simulador from '../components/Simulador.jsx'
import { BotoesItem, useEdicaoItens } from '../components/EdicaoItens.jsx'
import './Investimentos.css'

const pctBr = (n) => `${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

// Índices atuais buscados na API do Banco Central.
function IndicesMercado() {
  const { indices, atualizadoEm, carregando, erro, atualizar } = useIndices()
  const itens = indices
    ? [
        ['Selic', `${pctBr(indices.selic.valor)} a.a.`, indices.selic.data],
        ['CDI', `${pctBr(indices.cdi.valor)} a.a.`, indices.cdi.data],
        ['IPCA (12 meses)', pctBr(indices.ipca.valor), indices.ipca.data.slice(3)],
        ['Poupança', `${pctBr(indices.poupanca.valorAno)} a.a.`, indices.poupanca.data],
      ]
    : []

  return (
    <Card titulo="Índices do mercado hoje" className="secao">
      {indices ? (
        <div className="indices">
          {itens.map(([nome, valor, data]) => (
            <div key={nome}>
              <span>{nome}</span>
              <strong>{valor}</strong>
              <small>ref. {data}</small>
            </div>
          ))}
        </div>
      ) : (
        <p className="vazio">{carregando ? 'Buscando índices no Banco Central…' : 'Índices ainda não carregados.'}</p>
      )}
      <div className="indices-rodape">
        <span className="aviso">
          Fonte: Banco Central (SGS)
          {atualizadoEm && ` · atualizado em ${new Date(atualizadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`}
        </span>
        <button className="botao-secundario" onClick={atualizar} disabled={carregando}>
          {carregando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>
      {erro && <p className="formulario-erro">Não foi possível buscar os índices ({erro}). Mostrando os últimos salvos.</p>}
    </Card>
  )
}

// Lista dos investimentos: valor, porcentagem atual (com a conta em tamanho menor), editar e excluir.
function MeusInvestimentos() {
  const { dados } = useDados()
  const { indices } = useIndices()
  const edicao = useEdicaoItens()
  return (
    <Card titulo={`Meus investimentos (${dados.investimentos.length})`} className="secao">
      <ul className="lista-rentabilidade">
        {dados.investimentos.map((inv) => (
          <li key={inv.id}>
            <div className="inv-info">
              <strong>{inv.nome}</strong>
              <small>
                {inv.local || 'Banco não informado'} · {inv.tipo}
                {Number(inv.aporteMensal) > 0 && ` · aporte ${formatarReais(inv.aporteMensal)}/mês${inv.diaAporte ? ` no dia ${inv.diaAporte}` : ' (sem dia)'}`}
              </small>
              {(inv.paraAposentadoria || inv.meta) && (
                <span className="inv-etiquetas">
                  {inv.paraAposentadoria && <span className="etiqueta">Aposentadoria</span>}
                  {inv.meta && <span className="etiqueta">Meta</span>}
                </span>
              )}
            </div>
            <div className="inv-numeros">
              <strong className="inv-valor">{formatarReais(inv.valorAtual)}</strong>
              <Rendimento inv={inv} indices={indices} />
            </div>
            <BotoesItem nome={inv.nome} onEditar={() => edicao.editarInvestimento(inv)} onExcluir={() => edicao.excluirInvestimento(inv)} />
          </li>
        ))}
      </ul>
      {edicao.gaveta}
    </Card>
  )
}

export default function Investimentos() {
  const { dados } = useDados()
  const [agrupar, setAgrupar] = useState('local')
  const distribuicao = distribuicaoInvestimentos(dados, agrupar)
  const totalInvestido = dados.investimentos.reduce((s, i) => s + Number(i.valorAtual || 0), 0)

  return (
    <div className="investimentos">
      <TituloPagina>Investimentos</TituloPagina>
      <p className="subtitulo">
        {dados.investimentos.length > 0 ? `Total investido: ${formatarReais(totalInvestido)}` : 'Nenhum investimento cadastrado ainda.'}
      </p>

      <IndicesMercado />
      {dados.investimentos.length > 0 && <MeusInvestimentos />}
      <Metas />
      {dados.investimentos.length > 0 && <EvolucaoMensal />}
      <Aposentadoria />
      <EstimativaAposentadoria />
      <Simulador />

      {dados.investimentos.length === 0 ? (
        <p className="vazio">Toque no + para cadastrar um investimento.</p>
      ) : (
        <Card titulo="Onde estão os investimentos">
          <div className="alternar" role="group" aria-label="Agrupar por">
            <button className={agrupar === 'local' ? 'ativo' : ''} onClick={() => setAgrupar('local')}>Por instituição</button>
            <button className={agrupar === 'tipo' ? 'ativo' : ''} onClick={() => setAgrupar('tipo')}>Por tipo</button>
          </div>
          <div className="grafico" style={{ height: Math.max(140, distribuicao.length * 44 + 20) }}>
            <ResponsiveContainer>
              <BarChart data={distribuicao} layout="vertical" margin={{ top: 0, right: 110, left: 8, bottom: 0 }} barCategoryGap={8}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="nome" width={130} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [formatarReais(v), 'Valor']} cursor={{ fill: 'var(--grade)', opacity: 0.5 }} />
                <Bar dataKey="valor" fill="var(--serie-1)" radius={[0, 4, 4, 0]} maxBarSize={24}>
                  <LabelList
                    dataKey="valor"
                    position="right"
                    formatter={(v) => `${formatarReais(v)} · ${totalInvestido ? Math.round((v / totalInvestido) * 100) : 0}%`}
                    className="rotulo-barra"
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  )
}

// Aposentadoria por tempo: contribuído, quanto falta (calculado) e previsão.
function Aposentadoria() {
  const { dados } = useDados()
  const t = tempoAposentadoria(dados)

  return (
    <Card titulo="Aposentadoria" className="secao">
      {!t.definido ? (
        <p className="vazio">
          Informe data de nascimento, sexo e tempo de contribuição em <Link to="/ajustes">Ajustes</Link>.
        </p>
      ) : t.falta === null ? (
        <p className="vazio">Não foi possível calcular a previsão com os dados informados.</p>
      ) : (
        <>
          <div className="anos">
            <div>
              <span>Contribuído</span>
              <strong>{formatarTempo(t.contribuido)}</strong>
            </div>
            <div>
              <span>Falta</span>
              <strong className={t.concluido ? 'valor-positivo' : ''}>{t.concluido ? 'Nada' : formatarTempo(t.falta)}</strong>
            </div>
            <div>
              <span>Previsão</span>
              <strong>{t.concluido ? 'Já pode aposentar' : nomeDoMes(t.mesPrevisto)}</strong>
            </div>
          </div>
          <div
            className="barra-anos"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(t.progresso * 100)}
            aria-label="Progresso até a aposentadoria"
          >
            <div style={{ width: `${t.progresso * 100}%` }} />
          </div>
          <p className="aviso barra-legenda">
            Idade atual {formatarTempo(t.idadeAtual)} · na aposentadoria: {Math.floor(t.idadeNaData / 12)} anos de idade e{' '}
            {formatarTempo(t.contribuicaoNaData)} de contribuição
          </p>
          <p className="aviso regra">
            <strong>{t.regra}:</strong> {t.regraDescricao}. Estimativa — confira no Meu INSS.
          </p>
        </>
      )}
    </Card>
  )
}

// Projeção dos investimentos de aposentadoria com juros compostos à taxa atual.
function EstimativaAposentadoria() {
  const { dados } = useDados()
  const { indices } = useIndices()
  const e = estimativaAposentadoria(dados, indices)

  return (
    <Card titulo="Projeção na aposentadoria" className="secao">
      {e.itens.length === 0 ? (
        <p className="vazio">
          Marque investimentos como "Para aposentadoria" (no + ao cadastrar, ou no lápis para editar) para ver a projeção.
        </p>
      ) : !e.calculavel ? (
        <p className="vazio">
          Complete os dados da aposentadoria em <Link to="/ajustes">Ajustes</Link> para calcular a projeção.
        </p>
      ) : (
        <>
          <div className="estimativa-total">
            <span>Total projetado {e.meses > 0 ? `em ${nomeDoMes(e.mesPrevisto).toLowerCase()}` : 'hoje'}</span>
            <strong className="valor-positivo">{formatarReais(e.totalEstimado)}</strong>
            {e.meses > 0 && (
              <div className="composicao">
                <span><i className="ponto ponto-1" />Hoje <b>{formatarReais(e.totalAtual)}</b></span>
                <span><i className="ponto ponto-2" />Aportes <b>{formatarReais(e.totalAportes)}</b></span>
                <span><i className="ponto ponto-3" />Juros <b>{formatarReais(e.totalJuros)}</b></span>
              </div>
            )}
            {e.meses > 0 && <small className="com-rendimento">Sem rendimento seriam {formatarReais(e.totalSemRendimento)}</small>}
          </div>

          {e.serie.length > 1 && (
            <div className="grafico">
              <ResponsiveContainer>
                <LineChart data={e.serie} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="rotulo" tickLine={false} minTickGap={16} />
                  <YAxis tickFormatter={formatarReaisCurto} width={80} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v, nome) => [formatarReais(v), nome]} labelFormatter={(l) => `Ano ${l}`} />
                  <Legend iconType="plainline" wrapperStyle={{ fontSize: 13 }} />
                  <Line name="Com juros" type="monotone" dataKey="comJuros" stroke="var(--serie-1)" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                  <Line name="Só o que foi investido" type="monotone" dataKey="investido" stroke="var(--serie-2)" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <table className="tabela-estimativa">
            <thead>
              <tr>
                <th>Investimento</th>
                <th>Hoje</th>
                <th>Aporte/mês</th>
                <th>Rendimento</th>
                <th>Na aposentadoria</th>
              </tr>
            </thead>
            <tbody>
              {e.itens.map((i) => (
                <tr key={i.inv.id}>
                  <td>
                    {i.inv.nome}
                    {i.inv.local && <small> · {i.inv.local}</small>}
                  </td>
                  <td>{formatarReais(i.atual)}</td>
                  <td>{formatarReais(i.aporte)}</td>
                  <td>
                    {i.taxaAno !== null ? formatarPct(i.taxaAno) : '—'}
                    <small className="com-rendimento">{i.calculo}</small>
                  </td>
                  <td>
                    <strong>{formatarReais(i.estimado)}</strong>
                    {e.meses > 0 && i.juros > 0 && <small className="com-rendimento">+ {formatarReais(i.juros)} de juros</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="aviso regra">
            Juros compostos mês a mês à taxa atual de cada investimento, mais os aportes mensais, até a data prevista da
            aposentadoria. Supõe que as taxas de hoje se mantenham; não desconta imposto de renda nem inflação.
            {e.algumSemTaxa && ' Investimentos sem taxa (renda variável ou prefixado sem taxa) entram só com os aportes.'}
          </p>
        </>
      )}
    </Card>
  )
}

// Por investimento: saldo do mês anterior, juros gerados no mês, aporte e saldo final.
function EvolucaoMensal() {
  const { dados } = useDados()
  const { indices } = useIndices()
  const [mes, setMes] = useState(mesDe())
  const ev = evolucaoDoMes(dados, indices, mes)
  const podeVoltar = mes > ev.primeiroMes
  const pctMes = (n) => `${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% a.m.`

  return (
    <Card titulo="Evolução do mês" className="secao">
      <div className="seletor-mes seletor-mes-compacto">
        <button className="botao-secundario" onClick={() => setMes(somarMeses(mes, -1))} disabled={!podeVoltar} aria-label="Mês anterior">‹</button>
        <strong>{nomeDoMes(mes)}</strong>
        <button className="botao-secundario" onClick={() => setMes(somarMeses(mes, 1))} aria-label="Próximo mês">›</button>
        {mes !== mesDe() && <button className="botao-secundario" onClick={() => setMes(mesDe())}>Hoje</button>}
      </div>

      <div className="evolucao-totais">
        <div><span>Mês anterior</span><strong>{formatarReais(ev.totalAnterior)}</strong></div>
        <div><span>Juros do mês</span><strong className="valor-positivo">+ {formatarReais(ev.totalJuros)}</strong></div>
        <div><span>Aportes</span><strong>+ {formatarReais(ev.totalAportes)}</strong></div>
        <div><span>Saldo com aporte</span><strong>{formatarReais(ev.totalAtual)}</strong></div>
      </div>

      <ul className="lista-evolucao">
        {ev.itens.map((i) => (
          <li key={i.inv.id}>
            <div className="evolucao-nome">
              <strong>{i.inv.nome}</strong>
              <small>{i.inv.local || i.inv.tipo}</small>
            </div>
            {!i.disponivel ? (
              <p className="vazio">Cadastrado em {nomeDoMes(i.referencia).toLowerCase()}: sem dados antes disso.</p>
            ) : (
              <div className="evolucao-conta">
                <div>
                  <span>Mês anterior</span>
                  <b>{formatarReais(i.saldoAnterior)}</b>
                </div>
                <div>
                  <span>Juros do mês</span>
                  <b className="valor-positivo">+ {formatarReais(i.juros)}</b>
                  <small>{i.taxaAno !== null ? `${pctMes(i.taxaMes)} (${formatarPct(i.taxaAno)})` : i.calculo}</small>
                </div>
                <div>
                  <span>Aporte</span>
                  <b>+ {formatarReais(i.aporte)}</b>
                </div>
                <div>
                  <span>Saldo com aporte</span>
                  <b>{formatarReais(i.saldoAtual)}</b>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="aviso regra">
        Estimativa a partir do valor informado no cadastro, com a taxa atual de cada investimento e o aporte mensal cadastrado.
        Os juros do mês são calculados sobre o saldo do mês anterior.
      </p>
    </Card>
  )
}

// Investimentos com meta (juntar para um objetivo): progresso, prazo e aporte necessário.
function Metas() {
  const { dados } = useDados()
  const { indices } = useIndices()
  const comMeta = dados.investimentos.filter((i) => i.meta)
  if (comMeta.length === 0) return null

  return (
    <Card titulo={`Metas (${comMeta.length})`} className="secao">
      <ul className="lista-metas">
        {comMeta.map((inv) => {
          const s = situacaoMeta(inv, indices)
          return (
            <li key={inv.id}>
              <div className="meta-cabecalho">
                <div>
                  <strong>{inv.nome}</strong>
                  <small>
                    {inv.local || 'Banco não informado'} · {inv.tipo} · aporte {formatarReais(inv.aporteMensal)}/mês
                  </small>
                </div>
                <div className="meta-objetivo">
                  {inv.meta.valor && <span>Meta {formatarReais(inv.meta.valor)}</span>}
                  {inv.meta.data && <span>até {nomeDoMes(inv.meta.data).toLowerCase()}</span>}
                </div>
              </div>
              {s && <ResumoMeta s={s} />}
              <Rendimento inv={inv} indices={indices} />
            </li>
          )
        })}
      </ul>
      <p className="aviso regra">
        Saldo de hoje estimado a partir do valor informado, com juros à taxa atual e os aportes mensais. As previsões supõem que
        a taxa de hoje se mantenha.
      </p>
    </Card>
  )
}
