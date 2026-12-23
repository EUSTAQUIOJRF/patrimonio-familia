import { useColorScheme } from 'react-native'

const claro = {
  fundo: '#f4f7f6',
  superficie: '#ffffff',
  texto: '#0f1f1d',
  textoSuave: '#52605d',
  borda: '#dbe4e2',
  marca: '#0f766e',
  marcaForte: '#0b5a54',
  marcaSobre: '#ffffff',
  erro: '#b42318',
  ok: '#067647',
  alerta: '#b54708',
  avisoFundo: '#fff4e5',
}

const escuro: typeof claro = {
  fundo: '#0b1220',
  superficie: '#121c2e',
  texto: '#e6eeee',
  textoSuave: '#9bb0ad',
  borda: '#223049',
  marca: '#2dd4bf',
  marcaForte: '#5eead4',
  marcaSobre: '#06201d',
  erro: '#fda29b',
  ok: '#75e0a7',
  alerta: '#fec84b',
  avisoFundo: '#3a2a0a',
}

export type Cores = typeof claro

/** Cores do tema atual (claro ou escuro, conforme o aparelho). Mesma paleta da versão web. */
export function useCores(): Cores {
  return useColorScheme() === 'dark' ? escuro : claro
}

export const RAIO = 14
