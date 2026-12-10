import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import './Aviso.css'

// Aviso rápido no rodapé da tela ("Conta adicionada"), com um botão opcional
// como "Desfazer". Use: const avisar = useAviso(); avisar('Texto', { rotulo, acao }).
const AvisoContext = createContext(() => {})

export function AvisoProvider({ children }) {
  const [aviso, setAviso] = useState(null)

  const avisar = useCallback((texto, botao = null) => {
    setAviso({ texto, botao, id: Date.now() })
  }, [])

  // Some depois de alguns segundos (mais tempo quando tem botão, para dar tempo de tocar).
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), aviso.botao ? 5000 : 2500)
    return () => clearTimeout(t)
  }, [aviso])

  return (
    <AvisoContext.Provider value={avisar}>
      {children}
      <div className="aviso-flutuante" role="status" aria-live="polite">
        {aviso && (
          <div key={aviso.id} className="aviso-caixa">
            <span>✓ {aviso.texto}</span>
            {aviso.botao && (
              <button
                type="button"
                onClick={() => {
                  aviso.botao.acao()
                  setAviso(null)
                }}
              >
                {aviso.botao.rotulo}
              </button>
            )}
          </div>
        )}
      </div>
    </AvisoContext.Provider>
  )
}

export function useAviso() {
  return useContext(AvisoContext)
}
