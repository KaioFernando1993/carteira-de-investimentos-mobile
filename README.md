# Finanças Pessoais — Mobile

Versão para celular do app de finanças pessoais: um PWA (app instalável pelo navegador)
que funciona **offline** e guarda os dados **só no aparelho**, sem servidor, banco de dados ou login.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências |
| `npm run dev` | Roda em desenvolvimento (também acessível pelo celular na mesma rede Wi-Fi) |
| `npm run build` | Gera o app pronto em `dist/` |
| `npm run preview` | Serve o `dist/` localmente para testar |
| `npm run icones` | Regera os ícones em `public/icons/` |

## Instalar no celular

1. Hospede a pasta `dist/` em um endereço **HTTPS** (GitHub Pages, Netlify, Cloudflare Pages...).
2. Abra o endereço no celular uma vez:
   - **Android (Chrome):** menu ⋮ → *Instalar app* / *Adicionar à tela inicial*.
   - **iPhone (Safari):** Compartilhar → *Adicionar à Tela de Início*.
3. Pronto: o app abre em tela cheia e funciona sem internet.

## Dados

- Ficam no armazenamento do navegador do próprio celular (`localStorage`).
- Desinstalar o app ou limpar os dados do navegador **apaga tudo**: use
  *Lançamentos → Backup dos dados → Exportar backup* de vez em quando.
- O backup (.json) também serve para levar os dados para outro aparelho.
- Os índices (Selic, CDI, IPCA, poupança) vêm do Banco Central quando há internet;
  offline, o app usa os últimos baixados.
