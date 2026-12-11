import { useEffect, useState } from 'react'
import Card from './Card.jsx'
import Gaveta from './Gaveta.jsx'
import { useAviso } from './Aviso.jsx'
import {
  ativarBiometria,
  biometriaDisponivel,
  conferirPin,
  definirPin,
  desligarBiometria,
  desligarBloqueio,
  lerBloqueio,
  pinValido,
} from '../utils/bloqueio.js'

const TITULOS = { criar: 'Criar PIN', trocar: 'Trocar PIN', desligar: 'Desligar bloqueio' }

// Ajustes → Bloqueio do app (8.10): ligar com PIN, digital/rosto, trocar PIN e desligar.
export default function CartaoBloqueio() {
  const avisar = useAviso()
  const [config, setConfig] = useState(lerBloqueio)
  const [bioDisponivel, setBioDisponivel] = useState(false)
  const [gaveta, setGaveta] = useState(null) // 'criar' | 'trocar' | 'desligar' | null
  const [mensagem, setMensagem] = useState(null) // { tipo: 'ok' | 'erro', texto }

  useEffect(() => {
    biometriaDisponivel().then(setBioDisponivel)
  }, [])

  const atualizar = () => setConfig(lerBloqueio())

  async function ligarBiometria() {
    setMensagem(null)
    try {
      await ativarBiometria()
      atualizar()
      avisar('Digital/rosto ligado')
    } catch (e) {
      setMensagem({
        tipo: 'erro',
        texto: e?.name === 'NotAllowedError' ? 'Não foi ligado (cancelado ou não permitido).' : 'Não foi possível ligar a digital/rosto neste aparelho.',
      })
    }
  }

  function desligarBio() {
    desligarBiometria()
    atualizar()
    avisar('Digital/rosto desligado; o app vai pedir só o PIN')
  }

  function concluir(modo) {
    setGaveta(null)
    atualizar()
    setMensagem(null)
    avisar(modo === 'criar' ? 'Bloqueio ligado' : modo === 'trocar' ? 'PIN trocado' : 'Bloqueio desligado')
  }

  return (
    <Card titulo="Bloqueio do app" className="secao">
      <p className="previa">
        Pede um PIN (ou a digital/rosto) ao abrir o app e ao voltar depois de mais de 1 minuto fora. Assim, quem pegar seu
        celular desbloqueado não vê suas finanças.
      </p>

      {config ? (
        <div className="form-simples bloqueio-config">
          <span className="salvo">✓ Bloqueio ligado · PIN de {config.pin.tamanho} números</span>
          {bioDisponivel && (
            <div className="form-acoes">
              {config.biometria ? (
                <>
                  <span className="previa">✓ Digital/rosto ligado</span>
                  <button className="botao-secundario" onClick={desligarBio}>Desligar digital/rosto</button>
                </>
              ) : (
                <button className="botao" onClick={ligarBiometria}>Usar digital ou rosto</button>
              )}
            </div>
          )}
          <div className="form-acoes">
            <button className="botao-secundario" onClick={() => setGaveta('trocar')}>Trocar PIN</button>
            <button className="botao-secundario botao-perigo" onClick={() => setGaveta('desligar')}>Desligar bloqueio</button>
          </div>
        </div>
      ) : (
        <div className="form-acoes bloqueio-config">
          <button className="botao" onClick={() => setGaveta('criar')}>Ativar bloqueio</button>
        </div>
      )}
      {mensagem && <p className={mensagem.tipo === 'erro' ? 'formulario-erro' : 'salvo'}>{mensagem.texto}</p>}

      <p className="aviso">
        Se esquecer o PIN, ele não pode ser recuperado: a única saída é apagar os dados deste aparelho (por isso, mantenha um
        backup). Os avisos de vencimento continuam aparecendo; use o 👁 para esconder os valores neles.
      </p>

      <Gaveta aberto={Boolean(gaveta)} onFechar={() => setGaveta(null)} titulo={TITULOS[gaveta] || ''}>
        <FormPin key={gaveta} modo={gaveta} onConcluir={() => concluir(gaveta)} />
      </Gaveta>
    </Card>
  )
}

export function CampoPin({ rotulo, value, onChange, foco }) {
  return (
    <label className="campo">
      {rotulo}
      <input
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        className="campo-pin"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        data-foco={foco || undefined}
      />
    </label>
  )
}

function FormPin({ modo, onConcluir }) {
  const [atual, setAtual] = useState('')
  const [novo, setNovo] = useState('')
  const [repetir, setRepetir] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const pedeAtual = modo === 'trocar' || modo === 'desligar'
  const pedeNovo = modo === 'criar' || modo === 'trocar'

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    if (pedeNovo && !pinValido(novo)) return setErro('O PIN precisa ter de 4 a 6 números.')
    if (pedeNovo && novo !== repetir) return setErro('Os dois PINs não são iguais.')
    setSalvando(true)
    try {
      if (pedeAtual && !(await conferirPin(atual))) {
        setAtual('')
        return setErro('PIN atual errado.')
      }
      if (modo === 'desligar') desligarBloqueio()
      else await definirPin(novo)
      onConcluir()
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form className="form-simples" onSubmit={enviar}>
      {modo === 'criar' && <p className="previa">Escolha um PIN de 4 a 6 números. Ele fica só neste aparelho.</p>}
      {pedeAtual && <CampoPin rotulo="PIN atual" value={atual} onChange={setAtual} foco />}
      {pedeNovo && (
        <div className="linha-2">
          <CampoPin rotulo={modo === 'trocar' ? 'Novo PIN' : 'PIN'} value={novo} onChange={setNovo} foco={!pedeAtual} />
          <CampoPin rotulo="Repita o PIN" value={repetir} onChange={setRepetir} />
        </div>
      )}
      {erro && <p className="formulario-erro" role="alert">{erro}</p>}
      <div className="gaveta-acoes">
        <button className={`botao ${modo === 'desligar' ? 'botao-apagar' : ''}`} type="submit" disabled={salvando}>
          {modo === 'criar' ? 'Ativar bloqueio' : modo === 'trocar' ? 'Trocar PIN' : 'Desligar bloqueio'}
        </button>
      </div>
    </form>
  )
}
