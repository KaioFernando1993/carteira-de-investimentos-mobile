// Rendimento atual de cada investimento, a partir do tipo, da taxa contratada
// (opcional) e dos índices do Banco Central.

export const BANCOS = [
  'Banco do Brasil', 'Caixa', 'Itaú', 'Bradesco', 'Santander', 'Nubank', 'Inter', 'C6 Bank',
  'BTG Pactual', 'XP Investimentos', 'Rico', 'Clear', 'NuInvest', 'PicPay', 'Mercado Pago',
  'PagBank', 'Sicoob', 'Sicredi', 'Banrisul', 'Safra', 'Original', 'Neon', 'Modal', 'Órama',
  'Genial', 'Avenue', 'Binance', 'Tesouro Direto',
]

// Como o investimento rende. "taxa" significa coisas diferentes em cada um.
export const INDEXADORES = {
  cdi: { rotulo: '% do CDI', campoTaxa: '% do CDI', taxaPadrao: 100 },
  selic: { rotulo: 'Selic + taxa', campoTaxa: 'Taxa acima da Selic (% a.a.)', taxaPadrao: 0 },
  ipca: { rotulo: 'IPCA + taxa', campoTaxa: 'Taxa acima do IPCA (% a.a.)', taxaPadrao: 0 },
  pre: { rotulo: 'Prefixado', campoTaxa: 'Taxa prefixada (% a.a.)', taxaPadrao: null },
  poupanca: { rotulo: 'Regra da poupança', campoTaxa: null, taxaPadrao: null },
  variavel: { rotulo: 'Renda variável', campoTaxa: null, taxaPadrao: null },
}

// Tipo de investimento -> como ele rende por padrão.
export const TIPOS = {
  CDB: 'cdi',
  'LCI / LCA': 'cdi',
  'Tesouro Selic': 'selic',
  'Tesouro IPCA+': 'ipca',
  'Tesouro Prefixado': 'pre',
  Poupança: 'poupanca',
  Previdência: 'cdi',
  'Fundo de renda fixa': 'cdi',
  Ações: 'variavel',
  'Fundos imobiliários': 'variavel',
  Cripto: 'variavel',
  Outro: 'cdi',
  // Tipos antigos (cadastros feitos antes desta versão)
  'Renda fixa': 'cdi',
  'Tesouro Direto': 'selic',
}

export const TIPOS_INVESTIMENTO = Object.keys(TIPOS).filter((t) => !['Renda fixa', 'Tesouro Direto'].includes(t))

export function indexadorDe(inv) {
  return inv.indexador || TIPOS[inv.tipo] || 'cdi'
}

const pct = (n, casas = 2) => `${n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`

// Devolve { taxaAno, calculo, usouPadrao } ou { taxaAno: null, motivo }.
export function rendimentoAtual(inv, indices) {
  const indexador = indexadorDe(inv)
  const config = INDEXADORES[indexador]
  const informada = inv.taxa !== undefined && inv.taxa !== null && inv.taxa !== ''
  const taxa = informada ? Number(inv.taxa) : config.taxaPadrao
  const usouPadrao = !informada && config.campoTaxa !== null

  if (indexador === 'variavel') return { taxaAno: null, motivo: 'Renda variável: sem taxa fixa' }
  if (indexador === 'pre') {
    if (taxa === null) return { taxaAno: null, motivo: 'Informe a taxa prefixada' }
    return { taxaAno: taxa, calculo: `Prefixado ${pct(taxa)} a.a.`, usouPadrao: false }
  }
  if (!indices) return { taxaAno: null, motivo: 'Buscando índices…' }

  if (indexador === 'cdi') {
    const cdi = indices.cdi.valor
    return { taxaAno: (cdi * taxa) / 100, calculo: `${pct(taxa, 0)} × CDI ${pct(cdi)}`, usouPadrao }
  }
  if (indexador === 'selic') {
    const selic = indices.selic.valor
    const total = ((1 + selic / 100) * (1 + taxa / 100) - 1) * 100
    return { taxaAno: total, calculo: taxa ? `Selic ${pct(selic)} + ${pct(taxa)}` : `Selic ${pct(selic)}`, usouPadrao }
  }
  if (indexador === 'ipca') {
    const ipca = indices.ipca.valor
    const total = ((1 + ipca / 100) * (1 + taxa / 100) - 1) * 100
    return { taxaAno: total, calculo: `IPCA 12m ${pct(ipca)} + ${pct(taxa)}`, usouPadrao }
  }
  if (indexador === 'poupanca') {
    const p = indices.poupanca
    return { taxaAno: p.valorAno, calculo: `Poupança ${pct(p.valor, 4)} a.m. (regra oficial)`, usouPadrao: false }
  }
  return { taxaAno: null, motivo: 'Sem taxa' }
}

export function formatarPct(n) {
  return `${pct(n)} a.a.`
}

// Valor futuro com juros compostos e aportes mensais.
export function valorFuturo(atual, aporteMensal, taxaAno, meses) {
  if (!taxaAno) return atual + aporteMensal * meses
  const r = (1 + taxaAno / 100) ** (1 / 12) - 1
  const fator = (1 + r) ** meses
  return atual * fator + aporteMensal * ((fator - 1) / r)
}
