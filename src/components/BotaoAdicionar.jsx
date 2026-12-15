import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Gaveta from './Gaveta.jsx'
import Formulario from './Formulario.jsx'
import { useAviso } from './Aviso.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { categoriaEntrada, categoriaGasto, formatarReais } from '../utils/calculos.js'
import { vibrar } from '../utils/vibrar.js'
import { lerComprovanteCompartilhado } from '../utils/compartilhar.js'
import './BotaoAdicionar.css'

// Botão "+" flutuante, presente em todas as telas. Abre o formulário numa gaveta
// que sobe de baixo, para lançar um gasto, uma conta ou um investimento sem trocar de tela.
export default function BotaoAdicionar() {
  const { adicionarConta, adicionarInvestimento, adicionarGasto, adicionarEntrada } = useDados()
  const avisar = useAviso()
  const [aberto, setAberto] = useState(false)
  const [vez, setVez] = useState(0) // muda a cada abertura para o formulário começar vazio
  const [tipo, setTipo] = useState('gasto')
  // Gasto vindo de um "Compartilhar" (9.6): campos preenchidos e a mensagem do topo.
  const [compartilhado, setCompartilhado] = useState(null)
  const [parametros, setParametros] = useSearchParams()

  function abrir(novoTipo = 'gasto', vindoDeCompartilhar = null) {
    setCompartilhado(vindoDeCompartilhar)
    setTipo(novoTipo)
    setVez((v) => v + 1)
    setAberto(true)
  }

  // Atalho do ícone (8.5): "#/?novo=gasto" ou "#/?novo=conta" já abre a gaveta no tipo certo.
  const novo = parametros.get('novo')
  useEffect(() => {
    if (!novo) return
    const tipos = { gasto: 'gasto', entrada: 'entrada', conta: 'fixa', investimento: 'investimento' }
    if (tipos[novo]) abrir(tipos[novo])
    setParametros((p) => {
      p.delete('novo')
      return p
    }, { replace: true })
  }, [novo]) // eslint-disable-line react-hooks/exhaustive-deps

  // Aberto pelo "Compartilhar" do Android com um PDF (9.6): "#/?compartilhado=pdf".
  // Lê o comprovante e abre o gasto já preenchido.
  // Limpar o endereço muda "compartilhadoPdf" e roda o efeito de novo: "lendo" evita ler duas vezes
  // e a leitura continua mesmo assim (ela não é cancelada).
  const compartilhadoPdf = parametros.get('compartilhado')
  const lendo = useRef(false)
  useEffect(() => {
    if (!compartilhadoPdf || lendo.current) return
    lendo.current = true
    setParametros((p) => {
      p.delete('compartilhado')
      return p
    }, { replace: true })
    lerComprovanteCompartilhado().then((achado) => {
      lendo.current = false
      const inicial = { valor: achado?.valor || '', nome: achado?.descricao || '' }
      if (achado?.data) inicial.dataGasto = achado.data
      const mensagem = !achado
        ? 'Não consegui ler o texto desse PDF. Digite o valor e escolha a categoria.'
        : achado.valor
          ? 'Preenchido com o comprovante. Confira o valor e escolha a categoria.'
          : 'Não achei o valor no comprovante. Digite o valor e escolha a categoria.'
      abrir('gasto', { inicial, mensagem })
    })
  }, [compartilhadoPdf]) // eslint-disable-line react-hooks/exhaustive-deps

  function salvarGasto(gasto) {
    adicionarGasto(gasto)
    setAberto(false)
    vibrar()
    const cat = categoriaGasto(gasto.categoria)
    avisar(`Gasto de ${formatarReais(gasto.valor)} em ${cat.nome} adicionado`)
  }

  function salvarEntrada(entrada) {
    adicionarEntrada(entrada)
    setAberto(false)
    vibrar()
    avisar(`Entrada de ${formatarReais(entrada.valor)} (${categoriaEntrada(entrada.categoria).nome}) adicionada`)
  }

  function salvarConta(conta) {
    adicionarConta(conta)
    setAberto(false)
    vibrar()
    avisar(`Conta "${conta.nome}" adicionada`)
  }

  function salvarInvestimento(inv) {
    adicionarInvestimento(inv)
    setAberto(false)
    vibrar()
    avisar(`Investimento "${inv.nome}" adicionado`)
  }

  return (
    <>
      <button className="fab" onClick={() => abrir()} aria-label="Novo lançamento" title="Novo lançamento">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <Gaveta aberto={aberto} onFechar={() => setAberto(false)} titulo="Novo lançamento">
        <Formulario
          key={vez}
          tipoInicial={tipo}
          inicial={compartilhado?.inicial}
          mensagem={compartilhado?.mensagem}
          onSalvarGasto={salvarGasto}
          onSalvarEntrada={salvarEntrada}
          onSalvarConta={salvarConta}
          onSalvarInvestimento={salvarInvestimento}
        />
      </Gaveta>
    </>
  )
}
