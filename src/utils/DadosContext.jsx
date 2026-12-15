// Estado global do app. Os dados ficam só no aparelho (localStorage do navegador):
// sem servidor, sem login, funcionando offline. Cada mudança é gravada na hora.
import { createContext, useContext, useEffect, useState } from 'react'
import { carregarDados, gerarId, salvarDados } from './storage.js'
import { mesDe } from './calculos.js'
import { atualizarAvisos } from './avisos.js'
import { vibrar } from './vibrar.js'

const DadosContext = createContext(null)

export function DadosProvider({ children }) {
  const [dados, setDados] = useState(carregarDados)

  useEffect(() => {
    salvarDados(dados)
    // Mantém a lista dos avisos de vencimento em dia (e confere se há aviso a mostrar).
    atualizarAvisos(dados)
  }, [dados])

  const acoes = {
    // Troca todos os dados (restaurar backup).
    substituirDados(novos) {
      setDados(novos)
    },

    salvarUsuario(usuario) {
      setDados((d) => ({ ...d, usuario: { ...d.usuario, ...usuario } }))
    },

    salvarHoras({ mes, horasEsperadas, horasTrabalhadas }) {
      setDados((d) => ({
        ...d,
        horasMes: [...d.horasMes.filter((h) => h.mes !== mes), { mes, horasEsperadas, horasTrabalhadas }].sort((a, b) =>
          b.mes.localeCompare(a.mes),
        ),
      }))
    },

    excluirHoras(mes) {
      setDados((d) => ({ ...d, horasMes: d.horasMes.filter((h) => h.mes !== mes) }))
    },

    adicionarConta(conta) {
      setDados((d) => ({ ...d, contas: [...d.contas, { ...conta, id: gerarId('c'), mesInicio: mesDe() }] }))
    },

    adicionarInvestimento(inv) {
      setDados((d) => ({ ...d, investimentos: [...d.investimentos, { ...inv, id: gerarId('i') }] }))
    },

    editarConta(id, mudancas) {
      setDados((d) => ({ ...d, contas: d.contas.map((c) => (c.id === id ? { ...c, ...mudancas } : c)) }))
    },

    editarInvestimento(id, mudancas) {
      setDados((d) => ({ ...d, investimentos: d.investimentos.map((i) => (i.id === id ? { ...i, ...mudancas } : i)) }))
    },

    excluirConta(id) {
      setDados((d) => ({
        ...d,
        contas: d.contas.filter((c) => c.id !== id),
        contasMes: d.contasMes.filter((r) => r.contaId !== id),
      }))
    },

    // Desfazer a exclusão: devolve a conta (mesmo id) e o que estava marcado em cada mês.
    restaurarConta(conta, registros = []) {
      setDados((d) =>
        d.contas.some((c) => c.id === conta.id)
          ? d
          : { ...d, contas: [...d.contas, conta], contasMes: [...d.contasMes.filter((r) => r.contaId !== conta.id), ...registros] },
      )
    },

    adicionarGasto(gasto) {
      setDados((d) => ({ ...d, gastos: [...d.gastos, { ...gasto, id: gerarId('g') }] }))
    },

    adicionarEntrada(entrada) {
      setDados((d) => ({ ...d, entradas: [...d.entradas, { ...entrada, id: gerarId('e') }] }))
    },

    excluirEntrada(id) {
      setDados((d) => ({ ...d, entradas: d.entradas.filter((e) => e.id !== id) }))
    },

    // Desfazer a exclusão: devolve a entrada como era (com o mesmo id).
    restaurarEntrada(entrada) {
      setDados((d) => (d.entradas.some((e) => e.id === entrada.id) ? d : { ...d, entradas: [...d.entradas, entrada] }))
    },

    excluirGasto(id) {
      setDados((d) => ({ ...d, gastos: d.gastos.filter((g) => g.id !== id) }))
    },

    // Desfazer a exclusão: devolve o gasto como era (com o mesmo id).
    restaurarGasto(gasto) {
      setDados((d) => (d.gastos.some((g) => g.id === gasto.id) ? d : { ...d, gastos: [...d.gastos, gasto] }))
    },

    excluirInvestimento(id) {
      setDados((d) => ({ ...d, investimentos: d.investimentos.filter((i) => i.id !== id) }))
    },

    // Desfazer a exclusão do investimento.
    restaurarInvestimento(inv) {
      setDados((d) => (d.investimentos.some((i) => i.id === inv.id) ? d : { ...d, investimentos: [...d.investimentos, inv] }))
    },

    // Atualiza o registro mensal de uma conta (pago / valor real).
    atualizarContaMes(contaId, mes, mudancas) {
      // 8.7: "tic-tic" ao marcar como paga (lista, calendário ou botão Paguei).
      if (mudancas.pago === true) vibrar('paga')
      setDados((d) => {
        const atual = d.contasMes.find((r) => r.contaId === contaId && r.mes === mes) || {
          contaId,
          mes,
          valorReal: '',
          pago: false,
        }
        const resto = d.contasMes.filter((r) => !(r.contaId === contaId && r.mes === mes))
        return { ...d, contasMes: [...resto, { ...atual, ...mudancas }] }
      })
    },

    // Marca (ou desmarca) o aporte do mês de um investimento como feito.
    marcarAporte(investimentoId, mes, feito) {
      if (feito) vibrar('paga')
      setDados((d) => ({
        ...d,
        aportesMes: [
          ...d.aportesMes.filter((r) => !(r.investimentoId === investimentoId && r.mes === mes)),
          ...(feito ? [{ investimentoId, mes, feito: true }] : []),
        ],
      }))
    },

    salvarAposentadoria(aposentadoria) {
      setDados((d) => ({ ...d, aposentadoria: { ...d.aposentadoria, ...aposentadoria } }))
    },
  }

  return <DadosContext.Provider value={{ dados, ...acoes }}>{children}</DadosContext.Provider>
}

export function useDados() {
  return useContext(DadosContext)
}
