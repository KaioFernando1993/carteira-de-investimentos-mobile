import { NavLink } from 'react-router-dom'
import './Menu.css'

const ITENS = [
  { para: '/', rotulo: 'Início', icone: '⌂' },
  { para: '/contas', rotulo: 'Contas', icone: '▤' },
  { para: '/investimentos', rotulo: 'Investimentos', icone: '↗' },
  { para: '/ajustes', rotulo: 'Ajustes', icone: '⚙' },
]

// Menu: no computador, em cima; no celular, fixo embaixo com 4 abas do mesmo tamanho.
// O tema (claro/escuro) fica em Ajustes → Aparência.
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
    </nav>
  )
}
