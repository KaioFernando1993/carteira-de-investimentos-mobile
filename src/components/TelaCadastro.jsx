import { useEffect, useRef, useState } from 'react'
import CampoReais from './CampoReais.jsx'
import CamposPagamento, { diaPagamentoValido } from './CamposPagamento.jsx'
import { CampoPin } from './CartaoBloqueio.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { lerBackup } from '../utils/backup.js'
import { ativarBiometria, biometriaDisponivel, bloqueioAtivo, definirPin, pinValido } from '../utils/bloqueio.js'
import './TelaCadastro.css'

// Falta algo do cadastro? (nome, sexo ou data de nascimento)
export function precisaCadastro(dados) {
  return !dados.usuario.nome.trim() || !dados.aposentadoria.sexo || !dados.aposentadoria.dataNascimento
}

// Cadastro do primeiro acesso: 1) seus dados, 2) senha (PIN, opcional), 3) digital/rosto (se o celular tiver).
// Quem já usa o app só vê se faltar algo, com o que já existe preenchido.
export default function TelaCadastro({ onConcluir }) {
  const [etapa, setEtapa] = useState('dados') // 'dados' | 'pin' | 'bio'
  const [vez, setVez] = useState(0) // muda ao restaurar backup, para o formulário recomeçar com os dados dele

  function depoisDosDados() {
    if (bloqueioAtivo()) onConcluir()
    else setEtapa('pin')
  }

  async function depoisDoPin() {
    if (await biometriaDisponivel()) setEtapa('bio')
    else onConcluir()
  }

  const passos = bloqueioAtivo() && etapa === 'dados' ? null : etapa === 'dados' ? 1 : 2

  return (
    <div className="cadastro">
      <div className="cadastro-caixa">
        {passos && <p className="cadastro-passo">Passo {passos} de 2</p>}
        {etapa === 'dados' && <EtapaDados key={vez} restaurado={vez > 0} onPronto={depoisDosDados} onRestaurado={() => setVez((v) => v + 1)} />}
        {etapa === 'pin' && <EtapaPin onPronto={depoisDoPin} onPular={() => onConcluir()} />}
        {etapa === 'bio' && <EtapaBio onPronto={() => onConcluir()} />}
      </div>
    </div>
  )
}

function EtapaDados({ restaurado, onPronto, onRestaurado }) {
  const { dados, salvarUsuario, salvarAposentadoria, substituirDados } = useDados()
  const [nome, setNome] = useState(dados.usuario.nome)
  const [sexo, setSexo] = useState(dados.aposentadoria.sexo || '')
  const [nascimento, setNascimento] = useState(dados.aposentadoria.dataNascimento || '')
  const [salario, setSalario] = useState(dados.usuario.salarioBase ? String(dados.usuario.salarioBase) : '')
  const [diaPag, setDiaPag] = useState(dados.usuario.diaPagamento ? String(dados.usuario.diaPagamento) : '')
  const [mesAnterior, setMesAnterior] = useState(dados.usuario.pagamentoMesAnterior !== false)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState(null) // { tipo: 'ok' | 'erro', texto }
  const entrada = useRef(null)
  const novo = !restaurado && !dados.usuario.nome.trim() && dados.contas.length === 0 && dados.investimentos.length === 0
  const hoje = new Date().toISOString().slice(0, 10)

  function enviar(e) {
    e.preventDefault()
    if (!nome.trim()) return setErro('Informe seu nome.')
    if (!sexo) return setErro('Escolha o sexo (as regras do INSS são diferentes).')
    if (!nascimento || nascimento >= hoje || nascimento < '1900-01-01') return setErro('Informe uma data de nascimento válida.')
    if (diaPag && !diaPagamentoValido(diaPag)) return setErro('O dia do pagamento vai de 1 a 31.')
    salvarUsuario({ nome: nome.trim(), salarioBase: Math.round((Number(salario) || 0) * 100) / 100, diaPagamento: diaPagamentoValido(diaPag), pagamentoMesAnterior: mesAnterior })
    salvarAposentadoria({ dataNascimento: nascimento, sexo })
    onPronto()
  }

  async function restaurar(e) {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    setMensagem(null)
    try {
      const { dados: novos } = await lerBackup(arquivo)
      substituirDados(novos)
      onRestaurado()
    } catch (err) {
      setMensagem({ tipo: 'erro', texto: err.message })
    }
  }

  return (
    <form className="form-simples" onSubmit={enviar}>
      <div className="cadastro-cabecalho">
        <span className="cadastro-icone" aria-hidden="true">👋</span>
        <h1>{novo ? 'Bem-vindo!' : restaurado ? 'Confira seus dados' : 'Complete seu cadastro'}</h1>
        {!restaurado && (
          <p>
            {novo
              ? 'Antes de começar, conte um pouco sobre você. Tudo fica guardado só neste celular.'
              : 'Faltam alguns dados para o app funcionar por completo.'}
          </p>
        )}
      </div>

      {restaurado && <p className="salvo cadastro-centro">✓ Backup restaurado.</p>}

      <label className="campo">
        Nome
        <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="given-name" />
      </label>

      <fieldset className="campo cadastro-sexo">
        <legend>Sexo <small>(as regras do INSS são diferentes)</small></legend>
        <div className="cadastro-opcoes">
          {[
            ['F', 'Feminino'],
            ['M', 'Masculino'],
          ].map(([valor, rotulo]) => (
            <label key={valor} className={sexo === valor ? 'selecionado' : ''}>
              <input type="radio" name="sexo" value={valor} checked={sexo === valor} onChange={() => setSexo(valor)} />
              {rotulo}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="campo">
        Data de nascimento
        <input type="date" value={nascimento} max={hoje} onChange={(e) => setNascimento(e.target.value)} />
      </label>

      <label className="campo">
        <span>Salário base <small>(opcional)</small></span>
        <CampoReais value={salario} onChange={setSalario} />
      </label>
      <CamposPagamento dia={diaPag} mesAnterior={mesAnterior} onDia={setDiaPag} onMesAnterior={setMesAnterior} />
      <p className="aviso">O salário de cada mês é calculado pelas horas trabalhadas. Dá para preencher depois em Ajustes.</p>

      {erro && <p className="formulario-erro" role="alert">{erro}</p>}
      <button className="botao cadastro-botao" type="submit">Continuar</button>

      {novo && (
        <p className="cadastro-backup">
          Já usava o app em outro celular?{' '}
          <button type="button" className="link-botao" onClick={() => entrada.current?.click()}>
            Restaurar backup
          </button>
          <input ref={entrada} type="file" accept="application/json,.json" onChange={restaurar} hidden />
        </p>
      )}
      {mensagem && <p className="formulario-erro">{mensagem.texto}</p>}
    </form>
  )
}

function EtapaPin({ onPronto, onPular }) {
  const [pin, setPin] = useState('')
  const [repetir, setRepetir] = useState('')
  const [erro, setErro] = useState('')
  const campo = useRef(null)

  useEffect(() => {
    campo.current?.querySelector('input')?.focus()
  }, [])

  async function enviar(e) {
    e.preventDefault()
    if (!pinValido(pin)) return setErro('O PIN precisa ter de 4 a 6 números.')
    if (pin !== repetir) return setErro('Os dois PINs não são iguais.')
    await definirPin(pin)
    onPronto()
  }

  return (
    <form className="form-simples" onSubmit={enviar}>
      <div className="cadastro-cabecalho">
        <span className="cadastro-icone" aria-hidden="true">🔒</span>
        <h1>Crie uma senha</h1>
        <p>Um PIN de 4 a 6 números, pedido ao abrir o app. Assim, quem pegar seu celular não vê suas finanças.</p>
      </div>
      <div className="linha-2" ref={campo}>
        <CampoPin rotulo="PIN" value={pin} onChange={setPin} />
        <CampoPin rotulo="Repita o PIN" value={repetir} onChange={setRepetir} />
      </div>
      <p className="aviso">
        Guarde bem: sem servidor, o PIN não pode ser recuperado. Se esquecer, só apagando os dados (mantenha um backup).
      </p>
      {erro && <p className="formulario-erro" role="alert">{erro}</p>}
      <button className="botao cadastro-botao" type="submit">Criar PIN</button>
      <button className="botao-secundario cadastro-botao" type="button" onClick={onPular}>
        Agora não
      </button>
      <p className="aviso cadastro-centro">Dá para ligar depois em Ajustes → Bloqueio do app.</p>
    </form>
  )
}

function EtapaBio({ onPronto }) {
  const [erro, setErro] = useState('')

  async function ligar() {
    setErro('')
    try {
      await ativarBiometria()
      onPronto()
    } catch (e) {
      setErro(e?.name === 'NotAllowedError' ? 'Não foi ligado (cancelado ou não permitido).' : 'Não foi possível ligar neste aparelho.')
    }
  }

  return (
    <div className="form-simples">
      <div className="cadastro-cabecalho">
        <span className="cadastro-icone" aria-hidden="true">👆</span>
        <h1>Usar digital ou rosto?</h1>
        <p>Em vez de digitar o PIN toda vez, desbloqueie com a digital ou o rosto. O PIN continua valendo.</p>
      </div>
      {erro && <p className="formulario-erro" role="alert">{erro}</p>}
      <button className="botao cadastro-botao" onClick={ligar}>Usar digital ou rosto</button>
      <button className="botao-secundario cadastro-botao" onClick={onPronto}>
        Agora não
      </button>
    </div>
  )
}
