// Leitura e gravação dos dados no localStorage do aparelho.



export const DADOS_INICIAIS = {
  // diaPagamento: dia do mês em que o salário cai (ou null). pagamentoMesAnterior: esse pagamento é das
  // horas do mês anterior (true) ou do próprio mês (false).
  usuario: { nome: '', salarioBase: 0, diaPagamento: null, pagamentoMesAnterior: true },
  horasMes: [], // { mes: 'AAAA-MM', horasEsperadas, horasTrabalhadas }
  contas: [], // { id, nome, valor, diaVencimento, tipo, variavel, totalParcelas, parcelasPagas, mesInicio }
  contasMes: [], // { contaId, mes, valorReal, pago }
  aportesMes: [], // { investimentoId, mes, feito } (aporte do mês marcado como feito)
  investimentos: [], // { id, nome, local, tipo, valorAtual, aporteMensal, paraAposentadoria }
  gastos: [], // { id, data: 'AAAA-MM-DD', valor, categoria, descricao } (gastos do dia a dia)
  entradas: [], // { id, data: 'AAAA-MM-DD', valor, categoria, descricao } (renda fora do salário)
  // Data de nascimento, sexo ('M' ou 'F') e tempo já contribuído (anos e meses)
  // informado em "mesReferencia". O tempo que falta é calculado pelo app.
  aposentadoria: { dataNascimento: '', sexo: '', contribuidoAnos: 0, contribuidoMeses: 0, mesReferencia: '' },
}

// Converte o formato antigo (dataAlvo + anosContribuicao decimal) para o novo.
function migrarAposentadoria(ap = {}) {
  if (ap.anosContribuicao === undefined) return ap
  const totalMeses = Math.round(Number(ap.anosContribuicao || 0) * 12)
  const { dataAlvo, anosContribuicao, ...resto } = ap // eslint-disable-line no-unused-vars
  return { ...resto, contribuidoAnos: Math.floor(totalMeses / 12), contribuidoMeses: totalMeses % 12 }
}

function mesAtual() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
// Chave onde os dados ficam guardados no aparelho.
const CHAVE = 'financas-pessoais:v1'

// Mescla com os valores iniciais e aplica migrações de formatos antigos.
export function normalizar(salvo) {
  return {
    ...DADOS_INICIAIS,
    ...salvo,
    usuario: { ...DADOS_INICIAIS.usuario, ...salvo.usuario },
    aposentadoria: { ...DADOS_INICIAIS.aposentadoria, ...migrarAposentadoria(salvo.aposentadoria) },
    // Investimentos antigos sem mês de referência: passam a valer a partir de agora.
    // Dados de antes dos gastos do dia a dia (8.4) não têm essa lista: começa vazia.
    // Dados de antes da marcação dos aportes não têm essa lista: começa vazia.
    aportesMes: Array.isArray(salvo.aportesMes) ? salvo.aportesMes : [],
    // Dados de antes das entradas extras não têm essa lista: começa vazia.
    entradas: Array.isArray(salvo.entradas) ? salvo.entradas.filter((e) => e && typeof e.data === 'string') : [],
    gastos: Array.isArray(salvo.gastos) ? salvo.gastos.filter((g) => g && typeof g.data === 'string') : [],
    investimentos: (salvo.investimentos || []).map((i) => (i.mesReferencia ? i : { ...i, mesReferencia: mesAtual() })),
  }
}

function ler(chave) {
  try {
    const texto = localStorage.getItem(chave)
    return texto ? JSON.parse(texto) : null
  } catch {
    return null
  }
}

export function carregarDados() {
  const salvo = ler(CHAVE)
  return salvo ? normalizar(salvo) : structuredClone(DADOS_INICIAIS)
}

export function salvarDados(dados) {
  localStorage.setItem(CHAVE, JSON.stringify(dados))
}

export function gerarId(prefixo) {
  return `${prefixo}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}
