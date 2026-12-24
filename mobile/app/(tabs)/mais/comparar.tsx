import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useAtivos } from '../../../../src/contexts/AtivosContext'
import { ROTULO_CLASSE_UM, ehManual } from '../../../../src/lib/ativos'
import { candidatoDeResultado, candidatoDeTexto, type Candidato } from '../../../../src/lib/busca'
import { formatarMoeda, type Moeda } from '../../../../src/lib/formato'
import { GRUPOS, INDICADORES, formatarIndicador, melhoresDaLinha, normalizarBase100 } from '../../../../src/lib/indicadores'
import { buscarAtivos, buscarComparacao, type DadosComparacao, type Desempenho, type ResultadoBusca } from '../../../../src/lib/mercado'
import type { ClasseAtivo } from '../../../../src/lib/tipos'
import GraficoComparacao, { type SerieComparada } from '../../../src/components/GraficoComparacao'
import TabelaComparativa, { type LinhaTabela } from '../../../src/components/TabelaComparativa'
import { Aviso, Botao, Campo, Cartao, Tela, Texto } from '../../../src/components/ui'
import { useCores } from '../../../src/tema/cores'

const MAX = 5
const CHAVE = 'pf:comparar'
const CHAVE_EXTRAS = 'pf:comparar-extras'

interface Opcao {
  id: string
  ticker: string
  classe: ClasseAtivo
  moeda: Moeda
  simbolo_cotacao: string
  extra: boolean
}

const pct = (v: number | null) =>
  v === null ? '—' : `${v > 0 ? '▲ +' : v < 0 ? '▼ ' : ''}${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`

const temDesempenho = (d: DadosComparacao['desempenho']): d is Desempenho => d.erro === undefined

export default function Comparar() {
  const { ativos, favoritos, carregando, erro } = useAtivos()
  const c = useCores()
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [extras, setExtras] = useState<Opcao[]>([])
  const [consulta, setConsulta] = useState('')
  const [resultados, setResultados] = useState<ResultadoBusca[] | null>(null)
  const [procurando, setProcurando] = useState(false)
  const [msgBusca, setMsgBusca] = useState<string | null>(null)
  const [dados, setDados] = useState<Record<string, DadosComparacao> | null>(null)
  const [comparados, setComparados] = useState<string[]>([])
  const [buscando, setBuscando] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  // Lembra a escolha no aparelho.
  useEffect(() => {
    void (async () => {
      try {
        const [e, x] = await Promise.all([AsyncStorage.getItem(CHAVE), AsyncStorage.getItem(CHAVE_EXTRAS)])
        const ids = JSON.parse(e ?? '[]') as unknown
        if (Array.isArray(ids)) setEscolhidos(ids.filter((v): v is string => typeof v === 'string'))
        const ex = JSON.parse(x ?? '[]') as unknown
        if (Array.isArray(ex)) {
          setExtras(
            ex.flatMap((o: Partial<Opcao>) =>
              typeof o?.id === 'string' && typeof o.simbolo_cotacao === 'string' && typeof o.ticker === 'string' && o.classe && o.moeda
                ? [{ id: o.id, ticker: o.ticker, classe: o.classe, moeda: o.moeda, simbolo_cotacao: o.simbolo_cotacao, extra: true }]
                : [],
            ),
          )
        }
      } catch {
        /* sem armazenamento: começa vazio */
      }
    })()
  }, [])
  const guardar = (chave: string, valor: unknown) => void AsyncStorage.setItem(chave, JSON.stringify(valor)).catch(() => {})

  const ordenados = useMemo<Opcao[]>(() => {
    const fav = new Set(favoritos.map((f) => f.ativo_id))
    const proprios = ativos
      .filter((a) => !ehManual(a.classe))
      .sort((a, b) => Number(fav.has(b.id)) - Number(fav.has(a.id)) || a.ticker.localeCompare(b.ticker))
      .map((a) => ({ id: a.id, ticker: a.ticker, classe: a.classe, moeda: a.moeda, simbolo_cotacao: a.simbolo_cotacao, extra: false }))
    const codigos = new Set(proprios.map((a) => a.simbolo_cotacao))
    return [...proprios, ...extras.filter((e) => !codigos.has(e.simbolo_cotacao))]
  }, [ativos, favoritos, extras])
  const mapa = useMemo(() => new Map(ordenados.map((a) => [a.id, a])), [ordenados])
  const validos = escolhidos.filter((id) => mapa.has(id))

  function alternar(id: string) {
    setMsg(null)
    const novo = escolhidos.includes(id) ? escolhidos.filter((x) => x !== id) : escolhidos.length >= MAX ? escolhidos : [...escolhidos, id]
    setEscolhidos(novo)
    guardar(CHAVE, novo)
  }

  function adicionarExtra(cand: Candidato) {
    setMsgBusca(null)
    const jaTem = ordenados.find((o) => o.simbolo_cotacao === cand.simbolo_cotacao)
    const opcao: Opcao = jaTem ?? { id: `x:${cand.simbolo_cotacao}`, ...cand, extra: true }
    if (!jaTem) {
      const novos = [...extras, opcao]
      setExtras(novos)
      guardar(CHAVE_EXTRAS, novos)
    }
    if (escolhidos.includes(opcao.id)) return setMsgBusca(`${opcao.ticker} já está na comparação.`)
    if (escolhidos.length >= MAX) return setMsgBusca(`Já há ${MAX} ativos marcados. Desmarque um para incluir ${opcao.ticker}.`)
    const novo = [...escolhidos, opcao.id]
    setEscolhidos(novo)
    guardar(CHAVE, novo)
  }

  function removerExtra(id: string) {
    const novos = extras.filter((e) => e.id !== id)
    setExtras(novos)
    guardar(CHAVE_EXTRAS, novos)
    const novo = escolhidos.filter((x) => x !== id)
    setEscolhidos(novo)
    guardar(CHAVE, novo)
  }

  async function procurar() {
    const q = consulta.trim()
    if (q.length < 2) return setMsgBusca('Digite pelo menos 2 letras (nome ou código).')
    setProcurando(true)
    setMsgBusca(null)
    try {
      const r = await buscarAtivos(q)
      setResultados(r)
      if (r.length === 0) setMsgBusca('Nada encontrado. Se você sabe o código, use "Usar o código digitado".')
    } catch (e) {
      setResultados(null)
      setMsgBusca(`${e instanceof Error ? e.message : String(e)} Você ainda pode usar o código digitado.`)
    } finally {
      setProcurando(false)
    }
  }
  const candidatoDigitado = candidatoDeTexto(consulta)

  async function comparar() {
    if (validos.length < 2) return setMsg('Escolha pelo menos 2 ativos.')
    setBuscando(true)
    setMsg(null)
    try {
      const lista = validos.map((id) => mapa.get(id)!)
      const r = await buscarComparacao(lista.map((a) => ({ simbolo: a.simbolo_cotacao, classe: a.classe })))
      setDados(r)
      setComparados(validos)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBuscando(false)
    }
  }

  const colunas = useMemo(
    () =>
      comparados.flatMap((id, i) => {
        const a = mapa.get(id)
        const d = a ? dados?.[a.simbolo_cotacao] : undefined
        return a && d ? [{ a, d, cor: c.categorias[i] }] : []
      }),
    [comparados, mapa, dados, c.categorias],
  )

  const series: SerieComparada[] = colunas.flatMap((col) =>
    temDesempenho(col.d.desempenho) ? [{ id: col.a.id, nome: col.a.ticker, cor: col.cor, pontos: normalizarBase100(col.d.desempenho.serie) }] : [],
  )

  if (carregando && ativos.length === 0) {
    return (
      <Tela>
        <Texto suave>Carregando…</Texto>
      </Tela>
    )
  }
  if (erro) {
    return (
      <Tela>
        <Cartao>
          <Texto negrito>Não foi possível carregar os dados</Texto>
          <Aviso erro>{erro}</Aviso>
        </Cartao>
      </Tela>
    )
  }

  const tabCols = colunas.map((col) => ({ id: col.a.id, titulo: col.a.ticker, cor: col.cor }))

  const linhasDesempenho: LinhaTabela[] = (() => {
    const defs: { rotulo: string; valor: (d: Desempenho) => number | null; tipo: 'pct' | 'vol' }[] = [
      { rotulo: 'Variação em 1 mês', valor: (d) => d.ret1m, tipo: 'pct' },
      { rotulo: 'Variação em 6 meses', valor: (d) => d.ret6m, tipo: 'pct' },
      { rotulo: 'Variação em 12 meses', valor: (d) => d.ret12m, tipo: 'pct' },
      { rotulo: 'Variação no ano', valor: (d) => d.retAno, tipo: 'pct' },
      { rotulo: 'Volatilidade (ao ano)', valor: (d) => d.vol, tipo: 'vol' },
    ]
    const linhas: LinhaTabela[] = [
      {
        chave: 'preco',
        rotulo: 'Preço',
        celulas: colunas.map((col) => ({ texto: temDesempenho(col.d.desempenho) ? formatarMoeda(col.d.desempenho.preco, col.a.moeda) : 'sem dados' })),
      },
    ]
    for (const l of defs) {
      const valores = colunas.map((col) => (temDesempenho(col.d.desempenho) ? l.valor(col.d.desempenho) : null))
      const melhores = melhoresDaLinha(valores, l.tipo === 'vol' ? 'menor' : 'maior')
      linhas.push({
        chave: l.rotulo,
        rotulo: l.rotulo,
        celulas: valores.map((v, i) => ({
          texto: l.tipo === 'vol' ? (v === null ? '—' : `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`) : pct(v),
          melhor: melhores.has(i),
        })),
      })
    }
    linhas.push({
      chave: 'faixa52',
      rotulo: 'Mín – máx. 52 semanas',
      celulas: colunas.map((col) => ({
        texto: temDesempenho(col.d.desempenho) ? `${formatarMoeda(col.d.desempenho.min52, col.a.moeda)} – ${formatarMoeda(col.d.desempenho.max52, col.a.moeda)}` : '—',
      })),
    })
    return linhas
  })()

  const linhasFundamentos: LinhaTabela[] = (() => {
    const linhas: LinhaTabela[] = [
      {
        chave: 'fonte',
        rotulo: 'Fonte',
        celulas: colunas.map((col) => ({ texto: col.d.fundamentos.indicadores ? (col.d.fundamentos.fonte ?? '—') : (col.d.fundamentos.erro ?? 'indisponível') })),
      },
    ]
    for (const grupo of GRUPOS) {
      const defs = INDICADORES.filter((d) => d.grupo === grupo).filter((d) => colunas.some((col) => col.d.fundamentos.indicadores?.[d.chave] != null))
      if (defs.length === 0) continue
      linhas.push({ chave: `g-${grupo}`, rotulo: grupo, grupo: true })
      for (const def of defs) {
        const valores = colunas.map((col) => col.d.fundamentos.indicadores?.[def.chave] ?? null)
        const melhores = melhoresDaLinha(valores, def.melhor)
        linhas.push({ chave: def.chave, rotulo: def.rotulo, celulas: valores.map((v, i) => ({ texto: formatarIndicador(v, def.tipo), melhor: melhores.has(i) })) })
      }
    }
    return linhas
  })()

  return (
    <Tela>
      <Cartao>
        <Texto negrito>{`Escolha de 2 a ${MAX} ativos`}</Texto>
        {ordenados.length === 0 ? (
          <Texto suave>Você ainda não tem ativos cadastrados. Use a busca abaixo para procurar qualquer ativo.</Texto>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ordenados.map((a) => {
              const marcado = escolhidos.includes(a.id)
              const cheio = !marcado && escolhidos.length >= MAX
              return (
                <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Pressable
                    onPress={() => alternar(a.id)}
                    disabled={cheio}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: marcado, disabled: cheio }}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: marcado ? c.marca : c.borda,
                      backgroundColor: marcado ? c.marca : c.superficie,
                      opacity: cheio ? 0.45 : 1,
                    }}
                  >
                    <Text style={{ color: marcado ? c.marcaSobre : c.texto, fontWeight: '700', fontSize: 14 }}>
                      {a.ticker} <Text style={{ fontWeight: '400', fontSize: 11 }}>{a.extra ? 'da busca' : ROTULO_CLASSE_UM[a.classe]}</Text>
                    </Text>
                  </Pressable>
                  {a.extra && (
                    <Pressable onPress={() => removerExtra(a.id)} accessibilityRole="button" accessibilityLabel={`Tirar ${a.ticker} da lista`} hitSlop={8} style={{ paddingHorizontal: 8 }}>
                      <Text style={{ color: c.textoSuave, fontSize: 20 }}>×</Text>
                    </Pressable>
                  )}
                </View>
              )
            })}
          </View>
        )}
        {msg && <Aviso erro>{msg}</Aviso>}
        <Botao titulo={buscando ? 'Buscando dados…' : `Comparar ${validos.length || ''}`.trim()} aoPressionar={() => void comparar()} carregando={buscando} desativado={validos.length < 2} />
        <Texto pequeno suave>Os dados vêm de fontes gratuitas (Yahoo Finanças, Fundamentus e Finnhub) e podem ter atraso ou erro. Confirme antes de decidir.</Texto>
      </Cartao>

      <Cartao>
        <Texto negrito>Procurar outro ativo</Texto>
        <Texto pequeno suave>Busque por nome ou código (ex.: "banco do brasil", WEGE3, MSFT, BTC). O ativo entra só na comparação; não é cadastrado na sua carteira.</Texto>
        <Campo rotulo="Nome ou código do ativo" value={consulta} onChangeText={setConsulta} autoCorrect={false} returnKeyType="search" onSubmitEditing={() => void procurar()} />
        <Botao titulo="Buscar" secundario aoPressionar={() => void procurar()} carregando={procurando} />
        {candidatoDigitado && (
          <Pressable onPress={() => adicionarExtra(candidatoDigitado)} accessibilityRole="button" hitSlop={8}>
            <Text style={{ color: c.marca, fontWeight: '700' }}>{`Usar o código digitado: ${candidatoDigitado.simbolo_cotacao}`}</Text>
          </Pressable>
        )}
        {msgBusca && <Aviso>{msgBusca}</Aviso>}
        {resultados?.map((r, i) => {
          const cand = candidatoDeResultado(r.simbolo, r.tipo)
          return (
            <View key={r.simbolo} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: i === 0 ? 0 : 10, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.borda }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.texto, fontWeight: '800' }}>
                  {r.simbolo} <Text style={{ color: c.textoSuave, fontWeight: '600', fontSize: 12 }}>{ROTULO_CLASSE_UM[cand.classe]}</Text>
                </Text>
                <Text style={{ color: c.textoSuave, fontSize: 13 }}>{`${r.nome}${r.bolsa ? ` · ${r.bolsa}` : ''}`}</Text>
              </View>
              <Pressable onPress={() => adicionarExtra(cand)} accessibilityRole="button" accessibilityLabel={`Adicionar ${r.simbolo}`} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: c.marca }}>
                <Text style={{ color: c.marca, fontWeight: '700' }}>Adicionar</Text>
              </Pressable>
            </View>
          )
        })}
      </Cartao>

      {dados && colunas.length > 0 && (
        <>
          <Cartao>
            <Texto negrito>Preço em 12 meses</Texto>
            <GraficoComparacao series={series} />
          </Cartao>
          <Cartao>
            <Texto negrito>Desempenho</Texto>
            <TabelaComparativa colunas={tabCols} linhas={linhasDesempenho} />
            <Texto pequeno suave>★ marca o melhor valor da linha (para volatilidade, o menor).</Texto>
          </Cartao>
          <Cartao>
            <Texto negrito>Indicadores fundamentalistas</Texto>
            <TabelaComparativa colunas={tabCols} linhas={linhasFundamentos} />
            <Texto pequeno suave>
              ★ marca o melhor valor da linha (para P/L, P/VP, EV/EBITDA, dívida e vacância, o menor; para os demais, o maior). Prejuízo (P/L negativo) não concorre. Cada tipo de ativo tem indicadores diferentes, então a comparação entre ações e FIIs é limitada. ETFs, BDRs e criptos não têm indicadores fundamentalistas nesta versão.
            </Texto>
          </Cartao>
        </>
      )}
    </Tela>
  )
}
