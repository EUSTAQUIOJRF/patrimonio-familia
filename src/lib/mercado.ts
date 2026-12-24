import { supabase } from './supabase'
import { API_BASE } from './plataforma'

export interface CotacaoVivo {
  preco: number
  anterior: number | null
  variacaoPct: number | null
  moeda: string
  hora: string | null
  serie: number[]
  erro?: undefined
}
export interface CotacaoErro {
  erro: string
}
export type RespostaCotacao = CotacaoVivo | CotacaoErro

export interface Noticia {
  titulo: string
  link: string
  fonte: string
  data: string | null
  /** BR = imprensa brasileira; EXT = imprensa estrangeira. */
  origem: 'BR' | 'EXT'
  /** Ticker a que a notícia se refere; null = mercado em geral. */
  ativo: string | null
}

async function chamar<T>(rota: string, params: Record<string, string>): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sessão expirada. Entre de novo.')
  const q = new URLSearchParams(params).toString()
  const r = await fetch(`${API_BASE}/.netlify/functions/${rota}?${q}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(20000),
  })
  const tipo = r.headers.get('content-type') ?? ''
  if (!tipo.includes('json')) {
    throw new Error('Serviço de cotações indisponível (as funções da Netlify ainda não foram publicadas?).')
  }
  const corpo = (await r.json()) as T & { erro?: string }
  if (!r.ok) throw new Error(corpo.erro ?? `Erro ${r.status}`)
  return corpo
}

export async function buscarCotacoes(simbolos: string[]): Promise<Record<string, RespostaCotacao>> {
  const r = await chamar<{ cotacoes: Record<string, RespostaCotacao> }>('cotacao', { s: simbolos.join(',') })
  return r.cotacoes
}

export async function buscarNoticias(simbolos: string[], geral: boolean): Promise<Noticia[]> {
  const r = await chamar<{ noticias: Noticia[] }>('noticias', {
    s: simbolos.join(','),
    geral: geral ? '1' : '0',
  })
  return r.noticias
}

export interface Desempenho {
  preco: number
  moeda: string
  serie: { d: string; v: number }[]
  ret1m: number | null
  ret6m: number | null
  ret12m: number | null
  retAno: number | null
  min52: number
  max52: number
  vol: number
  erro?: undefined
}

export interface Fundamentos {
  fonte: string | null
  indicadores?: Record<string, number | null>
  erro?: string
}

export interface DadosComparacao {
  desempenho: Desempenho | { erro: string }
  fundamentos: Fundamentos
}

export async function buscarComparacao(
  itens: { simbolo: string; classe: string }[],
): Promise<Record<string, DadosComparacao>> {
  const r = await chamar<{ itens: Record<string, DadosComparacao> }>('comparar', {
    i: itens.map((x) => `${x.simbolo}|${x.classe}`).join(','),
  })
  return r.itens
}

export interface ResultadoBusca {
  simbolo: string
  nome: string
  tipo: string
  bolsa: string
}

export async function buscarAtivos(texto: string): Promise<ResultadoBusca[]> {
  const r = await chamar<{ resultados: ResultadoBusca[] }>('buscar', { q: texto })
  return r.resultados
}
