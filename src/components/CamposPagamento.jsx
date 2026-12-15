// Dia em que o salário cai e de qual mês são as horas pagas nesse dia.
// Usado em Ajustes → Meus dados e no cadastro do primeiro acesso.
// "dia" é texto ('' = não informado); "mesAnterior" é sim/não.
export default function CamposPagamento({ dia, mesAnterior, onDia, onMesAnterior }) {
  return (
    <div className="linha-2">
      <label className="campo">
        <span>Dia do pagamento <small>(opcional)</small></span>
        <input
          type="number"
          inputMode="numeric"
          placeholder="Ex.: 5"
          value={dia}
          onChange={(e) => onDia(e.target.value.replace(/\D/g, '').slice(0, 2))}
        />
      </label>
      <label className="campo">
        Esse pagamento é das horas
        <select value={mesAnterior ? 'anterior' : 'mesmo'} onChange={(e) => onMesAnterior(e.target.value === 'anterior')} disabled={!dia}>
          <option value="anterior">do mês anterior</option>
          <option value="mesmo">do próprio mês</option>
        </select>
      </label>
    </div>
  )
}

// Converte o texto do campo para o que é salvo: número de 1 a 31, ou null.
export function diaPagamentoValido(texto) {
  const n = Number(texto)
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : null
}
