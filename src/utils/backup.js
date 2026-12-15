// Backup dos dados em arquivo (.json): exportar e importar.
// Importante no modo celular, onde os dados existem só no aparelho.
import { normalizar } from './storage.js'

const FORMATO = 'financas-pessoais-backup'
const CHAVE_ULTIMO = 'financas-pessoais:ultimo-backup'

export function ultimoBackup() {
  const t = localStorage.getItem(CHAVE_ULTIMO)
  return t ? new Date(Number(t)) : null
}

// Gera o arquivo e entrega ao usuário: no celular abre o "Compartilhar"
// (salvar em Arquivos, Drive, WhatsApp...); no computador, baixa o arquivo.
export async function exportarBackup(dados) {
  const hoje = new Date().toISOString().slice(0, 10)
  const nome = `financas-backup-${hoje}.json`
  const conteudo = JSON.stringify({ formato: FORMATO, versao: 1, exportadoEm: new Date().toISOString(), dados }, null, 2)
  const arquivo = new File([conteudo], nome, { type: 'application/json' })

  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: 'Backup — Finanças' })
      localStorage.setItem(CHAVE_ULTIMO, String(Date.now()))
      return 'compartilhado'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelado'
      // Se o compartilhamento falhar, cai para o download.
    }
  }
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  localStorage.setItem(CHAVE_ULTIMO, String(Date.now()))
  return 'baixado'
}

// Lê um arquivo de backup e devolve os dados prontos para usar (ou lança erro).
export async function lerBackup(arquivo) {
  if (arquivo.size > 10 * 1024 * 1024) throw new Error('Arquivo grande demais para ser um backup.')
  let json
  try {
    json = JSON.parse(await arquivo.text())
  } catch {
    throw new Error('O arquivo não é um backup válido (JSON inválido).')
  }
  if (json?.formato !== FORMATO || typeof json.dados !== 'object' || !json.dados) {
    throw new Error('Este arquivo não é um backup do app de finanças.')
  }
  const d = json.dados
  for (const lista of ['horasMes', 'contas', 'contasMes', 'aportesMes', 'investimentos', 'gastos', 'entradas']) {
    if (d[lista] !== undefined && !Array.isArray(d[lista])) throw new Error(`Backup corrompido (${lista}).`)
  }
  return { dados: normalizar(d), exportadoEm: json.exportadoEm ? new Date(json.exportadoEm) : null }
}

// Pede ao navegador para não apagar os dados quando o aparelho ficar sem espaço.
export async function pedirArmazenamentoPersistente() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist()
  } catch {
    // Navegador sem suporte: segue normalmente.
  }
}
