// Índices atuais do mercado, buscados na API pública do Banco Central (SGS).
// https://dadosabertos.bcb.gov.br — não precisa de chave e aceita chamadas do navegador.
import { useEffect, useState } from 'react'

const SERIES = {
  selic: 1178, // Selic anualizada (% a.a.)
  cdi: 4389, // CDI anualizado base 252 (% a.a.)
  ipca: 13522, // IPCA acumulado em 12 meses (%)
  poupanca: 195, // Rentabilidade da poupança (% a.m.)
}

const CHAVE_CACHE = 'financas-pessoais:indices'
const VALIDADE_MS = 12 * 60 * 60 * 1000 // 12 horas

// "02/12/2026" -> Date
function lerData(texto) {
  const [d, m, a] = texto.split('/').map(Number)
  return new Date(a, m - 1, d)
}

async function buscarSerie(codigo) {
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${codigo}/dados/ultimos/3?formato=json`
  const resposta = await fetch(url)
  if (!resposta.ok) throw new Error(`Banco Central respondeu ${resposta.status}`)
  const lista = await resposta.json()
  if (!Array.isArray(lista) || lista.length === 0) throw new Error('Série sem dados')
  // Pega o registro mais recente (a API nem sempre devolve em ordem).
  const ultimo = lista.reduce((a, b) => (lerData(b.data) > lerData(a.data) ? b : a))
  return { valor: Number(ultimo.valor), data: ultimo.data }
}

export async function buscarIndices() {
  const nomes = Object.keys(SERIES)
  const valores = await Promise.all(nomes.map((n) => buscarSerie(SERIES[n])))
  const indices = Object.fromEntries(nomes.map((n, i) => [n, valores[i]]))
  // Poupança vem ao mês: converte para ao ano.
  indices.poupanca.valorAno = ((1 + indices.poupanca.valor / 100) ** 12 - 1) * 100
  const resultado = { indices, atualizadoEm: Date.now() }
  localStorage.setItem(CHAVE_CACHE, JSON.stringify(resultado))
  return resultado
}

function lerCache() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_CACHE)) || null
  } catch {
    return null
  }
}

// Uma única busca compartilhada entre os componentes que pedirem ao mesmo tempo.
let buscaEmAndamento = null
function buscarCompartilhado() {
  if (!buscaEmAndamento) {
    buscaEmAndamento = buscarIndices().finally(() => {
      buscaEmAndamento = null
    })
  }
  return buscaEmAndamento
}

// Hook: devolve os índices (do cache na hora, e atualiza se estiver velho).
export function useIndices() {
  const [estado, setEstado] = useState(() => {
    const cache = lerCache()
    return { ...cache, carregando: false, erro: null }
  })

  function atualizar() {
    setEstado((e) => ({ ...e, carregando: true, erro: null }))
    buscarCompartilhado()
      .then((r) => setEstado({ ...r, carregando: false, erro: null }))
      .catch((err) => setEstado((e) => ({ ...e, carregando: false, erro: err.message || 'Falha ao buscar' })))
  }

  useEffect(() => {
    const cache = lerCache()
    if (!cache || Date.now() - cache.atualizadoEm > VALIDADE_MS) atualizar()
  }, [])

  return { indices: estado.indices || null, atualizadoEm: estado.atualizadoEm || null, carregando: estado.carregando, erro: estado.erro, atualizar }
}
