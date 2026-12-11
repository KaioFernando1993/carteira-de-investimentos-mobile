import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// PWA: o app pode ser instalado na tela inicial do celular e funciona sem internet
// (o service worker guarda todos os arquivos do app no aparelho).
//
// Caminhos relativos (base './'): o app funciona em qualquer endereço ou subpasta
// (GitHub Pages, Netlify...). Dados só no aparelho, sem servidor.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate', // nova versão é aplicada sozinha na próxima abertura
      includeAssets: ['icons/favicon-32.png', 'icons/apple-touch-icon.png'],
      manifest: {
        id: './',
        name: 'Finanças Pessoais',
        short_name: 'Finanças',
        description: 'Salário por horas, contas, investimentos, metas e aposentadoria.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f5f6f8',
        theme_color: '#257de0',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // Atalhos (8.5): segurar o ícone do app no Android mostra estas opções.
        // O app lê o endereço ao abrir (?novo=..., ?horas=1) e já abre a gaveta certa.
        shortcuts: [
          { name: 'Novo gasto', short_name: 'Gasto', description: 'Lançar um gasto do dia a dia', url: './#/?novo=gasto', icons: [{ src: 'icons/atalho-gasto.png', sizes: '96x96', type: 'image/png' }] },
          { name: 'Nova conta', short_name: 'Conta', description: 'Cadastrar uma conta fixa ou parcelada', url: './#/?novo=conta', icons: [{ src: 'icons/atalho-conta.png', sizes: '96x96', type: 'image/png' }] },
          { name: 'Contas do mês', short_name: 'Contas', description: 'Ver e marcar as contas do mês', url: './#/contas', icons: [{ src: 'icons/atalho-calendario.png', sizes: '96x96', type: 'image/png' }] },
          { name: 'Informar horas', short_name: 'Horas', description: 'Informar as horas trabalhadas do mês', url: './#/contas?horas=1', icons: [{ src: 'icons/atalho-horas.png', sizes: '96x96', type: 'image/png' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,webmanifest}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // Avisos de vencimento (8.2): código próprio dentro do service worker.
        importScripts: ['sw-avisos.js'],
        // Índices do Banco Central: tenta a internet; sem conexão, usa a última resposta.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.bcb\.gov\.br\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'indices-banco-central',
              networkTimeoutSeconds: 6,
              expiration: { maxEntries: 20, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
})
