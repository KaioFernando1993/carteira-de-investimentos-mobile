// Avisos de vencimento (8.2). Este arquivo roda dentro do service worker:
// o vite.config.js o inclui com "importScripts" no sw.js gerado pelo Workbox.
//
// Sem servidor, não existe "push". O app guarda a lista de contas não pagas
// no Cache Storage (o service worker não lê o localStorage) e este código decide
// quais avisos mostrar. Ele roda:
//  - quando o app é aberto ou volta para a tela (mensagem "verificar-avisos");
//  - no Android, com o app instalado, quando o Chrome libera a checagem em
//    segundo plano (evento "periodicsync", cerca de uma vez por dia).
// Avisa só as contas que vencem no dia. Cada conta é avisada uma vez; se houver
// mais de uma no dia, vira um aviso só ("Você tem 3 contas para pagar hoje").

const CACHE_AVISOS = 'financas-avisos'
const moedaAviso = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function urlEstadoAvisos() {
  return new URL('estado-avisos.json', self.registration.scope).href
}

async function lerEstadoAvisos() {
  const cache = await caches.open(CACHE_AVISOS)
  const resposta = await cache.match(urlEstadoAvisos())
  return resposta ? resposta.json() : null
}

async function gravarEstadoAvisos(estado) {
  const cache = await caches.open(CACHE_AVISOS)
  await cache.put(urlEstadoAvisos(), new Response(JSON.stringify(estado), { headers: { 'Content-Type': 'application/json' } }))
}

// 'AAAA-MM-DD' no fuso do aparelho
function diaLocal(data) {
  const p = (n) => String(n).padStart(2, '0')
  return `${data.getFullYear()}-${p(data.getMonth() + 1)}-${p(data.getDate())}`
}

function diasEntre(de, ate) {
  const [a1, m1, d1] = de.split('-').map(Number)
  const [a2, m2, d2] = ate.split('-').map(Number)
  return Math.round((new Date(a2, m2 - 1, d2) - new Date(a1, m1 - 1, d1)) / 86400000)
}

function dataBR(dia) {
  const [a, m, d] = dia.split('-')
  return `${d}/${m}/${a}`
}

async function verificarAvisos() {
  const estado = await lerEstadoAvisos()
  if (!estado || !estado.ativo) return
  if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') return

  // Contas não pagas que vencem hoje. Só avisa se alguma ainda não foi avisada;
  // aí o aviso fala de todas as do dia (inclusive uma cadastrada depois).
  const hoje = diaLocal(new Date())
  const enviados = estado.enviados || {}
  const doDia = (estado.contas || []).filter((conta) => conta.vencimento === hoje).map((conta) => ({ conta, chave: `${conta.chave}:hoje` }))
  if (!doDia.some((n) => !enviados[n.chave])) return
  const novos = doDia

  const valor = (conta) => (estado.ocultar ? '' : moedaAviso.format(conta.valor))
  const opcoes = { icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: self.registration.scope } }

  if (novos.length === 1) {
    const { conta, chave } = novos[0]
    await self.registration.showNotification(`${conta.nome} vence hoje`, {
      ...opcoes,
      tag: chave,
      body: estado.ocultar ? 'Toque para abrir o app.' : `${valor(conta)} · vencimento ${dataBR(conta.vencimento)}`,
    })
  } else {
    // Mais de uma conta no dia: um aviso só, com a lista. Fecha o aviso de uma
    // conta só que já estivesse na tela, para não ficar repetido.
    for (const aberto of await self.registration.getNotifications()) {
      if (novos.some((n) => n.chave === aberto.tag)) aberto.close()
    }
    await self.registration.showNotification(`Você tem ${novos.length} contas para pagar hoje`, {
      ...opcoes,
      tag: `contas-do-dia-${hoje}`,
      body: novos.map(({ conta }) => (estado.ocultar ? conta.nome : `${conta.nome} (${valor(conta)})`)).join(', '),
    })
  }

  // Lê de novo antes de gravar, para não apagar uma lista de contas que o app
  // tenha atualizado enquanto os avisos eram mostrados.
  const atual = (await lerEstadoAvisos()) || estado
  const marcados = { ...(atual.enviados || {}) }
  for (const n of novos) marcados[n.chave] = hoje
  // Esquece marcações com mais de 90 dias.
  for (const [chave, dia] of Object.entries(marcados)) if (diasEntre(dia, hoje) > 90) delete marcados[chave]
  await gravarEstadoAvisos({ ...atual, enviados: marcados })
}

self.addEventListener('message', (evento) => {
  if (evento.data && evento.data.tipo === 'verificar-avisos') evento.waitUntil(verificarAvisos())
})

self.addEventListener('periodicsync', (evento) => {
  if (evento.tag === 'avisos-vencimento') evento.waitUntil(verificarAvisos())
})

// Tocar no aviso abre o app (ou traz para a frente, se já estiver aberto).
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) if ('focus' in janela) return janela.focus()
      return self.clients.openWindow(self.registration.scope)
    }),
  )
})
