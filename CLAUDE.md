# Finanças Pessoais — Mobile (contexto para o Claude)

Converse sempre em **português**. O usuário é o Kaio, que está estudando desenvolvimento. Explique de forma simples e direta.

## O que é este projeto

App de finanças pessoais **para celular**: um PWA instalável na tela inicial que funciona **offline** e guarda
os dados **só no aparelho** (localStorage). Não tem login, servidor nem banco de dados.

Ele faz:
- calcula o salário do mês pelas horas trabalhadas;
- cuida das contas fixas, variáveis e parceladas (próxima conta, pagas, valor real);
- mostra os investimentos com o rendimento atual pelos índices do Banco Central, a evolução mensal, as metas
  de economia e a aposentadoria (tempo pelas regras do INSS e estimativa com juros compostos);
- tem modo claro e escuro, e backup em arquivo `.json`.

- **Escopo completo:** [Claude/Escopo do Projeto — App de Finanças Pessoais.md](Claude/Escopo%20do%20Projeto%20—%20App%20de%20Finanças%20Pessoais.md).
  A **Fase 8** (8.1 a 8.17) e a **Fase 9** têm as melhorias do celular. Ao concluir uma, marque `[x]` no escopo.
- **Repositório:** https://github.com/KaioFernando1993/carteira-de-investimentos-mobile
- **App publicado:** https://kaiofernando1993.github.io/carteira-de-investimentos-mobile/

### Relação com o projeto web

Este projeto nasceu como cópia da versão web, que fica na pasta ao lado, `../Carteira de Investimentos`
(repo `carteira-de-investimentos`). A versão web vai ter login com Cognito e backend na AWS
(Lambda + DynamoDB, ainda sem deploy).

Desta cópia foram removidos: login (AuthContext, tela Entrar), API (api.js), sincronização (sincronizacao.js)
e o pacote aws-amplify. **Os dois projetos são independentes.** Uma melhoria feita aqui não vai sozinha para
o web: pergunte se o Kaio quer levar para o outro também.

## Stack

- React 19 + Vite 8, **CSS puro** (um `.css` por componente; cores em variáveis CSS em `src/styles/global.css`,
  modo escuro com `[data-tema='escuro']`), React Router com **HashRouter**, Recharts.
- PWA com `vite-plugin-pwa` (generateSW, `registerType: autoUpdate`), `base: './'` (caminhos relativos).
- Índices pela API SGS do Banco Central:
  - séries: 1178 Selic, 4389 CDI, 13522 IPCA 12m, 195 poupança, 1619 salário mínimo;
  - guardados por 12 h no localStorage, e o service worker também guarda as respostas para usar offline.

## Estrutura

```
src/
  components/  Menu (4 abas; barra inferior no celular), Card, Formulario, ResumoMeta, Rendimento,
               Gaveta (janela que sobe de baixo, reaproveitada), BotaoAdicionar (botão +),
               EdicaoItens (botões ✏️/🗑️ + gaveta de edição, excluir com Desfazer),
               GavetaHoras (horas do mês, aberta pelo card do salário), Aviso (avisos com "Desfazer"),
               TituloPagina (título de cada tela + botão 👁), CampoReais (valor em R$ formatado),
               Calendario (vencimentos do mês, na tela Contas),
               TelaBloqueio (PIN/digital ao abrir; App desmonta o resto enquanto bloqueado),
               TelaCadastro (primeiro acesso: dados, PIN e digital; precisaCadastro() decide se aparece),
               CartaoBloqueio (Ajustes: ligar, digital/rosto, trocar PIN, desligar),
               CamposPagamento (dia do pagamento + mês das horas; Ajustes e cadastro),
               ResumoFechado (Início, dia 1 a 7: como foi o mês que fechou),
               Simulador (Investimentos: "E se…?" com aporte a mais; simularAporteExtra em calculos.js)
  pages/       Inicio, Contas, Investimentos, Ajustes (meus dados, aposentadoria, avisos, backup, aparência)
               A antiga tela Lançamentos saiu: cadastro pelo +, edição nas listas; #/lancamentos leva a #/ajustes.
  utils/
    calculos.js     salário, contas do mês, ciclo do pagamento e quanto sobra, aportes do mês, próxima conta,
                    INSS, aposentadoria, evolução, metas
    rendimento.js   bancos, tipos, indexadores, taxa atual, valor futuro
    taxas.js        Banco Central
    storage.js      leitura, gravação e migrações
    DadosContext.jsx  estado global + ações
    backup.js       exportar e importar .json, armazenamento persistente
    tema.js         tema claro/escuro/automático (TemaContext, usado pelo App e por Ajustes)
    privacidade.js  esconder os valores (botão 👁)
    avisos.js       avisos de vencimento (lado do app)
    vibrar.js       vibração leve (8.7): "paga" e "salvar"; respeita a opção em Ajustes
    compartilhar.js  compartilhar PDF (9.6): pega o PDF do cache, extrai o texto (pdf.js, carregado só aqui)
                    e acha valor, descrição e data do comprovante
    bloqueio.js     PIN (só o resumo PBKDF2 com sal), digital/rosto (WebAuthn), espera após erros, apagar tudo
public/sw-avisos.js  avisos de vencimento dentro do service worker (importScripts no vite.config.js)
public/sw-compartilhar.js  recebe o PDF compartilhado (POST ./compartilhar), guarda no cache e abre #/?compartilhado=pdf
  styles/global.css
scripts/gerar-icones.mjs  gera os PNGs de public/icons, inclusive os atalhos atalho-*.png (npm run icones)
.github/workflows/deploy.yml  build + publicação no GitHub Pages
```

Chaves no localStorage:
- `financas-pessoais:v1` (dados)
- `financas-pessoais:tema`
- `financas-pessoais:indices`
- `financas-pessoais:ultimo-backup`
- `financas-pessoais:ocultar-valores` (botão 👁)
- `financas-pessoais:avisos` (avisos de vencimento ligados ou não)
- `financas-pessoais:calendario-minimizado` (calendário da tela Contas minimizado)
- `financas-pessoais:vibracao` (vibração ligada ou não; ligada por padrão)
- `financas-pessoais:bloqueio` (resumo do PIN, chave da digital/rosto e erros; fica fora do backup)
- `financas-pessoais:resumo-fechado` (mês AAAA-MM cujo resumo "Como foi" o usuário fechou no ✕)

No sessionStorage, `financas-pessoais:sessao` guarda a hora em que o app saiu desbloqueado. Assim, atualizar a tela
(puxar para baixo) não pede o PIN de novo. O sessionStorage some ao fechar o app. Nos testes que recarregam a página
para imitar "abrir o app", apague essa chave com `addInitScript`.

No Cache Storage, `financas-avisos/estado-avisos.json` guarda as contas não pagas e os avisos já mostrados,
para o service worker ler (ele não acessa o localStorage).

**Não mude a chave dos dados sem migração.** Mudanças no formato dos dados precisam de migração em
`normalizar()` (storage.js), para não perder o que já está no celular do usuário.

## Comandos

- `npm run dev`: desenvolvimento com `--host`; o celular no mesmo Wi-Fi abre `http://<ip-do-pc>:5173`, mas
  sem instalar nem funcionar offline, porque não é HTTPS.
- `npm run build` / `npm run preview`: gerar e testar o `dist/`.
- Testes no navegador: Playwright (`playwright-core`) com o Chrome instalado, numa pasta temporária, tela de
  390×844, testando também offline (`context.setOffline(true)`).
  Para a digital/rosto, use o autenticador virtual do Chrome (CDP `WebAuthn.addVirtualAuthenticator`) e abra
  por `http://localhost:4173` (o WebAuthn não aceita endereço IP como `[::1]`).

## Publicação e atualização

- Cada push na `main` roda o workflow e publica no GitHub Pages.
- O GitHub Pages grátis só funciona com o **repositório público**. O Kaio pode deixar o repo privado entre
  atualizações. Para atualizar ele:
  1. torna o repo público;
  2. confere Settings → Pages → Source = GitHub Actions;
  3. roda o workflow (Actions → Run workflow);
  4. abre o app no celular duas vezes, com internet;
  5. privatiza de novo.
- Atalhos do ícone (Android): `shortcuts` no manifesto (vite.config.js). `#/?novo=gasto|conta` abre a gaveta do +
  (BotaoAdicionar) e `#/contas?horas=1` abre as horas (Contas); o parâmetro é apagado do endereço depois de usado.
- Compartilhar PDF (Android): `share_target` no manifesto (POST multipart para `./compartilhar`, só PDF). O service
  worker (sw-compartilhar.js) guarda o arquivo no cache `financas-compartilhar` e abre `#/?compartilhado=pdf`; o
  BotaoAdicionar lê o PDF, apaga do cache, limpa o endereço e abre o gasto preenchido. Mudanças no manifesto podem demorar a chegar no app instalado (às vezes
  só reinstalando pelo Chrome).
- **O endereço não pode mudar** (mesmo usuário e mesmo nome de repo): os dados ficam presos a ele.

## Combinados de trabalho

- **Commit e push só quando o Kaio pedir.**
  - Mensagens em português, no estilo `feat: ...`, `fix: ...`, `docs: ...`.
  - Avise que o push publica o app (e falha na publicação se o repo estiver privado, o que é esperado).
- Depois de mudar o código: rode o `npm run build`, teste no navegador (inclusive offline quando fizer
  sentido) e diga o que foi e o que não foi testado.
- Quando der, atualize o escopo junto com a funcionalidade.
- Nunca peça nem registre chaves ou senhas.
