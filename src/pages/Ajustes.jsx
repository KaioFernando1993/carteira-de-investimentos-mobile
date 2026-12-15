import { useRef, useState } from 'react'
import TituloPagina from '../components/TituloPagina.jsx'
import CampoReais from '../components/CampoReais.jsx'
import CamposPagamento, { diaPagamentoValido } from '../components/CamposPagamento.jsx'
import Card from '../components/Card.jsx'
import CartaoBloqueio from '../components/CartaoBloqueio.jsx'
import { useDados } from '../utils/DadosContext.jsx'
import { formatarTempo, mesDe, nomeDoMes, tempoAposentadoria } from '../utils/calculos.js'
import { exportarBackup, lerBackup, ultimoBackup } from '../utils/backup.js'
import { ativarAvisos, avisosSuportados, desativarAvisos, lerConfigAvisos, permissaoAvisos, testarAviso } from '../utils/avisos.js'
import { useTema } from '../utils/tema.js'
import { definirVibracao, vibracaoLigada, vibracaoSuportada, vibrar } from '../utils/vibrar.js'
import './Ajustes.css'

// Ajustes: o que se configura uma vez e muda pouco.
// Os lançamentos do dia a dia (gastos, contas, investimentos) ficam no botão +.
export default function Ajustes() {
  return (
    <div>
      <TituloPagina>Ajustes</TituloPagina>
      <p className="subtitulo">Seus dados, aposentadoria, avisos, bloqueio, backup e aparência.</p>

      <DadosUsuario />
      <DadosAposentadoria />
      <AvisosVencimento />
      <CartaoBloqueio />
      <Backup />
      <Aparencia />
    </div>
  )
}

function DadosUsuario() {
  const { dados, salvarUsuario } = useDados()
  const [nome, setNome] = useState(dados.usuario.nome)
  const [salario, setSalario] = useState(dados.usuario.salarioBase || '')
  const [diaPag, setDiaPag] = useState(dados.usuario.diaPagamento ? String(dados.usuario.diaPagamento) : '')
  const [mesAnterior, setMesAnterior] = useState(dados.usuario.pagamentoMesAnterior !== false)
  const [salvo, setSalvo] = useState(false)
  const [erro, setErro] = useState('')

  function enviar(e) {
    e.preventDefault()
    if (diaPag && !diaPagamentoValido(diaPag)) return setErro('O dia do pagamento vai de 1 a 31.')
    setErro('')
    salvarUsuario({ nome: nome.trim(), salarioBase: Math.round((Number(salario) || 0) * 100) / 100, diaPagamento: diaPagamentoValido(diaPag), pagamentoMesAnterior: mesAnterior })
    setSalvo(true)
    vibrar()
    setTimeout(() => setSalvo(false), 2000)
  }

  return (
    <Card titulo="Meus dados" className="secao">
      <form className="form-simples" onSubmit={enviar}>
        <label className="campo">
          Nome
          <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <label className="campo">
          Salário base (R$)
          <CampoReais value={salario} onChange={setSalario} />
        </label>
        <CamposPagamento dia={diaPag} mesAnterior={mesAnterior} onDia={setDiaPag} onMesAnterior={setMesAnterior} />
        <p className="aviso">O salário de cada mês sai das horas trabalhadas: toque em "Salário do mês" na tela Contas. Com o dia do pagamento, o "Quanto sobra" do Início vai até o próximo pagamento.</p>
        {erro && <p className="formulario-erro" role="alert">{erro}</p>}
        <div className="form-acoes">
          <button className="botao" type="submit">Salvar</button>
          {salvo && <span className="salvo">Salvo ✓</span>}
        </div>
      </form>
    </Card>
  )
}

function DadosAposentadoria() {
  const { dados, salvarAposentadoria } = useDados()
  // Começa com o tempo de contribuição já atualizado até o mês atual.
  const atual = tempoAposentadoria(dados)
  const [nascimento, setNascimento] = useState(dados.aposentadoria.dataNascimento || '')
  const [sexo, setSexo] = useState(dados.aposentadoria.sexo || '')
  const [contAnos, setContAnos] = useState(Math.floor(atual.contribuido / 12) || '')
  const [contMeses, setContMeses] = useState(atual.contribuido % 12 || '')
  const [salvo, setSalvo] = useState(false)

  const contribuido = (Number(contAnos) || 0) * 12 + Math.min(11, Number(contMeses) || 0)
  const novo = {
    dataNascimento: nascimento,
    sexo,
    contribuidoAnos: Math.floor(contribuido / 12),
    contribuidoMeses: contribuido % 12,
    mesReferencia: mesDe(),
  }
  // Prévia calculada automaticamente com o que está no formulário.
  const previa = tempoAposentadoria({ aposentadoria: novo })

  function enviar(e) {
    e.preventDefault()
    salvarAposentadoria(novo)
    setSalvo(true)
    vibrar()
    setTimeout(() => setSalvo(false), 2000)
  }

  return (
    <Card titulo="Aposentadoria" className="secao">
      <form className="form-simples" onSubmit={enviar}>
        <div className="linha-2">
          <label className="campo">
            Data de nascimento
            <input type="date" value={nascimento} onChange={(e) => setNascimento(e.target.value)} />
          </label>
          <label className="campo">
            Sexo (as regras do INSS são diferentes)
            <select value={sexo} onChange={(e) => setSexo(e.target.value)}>
              <option value="">Selecione</option>
              <option value="F">Feminino</option>
              <option value="M">Masculino</option>
            </select>
          </label>
        </div>
        <fieldset className="campo-tempo">
          <legend>Tempo de contribuição que você já tem</legend>
          <div className="campo-tempo-linha">
            <label className="campo">
              Anos
              <input type="number" inputMode="numeric" min="0" step="1" value={contAnos} onChange={(e) => setContAnos(e.target.value)} />
            </label>
            <label className="campo">
              Meses
              <input type="number" inputMode="numeric" min="0" max="11" step="1" value={contMeses} onChange={(e) => setContMeses(e.target.value)} />
            </label>
          </div>
        </fieldset>

        {previa.definido && previa.falta !== null && (
          <p className="previa">
            {previa.concluido ? (
              <strong>Você já atende aos requisitos ({previa.regra}).</strong>
            ) : (
              <>
                Faltam <strong>{formatarTempo(previa.falta)}</strong> · previsão em{' '}
                <strong>{nomeDoMes(previa.mesPrevisto).toLowerCase()}</strong> pela {previa.regra.toLowerCase()}
              </>
            )}
          </p>
        )}
        <p className="aviso">
          O tempo que falta é calculado automaticamente pelas regras do INSS. O tempo contribuído avança um mês a cada mês que passa.
        </p>
        <div className="form-acoes">
          <button className="botao" type="submit">Salvar</button>
          {salvo && <span className="salvo">Salvo ✓</span>}
        </div>
      </form>
    </Card>
  )
}

// Exportar todos os dados para um arquivo e restaurar a partir dele.
function Backup() {
  const { dados, substituirDados } = useDados()
  const [ultimo, setUltimo] = useState(ultimoBackup)
  const [mensagem, setMensagem] = useState(null) // { tipo: 'ok' | 'erro', texto }
  const entrada = useRef(null)

  async function exportar() {
    setMensagem(null)
    const r = await exportarBackup(dados)
    if (r !== 'cancelado') {
      setUltimo(ultimoBackup())
      setMensagem({ tipo: 'ok', texto: r === 'baixado' ? 'Arquivo de backup baixado.' : 'Backup salvo.' })
    }
  }

  async function importar(e) {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!arquivo) return
    setMensagem(null)
    try {
      const { dados: novos, exportadoEm } = await lerBackup(arquivo)
      const quando = exportadoEm ? ` de ${exportadoEm.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}` : ''
      const resumo = `${novos.contas.length} conta(s) e ${novos.investimentos.length} investimento(s)`
      if (!window.confirm(`Restaurar o backup${quando} (${resumo})?\n\nIsso substitui todos os dados atuais deste aparelho.`)) return
      substituirDados(novos)
      setMensagem({ tipo: 'ok', texto: `Backup restaurado: ${resumo}.` })
    } catch (err) {
      setMensagem({ tipo: 'erro', texto: err.message })
    }
  }

  const diasSemBackup = ultimo ? Math.floor((Date.now() - ultimo.getTime()) / 86400000) : null

  return (
    <Card titulo="Backup dos dados" className="secao">
      <p className="previa">
        Seus dados ficam guardados neste aparelho. Faça backups de vez em quando para não perder nada se trocar ou formatar o
        celular — o arquivo também serve para levar os dados para outro aparelho.
      </p>
      <p className={`aviso ${diasSemBackup === null || diasSemBackup > 30 ? 'aviso-alerta' : ''}`}>
        {ultimo
          ? `Último backup: ${ultimo.toLocaleDateString('pt-BR')}${diasSemBackup > 0 ? ` (há ${diasSemBackup} dia${diasSemBackup > 1 ? 's' : ''})` : ' (hoje)'}`
          : 'Nenhum backup feito ainda.'}
      </p>
      <div className="form-acoes backup-acoes">
        <button className="botao" onClick={exportar}>Exportar backup</button>
        <button className="botao-secundario" onClick={() => entrada.current?.click()}>Restaurar backup</button>
        <input ref={entrada} type="file" accept="application/json,.json" onChange={importar} hidden />
      </div>
      {mensagem && <p className={mensagem.tipo === 'erro' ? 'formulario-erro' : 'salvo'}>{mensagem.texto}</p>}
    </Card>
  )
}

// Avisos de vencimento (8.2): ligar, testar e desligar. Avisa as contas que vencem no dia.
function AvisosVencimento() {
  const { dados } = useDados()
  const [config, setConfig] = useState(lerConfigAvisos)
  const [permissao, setPermissao] = useState(permissaoAvisos)
  const [mensagem, setMensagem] = useState(null) // { tipo: 'ok' | 'erro', texto }
  const ligado = config.ativo && permissao === 'granted'

  async function ativar() {
    setMensagem(null)
    const r = await ativarAvisos(dados)
    setPermissao(permissaoAvisos())
    setConfig(lerConfigAvisos())
    if (r === 'granted') setMensagem({ tipo: 'ok', texto: 'Avisos ligados.' })
    else if (r === 'denied') setMensagem({ tipo: 'erro', texto: 'As notificações foram bloqueadas. Libere nas configurações do celular para este app.' })
    else setMensagem({ tipo: 'erro', texto: 'Os avisos não foram ligados. Toque em "Ativar avisos" e escolha "Permitir".' })
  }

  async function desligar() {
    await desativarAvisos(dados)
    setConfig(lerConfigAvisos())
    setMensagem({ tipo: 'ok', texto: 'Avisos desligados.' })
  }

  async function testar() {
    try {
      await testarAviso()
      setMensagem({ tipo: 'ok', texto: 'Aviso de teste enviado. Ele deve aparecer na barra de notificações.' })
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Não foi possível mostrar o aviso de teste.' })
    }
  }

  if (!avisosSuportados()) {
    return (
      <Card titulo="Avisos de vencimento" className="secao">
        <p className="previa">
          Este navegador não permite avisos. No iPhone, instale o app na tela inicial (Compartilhar → Adicionar à Tela de Início),
          com iOS 16.4 ou mais novo, e abra por lá.
        </p>
      </Card>
    )
  }

  return (
    <Card titulo="Avisos de vencimento" className="secao">
      <p className="previa">
        Receba um aviso no celular no dia em que uma conta vence. Se houver mais de uma no dia, chega um aviso só com todas
        elas. O app confere ao ser aberto; no Android, com o app instalado, também confere sozinho cerca de uma vez por dia.
      </p>
      <div className="form-simples avisos-config">
        {permissao === 'denied' && (
          <p className="aviso aviso-alerta">As notificações estão bloqueadas para este app. Libere nas configurações do celular.</p>
        )}
        <div className="form-acoes backup-acoes">
          {ligado ? (
            <>
              <span className="salvo">✓ Avisos ligados</span>
              <button className="botao-secundario" onClick={testar}>Testar aviso</button>
              <button className="botao-secundario" onClick={desligar}>Desligar</button>
            </>
          ) : (
            <button className="botao" onClick={ativar} disabled={permissao === 'denied'}>Ativar avisos</button>
          )}
        </div>
      </div>
      {mensagem && <p className={mensagem.tipo === 'erro' ? 'formulario-erro' : 'salvo'}>{mensagem.texto}</p>}
    </Card>
  )
}


// Modo claro, escuro ou igual ao do celular.
const OPCOES_TEMA = [
  ['claro', '☀️', 'Claro'],
  ['escuro', '🌙', 'Escuro'],
  ['sistema', '📱', 'Automático'],
]

function Aparencia() {
  const { escolha, definir } = useTema()
  return (
    <Card titulo="Aparência" className="secao">
      <div className="opcoes-tema" role="radiogroup" aria-label="Tema do app">
        {OPCOES_TEMA.map(([valor, icone, rotulo]) => (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={escolha === valor}
            className={escolha === valor ? 'selecionado' : ''}
            onClick={() => definir(valor)}
          >
            <span aria-hidden="true">{icone}</span>
            {rotulo}
          </button>
        ))}
      </div>
      <p className="aviso">No automático, o app segue o modo claro ou escuro do celular.</p>
      <Vibracao />
    </Card>
  )
}

// 8.7: ligar ou desligar a vibração leve (só aparece onde o aparelho vibra).
function Vibracao() {
  const [ligada, setLigada] = useState(vibracaoLigada)
  if (!vibracaoSuportada()) return null

  function mudar(e) {
    definirVibracao(e.target.checked)
    setLigada(e.target.checked)
    if (e.target.checked) vibrar('paga') // para sentir como é
  }

  return (
    <label className="formulario-check ajuste-vibracao">
      <input type="checkbox" checked={ligada} onChange={mudar} />
      Vibrar ao marcar uma conta como paga e ao salvar
    </label>
  )
}
