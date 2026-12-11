import { useState } from 'react'
import { Link } from 'react-router-dom'
import Gaveta from './Gaveta.jsx'
import { useAviso } from './Aviso.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { vibrar } from '../utils/vibrar.js'
import { calcularSalarioMes, formatarReais, horasDoMes, nomeDoMes } from '../utils/calculos.js'

// Gaveta para informar as horas de um mês (o salário do mês sai daqui).
// Abre ao tocar no card "Salário do mês" (Contas e Início).
export default function GavetaHoras({ aberto, onFechar, mes }) {
  return (
    <Gaveta aberto={aberto} onFechar={onFechar} titulo={`Horas de ${nomeDoMes(mes).toLowerCase()}`}>
      {/* A "key" faz o formulário recomeçar com as horas do mês escolhido. */}
      <FormHoras key={mes} mes={mes} onFechar={onFechar} />
    </Gaveta>
  )
}

function FormHoras({ mes, onFechar }) {
  const { dados, salvarHoras, excluirHoras } = useDados()
  const avisar = useAviso()
  const salvas = horasDoMes(dados, mes)
  const [esperadas, setEsperadas] = useState(salvas ? String(salvas.horasEsperadas) : '')
  const [trabalhadas, setTrabalhadas] = useState(salvas ? String(salvas.horasTrabalhadas) : '')
  const [erro, setErro] = useState('')
  const salarioBase = Number(dados.usuario.salarioBase) || 0
  const previa = calcularSalarioMes(salarioBase, Number(esperadas), Number(trabalhadas) || 0)

  function enviar(e) {
    e.preventDefault()
    if (!(Number(esperadas) > 0)) {
      setErro('Informe as horas esperadas do mês.')
      return
    }
    salvarHoras({ mes, horasEsperadas: Number(esperadas), horasTrabalhadas: Number(trabalhadas) || 0 })
    onFechar()
    vibrar()
    avisar(`Horas de ${nomeDoMes(mes).toLowerCase()} salvas`)
  }

  function apagar() {
    excluirHoras(mes)
    onFechar()
    avisar(`Horas de ${nomeDoMes(mes).toLowerCase()} apagadas`, { rotulo: 'Desfazer', acao: () => salvarHoras(salvas) })
  }

  return (
    <form className="form-simples" onSubmit={enviar}>
      {salarioBase === 0 && (
        <p className="aviso aviso-alerta">
          O salário base ainda não foi cadastrado. Informe em <Link to="/ajustes" onClick={onFechar}>Ajustes</Link>.
        </p>
      )}
      <div className="linha-2">
        <label className="campo">
          Horas esperadas
          <input type="number" inputMode="decimal" min="0" step="0.5" value={esperadas} onChange={(e) => setEsperadas(e.target.value)} data-foco={salvas ? undefined : true} />
        </label>
        <label className="campo">
          Horas trabalhadas
          <input type="number" inputMode="decimal" min="0" step="0.5" value={trabalhadas} onChange={(e) => setTrabalhadas(e.target.value)} data-foco={salvas ? true : undefined} />
        </label>
      </div>
      {Number(esperadas) > 0 && (
        <p className="previa">
          {formatarReais(salarioBase / Number(esperadas))}/hora → salário do mês <strong>{formatarReais(previa)}</strong>
        </p>
      )}
      {erro && <p className="formulario-erro">{erro}</p>}
      <div className="gaveta-acoes">
        <button className="botao" type="submit">Salvar horas</button>
        {salvas && (
          <button className="botao-secundario botao-perigo" type="button" onClick={apagar}>
            Apagar horas deste mês
          </button>
        )}
      </div>
    </form>
  )
}
