// Compartilhar PDF para o app (9.6). Este arquivo roda dentro do service worker
// (importScripts no vite.config.js).
//
// No Android, com o app instalado, o app aparece em "Compartilhar" para arquivos PDF
// ("share_target" do manifesto). O Android envia o arquivo num POST para ./compartilhar.
// Sem servidor, quem recebe é este código: guarda o PDF no Cache Storage e abre o app em
// ./#/?compartilhado=pdf. O app lê o PDF, apaga do cache e abre o gasto preenchido.

const CACHE_COMPARTILHAR = 'financas-compartilhar'

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  const alvo = new URL('compartilhar', self.registration.scope)
  if (event.request.method !== 'POST' || url.pathname !== alvo.pathname) return

  event.respondWith(
    (async () => {
      const abrir = new URL('./#/?compartilhado=pdf', self.registration.scope).href
      try {
        const form = await event.request.formData()
        const arquivo = form.get('comprovante')
        if (arquivo && typeof arquivo !== 'string') {
          const cache = await caches.open(CACHE_COMPARTILHAR)
          await cache.put(
            new URL('comprovante.pdf', self.registration.scope).href,
            new Response(arquivo, { headers: { 'Content-Type': 'application/pdf' } }),
          )
        }
      } catch {
        // Sem o arquivo, o app abre e avisa que não conseguiu ler.
      }
      return Response.redirect(abrir, 303)
    })(),
  )
})
