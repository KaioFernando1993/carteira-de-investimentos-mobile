// Regras de negócio e fórmulas (seção 4 do escopo).
import { rendimentoAtual, valorFuturo } from './rendimento.js'
import { valoresOcultos } from './privacidade.js'

// ---------- Datas e meses (formato 'AAAA-MM') ----------

export function mesDe(data = new Date()) {
  const a = data.getFullYear()
  const m = String(data.getMonth() + 1).padStart(2, '0')
  return `${a}-${m}`
}

export function somarMeses(mes, n) {
  const [a, m] = mes.split('-').map(Number)
  return mesDe(new Date(a, m - 1 + n, 1))
}

export function mesesEntre(inicio, fim) {
  const [a1, m1] = inicio.split('-').map(Number)
  const [a2, m2] = fim.split('-').map(Number)
  return (a2 - a1) * 12 + (m2 - m1)
}

export function nomeDoMes(mes) {
  const [a, m] = mes.split('-').map(Number)
  const nome = new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return nome.charAt(0).toUpperCase() + nome.slice(1)
}

// Dia de vencimento ajustado ao último dia do mês (ex.: dia 31 em fevereiro).
export function dataVencimento(mes, dia) {
  const [a, m] = mes.split('-').map(Number)
  const ultimoDia = new Date(a, m, 0).getDate()
  return new Date(a, m - 1, Math.min(dia, ultimoDia))
}

// ---------- Formatação ----------

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })

// Com os valores escondidos (botão 👁), mostra "R$ •••••" no lugar do número.
export const VALOR_OCULTO = 'R$ •••••'

export function formatarReais(valor) {
  if (valoresOcultos()) return VALOR_OCULTO
  return moeda.format(Number(valor) || 0)
}

// Versão curta para os eixos dos gráficos: "R$ 1,5 mil", "R$ 2,3 mi".
export function formatarReaisCurto(v) {
  if (valoresOcultos()) return 'R$ •••'
  const num = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  if (Math.abs(v) >= 1e6) return `R$ ${num(v / 1e6)} mi`
  if (Math.abs(v) >= 1000) return `R$ ${num(v / 1000)} mil`
  return `R$ ${Math.round(v)}`
}

export function formatarData(data) {
  return data.toLocaleDateString('pt-BR')
}

// ---------- Salário ----------

export function horasDoMes(dados, mes) {
  return dados.horasMes.find((h) => h.mes === mes) || null
}

// Salário do mês = (Salário base / Horas esperadas) × Horas trabalhadas
export function calcularSalarioMes(salarioBase, horasEsperadas, horasTrabalhadas) {
  if (!horasEsperadas) return 0
  return (Number(salarioBase) / Number(horasEsperadas)) * Number(horasTrabalhadas)
}

export function salarioDoMes(dados, mes) {
  const horas = horasDoMes(dados, mes)
  if (!horas) return { valor: 0, informado: false }
  return {
    valor: calcularSalarioMes(dados.usuario.salarioBase, horas.horasEsperadas, horas.horasTrabalhadas),
    informado: true,
  }
}

// ---------- Contas ----------

export function parcelasRestantes(conta) {
  return Math.max(0, Number(conta.totalParcelas) - Number(conta.parcelasPagas))
}

// Conta fixa: entra todo mês a partir do cadastro.
// Conta parcelada: entra só nos meses em que ainda há parcela.
export function contaAtivaNoMes(conta, mes) {
  const indice = mesesEntre(conta.mesInicio, mes)
  if (indice < 0) return false
  if (conta.tipo === 'parcelada') return indice < parcelasRestantes(conta)
  return true
}

// Contas parceladas que já terminaram antes do mês escolhido, com o mês da última parcela.
// Aparecem em cinza no fim da lista da tela Contas e não entram na soma do mês.
export function contasEncerradas(dados, mes) {
  return dados.contas
    .filter((c) => c.tipo === 'parcelada')
    .map((conta) => {
      const restantes = parcelasRestantes(conta)
      return { conta, fim: somarMeses(conta.mesInicio, restantes - 1), indice: mesesEntre(conta.mesInicio, mes), restantes }
    })
    .filter((x) => x.indice >= 0 && x.indice >= x.restantes)
    .map(({ conta, fim }) => ({ conta, fim }))
    .sort((a, b) => b.fim.localeCompare(a.fim))
}

export function registroDoMes(dados, contaId, mes) {
  return dados.contasMes.find((r) => r.contaId === contaId && r.mes === mes) || null
}

// Lista das contas de um mês, com valor usado no cálculo e status.
export function contasDoMes(dados, mes) {
  return dados.contas
    .filter((c) => contaAtivaNoMes(c, mes))
    .map((conta) => {
      const registro = registroDoMes(dados, conta.id, mes)
      const temValorReal = conta.variavel && registro && registro.valorReal !== null && registro.valorReal !== ''
      const parcelaAtual =
        conta.tipo === 'parcelada' ? Number(conta.parcelasPagas) + mesesEntre(conta.mesInicio, mes) + 1 : null
      return {
        conta,
        mes,
        valor: temValorReal ? Number(registro.valorReal) : Number(conta.valor),
        valorReal: registro?.valorReal ?? '',
        pago: Boolean(registro?.pago),
        parcelaAtual,
        vencimento: dataVencimento(mes, conta.diaVencimento),
      }
    })
    .sort((a, b) => a.conta.diaVencimento - b.conta.diaVencimento)
}

// ---------- Gastos do dia a dia ----------

export const CATEGORIAS_GASTO = [
  { id: 'mercado', nome: 'Mercado', icone: '🛒' },
  { id: 'alimentacao', nome: 'Comida fora', icone: '🍔' },
  { id: 'transporte', nome: 'Transporte', icone: '⛽' },
  { id: 'casa', nome: 'Casa', icone: '🏠' },
  { id: 'saude', nome: 'Saúde', icone: '💊' },
  { id: 'lazer', nome: 'Lazer', icone: '🎉' },
  { id: 'compras', nome: 'Compras', icone: '🛍️' },
  { id: 'outros', nome: 'Outros', icone: '📦' },
]

export function categoriaGasto(id) {
  return CATEGORIAS_GASTO.find((c) => c.id === id) || CATEGORIAS_GASTO[CATEGORIAS_GASTO.length - 1]
}

// ---------- Entradas extras (renda fora do salário) ----------

export const CATEGORIAS_ENTRADA = [
  { id: 'freela', nome: 'Freela', icone: '💻' },
  { id: 'decimo', nome: '13º salário', icone: '🎁' },
  { id: 'venda', nome: 'Venda', icone: '🏷️' },
  { id: 'outros', nome: 'Outros', icone: '💰' },
]

export function categoriaEntrada(id) {
  return CATEGORIAS_ENTRADA.find((c) => c.id === id) || CATEGORIAS_ENTRADA[CATEGORIAS_ENTRADA.length - 1]
}

// Entradas de um mês, da mais recente para a mais antiga.
export function entradasDoMes(dados, mes) {
  return (dados.entradas || [])
    .filter((e) => e.data.slice(0, 7) === mes)
    .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id))
}

// 'AAAA-MM-DD' de uma data, no fuso do aparelho.
export function diaDe(data = new Date()) {
  return `${mesDe(data)}-${String(data.getDate()).padStart(2, '0')}`
}

// 'AAAA-MM-DD' -> Date (meia-noite no fuso do aparelho).
export function dataDoDia(dia) {
  const [a, m, d] = dia.split('-').map(Number)
  return new Date(a, m - 1, d)
}

// Gastos de um mês, do mais recente para o mais antigo.
export function gastosDoMes(dados, mes) {
  return dados.gastos
    .filter((g) => g.data.slice(0, 7) === mes)
    .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id))
}

// Total por categoria, da maior para a menor.
export function gastosPorCategoria(gastos) {
  const totais = {}
  for (const g of gastos) totais[g.categoria] = (totais[g.categoria] || 0) + Number(g.valor)
  return Object.entries(totais)
    .map(([id, total]) => ({ categoria: categoriaGasto(id), total }))
    .sort((a, b) => b.total - a.total)
}

// ---------- Ciclo do pagamento ----------

// Período entre um pagamento e o próximo. Ex.: recebe dia 15 e hoje é 20/12 → de 15/12 a 14/01.
// Sem dia de pagamento informado, o ciclo é o mês do calendário (do dia 1 ao último dia).
// mesInicio: mês em que o ciclo começa (os aportes são os desse mês).
// mesSalario: mês das horas pagas nesse dia (o anterior, ou o próprio mês, conforme Ajustes).
export function cicloDoPagamento(dados, hoje = new Date()) {
  const dia = Number(dados.usuario.diaPagamento) || null
  const inicioDeHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const mesAtual = mesDe(hoje)
  if (!dia) {
    return {
      temDia: false,
      inicio: new Date(hoje.getFullYear(), hoje.getMonth(), 1),
      fim: new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0),
      proximoPagamento: null,
      mesInicio: mesAtual,
      mesSalario: mesAtual,
    }
  }
  const mesInicio = dataVencimento(mesAtual, dia) > inicioDeHoje ? somarMeses(mesAtual, -1) : mesAtual
  const proximoPagamento = dataVencimento(somarMeses(mesInicio, 1), dia)
  return {
    temDia: true,
    inicio: dataVencimento(mesInicio, dia),
    fim: new Date(proximoPagamento.getFullYear(), proximoPagamento.getMonth(), proximoPagamento.getDate() - 1),
    proximoPagamento,
    mesInicio,
    mesSalario: dados.usuario.pagamentoMesAnterior === false ? mesInicio : somarMeses(mesInicio, -1),
  }
}

// Quanto sobra até o próximo pagamento (ou até o fim do mês, sem dia de pagamento) e quanto dá por dia.
// Sobra = salário recebido no ciclo − contas que vencem no ciclo − aportes − gastos feitos no ciclo.
export function sobraDoCiclo(dados, hoje = new Date()) {
  const ciclo = cicloDoPagamento(dados, hoje)
  const salario = salarioDoMes(dados, ciclo.mesSalario)
  const contas = [ciclo.mesInicio, somarMeses(ciclo.mesInicio, 1)]
    .flatMap((m) => contasDoMes(dados, m))
    .filter((c) => c.vencimento >= ciclo.inicio && c.vencimento <= ciclo.fim)
  const totalContas = contas.reduce((s, c) => s + c.valor, 0)
  const aportes = totalAportes(dados, ciclo.mesInicio)
  const de = diaDe(ciclo.inicio)
  const ate = diaDe(ciclo.fim)
  const gastos = dados.gastos.filter((g) => g.data >= de && g.data <= ate)
  const totalGastos = gastos.reduce((s, g) => s + Number(g.valor), 0)
  const entradas = (dados.entradas || []).filter((e) => e.data >= de && e.data <= ate)
  const totalEntradas = entradas.reduce((s, e) => s + Number(e.valor), 0)
  const saldo = salario.valor + totalEntradas - totalContas - aportes - totalGastos
  const inicioDeHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const diasRestantes = Math.round((ciclo.fim - inicioDeHoje) / 86400000) + 1 // contando hoje
  return {
    ...ciclo,
    salario: salario.valor,
    salarioInformado: salario.informado,
    totalContas,
    aportes,
    totalGastos,
    totalEntradas,
    saldo,
    gastos,
    diasRestantes,
    porDia: saldo > 0 ? saldo / diasRestantes : 0,
    gastosHoje: gastos.filter((g) => g.data === diaDe(hoje)).reduce((s, g) => s + Number(g.valor), 0),
  }
}

// ---------- Aportes do mês ----------

// Investimentos com aporte no mês (a partir do mês em que foram cadastrados), com a marcação de "feito"
// e a data do aporte (dia do aporte no mês; null se o investimento não tem dia).
export function aportesDoMes(dados, mes) {
  return dados.investimentos
    .filter((i) => Number(i.aporteMensal) > 0 && (!i.mesReferencia || i.mesReferencia <= mes))
    .map((inv) => {
      const dia = Number(inv.diaAporte) || null
      return {
        inv,
        mes,
        valor: Number(inv.aporteMensal),
        dia,
        data: dia ? dataVencimento(mes, dia) : null,
        feito: Boolean((dados.aportesMes || []).find((r) => r.investimentoId === inv.id && r.mes === mes)?.feito),
      }
    })
}

// Próximo aporte a fazer: o atrasado mais antigo deste mês (dia já passou e não foi feito);
// senão, o de data mais próxima a partir de hoje (neste mês ou no próximo).
// Só entram investimentos com dia do aporte. Meses anteriores não contam: a marcação é nova.
export function proximoAporte(dados, hoje = new Date()) {
  const inicioDeHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const mes = mesDe(hoje)
  const pendentes = [...aportesDoMes(dados, mes), ...aportesDoMes(dados, somarMeses(mes, 1))]
    .filter((a) => a.data && !a.feito)
    .sort((a, b) => a.data - b.data || a.inv.nome.localeCompare(b.inv.nome))
  const atrasado = pendentes.find((a) => a.mes === mes && a.data < inicioDeHoje)
  if (atrasado) return { ...atrasado, atrasado: true }
  const proximo = pendentes.find((a) => a.data >= inicioDeHoje)
  return proximo ? { ...proximo, atrasado: false } : null
}

// Total dos aportes combinados. Com o mês, só os investimentos que já existiam nele.
export function totalAportes(dados, mes = null) {
  const lista = mes ? aportesDoMes(dados, mes).map((a) => a.inv) : dados.investimentos
  return lista.reduce((soma, i) => soma + Number(i.aporteMensal || 0), 0)
}

// Saldo do mês = Salário do mês + Entradas extras − Contas do mês − Aportes do mês − Gastos do mês
export function resumoDoMes(dados, mes) {
  const salario = salarioDoMes(dados, mes)
  const contas = contasDoMes(dados, mes)
  const totalContas = contas.reduce((soma, c) => soma + c.valor, 0)
  const aportes = totalAportes(dados)
  const gastos = gastosDoMes(dados, mes)
  const totalGastos = gastos.reduce((soma, g) => soma + Number(g.valor), 0)
  const entradas = entradasDoMes(dados, mes)
  const totalEntradas = entradas.reduce((soma, e) => soma + Number(e.valor), 0)
  return {
    salario: salario.valor,
    salarioInformado: salario.informado,
    totalContas,
    aportes,
    totalGastos,
    totalEntradas,
    saldo: salario.valor + totalEntradas - totalContas - aportes - totalGastos,
    contas,
    gastos,
    entradas,
  }
}

// ---------- Resumo do mês que fechou ----------

export const DIAS_RESUMO_FECHADO = 7 // o cartão aparece do dia 1 ao dia 7

// Resumo do mês anterior ao de hoje: quanto sobrou, onde mais gastou e a comparação com o mês
// antes dele. null se não estiver nos primeiros dias do mês ou se o mês não tiver nada lançado.
export function resumoMesFechado(dados, hoje = new Date()) {
  if (hoje.getDate() > DIAS_RESUMO_FECHADO) return null
  const mes = somarMeses(mesDe(hoje), -1)
  const r = resumoDoMes(dados, mes)
  if (!r.salarioInformado && r.contas.length === 0 && r.gastos.length === 0 && r.entradas.length === 0) return null
  const antes = resumoDoMes(dados, somarMeses(mes, -1))
  const porCategoria = gastosPorCategoria(r.gastos)
  const maior = porCategoria[0] || null
  const temAntes = antes.salarioInformado || antes.contas.length > 0 || antes.gastos.length > 0 || antes.entradas.length > 0
  return {
    mes,
    mesAnterior: somarMeses(mes, -1),
    saldo: r.saldo,
    salarioInformado: r.salarioInformado,
    totalGastos: r.totalGastos,
    maiorCategoria: maior ? { ...maior, parte: r.totalGastos > 0 ? maior.total / r.totalGastos : 0 } : null,
    contasPagas: r.contas.filter((c) => c.pago).length,
    totalContas: r.contas.length,
    // Comparação: diferença do saldo (R$) e dos gastos (%) em relação ao mês antes dele.
    comparacao: temAntes
      ? {
          saldo: r.saldo - antes.saldo,
          gastos: antes.totalGastos > 0 ? (r.totalGastos - antes.totalGastos) / antes.totalGastos : null,
        }
      : null,
  }
}

// Próxima conta: se houver atrasada (não paga, vencida), mostra a mais antiga.
// Senão, a não paga de vencimento mais próximo a partir de hoje; se não houver
// mais no mês, a primeira do mês seguinte.
export function proximaConta(dados, hoje = new Date()) {
  const inicioDeHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const mesAtual = mesDe(hoje)

  for (let n = -12; n <= 0; n++) {
    const atrasada = contasDoMes(dados, somarMeses(mesAtual, n)).find(
      (c) => !c.pago && c.vencimento < inicioDeHoje,
    )
    if (atrasada) return { ...atrasada, atrasada: true }
  }

  const doMes = contasDoMes(dados, mesAtual).find((c) => !c.pago && c.vencimento >= inicioDeHoje)
  if (doMes) return { ...doMes, atrasada: false }

  const doProximo = contasDoMes(dados, somarMeses(mesAtual, 1)).find((c) => !c.pago)
  if (doProximo) return { ...doProximo, atrasada: false }

  return null
}

// ---------- Investimentos e aposentadoria ----------

// ---------- Aposentadoria (INSS, regras da Reforma de 2019) ----------
// Cálculo só por tempo, sem valores. Usa idade (data de nascimento), sexo e
// tempo de contribuição. Considera que a pessoa segue contribuindo todo mês.

const MES_REFORMA = '2019-11' // EC 103/2019, vigente desde 13/11/2019

// Requisitos em meses para um mês 'AAAA-MM'. Cada regra devolve true se atende.
const REGRAS = [
  {
    nome: 'Regra geral (idade mínima)',
    descricao: (s, filiadoAntes) =>
      `${s === 'F' ? 62 : 65} anos de idade e ${s === 'M' && !filiadoAntes ? 20 : 15} anos de contribuição`,
    atende: ({ sexo, idade, contrib, filiadoAntes }) => {
      const idadeMin = (sexo === 'F' ? 62 : 65) * 12
      const contribMin = (sexo === 'M' && !filiadoAntes ? 20 : 15) * 12
      return idade >= idadeMin && contrib >= contribMin
    },
  },
  {
    nome: 'Transição por pontos',
    descricao: (s) => `idade + contribuição ≥ pontos do ano (${s === 'F' ? 'até 100' : 'até 105'}) e ${s === 'F' ? 30 : 35} anos de contribuição`,
    atende: ({ sexo, idade, contrib, ano, filiadoAntes }) => {
      if (!filiadoAntes) return false
      const pontos = sexo === 'F' ? Math.min(100, 86 + (ano - 2019)) : Math.min(105, 96 + (ano - 2019))
      return contrib >= (sexo === 'F' ? 30 : 35) * 12 && idade + contrib >= pontos * 12
    },
  },
  {
    nome: 'Transição por idade mínima progressiva',
    descricao: (s) => `idade mínima que sobe 6 meses por ano (até ${s === 'F' ? 62 : 65}) e ${s === 'F' ? 30 : 35} anos de contribuição`,
    atende: ({ sexo, idade, contrib, ano, filiadoAntes }) => {
      if (!filiadoAntes) return false
      const idadeMin = sexo === 'F' ? Math.min(62, 56 + 0.5 * (ano - 2019)) : Math.min(65, 61 + 0.5 * (ano - 2019))
      return contrib >= (sexo === 'F' ? 30 : 35) * 12 && idade >= idadeMin * 12
    },
  },
]

export function tempoAposentadoria(dados, hoje = new Date()) {
  const ap = dados.aposentadoria
  const mesAtual = mesDe(hoje)
  const desdeReferencia = ap.mesReferencia ? Math.max(0, mesesEntre(ap.mesReferencia, mesAtual)) : 0
  const contribuido = Number(ap.contribuidoAnos || 0) * 12 + Number(ap.contribuidoMeses || 0) + desdeReferencia
  const definido = Boolean(ap.dataNascimento && ap.sexo)
  if (!definido) return { definido: false, contribuido }

  const mesNascimento = ap.dataNascimento.slice(0, 7)
  // Quem já contribuía antes da reforma pode usar as regras de transição.
  const filiadoAntes = contribuido > mesesEntre(MES_REFORMA, mesAtual)

  // Avança mês a mês (até 60 anos) e para no primeiro mês em que alguma regra é atendida.
  for (let falta = 0; falta <= 720; falta++) {
    const mes = somarMeses(mesAtual, falta)
    const ctx = {
      sexo: ap.sexo,
      idade: mesesEntre(mesNascimento, mes),
      contrib: contribuido + falta,
      ano: Number(mes.slice(0, 4)),
      filiadoAntes,
    }
    const regra = REGRAS.find((r) => r.atende(ctx))
    if (regra) {
      return {
        definido: true,
        contribuido,
        falta,
        concluido: falta === 0,
        mesPrevisto: mes,
        idadeNaData: ctx.idade,
        contribuicaoNaData: ctx.contrib,
        regra: regra.nome,
        regraDescricao: regra.descricao(ap.sexo, filiadoAntes),
        idadeAtual: mesesEntre(mesNascimento, mesAtual),
        progresso: contribuido / Math.max(1, contribuido + falta),
      }
    }
  }
  return { definido: true, contribuido, falta: null }
}

// Projeção do que cada investimento marcado para aposentadoria terá na data prevista,
// com juros compostos à taxa atual (se houver taxa) e os aportes mensais.
// "indices" vem da API do Banco Central; sem ele, só os prefixados rendem.
// "extras": aporte a mais por mês em cada investimento ({ [id]: valor }), para o simulador "E se…?".
export function estimativaAposentadoria(dados, indices = null, hoje = new Date(), extras = {}) {
  const tempo = tempoAposentadoria(dados, hoje)
  const lista = dados.investimentos.filter((i) => i.paraAposentadoria)
  const calculavel = tempo.definido && tempo.falta !== null && tempo.falta !== undefined
  const meses = calculavel ? tempo.falta : 0

  const itens = lista.map((inv) => {
    const atual = Number(inv.valorAtual || 0)
    const aporte = Number(inv.aporteMensal || 0) + Number(extras[inv.id] || 0)
    const r = rendimentoAtual(inv, indices)
    const taxaAno = r.taxaAno
    const semRendimento = atual + aporte * meses
    const estimado = valorFuturo(atual, aporte, taxaAno, meses)
    return {
      inv,
      atual,
      aporte,
      taxaAno,
      calculo: r.calculo || r.motivo,
      semRendimento,
      estimado,
      juros: estimado - semRendimento,
    }
  })

  // Um ponto por ano (e o mês final) para o gráfico de evolução.
  const pontos = []
  for (let m = 0; m <= meses; m += 12) pontos.push(m)
  if (meses % 12 !== 0) pontos.push(meses)
  const serie = pontos.map((m) => ({
    mes: somarMeses(mesDe(hoje), m),
    rotulo: somarMeses(mesDe(hoje), m).slice(0, 4),
    investido: itens.reduce((s, i) => s + i.atual + i.aporte * m, 0),
    comJuros: itens.reduce((s, i) => s + valorFuturo(i.atual, i.aporte, i.taxaAno, m), 0),
  }))

  const soma = (campo) => itens.reduce((s, i) => s + i[campo], 0)
  return {
    calculavel,
    meses,
    mesPrevisto: tempo.mesPrevisto,
    itens,
    serie,
    totalAtual: soma('atual'),
    totalAportes: itens.reduce((s, i) => s + i.aporte * meses, 0),
    totalSemRendimento: soma('semRendimento'),
    totalJuros: soma('juros'),
    totalEstimado: soma('estimado'),
    algumSemTaxa: itens.some((i) => i.taxaAno === null),
  }
}

// Evolução de cada investimento em um mês: saldo do mês anterior, juros do mês,
// aporte e saldo final. Simula mês a mês desde o mês em que o "valor atual" foi
// informado (mesReferencia), com a taxa atual e o aporte mensal cadastrado.
// O valor informado é o saldo no início do mês de referência.
export function evolucaoDoMes(dados, indices, mes) {
  const itens = dados.investimentos.map((inv) => {
    const referencia = inv.mesReferencia || mesDe()
    const k = mesesEntre(referencia, mes)
    const atual = Number(inv.valorAtual || 0)
    const aporte = Number(inv.aporteMensal || 0)
    const r = rendimentoAtual(inv, indices)
    const taxaMes = r.taxaAno ? (1 + r.taxaAno / 100) ** (1 / 12) - 1 : 0
    if (k < 0) return { inv, disponivel: false, referencia }
    const saldoAnterior = valorFuturo(atual, aporte, r.taxaAno, k)
    const juros = saldoAnterior * taxaMes
    return {
      inv,
      disponivel: true,
      referencia,
      saldoAnterior,
      juros,
      aporte,
      saldoAtual: saldoAnterior + juros + aporte,
      taxaAno: r.taxaAno,
      taxaMes: taxaMes * 100,
      calculo: r.calculo || r.motivo,
    }
  })
  const validos = itens.filter((i) => i.disponivel)
  const soma = (campo) => validos.reduce((s, i) => s + i[campo], 0)
  return {
    itens,
    totalAnterior: soma('saldoAnterior'),
    totalJuros: soma('juros'),
    totalAportes: soma('aporte'),
    totalAtual: soma('saldoAtual'),
    primeiroMes: itens.reduce((min, i) => (i.referencia < min ? i.referencia : min), mesDe()),
  }
}

// ---------- Metas (juntar dinheiro para um objetivo) ----------

// Saldo estimado hoje: valor informado + juros e aportes desde o mês de referência.
export function saldoHoje(inv, indices, hoje = new Date()) {
  const r = rendimentoAtual(inv, indices)
  const k = Math.max(0, mesesEntre(inv.mesReferencia || mesDe(hoje), mesDe(hoje)))
  return valorFuturo(Number(inv.valorAtual || 0), Number(inv.aporteMensal || 0), r.taxaAno, k)
}

// Aporte mensal necessário para sair de "saldo" e chegar em "alvo" em "meses".
function aporteNecessario(saldo, alvo, taxaAno, meses) {
  if (meses <= 0) return Math.max(0, alvo - saldo)
  if (!taxaAno) return Math.max(0, (alvo - saldo) / meses)
  const r = (1 + taxaAno / 100) ** (1 / 12) - 1
  const fator = (1 + r) ** meses
  return Math.max(0, ((alvo - saldo * fator) * r) / (fator - 1))
}

// Situação da meta de um investimento. Meta = { valor?, data? ('AAAA-MM') }.
// "extra": aporte a mais por mês daqui para a frente (simulador "E se…?"). O saldo de hoje não muda.
export function situacaoMeta(inv, indices, hoje = new Date(), extra = 0) {
  const meta = inv.meta
  if (!meta || (!meta.valor && !meta.data)) return null
  const r = rendimentoAtual(inv, indices)
  const taxaAno = r.taxaAno
  const aporte = Number(inv.aporteMensal || 0) + Number(extra || 0)
  const saldo = saldoHoje(inv, indices, hoje)
  const mesAtual = mesDe(hoje)
  const alvo = Number(meta.valor) || null
  const res = { saldo, alvo, data: meta.data || null, taxaAno, aporte }

  if (alvo) res.progresso = Math.min(1, saldo / alvo)

  // Quando atinge o valor com o aporte atual (até 100 anos).
  if (alvo) {
    if (saldo >= alvo) res.mesesAteAlvo = 0
    else {
      for (let n = 1; n <= 1200; n++) {
        if (valorFuturo(saldo, aporte, taxaAno, n) >= alvo) {
          res.mesesAteAlvo = n
          break
        }
      }
    }
    if (res.mesesAteAlvo !== undefined) res.mesAlvo = somarMeses(mesAtual, res.mesesAteAlvo)
  }

  // Quanto terá na data, e se dá tempo de chegar no valor.
  if (meta.data) {
    const meses = Math.max(0, mesesEntre(mesAtual, meta.data))
    res.mesesAteData = meses
    res.valorNaData = valorFuturo(saldo, aporte, taxaAno, meses)
    res.vencida = mesesEntre(mesAtual, meta.data) < 0
    if (alvo) {
      res.atingeNoPrazo = res.valorNaData >= alvo
      res.aporteNecessario = aporteNecessario(saldo, alvo, taxaAno, meses)
    }
  }

  res.concluida = alvo ? saldo >= alvo : false
  return res
}

// Simulador "E se…?": o que muda com "extra" a mais por mês no investimento "inv".
// meta: antes e depois (quando atinge, quanto terá na data). aposentadoria: total estimado antes e depois.
export function simularAporteExtra(dados, inv, extra, indices = null, hoje = new Date()) {
  const res = { extra, meta: null, aposentadoria: null }
  if (inv.meta) {
    const antes = situacaoMeta(inv, indices, hoje)
    const depois = situacaoMeta(inv, indices, hoje, extra)
    if (antes && depois) res.meta = { antes, depois }
  }
  if (inv.paraAposentadoria) {
    const antes = estimativaAposentadoria(dados, indices, hoje)
    const depois = estimativaAposentadoria(dados, indices, hoje, { [inv.id]: extra })
    if (antes.calculavel) {
      const diferenca = depois.totalEstimado - antes.totalEstimado
      const aportes = extra * antes.meses
      res.aposentadoria = { antes: antes.totalEstimado, depois: depois.totalEstimado, mesPrevisto: antes.mesPrevisto, meses: antes.meses, diferenca, aportes, juros: diferenca - aportes }
    } else res.aposentadoria = { semDados: true }
  }
  return res
}

// 150 meses -> "12 anos e 6 meses"
export function formatarTempo(totalMeses) {
  const anos = Math.floor(totalMeses / 12)
  const meses = totalMeses % 12
  const partes = []
  if (anos) partes.push(`${anos} ${anos === 1 ? 'ano' : 'anos'}`)
  if (meses) partes.push(`${meses} ${meses === 1 ? 'mês' : 'meses'}`)
  return partes.length ? partes.join(' e ') : '0 meses'
}

// Distribuição dos investimentos por instituição ou por tipo.
export function distribuicaoInvestimentos(dados, campo) {
  const grupos = {}
  for (const inv of dados.investimentos) {
    const chave = (inv[campo] || 'Não informado').trim() || 'Não informado'
    grupos[chave] = (grupos[chave] || 0) + Number(inv.valorAtual || 0)
  }
  return Object.entries(grupos)
    .map(([nome, valor]) => ({ nome, valor }))
    .sort((a, b) => b.valor - a.valor)
}
