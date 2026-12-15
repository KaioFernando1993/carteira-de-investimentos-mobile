import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Gaveta from './Gaveta.jsx'
import Formulario from './Formulario.jsx'
import { useAviso } from './Aviso.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { categoriaEntrada, categoriaGasto, formatarReais } from '../utils/calculos.js'
import { vibrar } from '../utils/vibrar.js'
import './BotaoAdicionar.css'

// Botão "+" flutuante, presente em todas as telas. Abre o formulário numa gaveta
// que sobe de baixo, para lançar um gasto, uma conta ou um investimento sem trocar de tela.
export default function BotaoAdicionar() {
  const { adicionarConta, adicionarInvestimento, adicionarGasto, adicionarEntrada } = useDados()
  const avisar = useAviso()
  const [aberto, setAberto] = useState(false)
  const [vez, setVez] = useState(0) // muda a cada abertura para o formulário começar vazio
  const [tipo, setTipo] = useState('gasto')
  const [parametros, setParametros] = useSearchParams()

  function abrir(novoTipo = 'gasto') {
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
          onSalvarGasto={salvarGasto}
          onSalvarEntrada={salvarEntrada}
          onSalvarConta={salvarConta}
          onSalvarInvestimento={salvarInvestimento}
        />
      </Gaveta>
    </>
  )
}
