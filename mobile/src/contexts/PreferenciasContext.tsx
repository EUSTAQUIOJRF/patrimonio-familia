import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Moeda } from '../../../src/lib/formato'

interface PreferenciasContexto {
  /** Modo privacidade: esconde todos os valores na tela. */
  privado: boolean
  alternarPrivado: () => void
  /** Moeda exibida em tamanho grande. A outra aparece menor. */
  moedaPrincipal: Moeda
  alternarMoeda: () => void
  /** Tema: do aparelho (auto), claro ou escuro. */
  tema: Tema
  definirTema: (t: Tema) => void
}

export type Tema = 'auto' | 'claro' | 'escuro'

const Contexto = createContext<PreferenciasContexto | null>(null)

export function PreferenciasProvider({ children }: { children: ReactNode }) {
  const [privado, setPrivado] = useState(false)
  const [moedaPrincipal, setMoedaPrincipal] = useState<Moeda>('BRL')
  const [tema, setTema] = useState<Tema>('auto')

  // As preferências ficam guardadas no aparelho (leitura assíncrona na abertura).
  useEffect(() => {
    void (async () => {
      try {
        const [p, m, t] = await Promise.all([AsyncStorage.getItem('pf:privado'), AsyncStorage.getItem('pf:moeda'), AsyncStorage.getItem('pf:tema')])
        if (t === 'claro' || t === 'escuro') setTema(t)
        if (p === 'sim') setPrivado(true)
        if (m === 'USD') setMoedaPrincipal('USD')
      } catch {
        /* sem armazenamento: usa os padrões */
      }
    })()
  }, [])

  const alternarPrivado = useCallback(() => {
    setPrivado((atual) => {
      void AsyncStorage.setItem('pf:privado', atual ? 'nao' : 'sim').catch(() => {})
      return !atual
    })
  }, [])

  const alternarMoeda = useCallback(() => {
    setMoedaPrincipal((atual) => {
      const nova: Moeda = atual === 'BRL' ? 'USD' : 'BRL'
      void AsyncStorage.setItem('pf:moeda', nova).catch(() => {})
      return nova
    })
  }, [])

  const definirTema = useCallback((t: Tema) => {
    setTema(t)
    void AsyncStorage.setItem('pf:tema', t).catch(() => {})
  }, [])

  const valor = useMemo(
    () => ({ privado, alternarPrivado, moedaPrincipal, alternarMoeda, tema, definirTema }),
    [privado, alternarPrivado, moedaPrincipal, alternarMoeda, tema, definirTema],
  )
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePreferencias(): PreferenciasContexto {
  const ctx = useContext(Contexto)
  if (!ctx) throw new Error('usePreferencias precisa estar dentro de <PreferenciasProvider>')
  return ctx
}
