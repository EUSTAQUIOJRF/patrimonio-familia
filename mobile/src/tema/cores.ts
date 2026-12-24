import { useColorScheme } from 'react-native'

// Paleta da marca Nuvio: azul-marinho (ações e destaques de interface), turquesa/verde (dados e gráficos).
const claro = {
  fundo: '#f3f6fb',
  superficie: '#ffffff',
  texto: '#0a1b3d',
  textoSuave: '#4a5878',
  borda: '#d8e0ee',
  marca: '#0c3a86',
  marcaForte: '#082a63',
  marcaSobre: '#ffffff',
  /** Cor dos dados: linhas, barras e marcadores dos gráficos. */
  destaque: '#0e9384',
  erro: '#b42318',
  ok: '#067647',
  alerta: '#b54708',
  avisoFundo: '#fff4e5',
}

const escuro: typeof claro = {
  fundo: '#06142e',
  superficie: '#0d2147',
  texto: '#e8f0ff',
  textoSuave: '#9fb2d6',
  borda: '#1d3768',
  marca: '#4da3ff',
  marcaForte: '#8cc4ff',
  marcaSobre: '#041634',
  destaque: '#3fe0c4',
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
