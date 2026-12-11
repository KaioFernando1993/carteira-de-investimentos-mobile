// Vibração leve (8.7): ao marcar uma conta como paga e ao salvar.
// Só funciona onde o navegador permite (Android). No iPhone não há vibração para sites/PWAs,
// então simplesmente não acontece nada. Dá para desligar em Ajustes → Aparência.

const CHAVE = 'financas-pessoais:vibracao'

const PADROES = {
  paga: [12, 60, 12], // "tic-tic"
  salvar: 15, // um toque curto
}

export function vibracaoSuportada() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
}

export function vibracaoLigada() {
  try {
    return localStorage.getItem(CHAVE) !== '0' // ligada por padrão
  } catch {
    return true
  }
}

export function definirVibracao(ligada) {
  try {
    localStorage.setItem(CHAVE, ligada ? '1' : '0')
  } catch {
    // sem espaço ou modo privado: vale só até fechar o app
  }
}

// tipo: 'paga' | 'salvar'
export function vibrar(tipo = 'salvar') {
  if (!vibracaoSuportada() || !vibracaoLigada()) return
  try {
    navigator.vibrate(PADROES[tipo] ?? PADROES.salvar)
  } catch {
    // alguns navegadores bloqueiam sem um toque recente: tudo bem, é só um detalhe
  }
}
