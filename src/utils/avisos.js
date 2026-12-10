// Avisos de vencimento (8.2), do lado do app. Avisa só as contas que vencem no dia.
// O app escreve a lista de contas não pagas no Cache Storage, e o service worker
// (public/sw-avisos.js) decide quais avisos mostrar. Sem servidor, por isso:
//  - os avisos aparecem quando o app é aberto ou volta para a tela;
//  - no Android, com o app instalado, também em segundo plano (cerca de 1x por dia).
import { contasDoMes, diaDe, mesDe, somarMeses } from './calculos.js'
import { valoresOcultos } from './privacidade.js'

const CHAVE_CONFIG = 'financas-pessoais:avisos'
const CACHE_AVISOS = 'financas-avisos'
const TAG_PERIODICA = 'avisos-vencimento'

export function avisosSuportados() {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'caches' in window
}

export function permissaoAvisos() {
  return avisosSuportados() ? Notification.permission : 'indisponivel'
}

export function lerConfigAvisos() {
  try {
    return { ativo: false, ...JSON.parse(localStorage.getItem(CHAVE_CONFIG) || '{}') }
  } catch {
    return { ativo: false }
  }
}

function salvarConfigAvisos(config) {
  localStorage.setItem(CHAVE_CONFIG, JSON.stringify(config))
}

function urlEstado() {
  return new URL('estado-avisos.json', document.baseURI).href
}

// Junta as mudanças ao que já está guardado, sem perder os avisos já mostrados.
async function gravarEstado(mudancas) {
  const cache = await caches.open(CACHE_AVISOS)
  const resposta = await cache.match(urlEstado())
  const atual = resposta ? await resposta.json() : {}
  const novo = { ...atual, ...mudancas, enviados: atual.enviados || {} }
  await cache.put(urlEstado(), new Response(JSON.stringify(novo), { headers: { 'Content-Type': 'application/json' } }))
}

// Contas não pagas deste mês e do próximo, no formato que o service worker usa.
// O próximo mês entra para a checagem em segundo plano funcionar na virada do mês,
// mesmo que o app não seja aberto.
export function contasParaAvisar(dados, hoje = new Date()) {
  const mesAtual = mesDe(hoje)
  return [0, 1].flatMap((n) =>
    contasDoMes(dados, somarMeses(mesAtual, n))
      .filter((c) => !c.pago)
      .map((c) => ({ chave: `${c.conta.id}-${c.mes}`, nome: c.conta.nome, valor: c.valor, vencimento: diaDe(c.vencimento) })),
  )
}

// Chamado sempre que os dados mudam: atualiza a lista e confere se há aviso a mostrar.
export async function atualizarAvisos(dados) {
  if (!avisosSuportados()) return
  try {
    const { ativo } = lerConfigAvisos()
    await gravarEstado({ ativo, ocultar: valoresOcultos(), contas: contasParaAvisar(dados) })
    if (ativo) await verificarAvisos()
  } catch {
    // Sem Cache Storage (modo privado, por exemplo): segue sem avisos.
  }
}

// Com o 👁 ligado, o aviso não mostra o valor.
export async function atualizarOcultarNosAvisos(ocultar) {
  if (!avisosSuportados()) return
  try {
    await gravarEstado({ ocultar })
  } catch {
    // segue sem avisos
  }
}

// Pede ao service worker para conferir agora (ao abrir o app ou voltar para ele).
export async function verificarAvisos() {
  if (!avisosSuportados() || Notification.permission !== 'granted') return
  const registro = await navigator.serviceWorker.getRegistration()
  registro?.active?.postMessage({ tipo: 'verificar-avisos' })
}

// No Android, com o app instalado, pede para o Chrome conferir em segundo plano.
async function registrarChecagemPeriodica() {
  try {
    const registro = await navigator.serviceWorker.ready
    if (!('periodicSync' in registro)) return false
    const status = await navigator.permissions.query({ name: 'periodic-background-sync' })
    if (status.state !== 'granted') return false
    await registro.periodicSync.register(TAG_PERIODICA, { minInterval: 12 * 60 * 60 * 1000 })
    return true
  } catch {
    return false
  }
}

async function cancelarChecagemPeriodica() {
  try {
    const registro = await navigator.serviceWorker.ready
    await registro.periodicSync?.unregister(TAG_PERIODICA)
  } catch {
    // nada a fazer
  }
}

// Liga os avisos (precisa ser chamado num toque do usuário, por causa da permissão).
// Devolve a permissão: 'granted', 'denied' ou 'default'.
export async function ativarAvisos(dados) {
  if (!avisosSuportados()) return 'indisponivel'
  const permissao = await Notification.requestPermission()
  if (permissao !== 'granted') return permissao
  salvarConfigAvisos({ ativo: true })
  await registrarChecagemPeriodica()
  await atualizarAvisos(dados)
  return permissao
}

export async function desativarAvisos(dados) {
  salvarConfigAvisos({ ativo: false })
  await cancelarChecagemPeriodica()
  await atualizarAvisos(dados)
}

// Mostra um aviso de exemplo, para conferir se o celular está exibindo.
export async function testarAviso() {
  const registro = await navigator.serviceWorker.ready
  await registro.showNotification('Os avisos estão funcionando', {
    body: 'Assim vai aparecer quando uma conta vencer no dia.',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag: 'avisos-teste',
  })
}

// Ao voltar para o app (trocou de aplicativo e voltou), confere de novo.
export function iniciarAvisos() {
  if (!avisosSuportados()) return
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && lerConfigAvisos().ativo) verificarAvisos()
  })
}
