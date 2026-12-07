import { estimativaAposentadoria, formatarReais, mesDe, mesesEntre } from '../utils/calculos.js'
import { useDados } from '../utils/DadosContext.jsx'
import { formatarPct, rendimentoAtual } from '../utils/rendimento.js'
import { useIndices } from '../utils/taxas.js'
import './ListaItens.css'

// % ao ano em destaque e, menor, a conta que gerou o número.
export function Rendimento({ inv, indices }) {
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

// Parcelas que ainda faltam a partir deste mês.
function restantesHoje(c) {
  const passados = Math.max(0, mesesEntre(c.mesInicio, mesDe()))
  return Math.max(0, Number(c.totalParcelas) - Number(c.parcelasPagas) - passados)
}

// Lista de contas e investimentos, cada item com botões de editar e excluir.
export default function ListaItens({ contas, investimentos, editandoId, onEditarConta, onEditarInvestimento, onExcluirConta, onExcluirInvestimento }) {
  const { dados } = useDados()
  const { indices } = useIndices()
  const estimativa = estimativaAposentadoria(dados, indices)
  const estimadoDe = (id) => estimativa.itens.find((x) => x.inv.id === id)?.estimado

  function confirmar(nome, acao) {
    if (window.confirm(`Excluir "${nome}"?`)) acao()
  }

  function Acoes({ item, onEditar, onExcluir }) {
    return (
      <div className="item-acoes">
        <button className="botao-secundario" onClick={() => onEditar(item)} disabled={editandoId === item.id}>
          {editandoId === item.id ? 'Editando…' : 'Editar'}
        </button>
        <button className="botao-secundario botao-perigo" onClick={() => confirmar(item.nome, () => onExcluir(item.id))}>
          Excluir
        </button>
      </div>
    )
  }

  return (
    <div className="lista-itens">
      <h3>Contas ({contas.length})</h3>
      {contas.length === 0 && <p className="vazio">Nenhuma conta cadastrada.</p>}
      <ul>
        {contas.map((c) => (
          <li key={c.id} className={editandoId === c.id ? 'editando' : ''}>
            <div className="item-info">
              <strong>{c.nome}</strong>
              <span className="item-detalhe">
                {c.tipo === 'parcelada'
                  ? `Parcelada · ${restantesHoje(c)} de ${c.totalParcelas} restantes`
                  : c.variavel
                    ? 'Fixa variável'
                    : 'Fixa'}
                {' · '}vence dia {c.diaVencimento}
              </span>
            </div>
            <span className="item-valor">
              {c.variavel && <small>previsto </small>}
              {formatarReais(c.valor)}
            </span>
            <Acoes item={c} onEditar={onEditarConta} onExcluir={onExcluirConta} />
          </li>
        ))}
      </ul>

      <h3>Investimentos ({investimentos.length})</h3>
      {investimentos.length === 0 && <p className="vazio">Nenhum investimento cadastrado.</p>}
      <ul>
        {investimentos.map((i) => (
          <li key={i.id} className={editandoId === i.id ? 'editando' : ''}>
            <div className="item-info">
              <strong>
                {i.nome}
                {i.paraAposentadoria && <span className="etiqueta">Aposentadoria</span>}
                {i.meta && <span className="etiqueta">Meta{i.meta.valor ? ` ${formatarReais(i.meta.valor)}` : ''}{i.meta.data ? ` até ${i.meta.data.slice(5)}/${i.meta.data.slice(0, 4)}` : ''}</span>}
              </strong>
              <span className="item-detalhe">
                {i.tipo}
                {i.local && ` · ${i.local}`} · aporte {formatarReais(i.aporteMensal)}/mês
                {i.paraAposentadoria && estimativa.calculavel && ` · ≈ ${formatarReais(estimadoDe(i.id))} na aposentadoria`}
              </span>
              <Rendimento inv={i} indices={indices} />
            </div>
            <span className="item-valor">{formatarReais(i.valorAtual)}</span>
            <Acoes item={i} onEditar={onEditarInvestimento} onExcluir={onExcluirInvestimento} />
          </li>
        ))}
      </ul>
    </div>
  )
}
