import { useState } from 'react'
import { Link } from 'react-router-dom'
import TituloPagina from '../components/TituloPagina.jsx'
import Card, { CardValor } from '../components/Card.jsx'
import { useAviso } from '../components/Aviso.jsx'
import CampoReais from '../components/CampoReais.jsx'
import GavetaHoras from '../components/GavetaHoras.jsx'
import ResumoFechado from '../components/ResumoFechado.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import {
  formatarData,
  formatarReais,
  mesDe,
  nomeDoMes,
  proximaConta,
  proximoAporte,
  resumoDoMes,
  situacaoMeta,
  sobraDoCiclo,
} from '../utils/calculos.js'
import { useIndices } from '../utils/taxas.js'
import './Inicio.css'

export default function Inicio() {
  const { dados } = useDados()
  const mes = mesDe()
  const resumo = resumoDoMes(dados, mes)
  const sobra = sobraDoCiclo(dados)
  const proxima = proximaConta(dados)
  const aporte = proximoAporte(dados)
  const nome = dados.usuario.nome.trim()
  // Mês das horas abertas na gaveta (null = fechada). O "Quanto sobra" pode pedir as do mês anterior.
  const [horasDe, setHorasDe] = useState(null)
  const setHorasAberta = (aberta) => setHorasDe(aberta ? mes : null)

  return (
    <div className="inicio">
      <TituloPagina>{nome ? `Olá, ${nome}!` : 'Olá!'}</TituloPagina>
      <p className="subtitulo">
        {nome ? `Seu resumo de ${nomeDoMes(mes).toLowerCase()}.` : <>Comece cadastrando seu nome e salário em <Link to="/ajustes">Ajustes</Link>.</>}
      </p>

      <ResumoFechado dados={dados} onInformarHoras={setHorasDe} />

      <Card titulo={proxima?.atrasada ? 'Conta atrasada' : 'Próxima conta a pagar'} destaque={proxima?.atrasada ? 'alerta' : undefined} className="secao">
        {proxima ? (
          // A "key" faz o campo de valor recomeçar quando a próxima conta muda.
          <ProximaConta key={`${proxima.conta.id}-${proxima.mes}`} proxima={proxima} />
        ) : (
          <p className="vazio">Nenhuma conta pendente. 🎉</p>
        )}
        {aporte && <ProximoAporte aporte={aporte} />}
        {proxima && (
          <Link className="link-acao" to="/contas">
            Ver contas do mês →
          </Link>
        )}
      </Card>

      <ContasDoMes contas={resumo.contas} mes={mes} />
      <Sobra resumo={sobra} onInformarHoras={() => setHorasDe(sobra.mesSalario)} />
      <Metas />

      <h2>Resumo de {nomeDoMes(mes)}</h2>
      <div className="grade-cards">
        <CardValor
          rotulo="Salário do mês"
          valor={formatarReais(resumo.salario)}
          onClick={() => setHorasAberta(true)}
          dica={resumo.salarioInformado ? 'Editar horas' : 'Informar horas'}
        />
        {resumo.totalEntradas > 0 && <CardValor rotulo="Entradas extras" valor={formatarReais(resumo.totalEntradas)} tom="positivo" />}
        <CardValor rotulo="Contas" valor={formatarReais(resumo.totalContas)} />
        <CardValor rotulo="Gastos do dia a dia" valor={formatarReais(resumo.totalGastos)} />
        <CardValor rotulo="Aportes" valor={formatarReais(resumo.aportes)} />
      </div>
      {!resumo.salarioInformado && (
        <p className="aviso">
          As horas deste mês ainda não foram informadas, então o salário aparece como R$ 0,00.{' '}
          <button type="button" className="link-botao" onClick={() => setHorasAberta(true)}>
            Informar horas
          </button>
        </p>
      )}
      <GavetaHoras aberto={horasDe !== null} onFechar={() => setHorasDe(null)} mes={horasDe || mes} />
    </div>
  )
}

// Próxima conta com o botão "Paguei". Na conta variável dá para informar o valor real antes.
function ProximaConta({ proxima }) {
  const { atualizarContaMes } = useDados()
  const avisar = useAviso()
  const { conta, mes } = proxima
  const [valorReal, setValorReal] = useState(proxima.valorReal)

  function pagar() {
    const mudancas = { pago: true }
    if (conta.variavel) mudancas.valorReal = valorReal
    atualizarContaMes(conta.id, mes, mudancas)
    avisar(`${conta.nome} marcada como paga`, {
      rotulo: 'Desfazer',
      // Volta como estava antes, inclusive o valor real.
      acao: () => atualizarContaMes(conta.id, mes, { pago: false, valorReal: proxima.valorReal }),
    })
  }

  return (
    <>
      <div className="proxima-conta">
        <div>
          <strong className="proxima-nome">{conta.nome}</strong>
          <span className="proxima-data">
            {proxima.atrasada ? 'Venceu em ' : 'Vence em '}
            {formatarData(proxima.vencimento)}
            {proxima.parcelaAtual && ` · parcela ${proxima.parcelaAtual}/${conta.totalParcelas}`}
          </span>
        </div>
        <strong className="proxima-valor">{formatarReais(conta.variavel && valorReal !== '' ? valorReal : proxima.valor)}</strong>
      </div>
      <div className="proxima-acoes">
        {conta.variavel && (
          <label className="campo proxima-valor-real">
            Valor deste mês (previsto {formatarReais(conta.valor)})
            <CampoReais placeholder={String(conta.valor)} value={valorReal} onChange={setValorReal} />
          </label>
        )}
        <button className="botao botao-paguei" onClick={pagar}>
          ✓ Paguei
        </button>
      </div>
    </>
  )
}

// Próximo aporte (ou o atrasado deste mês), no mesmo cartão da próxima conta, com o botão "Aportei".
function ProximoAporte({ aporte }) {
  const { marcarAporte } = useDados()
  const avisar = useAviso()
  const { inv, mes } = aporte

  function aportar() {
    marcarAporte(inv.id, mes, true)
    avisar(`Aporte em ${inv.nome} marcado como feito`, { rotulo: 'Desfazer', acao: () => marcarAporte(inv.id, mes, false) })
  }

  return (
    <div className={`proximo-aporte ${aporte.atrasado ? 'atrasado' : ''}`}>
      <span className="pa-rotulo">{aporte.atrasado ? 'Aporte atrasado' : 'Próximo aporte'}</span>
      <div className="proxima-conta">
        <div>
          <strong className="pa-nome">{inv.nome}</strong>
          <span className="proxima-data">
            {aporte.atrasado ? 'Era para ' : 'Dia '}
            {formatarData(aporte.data)}
          </span>
        </div>
        <strong className="pa-valor">{formatarReais(aporte.valor)}</strong>
      </div>
      <div className="proxima-acoes">
        <button className="botao botao-paguei" onClick={aportar}>
          ✓ Aportei
        </button>
      </div>
    </div>
  )
}

// Quanto sobra até o próximo pagamento (ou até o fim do mês, sem dia de pagamento), já descontando
// contas, aportes e gastos, e quanto dá por dia.
function Sobra({ resumo, onInformarHoras }) {
  const negativo = resumo.saldo < 0
  const titulo = resumo.temDia
    ? `Quanto sobra até ${formatarData(resumo.fim).slice(0, 5)}`
    : `Quanto sobra em ${nomeDoMes(mesDe(resumo.inicio)).split(' ')[0].toLowerCase()}`
  const ultimoDia = resumo.temDia ? ' (último dia antes do pagamento).' : ' (último dia do mês).'
  return (
    <Card titulo={titulo} className="secao sobra">
      <strong className={`sobra-valor ${negativo ? 'valor-negativo' : 'valor-positivo'}`}>{formatarReais(resumo.saldo)}</strong>
      {negativo ? (
        <p className="sobra-det">As saídas já passaram do salário.</p>
      ) : (
        <p className="sobra-det">
          Dá para gastar <strong>{formatarReais(resumo.porDia)} por dia</strong> até {formatarData(resumo.fim)}
          {resumo.diasRestantes > 1 ? ` (${resumo.diasRestantes} dias, contando hoje).` : ultimoDia}
        </p>
      )}
      <p className="sobra-conta">
        Salário {formatarReais(resumo.salario)}
        {resumo.totalEntradas > 0 && ` + entradas ${formatarReais(resumo.totalEntradas)}`} − contas {formatarReais(resumo.totalContas)} − aportes {formatarReais(resumo.aportes)} − gastos{' '}
        {formatarReais(resumo.totalGastos)}
      </p>
      {resumo.temDia ? (
        <p className="sobra-det">
          Do pagamento de {formatarData(resumo.inicio)} até o próximo, em {formatarData(resumo.proximoPagamento)}.
        </p>
      ) : (
        <p className="sobra-det">
          Recebe em outro dia? Informe o dia do pagamento em <Link to="/ajustes">Ajustes</Link>.
        </p>
      )}
      {!resumo.salarioInformado && (
        <p className="aviso">
          As horas de {nomeDoMes(resumo.mesSalario).toLowerCase()} ainda não foram informadas, então o salário entra como R$ 0,00.{' '}
          <button type="button" className="link-botao" onClick={onInformarHoras}>
            Informar horas
          </button>
        </p>
      )}
      <p className="sobra-det">
        Gastos de hoje: <strong>{formatarReais(resumo.gastosHoje)}</strong>
        {resumo.gastos.length > 0 && (
          <>
            {' · '}
            <Link to="/contas">ver gastos do mês</Link>
          </>
        )}
      </p>
    </Card>
  )
}

// 8.14: quanto já pagou e quanto falta das contas do mês, numa barra dividida em partes.
// Ordem fixa: pagas, a vencer, atrasadas (assim o verde e o vermelho nunca ficam lado a lado).
const PARTES = [
  { id: 'paga', rotulo: 'Pagas', simbolo: '✓' },
  { id: 'avencer', rotulo: 'A vencer', simbolo: '○' },
  { id: 'atrasada', rotulo: 'Atrasadas', simbolo: '!' },
]

function ContasDoMes({ contas, mes }) {
  if (contas.length === 0) return null
  const hoje = new Date(new Date().toDateString())
  const grupos = { paga: [], avencer: [], atrasada: [] }
  for (const c of contas) grupos[c.pago ? 'paga' : c.vencimento < hoje ? 'atrasada' : 'avencer'].push(c)
  const soma = (lista) => lista.reduce((t, c) => t + c.valor, 0)
  const total = soma(contas)
  const pago = soma(grupos.paga)
  const partes = PARTES.map((p) => ({ ...p, n: grupos[p.id].length, valor: soma(grupos[p.id]) })).filter((p) => p.n > 0)
  const descricao = partes.map((p) => `${p.rotulo}: ${formatarReais(p.valor)}`).join(', ')

  return (
    <Card titulo={`Contas de ${nomeDoMes(mes).split(' ')[0].toLowerCase()}`} className="secao contas-mes">
      <p className="cm-destaque">
        <strong>{formatarReais(pago)}</strong> pagos de {formatarReais(total)}
      </p>
      {total > 0 && (
        <div className="cm-barra" role="img" aria-label={descricao}>
          {partes
            .filter((p) => p.valor > 0)
            .map((p) => (
              <span key={p.id} className={`cm-parte cm-${p.id}`} style={{ flexGrow: p.valor }} title={`${p.rotulo}: ${formatarReais(p.valor)}`} />
            ))}
        </div>
      )}
      <ul className="cm-legenda">
        {partes.map((p) => (
          <li key={p.id}>
            <span className={`cm-ponto cm-${p.id}`} aria-hidden="true">{p.simbolo}</span>
            <span className="cm-rotulo">
              {p.rotulo} <small>({p.n})</small>
            </span>
            <span className="cm-valor">{formatarReais(p.valor)}</span>
          </li>
        ))}
      </ul>
      <p className="sobra-det">
        Falta pagar <strong>{formatarReais(total - pago)}</strong> · {grupos.paga.length} de {contas.length} contas pagas
      </p>
    </Card>
  )
}

// 8.14: progresso das metas (investimentos com "juntar para um objetivo").
function Metas() {
  const { dados } = useDados()
  const { indices } = useIndices()
  const metas = dados.investimentos.map((inv) => ({ inv, s: situacaoMeta(inv, indices) })).filter((m) => m.s)
  if (metas.length === 0) return null

  return (
    <Card titulo="Metas" className="secao metas-inicio">
      <ul className="mi-lista">
        {metas.map(({ inv, s }) => {
          const pct = s.alvo ? Math.round(s.progresso * 100) : null
          return (
            <li key={inv.id}>
              <div className="mi-topo">
                <strong>{inv.nome}</strong>
                {pct !== null && <span className={s.concluida ? 'valor-positivo' : ''}>{s.concluida ? '✓ 100%' : `${pct}%`}</span>}
              </div>
              {pct !== null && (
                <div className="mi-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`Progresso da meta ${inv.nome}`}>
                  <span style={{ width: `${pct}%` }} />
                </div>
              )}
              <span className="mi-det">
                {s.alvo ? `${formatarReais(s.saldo)} de ${formatarReais(s.alvo)}` : `Hoje: ${formatarReais(s.saldo)}`}
                {s.data && !s.concluida && ` · até ${nomeDoMes(s.data).toLowerCase()}`}
              </span>
            </li>
          )
        })}
      </ul>
      <Link className="link-acao" to="/investimentos">
        Ver detalhes das metas →
      </Link>
    </Card>
  )
}
