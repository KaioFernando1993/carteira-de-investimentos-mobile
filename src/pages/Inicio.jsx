import { useState } from 'react'
import { Link } from 'react-router-dom'
import TituloPagina from '../components/TituloPagina.jsx'
import Card, { CardValor } from '../components/Card.jsx'
import { useAviso } from '../components/Aviso.jsx'
import CampoReais from '../components/CampoReais.jsx'
import GavetaHoras from '../components/GavetaHoras.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { formatarData, formatarReais, mesDe, nomeDoMes, proximaConta, sobraDoMes } from '../utils/calculos.js'
import './Inicio.css'

export default function Inicio() {
  const { dados } = useDados()
  const mes = mesDe()
  const resumo = sobraDoMes(dados)
  const proxima = proximaConta(dados)
  const nome = dados.usuario.nome.trim()
  const [horasAberta, setHorasAberta] = useState(false)

  return (
    <div className="inicio">
      <TituloPagina>{nome ? `Olá, ${nome}!` : 'Olá!'}</TituloPagina>
      <p className="subtitulo">
        {nome ? `Seu resumo de ${nomeDoMes(mes).toLowerCase()}.` : <>Comece cadastrando seu nome e salário em <Link to="/ajustes">Ajustes</Link>.</>}
      </p>

      <Card titulo={proxima?.atrasada ? 'Conta atrasada' : 'Próxima conta a pagar'} destaque={proxima?.atrasada ? 'alerta' : undefined} className="secao">
        {proxima ? (
          // A "key" faz o campo de valor recomeçar quando a próxima conta muda.
          <ProximaConta key={`${proxima.conta.id}-${proxima.mes}`} proxima={proxima} />
        ) : (
          <p className="vazio">Nenhuma conta pendente. 🎉</p>
        )}
        {proxima && (
          <Link className="link-acao" to="/contas">
            Ver contas do mês →
          </Link>
        )}
      </Card>

      <Sobra resumo={resumo} mes={mes} />

      <h2>Resumo de {nomeDoMes(mes)}</h2>
      <div className="grade-cards">
        <CardValor
          rotulo="Salário do mês"
          valor={formatarReais(resumo.salario)}
          onClick={() => setHorasAberta(true)}
          dica={resumo.salarioInformado ? 'Editar horas' : 'Informar horas'}
        />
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
      <GavetaHoras aberto={horasAberta} onFechar={() => setHorasAberta(false)} mes={mes} />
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

// Quanto sobra no mês, já descontando contas, aportes e gastos, e quanto dá por dia.
function Sobra({ resumo, mes }) {
  const negativo = resumo.saldo < 0
  return (
    <Card titulo={`Quanto sobra em ${nomeDoMes(mes).split(' ')[0].toLowerCase()}`} className="secao sobra">
      <strong className={`sobra-valor ${negativo ? 'valor-negativo' : 'valor-positivo'}`}>{formatarReais(resumo.saldo)}</strong>
      {negativo ? (
        <p className="sobra-det">As saídas do mês já passaram do salário.</p>
      ) : (
        <p className="sobra-det">
          Dá para gastar <strong>{formatarReais(resumo.porDia)} por dia</strong> até {formatarData(resumo.fimDoMes)}
          {resumo.diasRestantes > 1 ? ` (${resumo.diasRestantes} dias, contando hoje).` : ' (último dia do mês).'}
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

