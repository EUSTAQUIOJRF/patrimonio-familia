import { useColorScheme } from 'react-native'
import { usePreferencias } from '../contexts/PreferenciasContext'

// Marca Nuvio: azul-marinho e turquesa como base, com um espectro vivo (azul, roxo, rosa, laranja)
// para destacar blocos, gráficos e categorias.
const claro = {
  fundo: '#eef2fb',
  superficie: '#ffffff',
  superficie2: '#f4f7fe',
  texto: '#0a1636',
  textoSuave: '#4a5878',
  borda: '#dbe3f3',
  marca: '#1d4ed8',
  marcaForte: '#1e3a8a',
  marcaSobre: '#ffffff',
  /** Cor dos dados (linhas e barras de série única). */
  destaque: '#0b8f80',
  erro: '#b42318',
  ok: '#067647',
  alerta: '#b54708',
  avisoFundo: '#fff1dc',
  sombra: '#1d2a6b',
  /** Fundo do bloco principal (hero): 4 paradas escuras o bastante para texto branco. */
  hero: ['#1d4ed8', '#6d28d9', '#be185d', '#c2410c'] as string[],
  /** Brilhos suaves no fundo da tela. */
  brilho: ['#60a5fa', '#c084fc', '#fb7185'] as string[],
  brilhoOpacidade: 0.28,
  botao: ['#1d4ed8', '#0f766e'] as string[],
  /** Categorias (banco, tipo de ativo…), sempre nesta ordem; texto nunca usa estas cores. */
  categorias: ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#ca8a04', '#059669', '#0891b2', '#dc2626'] as string[],
  barra: '#ffffff',
  barraBorda: '#dbe3f3',
}

const escuro: typeof claro = {
  fundo: '#060a1f',
  superficie: '#101936',
  superficie2: '#162046',
  texto: '#eef3ff',
  textoSuave: '#a3b2d8',
  borda: '#232d5a',
  marca: '#6aa7ff',
  marcaForte: '#a8caff',
  marcaSobre: '#06102e',
  destaque: '#2ee6c8',
  erro: '#fda29b',
  ok: '#6ee7a8',
  alerta: '#fec84b',
  avisoFundo: '#3a2a0a',
  sombra: '#000000',
  hero: ['#1d4ed8', '#6d28d9', '#be185d', '#c2410c'],
  brilho: ['#3b82f6', '#a855f7', '#f43f5e'],
  brilhoOpacidade: 0.3,
  botao: ['#1d4ed8', '#0f766e'],
  categorias: ['#4da3ff', '#a78bfa', '#f472b6', '#fb923c', '#facc15', '#34d399', '#22d3ee', '#f87171'],
  barra: '#101936',
  barraBorda: '#2a3566',
}

export type Cores = typeof claro

export function useEscuro(): boolean {
  const { tema } = usePreferencias()
  const sistema = useColorScheme()
  return tema === 'escuro' || (tema === 'auto' && sistema === 'dark')
}

/** Cores do tema atual: claro, escuro ou o do aparelho (escolha em Ajustes). */
export function useCores(): Cores {
  return useEscuro() ? escuro : claro
}

/** Cor fixa de uma categoria, pelo identificador (a mesma instituição sempre tem a mesma cor). */
export function corDaCategoria(cores: Cores, id: string): string {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return cores.categorias[h % cores.categorias.length]
}

export const RAIO = 20
