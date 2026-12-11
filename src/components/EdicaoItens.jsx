import { useState } from 'react'
import Gaveta from './Gaveta.jsx'
import Formulario from './Formulario.jsx'
import { useAviso } from './Aviso.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { vibrar } from '../utils/vibrar.js'

// Botões ✏️ (editar) e 🗑️ (excluir) das listas de contas e investimentos.
export function BotoesItem({ nome, onEditar, onExcluir }) {
  return (
    <span className="botoes-item">
      <button type="button" className="botao-icone" onClick={onEditar} aria-label={`Editar ${nome}`} title="Editar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
        </svg>
      </button>
      <button type="button" className="botao-icone excluir" onClick={onExcluir} aria-label={`Excluir ${nome}`} title="Excluir">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 6h18" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
        </svg>
      </button>
    </span>
  )
}

// Editar e excluir contas e investimentos. Devolve as ações e a gaveta de edição,
// que a tela coloca em qualquer lugar do seu JSX.
// Excluir é na hora, com "Desfazer" no aviso (sem a pergunta "tem certeza?").
export function useEdicaoItens() {
  const d = useDados()
  const avisar = useAviso()
  const [editando, setEditando] = useState(null) // { tipo: 'conta' | 'investimento', item }

  function salvarConta(conta, id) {
    d.editarConta(id, conta)
    setEditando(null)
    vibrar()
    avisar(`Conta "${conta.nome}" atualizada`)
  }

  function salvarInvestimento(inv, id) {
    d.editarInvestimento(id, inv)
    setEditando(null)
    vibrar()
    avisar(`Investimento "${inv.nome}" atualizado`)
  }

  function excluirConta(conta) {
    const registros = d.dados.contasMes.filter((r) => r.contaId === conta.id)
    d.excluirConta(conta.id)
    avisar(`Conta "${conta.nome}" excluída`, { rotulo: 'Desfazer', acao: () => d.restaurarConta(conta, registros) })
  }

  function excluirInvestimento(inv) {
    d.excluirInvestimento(inv.id)
    avisar(`Investimento "${inv.nome}" excluído`, { rotulo: 'Desfazer', acao: () => d.restaurarInvestimento(inv) })
  }

  const titulo = editando ? `Editar ${editando.tipo === 'conta' ? 'conta' : 'investimento'}: ${editando.item.nome}` : 'Editar'

  const gaveta = (
    <Gaveta aberto={Boolean(editando)} onFechar={() => setEditando(null)} titulo={titulo} focoInicial={false}>
      <Formulario
        key={editando?.item.id}
        editando={editando}
        onSalvarConta={salvarConta}
        onSalvarInvestimento={salvarInvestimento}
        onCancelar={() => setEditando(null)}
      />
    </Gaveta>
  )

  return {
    editarConta: (item) => setEditando({ tipo: 'conta', item }),
    editarInvestimento: (item) => setEditando({ tipo: 'investimento', item }),
    excluirConta,
    excluirInvestimento,
    gaveta,
  }
}
