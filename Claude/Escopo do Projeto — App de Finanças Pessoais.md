# Escopo do Projeto — App de Finanças Pessoais

Dec 3, 2026 · @Kaio · atualizado em Dec 15, 2026

## 1. Visão geral

Um app web de finanças pessoais que calcula o salário real do mês pelas horas trabalhadas, mostra se ele cobre as contas e os investimentos, acompanha o rendimento de cada investimento e projeta a aposentadoria e as metas de economia.

- **Problema:** quem recebe por hora não sabe o valor exato do mês até fechar as horas, as contas ficam espalhadas e é difícil saber quanto o dinheiro guardado vai render.
- **Público:** uma pessoa (uso individual), no navegador do computador ou do celular.
- **Objetivo da primeira versão (MVP):** cadastrar salário e contas, ver a próxima conta a pagar e o saldo do mês. ✅ Concluído, com as melhorias da Fase 6.

## 2. Requisitos funcionais

O app tem quatro blocos de funcionalidade: salário, contas, investimentos e aposentadoria.

| Código | Requisito | Detalhe |
| --- | --- | --- |
| RF01 | Cadastrar salário | Valor do salário base |
| RF02 | Registrar horas do mês | Horas esperadas e horas realmente trabalhadas, informadas a cada mês |
| RF03 | Calcular salário do mês | Salário proporcional às horas daquele mês (fórmula na seção 4) |
| RF04 | Cadastrar conta fixa | Nome, valor previsto e dia de vencimento; pode ser marcada como variável (água, luz) |
| RF05 | Cadastrar conta parcelada | Nome, valor da parcela, dia de vencimento, total de parcelas e parcelas pagas |
| RF06 | Cadastrar investimento | Nome, banco/corretora (lista ou texto livre), tipo, como rende (indexador), taxa contratada (opcional), valor atual, aporte mensal e dia do aporte, se é para aposentadoria e meta (opcional) |
| RF07 | Excluir lançamento | Remover uma conta ou um investimento da lista |
| RF08 | Mostrar próxima conta | A conta atrasada mais antiga; se não houver, a não paga com vencimento mais próximo a partir de hoje |
| RF09 | Resumo mensal | Salário do mês menos contas e aportes do mês = saldo |
| RF10 | Projeção de aposentadoria | O que já foi guardado + aportes mensais, com juros compostos à taxa atual de cada investimento, até a data prevista de aposentadoria; mostra hoje + aportes + juros e o valor sem rendimento |
| RF11 | Gráficos | Salário × contas e aportes (Contas); projeção com juros × só o investido e distribuição por instituição/tipo (Investimentos) |
| RF12 | Valor real da conta variável | Informar o valor de cada mês para contas variáveis |
| RF13 | Marcar conta como paga | Marcar e desmarcar uma conta como paga em cada mês |
| RF14 | Editar lançamento | Alterar uma conta ou um investimento já cadastrado |
| RF15 | Tempo para aposentar | Calcular automaticamente quanto falta e o mês previsto, pelas regras do INSS, a partir da data de nascimento, sexo e tempo já contribuído (anos e meses) |
| RF16 | Rendimento atual | Buscar Selic, CDI, IPCA e poupança na API do Banco Central e mostrar a % ao ano de cada investimento, com a conta em tamanho menor |
| RF17 | Evolução do mês | Por investimento: saldo do mês anterior, juros do mês, aporte e saldo com aporte, com seletor de mês |
| RF18 | Metas de economia | Investimento com meta de valor e/ou data: progresso, quando atinge o valor, quanto terá na data e aporte necessário para chegar no prazo |
| RF27 | Compartilhar PDF para o app | No Android, com o app instalado, compartilhar o PDF de um comprovante (Pix, transferência, compra) abre o gasto com o valor, a descrição (para quem) e a data preenchidos; o app lê o texto do PDF no próprio aparelho (pdf.js), também offline |
| RF26 | Simulador "E se…?" | Aporte a mais por mês em um investimento com meta ou aposentadoria: quantos meses a meta adianta, quanto terá na data e quanto a mais na aposentadoria (aportes + juros); "Usar este aporte" grava o novo aporte, com desfazer |
| RF25 | Resumo do mês que fechou | Do dia 1 ao 7, no topo do Início: quanto sobrou (ou faltou), onde mais gastou, comparação com o mês anterior e contas pagas; o ✕ esconde até o mês seguinte |
| RF24 | Entradas extras | Renda fora do salário (freela, 13º salário, venda, outros), com valor, descrição e data (pode ser futura); soma no saldo do mês e no "Quanto sobra" |
| RF23 | Marcar aporte como feito | Cada investimento com aporte tem o dia do aporte; o próximo aporte (ou o atrasado do mês) aparece no Início, no cartão da próxima conta, com o botão "Aportei" e desfazer |
| RF22 | Dia do pagamento | Dia em que o salário cai (opcional) e se ele paga as horas do mês anterior ou do próprio mês; o "Quanto sobra" vai até o próximo pagamento |
| RF21 | Cadastro no primeiro acesso | Nome, sexo, data de nascimento, salário base e dia do pagamento (opcionais), depois a senha (PIN, opcional) e a digital/rosto; aparece de novo só se faltar nome, sexo ou nascimento |
| RF20 | Bloqueio do app | PIN de 4 a 6 números e, se o celular tiver, digital ou rosto; pede ao abrir e ao voltar depois de mais de 1 minuto fora; atualizar a tela (puxar para baixo) não pede de novo |
| RF19 | Modo claro e escuro | Em Ajustes → Aparência (Claro, Escuro ou Automático); a escolha fica salva e, no automático, segue o tema do sistema |

## 3. Telas

São quatro telas, ligadas por um menu de navegação presente em todas: Início, Contas, Investimentos e Ajustes (no celular, o menu fica fixo embaixo, com 4 abas do mesmo tamanho). Toda tela tem o botão 👁 ao lado do título e o botão "+" flutuante, que é por onde se cadastra tudo (gasto, conta ou investimento). Editar e excluir ficam na própria lista (✏️ e 🗑️): editar abre a mesma gaveta do "+", e excluir é na hora, com "Desfazer" no aviso.

No primeiro acesso, antes das telas, vem o cadastro: (1) nome, sexo, data de nascimento, salário base e dia do pagamento (opcionais), com a opção "Restaurar backup" para quem já usava o app em outro celular; (2) "Crie uma senha": PIN de 4 a 6 números, com "Agora não"; (3) se o celular tiver, "Usar digital ou rosto?". Quem já usa o app só vê o cadastro se faltar nome, sexo ou data de nascimento, já preenchido com o que existe (e sem a etapa da senha se o bloqueio já estiver ligado).

### 3.1 Início (resumo)

- Nome do usuário (saudação)
- Botão 👁 ao lado da saudação (e do título das outras telas): esconde todos os valores do app (R$ •••••) e a escolha fica guardada
- Card "Como foi <mês>" (do dia 1 ao 7, no topo): quanto sobrou ou faltou no mês que fechou, a categoria em que mais gastou (valor e % dos gastos do dia a dia), quanto sobrou a mais ou a menos e quanto gastou a mais ou a menos que no mês antes dele, e quantas contas foram pagas. Some se o mês não tiver nada lançado; avisa se faltarem as horas; o ✕ esconde até o mês seguinte
- Card com a próxima conta a pagar: nome, valor e data; se houver uma atrasada, mostra a atrasada em destaque
  - Botão "Paguei", com aviso e opção de desfazer; na conta variável, campo para o valor real antes de pagar
  - Embaixo, no mesmo card, o próximo aporte: nome, valor e dia ("Aporte atrasado" em vermelho se o dia deste mês já passou), com o botão "Aportei" e desfazer. Só entram investimentos com dia do aporte
- Card "Contas do mês": quanto já pagou de quanto, numa barra dividida em pagas (verde), a vencer (azul) e atrasadas (vermelho), nessa ordem para o verde e o vermelho não ficarem lado a lado; legenda com símbolo, quantidade e valor; "Falta pagar" e quantas contas foram pagas
- Card "Metas": cada investimento com meta, com barra de progresso, % e "R$ X de R$ Y" (e o prazo); some se não houver metas
- Card "Quanto sobra": com o dia do pagamento, vai até a véspera do próximo pagamento ("Quanto sobra até 14/01"); sem ele, até o fim do mês. Mostra o saldo, quanto dá para gastar por dia, a conta (salário − contas − aportes − gastos), o período e os gastos de hoje; se faltarem as horas do mês do salário, avisa com o atalho "Informar horas"
- Resumo do mês: salário calculado, entradas extras (só quando há), total de contas, gastos do dia a dia e aportes
- Tocar no card "Salário do mês" abre a gaveta das horas do mês
- Aviso quando as horas do mês ainda não foram informadas, com o atalho "Informar horas"

### 3.2 Botão "+" (cadastro)

- Formulário de lançamento numa gaveta que sobe de baixo, em qualquer tela, já no tipo gasto: gasto, entrada, conta fixa, parcelada ou investimento
  - Gasto: valor, categoria, descrição (opcional) e data (hoje, por padrão)
  - Entrada: valor, tipo (Freela, 13º salário, Venda ou Outros), descrição (opcional) e data (hoje, por padrão; pode ser futura)
  - Opção "conta variável" nas contas fixas
  - Investimento: banco/corretora, tipo, como rende, taxa (opcional), aporte mensal e dia do aporte (aparece com aporte; num investimento novo já vem com o dia do pagamento), prévia do rendimento atual
  - Opções "para aposentadoria" e "juntar para um objetivo" (meta de valor e/ou data, com prévia)
- Compartilhar PDF para o app (Android, app instalado): o app só aparece em "Compartilhar" para arquivos PDF. O PDF do comprovante abre esta gaveta no Gasto, com valor, descrição e data preenchidos e o aviso "Confira o valor e escolha a categoria" (ou "Não achei o valor…"; PDF escaneado, só com imagem: "Não consegui ler o texto desse PDF"). Texto e imagem não são aceitos
- Campos em reais abrem o teclado numérico e formatam enquanto digita (1500 → R$ 15,00)

### 3.3 Investimentos

- Índices do mercado hoje (Selic, CDI, IPCA 12 meses, poupança), com data de referência e botão Atualizar
- Meus investimentos: valor, aporte mensal e o dia dele ("sem dia" quando falta), rentabilidade atual (% a.a. e a conta), etiquetas Aposentadoria/Meta, e botões ✏️ e 🗑️
- Metas: progresso, previsões e aporte necessário de cada investimento com meta
- Evolução do mês por investimento, com seletor de mês
- Aposentadoria: tempo contribuído, quanto falta, mês previsto, regra usada e barra de progresso
- Projeção na aposentadoria: total com juros (hoje + aportes + juros), gráfico de linha e tabela por investimento
- "E se…?": aporte a mais por mês (começa com R$ 200) e o investimento (só os com meta ou para aposentadoria); mostra na hora quando chega na meta e quantos meses antes, quanto terá na data da meta, e quanto a mais terá na aposentadoria (separando aportes e juros). "Usar este aporte" soma o valor ao aporte do investimento, com desfazer
- Onde estão os investimentos: barras por instituição ou por tipo

### 3.4 Contas

- Seletor de mês (anterior / próximo / hoje)
- Calendário do mês: dias com conta marcados (azul a vencer, vermelho atrasada, verde paga); tocar no dia mostra as contas dele, com a caixa de paga; botão para minimizar (mostra só o resumo do mês: a vencer, atrasadas e pagas), e a escolha fica guardada
- Lista de todas as contas daquele mês, com caixa para marcar como paga, status (vence, atrasada, paga) e botões ✏️ e 🗑️
- Contas variáveis: a linha mostra o valor do mês (o informado, ou o previsto). O valor do mês é informado no cartão "Próxima conta" do Início; o ✏️ muda o valor previsto de todos os meses
- Contas parceladas que já terminaram aparecem no fim da lista, em cinza, com a etiqueta "Encerrada em MM/AAAA", sem caixa de paga e fora da soma do mês
- Salário do mês, entradas extras (só quando há), total de contas, gastos do dia a dia, aportes e saldo; tocar no salário abre a gaveta das horas do mês (esperadas e trabalhadas, prévia do salário, salvar ou apagar)
- Gastos do dia a dia do mês: total por categoria (com barras) e a lista, com botão de excluir (e desfazer)
- Entradas extras do mês (só quando há): total e a lista, com botão de excluir (e desfazer)
- Gráfico dos últimos 6 meses: renda (salário + entradas extras) × contas, gastos e aportes

### 3.5 Ajustes

- Meus dados: nome, salário base, dia do pagamento e se ele paga as horas do mês anterior ou do próprio mês
- Aposentadoria: data de nascimento, sexo e tempo de contribuição (anos e meses), com prévia de quanto falta
- Avisos de vencimento: ativar (pede permissão de notificação), testar e desligar
- Backup: exportar e restaurar o arquivo .json
- Bloqueio do app: ativar com PIN (4 a 6 números), usar digital ou rosto, trocar o PIN e desligar (pedindo o PIN atual)
- Aparência: Claro, Escuro ou Automático (segue o celular); e "Vibrar ao marcar uma conta como paga e ao salvar" (só aparece onde o aparelho vibra)
- O endereço antigo da tela Lançamentos (#/lancamentos) leva para Ajustes

## 4. Regras de negócio e fórmulas

O salário do mês é o valor da hora vezes as horas realmente trabalhadas.

```latex
\text{Salário do mês} = \frac{\text{Salário base}}{\text{Horas esperadas}} \times \text{Horas trabalhadas}
```

Exemplo: salário base de R$ 4.400, 220 horas esperadas e 200 trabalhadas → R$ 20 por hora × 200 = R$ 4.000.

```latex
\text{Saldo do mês} = \text{Salário do mês} + \text{Entradas extras} - \text{Contas do mês} - \text{Aportes do mês} - \text{Gastos do mês}
```

O "Quanto sobra" do Início usa o **ciclo do pagamento**: do dia do pagamento até a véspera do próximo. Sem dia de pagamento informado, o ciclo é o mês do calendário (e a conta fica igual ao saldo do mês).

```latex
\text{Sobra do ciclo} = \text{Salário recebido} + \text{Entradas do ciclo} - \text{Contas que vencem no ciclo} - \text{Aportes} - \text{Gastos do ciclo}
```

```latex
\text{Dá para gastar por dia} = \frac{\text{Sobra do ciclo}}{\text{Dias até a véspera do próximo pagamento, contando hoje}}
```

- **Salário recebido:** o salário das horas do mês anterior (padrão) ou do próprio mês, conforme Ajustes.
- **Aportes:** os do mês em que o ciclo começa (um por ciclo).
- **Dia 31 em mês curto** vira o último dia do mês, como nos vencimentos.

Exemplo: recebe dia 15 (horas do mês anterior), hoje é 20/12 → ciclo de 15/12 a 14/01. Salário de novembro R$ 5.000 − contas de 15/12 a 14/01 R$ 1.800 − aportes R$ 500 − gastos desde 15/12 R$ 50 = R$ 2.650 → 26 dias → R$ 101,92 por dia. Se o saldo for negativo, o app avisa que as saídas já passaram do salário.

**Salário e contas**

- **Horas esperadas:** mudam de mês para mês, então são informadas junto com as horas trabalhadas.
- **Conta fixa:** entra em todos os meses a partir do cadastro, até ser excluída.
- **Conta variável:** conta fixa com valor previsto; o valor real informado no mês substitui o previsto no cálculo.
- **Conta parcelada:** entra a partir do mês do cadastro, só nos meses em que ainda há parcela; parcelas restantes = total − pagas. Na edição, "parcelas pagas até hoje" é convertido para manter os meses anteriores iguais.
- **Conta paga:** cada conta pode ser marcada como paga em cada mês; a marcação não muda o saldo, só o status.
- **Gasto do dia a dia:** compra avulsa (mercado, gasolina...) com categoria; entra só no mês da data dele e sai do saldo na hora.
- **Entrada extra:** renda fora do salário (freela, 13º, venda...); entra no mês da data dela (e no ciclo do pagamento em que a data cai) e soma no saldo. Pode ter data futura, para planejar uma entrada que ainda vai cair.
- **Valores escondidos:** com o 👁 ligado, todo valor em reais vira "R$ •••••" (também nos gráficos); os campos dos formulários continuam mostrando o número para poder editar.
- **Avisos de vencimento:** sem servidor não existe push. O app guarda as contas não pagas (mês atual e próximo) no Cache Storage e o service worker (`public/sw-avisos.js`) avisa só as que vencem no dia. Uma conta: "Aluguel vence hoje". Mais de uma: um aviso só, "Você tem 3 contas para pagar hoje", com os nomes. Cada conta é avisada uma vez; se surgir outra no mesmo dia, o aviso é refeito com todas. Conta paga não entra. Roda ao abrir o app e, no Android com o app instalado, pelo Periodic Background Sync. Com o 👁 ligado, o aviso não mostra o valor.
- **Próxima conta:** primeiro a atrasada mais antiga (até 12 meses atrás); se não houver, a não paga de menor vencimento a partir de hoje; se não houver mais no mês, a primeira do mês seguinte. Dia 31 em mês curto vira o último dia do mês.
- **Aportes:** o aporte mensal de cada investimento sai do saldo do mês, como uma conta. Marcar o aporte como feito é só o status (não muda o saldo, porque o dinheiro já estava separado) e não muda as projeções, que continuam supondo o aporte combinado.

**Rendimento dos investimentos**

- **Índices:** buscados na API SGS do Banco Central (séries 1178 Selic, 4389 CDI, 13522 IPCA 12 meses, 195 poupança), guardados no navegador e atualizados a cada 12 horas ou no botão Atualizar.
- **Taxa por indexador:** % do CDI → CDI × taxa; Selic + taxa e IPCA + taxa → (1 + índice) × (1 + taxa) − 1; prefixado → a própria taxa; poupança → taxa oficial do mês anualizada; renda variável → sem taxa.
- **Taxa opcional:** sem taxa informada, usa o padrão do tipo (CDB, LCI/LCA, previdência: 100% do CDI; Tesouro Selic: Selic; Tesouro IPCA+: IPCA). O prefixado exige a taxa.
- **Juros compostos:** taxa mensal = (1 + taxa anual)^(1/12) − 1; valor futuro = saldo × (1 + r)^n + aporte × ((1 + r)^n − 1) / r.
- **Saldo de hoje:** valor informado no cadastro (válido no mês de referência) + juros e aportes desde então. Na edição, o mês de referência só muda se o valor mudar.
- **Evolução do mês:** juros do mês = saldo do mês anterior × taxa mensal; saldo com aporte = anterior + juros + aporte.

**Aposentadoria (INSS, Reforma de 2019)**

- **Tempo que falta:** calculado mês a mês até a primeira regra atendida, supondo contribuição contínua:
  - Regra geral: 62 anos (mulher) ou 65 (homem) de idade + 15 anos de contribuição (20 para homem que começou após 13/11/2019).
  - Transição por pontos (quem contribuía antes da reforma): idade + contribuição ≥ pontos do ano (mulher 86 em 2019 até 100; homem 96 até 105), com 30/35 anos de contribuição.
  - Transição por idade mínima progressiva: idade mínima sobe 6 meses por ano (mulher 56 → 62; homem 61 → 65), com 30/35 anos de contribuição.
- **Tempo contribuído:** avança sozinho um mês a cada mês desde que foi salvo.
- **Projeção:** para cada investimento marcado para aposentadoria, juros compostos à taxa atual + aportes até o mês previsto. Renda variável entra só com os aportes.
- Fora do cálculo: pedágios de 50% e 100%, aposentadoria especial e de professor.

**Metas**

- **Só valor:** primeiro mês em que o valor futuro alcança a meta com o aporte atual.
- **Só data:** valor futuro na data.
- **Valor e data:** se atinge no prazo; se não, aporte necessário = (meta − saldo × (1 + r)^n) × r / ((1 + r)^n − 1).

**Geral**

- **Valores:** sempre em reais (R$), com duas casas decimais.
- **Estimativas:** supõem que as taxas de hoje se mantenham; não descontam imposto de renda nem inflação.

## 5. Modelo de dados

Nove estruturas guardam tudo; elas ficam no localStorage do navegador, em JSON. Os índices do Banco Central, o tema escolhido e a opção de esconder os valores (`financas-pessoais:ocultar-valores`) ficam em chaves separadas.

| Estrutura | Campos |
| --- | --- |
| Usuario | nome, salarioBase, diaPagamento (1 a 31 ou nulo), pagamentoMesAnterior (sim ou não) |
| HorasMes | mes (AAAA-MM), horasEsperadas, horasTrabalhadas |
| Conta | id, nome, valor (previsto), diaVencimento, tipo (fixa ou parcelada), variavel (sim ou não), totalParcelas, parcelasPagas, mesInicio |
| ContaMes | contaId, mes (AAAA-MM), valorReal, pago (sim ou não) |
| AporteMes | investimentoId, mes (AAAA-MM), feito (só os marcados são guardados) |
| Investimento | id, nome, local (banco ou corretora), tipo, indexador, taxa, valorAtual, mesReferencia, aporteMensal, diaAporte (1 a 31 ou nulo), paraAposentadoria (sim ou não), meta ({ valor, data } ou nulo) |
| Aposentadoria | dataNascimento, sexo, contribuidoAnos, contribuidoMeses, mesReferencia |
| Gasto | id, data (AAAA-MM-DD), valor, categoria (mercado, alimentacao, transporte, casa, saude, lazer, compras ou outros), descricao |
| Entrada | id, data (AAAA-MM-DD), valor, categoria (freela, decimo, venda ou outros), descricao |

Dados salvos antes dos gastos (8.4) não têm a lista `gastos`, os de antes da 9.2 não têm `aportesMes` e os de antes da 9.3 não têm `entradas`: a migração em `normalizar()` cria as listas vazias. Sem `diaPagamento`, o app usa o mês do calendário.

Exemplo de um investimento com meta:

```json
{
  "id": "i1",
  "nome": "Viagem",
  "local": "Nubank",
  "tipo": "CDB",
  "indexador": "cdi",
  "taxa": 100,
  "valorAtual": 2000.00,
  "mesReferencia": "2026-12",
  "aporteMensal": 500.00,
  "paraAposentadoria": false,
  "meta": { "valor": 15000.00, "data": "2027-12" }
}
```

## 6. Stack técnica e estrutura de pastas

React com CSS puro, criado com Vite, e o mínimo de bibliotecas extras.

| Necessidade | Escolha | Por quê |
| --- | --- | --- |
| Base do projeto | React + Vite | Rápido para iniciar e simples de configurar |
| Estilo | CSS puro (um arquivo .css por componente) | Conforme definido no projeto |
| Navegação entre telas | React Router | Padrão para várias telas em React |
| Gráficos | Recharts | Feito para React, fácil de começar |
| Armazenamento | localStorage | Sem servidor nem banco |
| Índices do mercado | API SGS do Banco Central | Pública, sem chave e acessível pelo navegador |

```
src/
  components/   # Menu, Card, Formulario, Gaveta, EdicaoItens, GavetaHoras, Rendimento, ResumoMeta
  pages/        # Inicio, Contas, Investimentos, Ajustes
  utils/        # calculos.js (salário, saldo, aposentadoria, metas), rendimento.js (taxas),
                # taxas.js (API do Banco Central), storage.js, DadosContext.jsx, tema.js
  styles/       # global.css (cores dos modos claro e escuro)
  App.jsx       # rotas
  main.jsx
```

Repositório: https://github.com/KaioFernando1993/carteira-de-investimentos

## 7. Fora do escopo (por enquanto)

Estes itens ficam de fora para manter o app pequeno; podem entrar depois.

- Login, contas de usuário e vários usuários
- Servidor (back-end) e banco de dados
- Importar extrato do banco
- App nativo para celular (a versão para celular é um PWA, ver Fase 7)
- Taxa de cada banco por API (não existe API pública; o usuário informa a taxa)
- Cotação de ações, FIIs e cripto
- Histórico dos índices e aporte real de cada mês (hoje usa a taxa e o aporte atuais)
- Imposto de renda e inflação nas projeções

## 8. Roteiro em fases

O projeto anda em fases; cada uma termina com algo funcionando na tela antes de passar à próxima.

&#91;embedded content: roteiro do MVP · 5 fases\]

As fases seguem a ordem das dependências: os cálculos vêm antes das telas que os usam, e os gráficos ficam por último.

**Fase 1 — Base do projeto**

- [x] Criar o projeto com Vite + React
- [x] Instalar React Router e criar as 4 rotas com páginas vazias
- [x] Criar o componente Menu e o CSS global

**Fase 2 — Salário e cálculos**

- [x] Criar calculos.js com a fórmula do salário e do saldo
- [x] Criar storage.js para salvar e ler do localStorage
- [x] Formulário de salário base e, por mês, horas esperadas e trabalhadas

**Fase 3 — Contas e investimentos**

- [x] Formulário para adicionar conta fixa (ou variável), parcelada ou investimento
- [x] Lista com botão de excluir
- [x] Tela de Início com nome, próxima conta e resumo

**Fase 4 — Tela de Contas por mês**

- [x] Seletor de mês e lista das contas daquele mês
- [x] Salário, total de contas e saldo do mês
- [x] Marcar conta como paga, valor real das variáveis, Recharts e gráfico salário × contas

**Fase 5 — Tela de Investimentos**

- [x] Gráfico de onde estão os investimentos
- [x] Aposentadoria com vários investimentos, tempo de contribuição e gráfico de linha
- [x] Revisão visual e ajustes para celular

**Fase 6 — Melhorias pós-MVP**

- [x] Aposentadoria por tempo (anos e meses), com cálculo automático pelas regras do INSS
- [x] Editar lançamentos
- [x] Estimativa de quanto cada investimento de aposentadoria terá na data prevista
- [x] Rendimento atual com índices da API do Banco Central (taxa contratada opcional)
- [x] Juros compostos na projeção da aposentadoria
- [x] Evolução do mês por investimento
- [x] Modo claro e modo escuro
- [x] Metas de economia por valor e/ou data

**Fase 7 — App para celular (PWA)**

Projeto separado, sem login nem servidor: https://github.com/KaioFernando1993/carteira-de-investimentos-mobile, publicado em https://kaiofernando1993.github.io/carteira-de-investimentos-mobile/

- [x] Instalável na tela inicial (Android e iPhone) e funcionando sem internet
- [x] Dados guardados só no aparelho
- [x] Backup em arquivo: exportar e restaurar (também serve para trocar de celular)
- [x] Publicação automática no GitHub Pages a cada push

**Fase 8 — Melhorias do app de celular (ideias)**

Fase 8 concluída. A 8.17 entrou depois, a pedido. A numeração foi mantida: 8.6, 8.9, 8.12, 8.13 e 8.16 saíram do escopo em 10/12/2026.

*Uso no dia a dia*

- [x] 8.1 Botão "+" flutuante em todas as telas: abre uma gaveta com o formulário (conta fixa, parcelada ou investimento) e salva sem trocar de tela
- [x] 8.2 Notificações das contas que vencem no dia ("Aluguel vence hoje"; com mais de uma, "Você tem 3 contas para pagar hoje"): sem servidor, avisam ao abrir o app; no Android instalado, também em segundo plano (~1x por dia); no iPhone, só com o app instalado e iOS 16.4+
- [x] 8.3 Marcar a próxima conta como paga direto do Início: botão "Paguei" com desfazer (e valor real na conta variável)
- [x] 8.4 Gastos do dia a dia (mercado, gasolina...) com categoria e quanto sobra no mês em tempo real, com quanto dá para gastar por dia

*Cara de app*

- [x] 8.5 Atalhos ao segurar o ícone do app, no Android: "Novo gasto" e "Nova conta" (abrem a gaveta do + no tipo certo), "Contas do mês" e "Informar horas" (abre as horas do mês atual). Pelo `shortcuts` do manifesto; com o bloqueio ligado, pede o PIN antes
- [x] 8.7 Vibração leve ao marcar uma conta como paga ("tic-tic", na lista, no calendário e no Paguei) e ao salvar (toque curto). Só no Android (o iPhone não deixa sites vibrarem); dá para desligar em Ajustes → Aparência
- [x] 8.8 Teclado numérico automático e valor em R$ formatado enquanto digita (centavos pela direita, como nos apps de banco)

*Segurança e dados*

- [x] 8.10 Bloqueio ao abrir o app, com PIN e digital ou rosto (WebAuthn do celular): pede ao abrir e ao voltar depois de mais de 1 minuto fora (atualizar a tela não conta como abrir); o conteúdo some na lista de apps abertos; depois de 5 erros, espera de 30 s (dobrando); "Esqueci o PIN" apaga os dados do aparelho, com confirmação dupla. Sem servidor, protege contra curiosos, mas os dados não são criptografados
- [x] 8.11 Botão 👁 ao lado do título de todas as telas para esconder os valores (R$ •••••) no app todo, lembrado entre aberturas

*Visual e informação*

- [x] 8.14 Início com o cartão "Contas do mês" (barra dividida em pagas, a vencer e atrasadas, com legenda, "Falta pagar" e quantas foram pagas) e o cartão "Metas" (barra de progresso e % de cada meta)
- [x] 8.15 Calendário do mês com as contas marcadas nos dias de vencimento (cores por situação; tocar no dia mostra as contas; dá para minimizar)
- [x] 8.17 Cadastro no primeiro acesso: nome, sexo, data de nascimento, salário base (opcional) e senha (PIN, opcional, com digital/rosto); "Restaurar backup" no primeiro passo; quem já usa só vê se faltar algo

**Fase 9 — Detalhes do dia a dia**

- [x] 9.1 Dia do pagamento (em Ajustes e no cadastro), com a escolha de qual mês de horas ele paga; o "Quanto sobra" do Início vai até a véspera do próximo pagamento
- [x] 9.2 Dia do aporte em cada investimento e o próximo aporte no Início, no cartão da próxima conta, com o botão "Aportei" (atrasado em vermelho; só o mês atual conta como atrasado)
- [x] 9.3 Entradas extras (freela, 13º, venda...) pelo +, somando no saldo do mês e no "Quanto sobra"; lista na tela Contas
- [x] 9.4 Resumo do mês que fechou, no Início, do dia 1 ao 7
- [x] 9.5 Simulador "E se…?" na tela Investimentos: aporte a mais e quanto as metas e a aposentadoria adiantam
- [x] 9.6 Compartilhar PDF para o app (Android): o PDF do comprovante abre o gasto preenchido (share_target do manifesto + service worker + pdf.js)

## 9. Decisões tomadas

Respostas de 03 e 04/12/2026, já aplicadas nas seções acima.

- [x] Investimentos entram no saldo do mês como saída, igual às contas? Sim: o aporte mensal sai do saldo.
- [x] As horas esperadas mudam a cada mês? Sim: são informadas mês a mês.
- [x] Contas variáveis (luz e água mudam de valor) precisam de um valor por mês? Sim: valor previsto + valor real do mês.
- [x] Marcar uma conta como paga faz parte do MVP? Sim, na Fase 4.
- [x] Como é definida a data da aposentadoria? Não há data-alvo: o app calcula quanto falta pelas regras do INSS, com data de nascimento, sexo e tempo de contribuição em anos e meses.
- [x] De onde vem a porcentagem de cada investimento? Dos índices do Banco Central; o usuário escolhe banco e tipo e pode informar a taxa contratada (opcional).
- [x] A projeção da aposentadoria considera rendimento? Sim: juros compostos à taxa atual; o valor sem rendimento aparece em tamanho menor.
- [x] Como funcionam as metas? Cada investimento pode ter meta de valor, de data ou as duas; o dinheiro fica no banco escolhido rendendo pela taxa atual.
