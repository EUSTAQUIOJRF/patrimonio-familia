import { useEffect, useMemo, useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { useAtivos } from '../../../../src/contexts/AtivosContext'
import { formatarVariacao, tempoRelativo } from '../../../../src/lib/apresentacao'
import { CLASSES, ROTULO_CLASSE_UM, ehManual, moedaPadrao, simboloPadrao } from '../../../../src/lib/ativos'
import { formatarMoeda, type Moeda } from '../../../../src/lib/formato'
import { buscarNoticias, type Noticia } from '../../../../src/lib/mercado'
import { planoDoUsuario, temRecurso } from '../../../../src/lib/planos'
import type { ClasseAtivo } from '../../../../src/lib/tipos'
import { useCotacoesAoVivo } from '../../../../src/lib/useAoVivo'
import { Abas, Aviso, Botao, Campo, Cartao, Seletor, Tela, Texto } from '../../../src/components/ui'
import Sparkline from '../../../src/components/Sparkline'
import { supabase } from '../../../src/plataforma/supabase'
import { corDaCategoria, useCores } from '../../../src/tema/cores'

const NOVO = '__novo__'
const GERAL = '__geral__'
const TODOS = '__todos__'

const MOEDAS: { id: Moeda; nome: string }[] = [
  { id: 'BRL', nome: 'Real (R$)' },
  { id: 'USD', nome: 'Dólar (US$)' },
]

const hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

export default function Favoritos() {
  const { ativos, favoritos, grupos, gruposDisponiveis, avisoFavoritos, cotacoes, carregando, erro, recarregar } = useAtivos()
  const c = useCores()
  const [atualizando, setAtualizando] = useState(false)

  const [grupoSel, setGrupoSel] = useState(TODOS)
  const grupo = grupos.find((g) => g.id === grupoSel) ?? null
  // se o grupo selecionado deixou de existir (apagado), volta para "Todos"
  const grupoAtual = grupo?.id ?? TODOS

  const lista = useMemo(() => {
    const mapa = new Map(ativos.map((a) => [a.id, a]))
    const ids = grupo ? grupo.ativos : favoritos.map((f) => f.ativo_id)
    return ids.flatMap((id) => {
      const a = mapa.get(id)
      return a ? [a] : []
    })
  }, [ativos, favoritos, grupo])
  const simbolos = useMemo(() => lista.filter((a) => !ehManual(a.classe)).map((a) => a.simbolo_cotacao), [lista])
  const vivo = useCotacoesAoVivo(simbolos)

  // adicionar
  const [escolha, setEscolha] = useState('')
  const [listaAberta, setListaAberta] = useState(false)
  const [ticker, setTicker] = useState('')
  const [classe, setClasse] = useState<ClasseAtivo>('acao')
  const [moeda, setMoeda] = useState<Moeda>('BRL')
  const [simbolo, setSimbolo] = useState('')
  const [simboloMexido, setSimboloMexido] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [tirar, setTirar] = useState<string | null>(null)

  const jaFavoritos = useMemo(() => new Set(favoritos.map((f) => f.ativo_id)), [favoritos])
  const jaNoGrupo = useMemo(() => new Set(grupo?.ativos ?? []), [grupo])
  const disponiveis = ativos.filter((a) => !(grupo ? jaNoGrupo.has(a.id) : jaFavoritos.has(a.id)) && !ehManual(a.classe))

  // grupos: criar, renomear, apagar
  const [editandoGrupo, setEditandoGrupo] = useState<'novo' | 'renomear' | null>(null)
  const [nomeGrupo, setNomeGrupo] = useState('')
  const [apagarGrupo, setApagarGrupo] = useState(false)

  async function salvarGrupo() {
    setMsg(null)
    const nome = nomeGrupo.trim()
    if (!nome) return setMsg('Dê um nome ao grupo.')
    if (nome.length > 40) return setMsg('Use até 40 letras no nome do grupo.')
    if (grupos.some((g) => g.id !== grupo?.id && g.nome.toLowerCase() === nome.toLowerCase())) return setMsg('Já existe um grupo com esse nome.')
    setSalvando(true)
    try {
      if (editandoGrupo === 'renomear' && grupo) {
        const { error } = await supabase.from('grupos_favoritos').update({ nome }).eq('id', grupo.id)
        if (error) throw new Error(error.message)
      } else {
        const { data, error } = await supabase.from('grupos_favoritos').insert({ nome, ordem: grupos.length }).select('id').single()
        if (error) throw new Error(error.message)
        setGrupoSel(data.id as string)
      }
      await recarregar()
      setEditandoGrupo(null)
      setNomeGrupo('')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err))
    } finally {
      setSalvando(false)
    }
  }

  async function excluirGrupo() {
    if (!grupo) return
    setApagarGrupo(false)
    const { error } = await supabase.from('grupos_favoritos').delete().eq('id', grupo.id)
    if (error) return setMsg(error.message)
    setGrupoSel(TODOS)
    await recarregar()
  }
  const simboloAuto = simboloPadrao(ticker || 'TICKER', classe)
  const escolhido = ativos.find((a) => a.id === escolha)

  async function adicionar() {
    setMsg(null)
    setSalvando(true)
    try {
      let id = escolha
      if (escolha === NOVO) {
        const t = ticker.trim().toUpperCase()
        if (!t) throw new Error('Informe o código do ativo (ex.: WEGE3, MSFT, ETH).')
        const cod = (simboloMexido ? simbolo : simboloAuto).trim()
        const { data, error } = await supabase.from('ativos').insert({ ticker: t, classe, moeda, simbolo_cotacao: cod }).select('id').single()
        if (error) throw new Error(error.message.toLowerCase().includes('duplicate') ? `${t} já está cadastrado. Escolha-o na lista.` : error.message)
        id = data.id as string
      }
      if (!id) throw new Error('Escolha um ativo.')
      if (!jaFavoritos.has(id)) {
        const { error } = await supabase.from('favoritos').insert({ ativo_id: id, ordem: favoritos.length })
        if (error) throw new Error(error.message)
      }
      if (grupo) {
        const { error } = await supabase.from('grupo_ativos').insert({ grupo_id: grupo.id, ativo_id: id, ordem: grupo.ativos.length })
        if (error) throw new Error(error.message)
      }
      await recarregar()
      setEscolha('')
      setTicker('')
      setSimbolo('')
      setSimboloMexido(false)
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err))
    } finally {
      setSalvando(false)
    }
  }

  async function remover(ativoId: string) {
    setTirar(null)
    // dentro de um grupo, o × só tira do grupo; em "Todos", tira dos favoritos (e de todos os grupos)
    const { error } = grupo
      ? await supabase.from('grupo_ativos').delete().eq('grupo_id', grupo.id).eq('ativo_id', ativoId)
      : await supabase.from('favoritos').delete().eq('ativo_id', ativoId)
    if (error) return setMsg(error.message)
    await recarregar()
  }

  // notícias
  const [noticias, setNoticias] = useState<Noticia[]>([])
  const [carregandoNoticias, setCarregandoNoticias] = useState(false)
  const [erroNoticias, setErroNoticias] = useState<string | null>(null)
  const [filtroOrigem, setFiltroOrigem] = useState<'todas' | 'BR' | 'EXT'>('todas')
  const [filtroAtivo, setFiltroAtivo] = useState(TODOS)
  const [agora, setAgora] = useState(() => Date.now())
  const chaveNoticias = lista.map((a) => a.simbolo_cotacao).join(',')

  useEffect(() => {
    let cancelado = false
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCarregandoNoticias(true)
    buscarNoticias(chaveNoticias ? chaveNoticias.split(',') : [], true)
      .then((n) => {
        if (cancelado) return
        setNoticias(n)
        setErroNoticias(null)
        setAgora(Date.now())
      })
      .catch((e: unknown) => {
        if (!cancelado) setErroNoticias(e instanceof Error ? e.message : String(e))
      })
      .finally(() => {
        if (!cancelado) setCarregandoNoticias(false)
      })
    return () => {
      cancelado = true
    }
  }, [chaveNoticias])

  const nomePorSimbolo = useMemo(() => new Map(lista.map((a) => [a.simbolo_cotacao, a.ticker])), [lista])
  const visiveis = noticias.filter((n) => {
    if (filtroOrigem !== 'todas' && n.origem !== filtroOrigem) return false
    if (filtroAtivo === TODOS) return true
    if (filtroAtivo === GERAL) return n.ativo === null
    return n.ativo === filtroAtivo
  })

  async function atualizar() {
    setAtualizando(true)
    await Promise.all([recarregar(), vivo.atualizar()])
    setAtualizando(false)
  }

  if (!temRecurso(planoDoUsuario(), 'favoritos')) {
    return (
      <Tela>
        <Cartao>
          <Texto negrito>Favoritos faz parte do plano Premium</Texto>
          <Texto suave>Acompanhe cotações e notícias dos ativos que você escolher, organizados em grupos.</Texto>
        </Cartao>
      </Tela>
    )
  }
  if (carregando && ativos.length === 0) {
    return (
      <Tela>
        <Texto suave>Carregando…</Texto>
      </Tela>
    )
  }
  if (erro) {
    return (
      <Tela aoAtualizar={() => void atualizar()} atualizando={atualizando}>
        <Cartao>
          <Texto negrito>Não foi possível carregar os dados</Texto>
          <Aviso erro>{erro}</Aviso>
        </Cartao>
      </Tela>
    )
  }

  const suave = { color: c.textoSuave, fontSize: 13 }

  return (
    <Tela aoAtualizar={() => void atualizar()} atualizando={atualizando}>
      {avisoFavoritos && <Aviso erro>{avisoFavoritos}</Aviso>}

      {gruposDisponiveis ? (
        <Cartao>
          <Texto negrito>Grupos</Texto>
          <Abas
            itens={[{ id: TODOS, nome: 'Todos' }, ...grupos.map((g) => ({ id: g.id, nome: g.nome }))]}
            valor={grupoAtual}
            aoMudar={(id) => {
              setGrupoSel(id)
              setEscolha('')
              setListaAberta(false)
              setEditandoGrupo(null)
              setApagarGrupo(false)
              setTirar(null)
              setMsg(null)
            }}
          />
          {editandoGrupo ? (
            <View style={{ gap: 8 }}>
              <Campo rotulo={editandoGrupo === 'novo' ? 'Nome do novo grupo' : 'Novo nome do grupo'} value={nomeGrupo} onChangeText={setNomeGrupo} placeholder="Ex.: Dividendos, Para comprar" maxLength={40} autoFocus />
              {msg && <Aviso erro>{msg}</Aviso>}
              <Botao titulo={editandoGrupo === 'novo' ? 'Criar grupo' : 'Salvar nome'} aoPressionar={() => void salvarGrupo()} carregando={salvando} />
              <Botao titulo="Cancelar" secundario aoPressionar={() => { setEditandoGrupo(null); setMsg(null) }} />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 18, flexWrap: 'wrap' }}>
              <Pressable onPress={() => { setNomeGrupo(''); setMsg(null); setEditandoGrupo('novo') }} accessibilityRole="button" hitSlop={8}>
                <Text style={{ color: c.marca, fontWeight: '700' }}>＋ Novo grupo</Text>
              </Pressable>
              {grupo && (
                <>
                  <Pressable onPress={() => { setNomeGrupo(grupo.nome); setMsg(null); setEditandoGrupo('renomear') }} accessibilityRole="button" hitSlop={8}>
                    <Text style={{ color: c.marca, fontWeight: '700' }}>Renomear</Text>
                  </Pressable>
                  <Pressable onPress={() => setApagarGrupo((v) => !v)} accessibilityRole="button" hitSlop={8}>
                    <Text style={{ color: c.erro, fontWeight: '700' }}>Excluir grupo</Text>
                  </Pressable>
                </>
              )}
            </View>
          )}
          {apagarGrupo && grupo && (
            <View style={{ gap: 8 }}>
              <Aviso>{`Excluir o grupo "${grupo.nome}"? Os ativos continuam nos favoritos e na carteira; só o grupo some.`}</Aviso>
              <Botao titulo="Sim, excluir grupo" aoPressionar={() => void excluirGrupo()} />
              <Botao titulo="Não" secundario aoPressionar={() => setApagarGrupo(false)} />
            </View>
          )}
        </Cartao>
      ) : (
        favoritos.length > 0 && <Aviso>Para criar grupos de favoritos, rode o arquivo supabase/08_grupos_favoritos.sql no SQL Editor do Supabase.</Aviso>
      )}

      <Cartao>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Texto negrito>{grupo ? `Cotações · ${grupo.nome}` : 'Cotações'}</Texto>
          <Pressable onPress={() => void vivo.atualizar()} disabled={vivo.carregando || lista.length === 0} accessibilityRole="button" hitSlop={10}>
            <Text style={{ color: c.marca, fontWeight: '700' }}>{vivo.carregando ? 'Atualizando…' : 'Atualizar agora'}</Text>
          </Pressable>
        </View>
        <Texto pequeno suave>
          {`Atualiza sozinha a cada minuto com a tela aberta. As bolsas podem ter atraso de até cerca de 15 minutos.${vivo.atualizadoEm ? ` Última atualização às ${hora(vivo.atualizadoEm)}.` : ''}`}
        </Texto>
        {vivo.erro && <Aviso>{`${vivo.erro} Mostrando o último preço salvo, quando houver.`}</Aviso>}

        {lista.length === 0 ? (
          <Texto suave>{grupo ? 'Este grupo está vazio. Adicione o primeiro ativo abaixo.' : 'Nenhum favorito ainda. Adicione o primeiro abaixo.'}</Texto>
        ) : (
          lista.map((a, n) => {
            const q = vivo.dados[a.simbolo_cotacao]
            const ok = q && q.erro === undefined ? q : null
            const salvo = cotacoes.get(a.id)
            const cor = corDaCategoria(c, a.id)
            const variacao = ok?.variacaoPct ?? null
            return (
              <View key={a.id} style={{ gap: 6, paddingTop: n === 0 ? 0 : 12, borderTopWidth: n === 0 ? 0 : 1, borderTopColor: c.borda }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: cor }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.texto, fontWeight: '800', fontSize: 16 }}>
                      {a.ticker} <Text style={{ color: c.textoSuave, fontSize: 12, fontWeight: '600' }}>{ROTULO_CLASSE_UM[a.classe]}</Text>
                    </Text>
                    {a.nome ? <Text style={suave}>{a.nome}</Text> : null}
                  </View>
                  {ok ? <Sparkline serie={ok.serie} rotulo={`${a.ticker}: variação do último mês`} cor={cor} /> : null}
                  <View style={{ alignItems: 'flex-end', minWidth: 96 }}>
                    {ok ? (
                      <>
                        <Text style={{ color: c.texto, fontWeight: '800', fontSize: 16 }}>{formatarMoeda(ok.preco, a.moeda)}</Text>
                        {variacao !== null && (
                          <Text style={{ color: variacao > 0 ? c.ok : variacao < 0 ? c.erro : c.textoSuave, fontWeight: '700', fontSize: 13 }}>
                            {formatarVariacao(variacao)}
                          </Text>
                        )}
                      </>
                    ) : salvo ? (
                      <>
                        <Text style={{ color: c.texto, fontWeight: '800', fontSize: 16 }}>{formatarMoeda(salvo.preco, a.moeda)}</Text>
                        <Text style={suave}>{`salvo em ${salvo.data.split('-').reverse().join('/')}`}</Text>
                      </>
                    ) : (
                      <Text style={suave}>{vivo.carregando ? 'buscando…' : q?.erro ? 'sem preço' : '—'}</Text>
                    )}
                  </View>
                  <Pressable
                    onPress={() => setTirar(tirar === a.id ? null : a.id)}
                    accessibilityRole="button"
                    accessibilityLabel={grupo ? `Tirar ${a.ticker} do grupo ${grupo.nome}` : `Tirar ${a.ticker} dos favoritos`}
                    style={{ width: 36, height: 40, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ color: c.textoSuave, fontSize: 22 }}>×</Text>
                  </Pressable>
                </View>
                {tirar === a.id && (
                  <View style={{ gap: 8 }}>
                    <Aviso>{grupo ? `Tirar ${a.ticker} do grupo ${grupo.nome}? (Ele continua nos favoritos.)` : `Tirar ${a.ticker} dos favoritos? Ele também sai dos grupos. (O ativo e a carteira não são afetados.)`}</Aviso>
                    <Botao titulo="Sim, tirar" aoPressionar={() => void remover(a.id)} />
                    <Botao titulo="Não" secundario aoPressionar={() => setTirar(null)} />
                  </View>
                )}
              </View>
            )
          })
        )}
      </Cartao>

      <Cartao>
        <Texto negrito>{grupo ? `Adicionar ao grupo ${grupo.nome}` : 'Adicionar favorito'}</Texto>
        <View style={{ gap: 4 }}>
          <Texto pequeno suave negrito>Ativo</Texto>
          <Botao titulo={escolha === NOVO ? '＋ Novo ativo' : escolhido ? `${escolhido.ticker} · ${ROTULO_CLASSE_UM[escolhido.classe]}` : 'Escolher…'} secundario aoPressionar={() => setListaAberta((v) => !v)} />
          {listaAberta && (
            <View style={{ borderWidth: 1, borderColor: c.borda, borderRadius: 12, overflow: 'hidden' }}>
              {[...disponiveis.map((a) => ({ id: a.id, nome: `${a.ticker} · ${ROTULO_CLASSE_UM[a.classe]}` })), { id: NOVO, nome: '＋ Novo ativo (que não tenho)…' }].map((i, n) => (
                <Pressable
                  key={i.id}
                  onPress={() => {
                    setEscolha(i.id)
                    setListaAberta(false)
                  }}
                  accessibilityRole="button"
                  style={{ paddingVertical: 12, paddingHorizontal: 12, borderTopWidth: n === 0 ? 0 : 1, borderTopColor: c.borda }}
                >
                  <Text style={{ color: i.id === NOVO ? c.marca : c.texto, fontSize: 15, fontWeight: i.id === NOVO ? '700' : '400' }}>{i.nome}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
        {escolha === NOVO && (
          <>
            <Campo rotulo="Código (ticker)" value={ticker} onChangeText={setTicker} placeholder="WEGE3, MSFT, ETH" autoCapitalize="characters" autoCorrect={false} />
            <Seletor
              rotulo="Tipo"
              itens={CLASSES.filter((k) => !ehManual(k)).map((k) => ({ id: k, nome: ROTULO_CLASSE_UM[k] }))}
              valor={classe}
              aoMudar={(k) => {
                setClasse(k)
                setMoeda(moedaPadrao(k))
                setSimboloMexido(false)
              }}
            />
            <Seletor rotulo="Moeda do preço" itens={MOEDAS} valor={moeda} aoMudar={setMoeda} />
            <Campo
              rotulo="Código para buscar o preço"
              value={simboloMexido ? simbolo : simboloAuto}
              onChangeText={(t) => {
                setSimbolo(t)
                setSimboloMexido(true)
              }}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </>
        )}
        {msg && <Aviso erro>{msg}</Aviso>}
        <Botao titulo={grupo ? 'Adicionar ao grupo' : 'Adicionar aos favoritos'} aoPressionar={() => void adicionar()} carregando={salvando} desativado={!escolha} />
      </Cartao>

      <Cartao>
        <Texto negrito>Notícias</Texto>
        <Abas
          itens={[
            { id: 'todas', nome: 'Todas' },
            { id: 'BR', nome: 'Brasil' },
            { id: 'EXT', nome: 'Exterior' },
          ]}
          valor={filtroOrigem}
          aoMudar={(id) => setFiltroOrigem(id as 'todas' | 'BR' | 'EXT')}
        />
        <Abas
          itens={[{ id: TODOS, nome: 'Tudo' }, { id: GERAL, nome: 'Mercado' }, ...lista.map((a) => ({ id: a.simbolo_cotacao, nome: a.ticker }))]}
          valor={filtroAtivo}
          aoMudar={setFiltroAtivo}
        />
        {carregandoNoticias && noticias.length === 0 && <Texto suave>Buscando notícias…</Texto>}
        {erroNoticias && <Aviso>{erroNoticias}</Aviso>}
        {!carregandoNoticias && !erroNoticias && visiveis.length === 0 && <Texto suave>Nenhuma notícia encontrada com esse filtro.</Texto>}
        {visiveis.map((n, i) => {
          const cor = n.origem === 'BR' ? c.categorias[5] : c.categorias[0]
          return (
            <Pressable
              key={`${n.origem}|${n.link}`}
              onPress={() => void Linking.openURL(n.link)}
              accessibilityRole="link"
              accessibilityLabel={`${n.titulo}. ${n.fonte}`}
              style={{ gap: 4, paddingTop: i === 0 ? 0 : 12, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.borda }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text style={{ color: cor, fontSize: 12, fontWeight: '800' }}>{n.origem === 'BR' ? 'BRASIL' : 'EXTERIOR'}</Text>
                {n.ativo ? <Text style={{ color: c.texto, fontSize: 12, fontWeight: '700' }}>{nomePorSimbolo.get(n.ativo) ?? n.ativo}</Text> : null}
                <Text style={suave}>{`${n.fonte}${n.data ? ` · ${tempoRelativo(n.data, agora)}` : ''}`}</Text>
              </View>
              <Text style={{ color: c.texto, fontSize: 15, fontWeight: '600' }}>{n.titulo}</Text>
            </Pressable>
          )
        })}
      </Cartao>
    </Tela>
  )
}
