// Compartilhar PDF para o app (9.6, Android): o app instalado aparece em "Compartilhar"
// para arquivos PDF. O service worker (public/sw-compartilhar.js) guarda o arquivo e abre
// o app em #/?compartilhado=pdf. Daqui sai o gasto já preenchido: valor, descrição e data.

const CACHE_COMPARTILHAR = 'financas-compartilhar'
const MAX_DESCRICAO = 40

// "1.234,56" -> 1234.56
function numeroBr(texto) {
  return Number(texto.replace(/\./g, '').replace(',', '.'))
}

// Lê o texto de um comprovante (Pix, transferência, compra) e tenta achar o valor,
// para quem foi e a data. O que não achar fica vazio. Exemplo:
// "Pix enviado! Valor: R$ 52,90 Para: Padaria Pão Quente Data: 14/12/2026"
export function interpretarComprovante(texto, hoje = new Date()) {
  const t = String(texto || '').replace(/\u00a0/g, ' ')
  const res = { valor: '', descricao: '', data: '' }

  // Valor: de preferência o que vem depois de "R$"; senão, o primeiro número com centavos.
  const comCifrao = t.match(/R\$\s*(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/)
  const semCifrao = t.match(/(?:^|[^\d/,.])(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})(?![\d/])/)
  const achado = comCifrao?.[1] || semCifrao?.[1]
  if (achado && numeroBr(achado) > 0) res.valor = String(numeroBr(achado))

  // Para quem: "Para", "Destino", "Recebedor", "Favorecido", "Estabelecimento"...
  const nome = t.match(/(?:para|destino|destinat[áa]rio|recebedor|favorecido|estabelecimento|loja)\s*:?\s*([^\n\r]+)/i)
  if (nome) {
    const limpo = nome[1]
      .replace(/R\$\s*[\d.,]+/g, '')
      .split(/\s{2,}|\s[-|•]\s|(?:CPF|CNPJ|Institui|Banco|Ag[êe]ncia|Chave)/i)[0]
      .replace(/\s*\b(?:em|no dia|dia|às|as)?\s*\d{2}\/\d{2}(?:\/\d{2,4})?.*$/i, '') // tira a data do fim
      .trim()
    if (/\p{L}/u.test(limpo)) res.descricao = limpo.slice(0, MAX_DESCRICAO) // precisa ter alguma letra
  }

  // Data: "14/12/2026" (ou "14/12/26"). Data no futuro não vale para gasto.
  const d = t.match(/(\d{2})\/(\d{2})\/(\d{4}|\d{2})(?!\d)/)
  if (d) {
    const ano = d[3].length === 2 ? `20${d[3]}` : d[3]
    const iso = `${ano}-${d[2]}-${d[1]}`
    const data = new Date(Number(ano), Number(d[2]) - 1, Number(d[1]))
    const valida = data.getMonth() === Number(d[2]) - 1 && data.getDate() === Number(d[1])
    const fimDeHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 23, 59)
    if (valida && data <= fimDeHoje) res.data = iso
  }
  return res
}

// Pega o PDF guardado pelo service worker e já apaga do cache. null se não houver.
async function pegarPdfCompartilhado() {
  if (!('caches' in window)) return null
  const cache = await caches.open(CACHE_COMPARTILHAR)
  const chave = new URL('comprovante.pdf', document.baseURI).href
  const resposta = await cache.match(chave)
  if (!resposta) return null
  const dados = await resposta.arrayBuffer()
  await cache.delete(chave)
  return dados
}

// Texto de todas as páginas do PDF (até 5), uma linha por linha do documento.
// O pdf.js só é carregado aqui, quando um PDF chega (não pesa na abertura do app).
async function textoDoPdf(dados) {
  const pdfjs = await import('pdfjs-dist')
  const { default: urlWorker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = urlWorker
  const tarefa = pdfjs.getDocument({ data: new Uint8Array(dados) })
  const pdf = await tarefa.promise
  const linhas = []
  for (let n = 1; n <= Math.min(pdf.numPages, 5); n++) {
    const pagina = await pdf.getPage(n)
    const conteudo = await pagina.getTextContent()
    let linha = ''
    for (const item of conteudo.items) {
      linha += item.str
      if (item.hasEOL) {
        linhas.push(linha)
        linha = ''
      } else if (item.str && !linha.endsWith(' ')) linha += ' '
    }
    if (linha.trim()) linhas.push(linha)
  }
  await tarefa.destroy() // libera o worker do pdf.js
  return linhas.join('\n')
}

// Lê o comprovante compartilhado: { valor, descricao, data } (campos vazios quando não achou),
// ou null se não há PDF ou ele não tem texto (PDF de imagem escaneada).
export async function lerComprovanteCompartilhado() {
  const dados = await pegarPdfCompartilhado()
  if (!dados) return null
  try {
    const texto = await textoDoPdf(dados)
    return texto.trim() ? interpretarComprovante(texto) : null
  } catch (erro) {
    console.warn('Não consegui ler o PDF compartilhado:', erro)
    return null
  }
}
