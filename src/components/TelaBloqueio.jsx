import { useCallback, useEffect, useRef, useState } from 'react'
import { apagarTudo, conferirPin, desbloquearComBiometria, esperaRestante, lerBloqueio } from '../utils/bloqueio.js'
import { vibracaoLigada } from '../utils/vibrar.js'
import './TelaBloqueio.css'

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'apagar']

// Tela que cobre o app até digitar o PIN ou usar a digital/rosto.
// O app fica desmontado por trás: nenhum valor aparece na tela.
export default function TelaBloqueio({ onDesbloquear }) {
  const config = lerBloqueio()
  const tamanho = config?.pin.tamanho || 4
  const temBio = Boolean(config?.biometria)
  const [pin, setPin] = useState('')
  const [erro, setErro] = useState('')
  const [tremer, setTremer] = useState(false)
  const [espera, setEspera] = useState(esperaRestante)
  const [etapa, setEtapa] = useState('pin') // 'pin' | 'esqueci' | 'confirmar'
  const pedindoBio = useRef(false)
  // O PIN também fica numa ref: com toques muito rápidos, cada número usa o valor mais novo.
  const pinRef = useRef('')
  const conferindoRef = useRef(false)
  const mudarPin = (v) => {
    pinRef.current = v
    setPin(v)
  }

  // Contagem regressiva depois de muitos erros.
  useEffect(() => {
    if (espera <= 0) return
    const t = setInterval(() => setEspera(esperaRestante()), 500)
    return () => clearInterval(t)
  }, [espera > 0]) // eslint-disable-line react-hooks/exhaustive-deps

  const usarBiometria = useCallback(async () => {
    if (pedindoBio.current) return
    pedindoBio.current = true
    setErro('')
    try {
      if (await desbloquearComBiometria()) onDesbloquear()
    } catch {
      // Cancelou ou o celular não deixou: segue com o PIN.
    } finally {
      pedindoBio.current = false
    }
  }, [onDesbloquear])

  // Já pede a digital/rosto ao abrir (no iPhone pode precisar tocar no botão).
  useEffect(() => {
    if (temBio) usarBiometria()
  }, [temBio, usarBiometria])

  const digitar = useCallback(
    async (tecla) => {
      if (conferindoRef.current || esperaRestante() > 0) return
      if (tecla === 'apagar') return mudarPin(pinRef.current.slice(0, -1))
      if (tecla === 'bio') return usarBiometria()
      setErro('')
      const novo = (pinRef.current + tecla).slice(0, tamanho)
      mudarPin(novo)
      if (novo.length < tamanho) return
      conferindoRef.current = true
      const certo = await conferirPin(novo)
      conferindoRef.current = false
      if (certo) return onDesbloquear()
      mudarPin('')
      setTremer(true)
      setTimeout(() => setTremer(false), 400)
      const restante = esperaRestante()
      setEspera(restante)
      setErro(restante > 0 ? 'Muitas tentativas.' : 'PIN errado. Tente de novo.')
      if (vibracaoLigada()) navigator.vibrate?.(150)
    },
    [tamanho, onDesbloquear, usarBiometria],
  )

  // Teclado físico (computador) também funciona.
  useEffect(() => {
    if (etapa !== 'pin') return
    function tecla(e) {
      if (/^\d$/.test(e.key)) digitar(e.key)
      else if (e.key === 'Backspace') digitar('apagar')
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [digitar, etapa])

  async function apagar() {
    await apagarTudo()
    window.location.reload()
  }

  if (etapa !== 'pin') {
    return (
      <div className="bloqueio" role="dialog" aria-modal="true" aria-labelledby="bloqueio-titulo">
        <div className="bloqueio-esqueci">
          <span className="bloqueio-cadeado" aria-hidden="true">🔒</span>
          <h1 id="bloqueio-titulo">{etapa === 'esqueci' ? 'Esqueceu o PIN?' : 'Tem certeza?'}</h1>
          {etapa === 'esqueci' ? (
            <>
              <p>
                Os dados ficam só neste aparelho e o PIN não pode ser recuperado. Para usar o app de novo, é preciso
                apagar os dados deste aparelho e começar do zero.
              </p>
              <p>Se você tem um arquivo de backup (.json), depois é só restaurar em Ajustes → Backup.</p>
              <button className="botao botao-apagar" onClick={() => setEtapa('confirmar')}>
                Apagar os dados deste aparelho
              </button>
            </>
          ) : (
            <>
              <p>
                Contas, gastos, investimentos, horas e ajustes deste aparelho serão apagados. <strong>Isso não pode ser desfeito.</strong>
              </p>
              <button className="botao botao-apagar" onClick={apagar}>
                Sim, apagar tudo
              </button>
            </>
          )}
          <button className="botao-secundario" onClick={() => setEtapa('pin')}>
            Voltar e tentar o PIN
          </button>
        </div>
      </div>
    )
  }

  const segundos = Math.ceil(espera / 1000)

  return (
    <div className="bloqueio" role="dialog" aria-modal="true" aria-labelledby="bloqueio-titulo">
      <div className="bloqueio-topo">
        <span className="bloqueio-cadeado" aria-hidden="true">🔒</span>
        <h1 id="bloqueio-titulo">Finanças</h1>
        <p className="bloqueio-instrucao">Digite seu PIN{temBio ? ' ou use a digital/rosto' : ''}</p>
        <div className={`bloqueio-pontos ${tremer ? 'tremer' : ''}`} aria-label={`${pin.length} de ${tamanho} números digitados`} role="status">
          {Array.from({ length: tamanho }, (_, i) => (
            <span key={i} className={i < pin.length ? 'cheio' : ''} />
          ))}
        </div>
        <p className="bloqueio-erro" role="alert">
          {espera > 0 ? `Muitas tentativas. Tente de novo em ${segundos} s.` : erro}
        </p>
      </div>

      <div className="bloqueio-teclado">
        {TECLAS.map((t) => {
          if (t === 'bio') {
            return temBio ? (
              <button key={t} className="tecla tecla-icone" onClick={() => digitar('bio')} aria-label="Usar digital ou rosto">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 11c0 3.5-1 6.5-2.5 8.5" />
                  <path d="M8.5 6.6A6 6 0 0 1 18 11c0 1.8-.2 3.6-.6 5.2" />
                  <path d="M6 9.5A6 6 0 0 0 6 11c0 2.2-.6 4.2-1.6 5.8" />
                  <path d="M15 11c0 3-.6 5.8-1.7 8.2" />
                  <path d="M9 11a3 3 0 0 1 6 0" />
                </svg>
              </button>
            ) : (
              <span key={t} />
            )
          }
          if (t === 'apagar') {
            return (
              <button key={t} className="tecla tecla-icone" onClick={() => digitar('apagar')} aria-label="Apagar" disabled={!pin}>
                ⌫
              </button>
            )
          }
          return (
            <button key={t} className="tecla" onClick={() => digitar(t)} disabled={espera > 0}>
              {t}
            </button>
          )
        })}
      </div>

      <button className="bloqueio-link" onClick={() => setEtapa('esqueci')}>
        Esqueci o PIN
      </button>
    </div>
  )
}
