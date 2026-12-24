import { carteira } from './ativos.ts'
import { serieMensal } from './calculos.ts'
import type { Moeda } from './formato.ts'
import { mesesEntre, somarMeses } from './proventos.ts'
import type { Ativo, ClasseAtivo, Cotacao, Pessoa, Posicao, Saldo } from './tipos.ts'

/**
 * Cada meta mede só o que ela diz, independente das outras e do patrimônio total:
 * - patrimonio: tudo o que está nos saldos lançados;
 * - moeda: só os saldos lançados naquela moeda (ex.: só o que está em dólar);
 * - classe: só os ativos de um tipo da carteira (ex.: só FIIs);
 * - ativo: só um ativo da carteira (em valor ou em quantidade).
 */
export type TipoMeta = 'patrimonio' | 'ativo' | 'classe' | 'moeda'

export interface Meta {
  id: string
  tipo: TipoMeta
  nome: string | null
  /** null = a Família toda. */
  pessoa_id: string | null
  ativo_id: string | null
  /** Só nas metas de tipo 'classe'. */
  classe: ClasseAtivo | null
  alvo_valor: number | null
  alvo_quantidade: number | null
  moeda_alvo: Moeda
  /** AAAA-MM-DD ou null. */
  prazo: string | null
}

export type Situacao = 'atingida' | 'no_ritmo' | 'atrasada' | 'acompanhando' | 'sem_prazo'

export interface Avaliacao {
  atual: number
  alvo: number
  /** Progresso de 0 a 100 (limitado). */
  pct: number
  falta: number
  situacao: Situacao
  /** Meses entre o mês atual e o do prazo (0 se vencido); null sem prazo. */
  mesesRestantes: number | null
  /** Quanto precisa avançar por mês para chegar no prazo; null sem prazo ou prazo vencido. */
  aporteMensal: number | null
  /** Meses até chegar mantendo o ritmo dos últimos meses; null se não há ritmo positivo. */
  previsaoMeses: number | null
  /** Mês previsto (AAAA-MM-01) mantendo o ritmo; null se não há previsão. */
  previsaoMes: string | null
}

/** Meses do mês atual até o mês do prazo (mínimo 0). `hojeMes` = AAAA-MM-01. */
export function mesesAte(prazo: string, hojeMes: string): number {
  return Math.max(0, mesesEntre(hojeMes, `${prazo.slice(0, 7)}-01`))
}

/**
 * Ritmo médio de crescimento por mês, medido nos últimos `janela` meses da série
 * (média simples: (último - valor de `janela` meses atrás) / meses). null com menos de 2 pontos.
 */
export function ritmoMensal(serie: readonly number[], janela = 6): number | null {
  const n = serie.length
  if (n < 2) return null
  const k = Math.min(janela, n - 1)
  return (serie[n - 1] - serie[n - 1 - k]) / k
}

const LIMITE_PREVISAO = 600 // 50 anos: além disso a previsão não tem sentido

export function avaliar(
  atual: number,
  alvo: number,
  ritmo: number | null,
  prazo: string | null,
  hojeMes: string,
): Avaliacao {
  const falta = Math.max(0, alvo - atual)
  const pct = alvo > 0 ? Math.min(100, Math.max(0, (atual / alvo) * 100)) : 0
  const mesesRestantes = prazo ? mesesAte(prazo, hojeMes) : null

  let previsaoMeses: number | null = null
  if (falta > 0 && ritmo !== null && ritmo > 0) {
    const m = Math.ceil(falta / ritmo)
    if (m <= LIMITE_PREVISAO) previsaoMeses = m
  }
  const previsaoMes = previsaoMeses !== null ? somarMeses(hojeMes, previsaoMeses) : null
  const aporteMensal =
    mesesRestantes !== null && mesesRestantes > 0 && falta > 0 ? falta / mesesRestantes : null

  let situacao: Situacao
  if (falta === 0) situacao = 'atingida'
  else if (mesesRestantes === null) situacao = 'sem_prazo'
  else if (mesesRestantes === 0) situacao = 'atrasada'
  else if (ritmo === null) situacao = 'acompanhando'
  else situacao = previsaoMeses !== null && previsaoMeses <= mesesRestantes ? 'no_ritmo' : 'atrasada'

  return { atual, alvo, pct, falta, situacao, mesesRestantes, aporteMensal, previsaoMeses, previsaoMes }
}

export interface DadosDeMetas {
  pessoas: readonly Pessoa[]
  saldos: readonly Saldo[]
  ativos: readonly Ativo[]
  posicoes: readonly Posicao[]
  cotacoes: ReadonlyMap<string, Cotacao>
  /** Cotação do dólar de hoje; null se indisponível. */
  taxa: number | null
  /** AAAA-MM-01 do mês atual. */
  hojeMes: string
}

export interface AndamentoMeta {
  av: Avaliacao
  formato: 'dinheiro' | 'quantidade'
  /** Ritmo mensal (só metas medidas pelos saldos mensais). */
  ritmo: number | null
  semDados: boolean
}

/** Calcula o andamento de uma meta, usando só os dados que ela mede. */
export function andamentoMeta(m: Meta, d: DadosDeMetas): AndamentoMeta {
  const membros = d.pessoas.filter((p) => p.entra_na_familia).map((p) => p.id)
  const ids = new Set(m.pessoa_id === null ? membros : [m.pessoa_id])
  const cambio = d.taxa ?? 1

  if (m.tipo === 'patrimonio' || m.tipo === 'moeda') {
    // Meta de moeda: só entram os saldos lançados nessa moeda. Em cada saldo, o valor
    // original da moeda dele é exato, então o resultado não depende do câmbio.
    const base = m.tipo === 'moeda' ? d.saldos.filter((s) => s.moeda === m.moeda_alvo) : d.saldos
    const pontos = serieMensal(base, ids, d.taxa === null ? 'epoca' : 'hoje', cambio)
    const serie = pontos.map((p) => (m.moeda_alvo === 'BRL' ? p.brl : p.usd))
    const ritmo = ritmoMensal(serie)
    const atual = serie.length ? serie[serie.length - 1] : 0
    return {
      av: avaliar(atual, m.alvo_valor ?? 0, ritmo, m.prazo, d.hojeMes),
      formato: 'dinheiro',
      ritmo,
      semDados: serie.length === 0,
    }
  }

  const linhas = carteira(d.posicoes, d.ativos, d.cotacoes, ids, cambio).linhas
  if (m.tipo === 'classe') {
    const doTipo = linhas.filter((l) => l.classe === m.classe)
    const atual = doTipo.reduce((a, l) => a + (m.moeda_alvo === 'BRL' ? l.brl : l.usd), 0)
    return { av: avaliar(atual, m.alvo_valor ?? 0, null, m.prazo, d.hojeMes), formato: 'dinheiro', ritmo: null, semDados: false }
  }

  const linha = linhas.find((l) => l.ativoId === m.ativo_id)
  if (m.alvo_quantidade !== null) {
    const atual = linha ? linha.quantidade : 0
    return { av: avaliar(atual, m.alvo_quantidade, null, m.prazo, d.hojeMes), formato: 'quantidade', ritmo: null, semDados: false }
  }
  const atual = linha ? (m.moeda_alvo === 'BRL' ? linha.brl : linha.usd) : 0
  return { av: avaliar(atual, m.alvo_valor ?? 0, null, m.prazo, d.hojeMes), formato: 'dinheiro', ritmo: null, semDados: false }
}
