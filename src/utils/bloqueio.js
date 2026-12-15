// Bloqueio ao abrir o app (8.10): PIN e, se o celular tiver, digital ou rosto.
//
// Sem servidor, o bloqueio impede que outra pessoa abra o app no seu celular,
// mas os dados não são criptografados: é uma proteção contra curiosos.
// O PIN nunca é guardado: só um "resumo" dele (PBKDF2 com sal), que não dá para desfazer.
// A digital/rosto usa o WebAuthn do próprio celular: o app só recebe "deu certo" ou não.
// Fica numa chave separada (não vai no backup: o PIN é deste aparelho).

const CHAVE = 'financas-pessoais:bloqueio'
export const TEMPO_FORA = 60 * 1000 // fora do app por mais de 1 minuto → bloqueia de novo
const TENTATIVAS_LIVRES = 5

function ler() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE)) || null
  } catch {
    return null
  }
}

function gravar(config) {
  if (config) localStorage.setItem(CHAVE, JSON.stringify(config))
  else localStorage.removeItem(CHAVE)
}

export function lerBloqueio() {
  const c = ler()
  return c?.pin ? c : null
}

export function bloqueioAtivo() {
  return Boolean(lerBloqueio())
}

// ---------- PIN ----------

const paraBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
const deBase64 = (txt) => Uint8Array.from(atob(txt), (c) => c.charCodeAt(0))
const aleatorio = (n) => crypto.getRandomValues(new Uint8Array(n))

async function resumoDoPin(pin, sal) {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: 150000 }, chave, 256)
  return paraBase64(bits)
}

export const pinValido = (pin) => /^\d{4,6}$/.test(pin)

// Liga o bloqueio (ou troca o PIN, mantendo a digital se já estiver ligada).
export async function definirPin(pin) {
  if (!pinValido(pin)) throw new Error('O PIN precisa ter de 4 a 6 números.')
  const sal = aleatorio(16)
  const atual = lerBloqueio()
  gravar({
    pin: { sal: paraBase64(sal), resumo: await resumoDoPin(pin, sal), tamanho: pin.length },
    biometria: atual?.biometria || null,
    erros: 0,
    esperaAte: 0,
  })
}

// Quanto falta (ms) para poder tentar de novo depois de muitos erros.
export function esperaRestante() {
  const c = lerBloqueio()
  return c ? Math.max(0, (c.esperaAte || 0) - Date.now()) : 0
}

// Confere o PIN. Depois de 5 erros, espera 30 s, depois 1 min, 2 min...
export async function conferirPin(pin) {
  const c = lerBloqueio()
  if (!c || esperaRestante() > 0) return false
  const certo = (await resumoDoPin(pin, deBase64(c.pin.sal))) === c.pin.resumo
  const erros = certo ? 0 : (c.erros || 0) + 1
  const esperaAte = !certo && erros >= TENTATIVAS_LIVRES ? Date.now() + 30000 * 2 ** (erros - TENTATIVAS_LIVRES) : 0
  gravar({ ...c, erros, esperaAte })
  return certo
}

export function desligarBloqueio() {
  gravar(null)
}

// ---------- Digital / rosto (WebAuthn) ----------

export async function biometriaDisponivel() {
  try {
    return Boolean(window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()))
  } catch {
    return false
  }
}

// Cria uma "chave" no celular, protegida pela digital/rosto (ou pelo bloqueio de tela do aparelho).
export async function ativarBiometria() {
  const c = lerBloqueio()
  if (!c) throw new Error('Crie um PIN primeiro.')
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: aleatorio(32),
      rp: { name: 'Finanças Pessoais' },
      user: { id: aleatorio(16), name: 'Finanças Pessoais', displayName: 'Finanças Pessoais' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      attestation: 'none',
      timeout: 60000,
    },
  })
  gravar({ ...c, biometria: { id: paraBase64(cred.rawId) } })
}

export function desligarBiometria() {
  const c = lerBloqueio()
  if (c) gravar({ ...c, biometria: null })
}

// Pede a digital/rosto. Devolve true se o celular confirmou que é o dono.
export async function desbloquearComBiometria() {
  const c = lerBloqueio()
  if (!c?.biometria) return false
  const resp = await navigator.credentials.get({
    publicKey: {
      challenge: aleatorio(32),
      allowCredentials: [{ type: 'public-key', id: deBase64(c.biometria.id), transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60000,
    },
  })
  if (!resp) return false
  // Byte 32 dos dados do autenticador: o bit 4 (UV) diz que a pessoa foi verificada.
  const flags = new Uint8Array(resp.response.authenticatorData)[32]
  const verificado = (flags & 0x04) !== 0
  if (verificado) gravar({ ...c, erros: 0, esperaAte: 0 })
  return verificado
}

// ---------- Esqueci o PIN ----------

// Apaga tudo o que o app guardou neste aparelho (dados, ajustes, PIN e avisos).
export async function apagarTudo() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('financas-pessoais:'))
    .forEach((k) => localStorage.removeItem(k))
  try {
    await caches.delete('financas-avisos')
    await caches.delete('financas-compartilhar')
  } catch {
    // sem Cache Storage: nada a apagar
  }
}
