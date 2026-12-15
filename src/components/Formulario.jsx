import { useState } from 'react'
import { CATEGORIAS_ENTRADA, CATEGORIAS_GASTO, diaDe, mesDe, mesesEntre, situacaoMeta } from '../utils/calculos.js'
import ResumoMeta from './ResumoMeta.jsx'
import CampoReais from './CampoReais.jsx'
import { BANCOS, INDEXADORES, TIPOS, TIPOS_INVESTIMENTO, formatarPct, rendimentoAtual } from '../utils/rendimento.js'
import { useIndices } from '../utils/taxas.js'
import { useDados } from '../utils/DadosContext.jsx'
import './Formulario.css'

const VAZIO = {
  tipo: 'fixa',
  nome: '',
  valor: '',
  diaVencimento: '',
  variavel: false,
  totalParcelas: '',
  parcelasPagas: '0',
  local: '',
  tipoInvestimento: 'CDB',
  indexador: 'cdi',
  taxa: '',
  aporteMensal: '',
  diaAporte: '',
  paraAposentadoria: false,
  temMeta: false,
  metaValor: '',
  metaData: '',
  categoria: '',
  dataGasto: '',
}

// Meta do formulário -> { valor, data } ou null.
function metaDoForm(form) {
  if (!form.temMeta) return null
  const valor = Number(form.metaValor) > 0 ? Math.round(Number(form.metaValor) * 100) / 100 : null
  const data = form.metaData || null
  return valor || data ? { valor, data } : null
}

// Parcelas pagas até hoje: as pagas no cadastro + os meses que já passaram desde então.
function parcelasPagasHoje(conta) {
  const passados = Math.max(0, mesesEntre(conta.mesInicio, mesDe()))
  return Math.min(Number(conta.totalParcelas), Number(conta.parcelasPagas) + passados)
}

// Converte um item salvo para os campos do formulário.
// "diaPadrao": dia do aporte sugerido num investimento novo (o dia do pagamento, se houver).
// "inicial": campos já preenchidos num lançamento novo (ex.: gasto vindo de um comprovante compartilhado).
function formDoItem(editando, tipoInicial, diaPadrao = '', inicial = null) {
  if (!editando) return { ...VAZIO, tipo: tipoInicial, dataGasto: diaDe(), diaAporte: diaPadrao, ...inicial }
  const { tipo, item } = editando
  if (tipo === 'investimento') {
    return {
      ...VAZIO,
      tipo: 'investimento',
      nome: item.nome,
      valor: String(item.valorAtual),
      local: item.local || '',
      tipoInvestimento: item.tipo || 'Outro',
      indexador: item.indexador || TIPOS[item.tipo] || 'cdi',
      taxa: item.taxa === null || item.taxa === undefined ? '' : String(item.taxa),
      aporteMensal: String(item.aporteMensal || ''),
      diaAporte: item.diaAporte ? String(item.diaAporte) : '',
      paraAposentadoria: Boolean(item.paraAposentadoria),
      temMeta: Boolean(item.meta),
      metaValor: item.meta?.valor ? String(item.meta.valor) : '',
      metaData: item.meta?.data || '',
    }
  }
  return {
    ...VAZIO,
    tipo: item.tipo,
    nome: item.nome,
    valor: String(item.valor),
    diaVencimento: String(item.diaVencimento),
    variavel: Boolean(item.variavel),
    totalParcelas: item.tipo === 'parcelada' ? String(item.totalParcelas) : '',
    parcelasPagas: item.tipo === 'parcelada' ? String(parcelasPagasHoje(item)) : '0',
  }
}

// Formulário para adicionar ou editar conta fixa (ou variável), parcelada ou investimento,
// e para adicionar gastos do dia a dia (quando recebe "onSalvarGasto") e entradas extras ("onSalvarEntrada").
// Para editar, passe "editando" = { tipo: 'conta' | 'investimento', item } e use uma "key"
// diferente por item, para o formulário recomeçar com os dados dele.
// "tipoInicial" escolhe qual tipo já vem marcado ('gasto', 'fixa', 'parcelada' ou 'investimento').
export default function Formulario({ editando, onSalvarConta, onSalvarInvestimento, onSalvarGasto, onSalvarEntrada, onCancelar, tipoInicial = 'fixa', inicial = null, mensagem = null }) {
  const { dados } = useDados()
  const [form, setForm] = useState(() => formDoItem(editando, tipoInicial, dados.usuario.diaPagamento ? String(dados.usuario.diaPagamento) : '', inicial))
  const [erro, setErro] = useState('')

  const { indices } = useIndices()

  const mudar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => {
      const novo = { ...f, [campo]: valor }
      // Ao trocar o tipo, já escolhe como ele costuma render.
      if (campo === 'tipoInvestimento') {
        novo.indexador = TIPOS[valor] || 'cdi'
        novo.taxa = ''
      }
      if (campo === 'indexador') novo.taxa = ''
      if (campo === 'tipo' && (valor === 'gasto' || valor === 'entrada') && f.tipo !== valor) novo.categoria = ''
      return novo
    })
  }
  // Para os campos em reais (CampoReais), que já entregam o valor pronto.
  const mudarValor = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }))

  const configIndexador = INDEXADORES[form.indexador]
  const previaRendimento = rendimentoAtual({ indexador: form.indexador, taxa: form.taxa }, indices)
  const metaForm = metaDoForm(form)
  const previaMeta = metaForm
    ? situacaoMeta(
        {
          indexador: form.indexador,
          taxa: form.taxa,
          valorAtual: Number(form.valor) || 0,
          aporteMensal: Number(form.aporteMensal) || 0,
          mesReferencia: mesDe(),
          meta: metaForm,
        },
        indices,
      )
    : null

  function enviar(e) {
    e.preventDefault()
    setErro('')
    const nome = form.nome.trim()
    const valor = Number(form.valor)

    if (form.tipo === 'gasto') {
      if (!(valor > 0)) return setErro('Informe o valor do gasto.')
      if (!form.categoria) return setErro('Escolha a categoria.')
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dataGasto)) return setErro('Informe a data do gasto.')
      onSalvarGasto({ valor: round2(valor), categoria: form.categoria, data: form.dataGasto, descricao: nome })
      setForm({ ...VAZIO, tipo: 'gasto', dataGasto: diaDe() })
      return
    }

    if (form.tipo === 'entrada') {
      if (!(valor > 0)) return setErro('Informe o valor da entrada.')
      if (!form.categoria) return setErro('Escolha o tipo da entrada.')
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dataGasto)) return setErro('Informe a data da entrada.')
      onSalvarEntrada({ valor: round2(valor), categoria: form.categoria, data: form.dataGasto, descricao: nome })
      setForm({ ...VAZIO, tipo: 'entrada', dataGasto: diaDe() })
      return
    }

    if (!nome) return setErro('Informe o nome.')
    if (!(valor >= 0) || form.valor === '') return setErro('Informe um valor válido.')

    if (form.tipo === 'investimento') {
      const meta = metaDoForm(form)
      if (form.temMeta && !meta) return setErro('Informe o valor ou a data da meta.')
      const temAporte = Number(form.aporteMensal) > 0
      const diaAporte = Number(form.diaAporte)
      if (temAporte && form.diaAporte !== '' && !(Number.isInteger(diaAporte) && diaAporte >= 1 && diaAporte <= 31))
        return setErro('O dia do aporte deve ser entre 1 e 31.')
      onSalvarInvestimento(
        {
          nome,
          local: form.local.trim(),
          tipo: form.tipoInvestimento,
          indexador: form.indexador,
          taxa: configIndexador.campoTaxa && form.taxa !== '' ? Number(form.taxa) : null,
          valorAtual: round2(valor),
          aporteMensal: round2(Number(form.aporteMensal) || 0),
          diaAporte: temAporte && form.diaAporte !== '' ? diaAporte : null,
          paraAposentadoria: form.paraAposentadoria,
          meta,
          // Mês em que o "valor atual" vale. Na edição, só muda se o valor mudar.
          mesReferencia:
            editando && Number(editando.item.valorAtual) === round2(valor) ? editando.item.mesReferencia || mesDe() : mesDe(),
        },
        editando?.item.id,
      )
    } else {
      const dia = Number(form.diaVencimento)
      if (!(dia >= 1 && dia <= 31)) return setErro('O dia de vencimento deve ser entre 1 e 31.')
      const conta = { nome, valor: round2(valor), diaVencimento: dia, tipo: form.tipo, variavel: false, totalParcelas: null, parcelasPagas: null }
      if (form.tipo === 'fixa') {
        conta.variavel = form.variavel
      } else {
        const total = Number(form.totalParcelas)
        const pagas = Number(form.parcelasPagas) || 0
        if (!(total >= 1)) return setErro('Informe o total de parcelas.')
        if (pagas < 0 || pagas > total) return setErro('Parcelas pagas não pode passar do total.')
        conta.totalParcelas = total
        conta.parcelasPagas = pagas
        // Na edição, "pagas" é a contagem de hoje; guarda relativo ao mês de início
        // para os meses anteriores continuarem iguais.
        if (editando) {
          const passados = Math.max(0, mesesEntre(editando.item.mesInicio, mesDe()))
          conta.parcelasPagas = Math.max(0, pagas - passados)
        } else if (pagas >= total) {
          return setErro('Parcelas pagas deve ser menor que o total.')
        }
      }
      onSalvarConta(conta, editando?.item.id)
    }
    if (!editando) setForm({ ...VAZIO, tipo: form.tipo, dataGasto: diaDe() })
  }

  const ehInvestimento = form.tipo === 'investimento'
  const ehEntrada = form.tipo === 'entrada'
  // Gasto e entrada usam o mesmo formulário (valor, categoria, descrição e data).
  const ehGasto = form.tipo === 'gasto' || ehEntrada
  const categorias = ehEntrada ? CATEGORIAS_ENTRADA : CATEGORIAS_GASTO
  // Na edição, conta continua conta e investimento continua investimento.
  // Gasto só aparece onde dá para salvar gasto, e não na edição.
  const tipos = [
    ['gasto', 'Gasto'],
    ['entrada', 'Entrada'],
    ['fixa', 'Conta fixa'],
    ['parcelada', 'Conta parcelada'],
    ['investimento', 'Investimento'],
  ]
    .filter(([valor]) => valor !== 'gasto' || (onSalvarGasto && !editando))
    .filter(([valor]) => valor !== 'entrada' || (onSalvarEntrada && !editando))
    .filter(([valor]) => !editando || (editando.tipo === 'investimento') === (valor === 'investimento'))

  return (
    <form className="formulario" onSubmit={enviar}>
      {mensagem && <p className="aviso formulario-mensagem">{mensagem}</p>}
      {tipos.length > 1 && (
        <div className="formulario-tipos" role="radiogroup" aria-label="Tipo de lançamento">
          {tipos.map(([valor, rotulo]) => (
            <label key={valor} className={form.tipo === valor ? 'selecionado' : ''}>
              <input type="radio" name="tipo" value={valor} checked={form.tipo === valor} onChange={mudar('tipo')} />
              {rotulo}
            </label>
          ))}
        </div>
      )}

      {ehGasto && (
        <>
          <label className="campo">
            Valor (R$)
            <CampoReais value={form.valor} onChange={mudarValor('valor')} data-foco />
          </label>
          <div className="campo">
            <span id="rotulo-categoria">{ehEntrada ? 'Tipo da entrada' : 'Categoria'}</span>
            <div className="formulario-categorias" role="radiogroup" aria-labelledby="rotulo-categoria">
              {categorias.map((c) => (
                <label key={c.id} className={form.categoria === c.id ? 'selecionado' : ''}>
                  <input type="radio" name="categoria" value={c.id} checked={form.categoria === c.id} onChange={mudar('categoria')} />
                  <span aria-hidden="true">{c.icone}</span>
                  {c.nome}
                </label>
              ))}
            </div>
          </div>
          <div className="formulario-campos">
            <label className="campo">
              Descrição <span className="opcional">(opcional)</span>
              <input type="text" value={form.nome} onChange={mudar('nome')} placeholder={ehEntrada ? 'Ex.: Site da loja' : 'Ex.: Padaria'} />
            </label>
            <label className="campo">
              Data
              <input type="date" value={form.dataGasto} onChange={mudar('dataGasto')} max={ehEntrada ? undefined : diaDe()} />
            </label>
          </div>
        </>
      )}

      {!ehGasto && (
      <div className="formulario-campos">
        <label className="campo campo-largo">
          Nome
          <input type="text" value={form.nome} onChange={mudar('nome')} placeholder={ehInvestimento ? 'Ex.: CDB 120%' : 'Ex.: Aluguel'} />
        </label>

        <label className="campo">
          {ehInvestimento ? 'Valor atual (R$)' : form.tipo === 'parcelada' ? 'Valor da parcela (R$)' : form.variavel ? 'Valor previsto (R$)' : 'Valor (R$)'}
          <CampoReais value={form.valor} onChange={mudarValor('valor')} />
        </label>

        {!ehInvestimento && (
          <label className="campo">
            Dia de vencimento
            <input type="number" inputMode="numeric" min="1" max="31" value={form.diaVencimento} onChange={mudar('diaVencimento')} />
          </label>
        )}

        {form.tipo === 'parcelada' && (
          <>
            <label className="campo">
              Total de parcelas
              <input type="number" inputMode="numeric" min="1" value={form.totalParcelas} onChange={mudar('totalParcelas')} />
            </label>
            <label className="campo">
              {editando ? 'Parcelas pagas até hoje' : 'Parcelas já pagas'}
              <input type="number" inputMode="numeric" min="0" value={form.parcelasPagas} onChange={mudar('parcelasPagas')} />
            </label>
          </>
        )}

        {ehInvestimento && (
          <>
            <label className="campo">
              Banco / corretora
              <input type="text" list="lista-bancos" value={form.local} onChange={mudar('local')} placeholder="Escolha ou digite" />
              <datalist id="lista-bancos">
                {BANCOS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </label>
            <label className="campo">
              Tipo
              <select value={form.tipoInvestimento} onChange={mudar('tipoInvestimento')}>
                {/* Mantém tipos antigos visíveis ao editar cadastros anteriores */}
                {(TIPOS_INVESTIMENTO.includes(form.tipoInvestimento) ? TIPOS_INVESTIMENTO : [form.tipoInvestimento, ...TIPOS_INVESTIMENTO]).map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="campo">
              Como rende
              <select value={form.indexador} onChange={mudar('indexador')}>
                {Object.entries(INDEXADORES).map(([valor, { rotulo }]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </label>
            {configIndexador.campoTaxa && (
              <label className="campo">
                {configIndexador.campoTaxa} {form.indexador !== 'pre' && <span className="opcional">(opcional)</span>}
                <input
                  type="number"
                  step="0.01"
                  value={form.taxa}
                  onChange={mudar('taxa')}
                  placeholder={configIndexador.taxaPadrao !== null ? `Padrão: ${configIndexador.taxaPadrao}` : 'Ex.: 12,5'}
                />
              </label>
            )}
            <label className="campo">
              Aporte mensal (R$)
              <CampoReais value={form.aporteMensal} onChange={mudarValor('aporteMensal')} />
            </label>
            {Number(form.aporteMensal) > 0 && (
              <label className="campo">
                Dia do aporte
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="Ex.: 15"
                  value={form.diaAporte}
                  onChange={(e) => setForm((f) => ({ ...f, diaAporte: e.target.value.replace(/\D/g, '').slice(0, 2) }))}
                />
              </label>
            )}
          </>
        )}
      </div>
      )}

      {ehInvestimento && (
        <div className="previa-rendimento" aria-live="polite">
          {previaRendimento.taxaAno !== null ? (
            <>
              <span>Rendimento atual</span>
              <strong>{formatarPct(previaRendimento.taxaAno)}</strong>
              <small>
                {previaRendimento.calculo}
                {previaRendimento.usouPadrao && ' · taxa padrão do tipo'}
              </small>
            </>
          ) : (
            <small>{previaRendimento.motivo}</small>
          )}
        </div>
      )}

      {form.tipo === 'fixa' && (
        <label className="formulario-check">
          <input type="checkbox" checked={form.variavel} onChange={mudar('variavel')} />
          Conta variável (o valor muda todo mês, como água e luz)
        </label>
      )}
      {ehInvestimento && (
        <label className="formulario-check">
          <input type="checkbox" checked={form.paraAposentadoria} onChange={mudar('paraAposentadoria')} />
          Para aposentadoria
        </label>
      )}
      {ehInvestimento && (
        <label className="formulario-check">
          <input type="checkbox" checked={form.temMeta} onChange={mudar('temMeta')} />
          Juntar para um objetivo (meta de valor e/ou data)
        </label>
      )}
      {ehInvestimento && form.temMeta && (
        <div className="formulario-meta">
          <div className="formulario-campos">
            <label className="campo">
              Valor que quer juntar (R$)
              <CampoReais value={form.metaValor} onChange={mudarValor('metaValor')} placeholder="15000" />
            </label>
            <label className="campo">
              Até quando (mês)
              <input type="month" value={form.metaData} onChange={mudar('metaData')} min={mesDe()} />
            </label>
          </div>
          <small className="aviso">Preencha o valor, a data ou os dois.</small>
          {previaMeta && <ResumoMeta s={previaMeta} />}
        </div>
      )}

      {erro && <p className="formulario-erro">{erro}</p>}
      <div className="formulario-acoes">
        <button className="botao" type="submit">
          {editando ? 'Salvar alterações' : 'Adicionar'}
        </button>
        {editando && (
          <button className="botao-secundario" type="button" onClick={onCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}

function round2(n) {
  return Math.round(n * 100) / 100
}
