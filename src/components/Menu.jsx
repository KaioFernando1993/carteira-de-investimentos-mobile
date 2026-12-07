import { NavLink } from 'react-router-dom'
import { useTema } from '../utils/tema.js'
import './Menu.css'

const ITENS = [
  { para: '/', rotulo: 'Início', icone: '⌂' },
  { para: '/contas', rotulo: 'Contas', icone: '▤' },
  { para: '/investimentos', rotulo: 'Investimentos', icone: '↗' },
  { para: '/lancamentos', rotulo: 'Lançamentos', icone: '＋' },
]

export default function Menu() {
  return (
    <nav className="menu">
      <span className="menu-marca">Finanças</span>
      <ul>
        {ITENS.map((item) => (
          <li key={item.para}>
            <NavLink to={item.para} end className={({ isActive }) => (isActive ? 'ativo' : '')}>
              <span className="menu-icone" aria-hidden="true">{item.icone}</span>
              <span>{item.rotulo}</span>
            </NavLink>
          </li>
        ))}
      </ul>
      <BotaoTema />
    </nav>
  )
}

function BotaoTema() {
  const { tema, alternar } = useTema()
  const escuro = tema === 'escuro'
  const rotulo = escuro ? 'Modo claro' : 'Modo escuro'
  return (
    <button className="menu-tema" onClick={alternar} aria-label={`Mudar para ${rotulo.toLowerCase()}`} title={`Mudar para ${rotulo.toLowerCase()}`}>
      <span className="menu-icone" aria-hidden="true">
        {escuro ? (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          </svg>
        )}
      </span>
      <span className="menu-tema-rotulo">{rotulo}</span>
    </button>
  )
}
