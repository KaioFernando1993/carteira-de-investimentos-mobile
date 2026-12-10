import { useState } from 'react'
import { valoresOcultos } from '../utils/privacidade.js'
import './CampoReais.css'

// Campo de valor em reais, como nos apps de banco: abre o teclado numérico e
// formata enquanto digita. Os dígitos entram pelos centavos:
// 1 → 0,01 · 15 → 0,15 · 1500 → 15,00 · 150000 → 1.500,00
//
// "value" e "onChange" usam texto com ponto ("1500.00") ou "" (vazio), o mesmo
// formato que os campos numéricos usavam antes, então o resto do app não muda.
const formato = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const MAX_DIGITOS = 11 // até R$ 999.999.999,99

export function formatarCampo(valor) {
  if (valor === '' || valor === null || valor === undefined || isNaN(Number(valor))) return ''
  return formato.format(Number(valor))
}

export default function CampoReais({ value, onChange, placeholder, id, ...resto }) {
  // Com o 👁 ligado, o valor fica escondido até a pessoa tocar no campo.
  const [focado, setFocado] = useState(false)
  const esconder = valoresOcultos() && !focado
  function mudar(e) {
    const digitos = e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_DIGITOS)
    onChange(digitos ? (Number(digitos) / 100).toFixed(2) : '')
  }

  return (
    <span className="campo-reais">
      <span className="campo-reais-prefixo" aria-hidden="true">
        R$
      </span>
      <input
        {...resto}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={esconder && formatarCampo(value) ? '•••••' : formatarCampo(value)}
        onChange={mudar}
        // O cursor vai para o fim, porque os números entram pela direita. Se houver
        // texto selecionado (ex.: "selecionar tudo" para apagar), não mexe.
        onFocus={(e) => {
          setFocado(true)
          const el = e.target
          requestAnimationFrame(() => {
            if (el.selectionStart === el.selectionEnd) el.setSelectionRange(el.value.length, el.value.length)
          })
        }}
        onBlur={() => setFocado(false)}
        placeholder={esconder && placeholder ? '•••••' : placeholder ? formatarCampo(placeholder) || placeholder : '0,00'}
      />
    </span>
  )
}
