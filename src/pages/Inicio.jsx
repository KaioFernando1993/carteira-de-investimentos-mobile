import { Link } from 'react-router-dom'
import Card, { CardValor } from '../components/Card.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { formatarData, formatarReais, mesDe, nomeDoMes, proximaConta, resumoDoMes } from '../utils/calculos.js'
import './Inicio.css'

export default function Inicio() {
  const { dados } = useDados()
  const mes = mesDe()
  const resumo = resumoDoMes(dados, mes)
  const proxima = proximaConta(dados)
  const nome = dados.usuario.nome.trim()

  return (
    <div className="inicio">
      <h1>{nome ? `Olá, ${nome}!` : 'Olá!'}</h1>
      <p className="subtitulo">
        {nome ? `Seu resumo de ${nomeDoMes(mes).toLowerCase()}.` : <>Comece cadastrando seu nome e salário em <Link to="/lancamentos">Lançamentos</Link>.</>}
      </p>

      <Card titulo={proxima?.atrasada ? 'Conta atrasada' : 'Próxima conta a pagar'} destaque={proxima?.atrasada ? 'alerta' : undefined} className="secao">
        {proxima ? (
          <div className="proxima-conta">
            <div>
              <strong className="proxima-nome">{proxima.conta.nome}</strong>
              <span className="proxima-data">
                {proxima.atrasada ? 'Venceu em ' : 'Vence em '}
                {formatarData(proxima.vencimento)}
                {proxima.parcelaAtual && ` · parcela ${proxima.parcelaAtual}/${proxima.conta.totalParcelas}`}
              </span>
            </div>
            <strong className="proxima-valor">{formatarReais(proxima.valor)}</strong>
          </div>
        ) : (
          <p className="vazio">Nenhuma conta pendente. 🎉</p>
        )}
        {proxima && (
          <Link className="link-acao" to="/contas">
            Ver contas do mês →
          </Link>
        )}
      </Card>

      <h2>Resumo de {nomeDoMes(mes)}</h2>
      <div className="grade-cards">
        <CardValor rotulo="Salário do mês" valor={formatarReais(resumo.salario)} />
        <CardValor rotulo="Total de contas" valor={formatarReais(resumo.totalContas)} />
        <CardValor rotulo="Aportes" valor={formatarReais(resumo.aportes)} />
        <CardValor rotulo="Saldo" valor={formatarReais(resumo.saldo)} tom={resumo.saldo >= 0 ? 'positivo' : 'negativo'} />
      </div>
      {!resumo.salarioInformado && (
        <p className="aviso">
          As horas deste mês ainda não foram informadas, então o salário aparece como R$ 0,00.{' '}
          <Link to="/lancamentos">Informar horas</Link>
        </p>
      )}
    </div>
  )
}
