import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useAtivos } from '../../../src/contexts/AtivosContext'
import { useCambio } from '../../../src/contexts/CambioContext'
import { useDados } from '../../../src/contexts/DadosContext'
import {
  CLASSES,
  ROTULO_CLASSE,
  ROTULO_CLASSE_UM,
  carteira,
  diasEntre,
  ehManual,
  moedaPadrao,
  porAtivoCarteira,
  porClasse,
  precoMaisAntigo,
  simboloPadrao,
} from '../../../src/lib/ativos'
import { lerValor } from '../../../src/lib/calculos'
import { dataHoje, formatarCompacto, formatarPercentual, type Moeda } from '../../../src/lib/formato'
import type { ClasseAtivo } from '../../../src/lib/tipos'
import BarrasInstituicoes from '../../src/components/BarrasInstituicoes'
import RoscaFatias from '../../src/components/RoscaFatias'
import { Abas, Aviso, Botao, Campo, Cartao, Hero, Seletor, Tela, Texto } from '../../src/components/ui'
import { Valor, ValorDuplo } from '../../src/components/Valor'
import { usePreferencias } from '../../src/contexts/PreferenciasContext'
import { supabase } from '../../src/plataforma/supabase'
import { useCores } from '../../src/tema/cores'

const FAMILIA = 'familia'
const NOVO = '__novo__'

const numero = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 8 })
const dataBR = (d: string) => d.split('-').reverse().join('/')

const MOEDAS: { id: Moeda; nome: string }[] = [
  { id: 'BRL', nome: 'Real (R$)' },
  { id: 'USD', nome: 'Dólar (US$)' },
]

function Resultado({ valor, pct, sobreHero }: { valor: number | null; pct: number | null; sobreHero?: boolean }) {
  const { privado } = usePreferencias()
  const c = useCores()
  if (valor === null || pct === null) return <Text style={{ color: c.textoSuave, fontSize: 13 }}>sem preço</Text>
  const sinal = valor > 0 ? '▲ +' : valor < 0 ? '▼ ' : ''
  const cor = sobreHero ? '#ffffff' : valor > 0 ? c.ok : valor < 0 ? c.erro : c.textoSuave
  return <Text style={{ color: cor, fontWeight: '600', fontSize: 14 }}>{privado ? '••••' : `${sinal}${formatarPercentual(pct)}`}</Text>
}

interface PropsForm {
  pessoaId: string
  pessoaNome: string
  ativoInicial: string
  aoFim: () => void
}

function FormPosicao({ pessoaId, pessoaNome, ativoInicial, aoFim }: PropsForm) {
  const { ativos, posicoes, cotacoes, recarregar } = useAtivos()
  const [ativoId, setAtivoId] = useState(ativoInicial)
  const existente = ativos.find((a) => a.id === ativoId) ?? null
  const posicao = posicoes.find((p) => p.pessoa_id === pessoaId && p.ativo_id === ativoId) ?? null

  const [ticker, setTicker] = useState('')
  const [nome, setNome] = useState('')
  const [classe, setClasse] = useState<ClasseAtivo>('acao')
  const [moeda, setMoeda] = useState<Moeda>('BRL')
  const [simbolo, setSimbolo] = useState('')
  const [simboloMexido, setSimboloMexido] = useState(false)
  const [classeNova, setClasseNova] = useState<ClasseAtivo | null>(null)
  const [moedaNova, setMoedaNova] = useState<Moeda | null>(null)
  const [qtd, setQtd] = useState(posicao ? numero(posicao.quantidade) : '')
  const [pm, setPm] = useState(posicao ? numero(posicao.preco_medio) : '')
  const [preco, setPreco] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [confirmaRemover, setConfirmaRemover] = useState(false)
  const [listaAberta, setListaAberta] = useState(!ativoInicial)

  const novo = ativoId === NOVO
  const simboloAuto = novo ? simboloPadrao(ticker || 'TICKER', classe) : ''
  const moedaAtivo: Moeda = novo ? moeda : (existente?.moeda ?? 'BRL')
  const classeAtivo: ClasseAtivo = novo ? classe : (existente?.classe ?? 'acao')
  const manual = ehManual(classeAtivo)
  const simboloAtual = simboloMexido ? simbolo : novo ? simboloAuto : (existente?.simbolo_cotacao ?? '')

  function escolher(id: string) {
    setAtivoId(id)
    setListaAberta(false)
    setSimboloMexido(false)
    setClasseNova(null)
    setMoedaNova(null)
    setMsg(null)
    setConfirmaRemover(false)
    const p = posicoes.find((x) => x.pessoa_id === pessoaId && x.ativo_id === id)
    setQtd(p ? numero(p.quantidade) : '')
    setPm(p ? numero(p.preco_medio) : '')
  }

  async function salvar() {
    setMsg(null)
    const q = lerValor(qtd)
    const p = pm.trim() === '' ? 0 : lerValor(pm)
    if (q === null || q < 0) return setMsg('Informe a quantidade (ex.: 100 ou 0,05).')
    if (p === null || p < 0) return setMsg('O preço médio está inválido.')
    const precoAgora = preco.trim() === '' ? null : lerValor(preco)
    if (precoAgora !== null && precoAgora <= 0) return setMsg('O preço atual está inválido.')
    if (preco.trim() !== '' && precoAgora === null) return setMsg('O preço atual está inválido.')

    setSalvando(true)
    try {
      let id = ativoId
      if (novo) {
        const t = ticker.trim().toUpperCase()
        if (!t) throw new Error('Informe o código do ativo (ex.: PETR4, AAPL, BTC).')
        const cod = simboloAtual.trim()
        if (!cod) throw new Error('Informe o código de cotação.')
        const { data, error } = await supabase
          .from('ativos')
          .insert({ ticker: t, nome: nome.trim() || null, classe, moeda, simbolo_cotacao: cod })
          .select('id')
          .single()
        if (error) {
          throw new Error(error.message.toLowerCase().includes('duplicate') ? `${t} já está cadastrado. Escolha-o na lista.` : error.message)
        }
        id = data.id as string
      } else if (existente) {
        const mudancas: { classe?: ClasseAtivo; moeda?: Moeda } = {}
        if (classeNova && classeNova !== existente.classe) mudancas.classe = classeNova
        if (moedaNova && moedaNova !== existente.moeda) mudancas.moeda = moedaNova
        if (Object.keys(mudancas).length > 0) {
          const { error } = await supabase.from('ativos').update(mudancas).eq('id', existente.id)
          if (error) throw new Error(error.message)
        }
        if (simboloMexido && simbolo.trim() && simbolo.trim() !== existente.simbolo_cotacao) {
          const { error } = await supabase.from('ativos').update({ simbolo_cotacao: simbolo.trim() }).eq('id', existente.id)
          if (error) throw new Error(error.message)
        }
      }
      if (!id || id === NOVO) throw new Error('Escolha o ativo.')
      const { error } = await supabase
        .from('posicoes')
        .upsert({ pessoa_id: pessoaId, ativo_id: id, quantidade: q, preco_medio: p }, { onConflict: 'pessoa_id,ativo_id' })
      if (error) throw new Error(error.message)
      if (precoAgora !== null) {
        const r = await supabase
          .from('cotacoes')
          .upsert({ ativo_id: id, data: dataHoje(), preco: precoAgora, fonte: 'manual' }, { onConflict: 'ativo_id,data' })
        if (r.error) throw new Error(r.error.message)
      }
      await recarregar()
      aoFim()
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err))
    } finally {
      setSalvando(false)
    }
  }

  async function remover() {
    if (!posicao) return
    const { error } = await supabase.from('posicoes').delete().eq('id', posicao.id)
    if (error) return setMsg(error.message)
    await recarregar()
    aoFim()
  }

  const ultimo = existente ? cotacoes.get(existente.id) : undefined
  const rotuloAtivo = novo ? '＋ Novo ativo' : existente ? `${existente.ticker} · ${ROTULO_CLASSE_UM[existente.classe]}` : 'Escolher…'

  return (
    <Cartao>
      <Texto negrito>{posicao ? `Editar posição de ${pessoaNome}` : `Adicionar ativo para ${pessoaNome}`}</Texto>

      <View style={{ gap: 4 }}>
        <Texto pequeno suave negrito>
          Ativo
        </Texto>
        <Botao titulo={rotuloAtivo} secundario aoPressionar={() => setListaAberta((v) => !v)} />
        {listaAberta && (
          <SeletorAtivo
            itens={[...ativos.map((a) => ({ id: a.id, nome: `${a.ticker} · ${ROTULO_CLASSE_UM[a.classe]}` })), { id: NOVO, nome: '＋ Novo ativo…' }]}
            aoEscolher={escolher}
          />
        )}
      </View>

      {novo && (
        <>
          <Campo rotulo="Código (ticker)" value={ticker} onChangeText={setTicker} placeholder="PETR4, XPML11, AAPL, BTC" autoCapitalize="characters" autoCorrect={false} />
          <Seletor
            rotulo="Tipo"
            itens={CLASSES.map((c) => ({ id: c, nome: ROTULO_CLASSE_UM[c] }))}
            valor={classe}
            aoMudar={(c) => {
              setClasse(c)
              setMoeda(moedaPadrao(c))
              setSimboloMexido(false)
            }}
          />
          <Seletor rotulo="Moeda do preço" itens={MOEDAS} valor={moeda} aoMudar={setMoeda} />
          <Campo rotulo="Nome (opcional)" value={nome} onChangeText={setNome} />
        </>
      )}

      {existente && !novo && (
        <>
          <Seletor
            rotulo="Tipo"
            itens={CLASSES.filter((c) => ehManual(c) === ehManual(existente.classe)).map((c) => ({ id: c, nome: ROTULO_CLASSE_UM[c] }))}
            valor={classeNova ?? existente.classe}
            aoMudar={setClasseNova}
          />
          <Seletor rotulo="Moeda do preço" itens={MOEDAS} valor={moedaNova ?? existente.moeda} aoMudar={setMoedaNova} />
        </>
      )}

      {(novo || existente) && (
        <>
          <Campo rotulo="Quantidade" value={qtd} onChangeText={setQtd} keyboardType="decimal-pad" placeholder="0" />
          <Campo rotulo={`Preço médio (${moedaAtivo === 'BRL' ? 'R$' : 'US$'})`} value={pm} onChangeText={setPm} keyboardType="decimal-pad" placeholder="0,00" />
          <Campo
            rotulo={manual ? 'Valor atual de 1 unidade' : 'Preço atual (opcional)'}
            value={preco}
            onChangeText={setPreco}
            keyboardType="decimal-pad"
            placeholder={ultimo ? numero(ultimo.preco) : 'só se faltar'}
          />
          {!manual && (
            <Campo
              rotulo="Código para buscar o preço"
              value={simboloAtual}
              onChangeText={(t) => {
                setSimbolo(t)
                setSimboloMexido(true)
              }}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          )}
          <Texto pequeno suave>
            {manual
              ? 'Renda fixa e Tesouro Direto não têm cotação automática. Dica: use quantidade 1, o valor aplicado como preço médio e, de tempos em tempos, digite o valor atual (o que o banco ou o Tesouro mostra) no campo acima. Ele vale como preço de hoje.'
              : 'O preço médio é o que você pagou, na moeda do ativo. O preço atual é atualizado sozinho toda noite; só digite aqui se o ativo ainda estiver sem preço.'}
          </Texto>
        </>
      )}

      {msg && <Aviso erro>{msg}</Aviso>}
      <Botao titulo="Salvar" aoPressionar={() => void salvar()} carregando={salvando} desativado={!ativoId} />
      <Botao titulo="Cancelar" secundario aoPressionar={aoFim} />
      {posicao && existente && !confirmaRemover && <Botao titulo="Remover da carteira" secundario aoPressionar={() => setConfirmaRemover(true)} />}
      {posicao && existente && confirmaRemover && (
        <View style={{ gap: 8 }}>
          <Aviso>{`Remover ${existente.ticker} da carteira de ${pessoaNome}?`}</Aviso>
          <Botao titulo="Sim, remover" aoPressionar={() => void remover()} />
          <Botao titulo="Não" secundario aoPressionar={() => setConfirmaRemover(false)} />
        </View>
      )}
    </Cartao>
  )
}

/** Lista rolável (limitada) de ativos já cadastrados, para escolher um. */
function SeletorAtivo({ itens, aoEscolher }: { itens: { id: string; nome: string }[]; aoEscolher: (id: string) => void }) {
  const c = useCores()
  return (
    <View style={{ borderWidth: 1, borderColor: c.borda, borderRadius: 12, overflow: 'hidden' }}>
      {itens.map((i, n) => (
        <Pressable
          key={i.id}
          onPress={() => aoEscolher(i.id)}
          accessibilityRole="button"
          style={{ paddingVertical: 12, paddingHorizontal: 12, borderTopWidth: n === 0 ? 0 : 1, borderTopColor: c.borda }}
        >
          <Text style={{ color: i.id === NOVO ? c.marca : c.texto, fontSize: 15, fontWeight: i.id === NOVO ? '700' : '400' }}>{i.nome}</Text>
        </Pressable>
      ))}
    </View>
  )
}

export default function Ativos() {
  const { pessoas, carregando: carregandoPessoas, erro: erroPessoas } = useDados()
  const { ativos, posicoes, cotacoes, carregando, erro, recarregar } = useAtivos()
  const { taxa } = useCambio()
  const c = useCores()
  const [escopo, setEscopo] = useState(FAMILIA)
  const [form, setForm] = useState<{ chave: number; ativoId: string } | null>(null)
  const [atualizando, setAtualizando] = useState(false)

  const membros = useMemo(() => pessoas.filter((p) => p.entra_na_familia), [pessoas])
  const monitoradas = useMemo(() => pessoas.filter((p) => !p.entra_na_familia), [pessoas])
  const idsEscopo = useMemo(() => new Set(escopo === FAMILIA ? membros.map((m) => m.id) : [escopo]), [escopo, membros])
  const cambio = taxa ?? 1
  const cart = useMemo(() => carteira(posicoes, ativos, cotacoes, idsEscopo, cambio), [posicoes, ativos, cotacoes, idsEscopo, cambio])
  const classes = useMemo(() => porClasse(cart.linhas), [cart.linhas])
  const fatiasAtivos = useMemo(() => porAtivoCarteira(cart.linhas), [cart.linhas])

  async function atualizar() {
    setAtualizando(true)
    await recarregar()
    setAtualizando(false)
  }

  if ((carregando || carregandoPessoas) && ativos.length === 0 && pessoas.length === 0) {
    return (
      <Tela>
        <Texto suave>Carregando…</Texto>
      </Tela>
    )
  }
  if (erro || erroPessoas) {
    return (
      <Tela aoAtualizar={() => void atualizar()} atualizando={atualizando}>
        <Cartao>
          <Texto negrito>Não foi possível carregar os dados</Texto>
          <Aviso erro>{erro ?? erroPessoas ?? ''}</Aviso>
        </Cartao>
      </Tela>
    )
  }

  const pessoaDoEscopo = pessoas.find((p) => p.id === escopo) ?? null
  const editavel = escopo !== FAMILIA && pessoaDoEscopo !== null
  const nomeEscopo = escopo === FAMILIA ? 'Família' : (pessoaDoEscopo?.nome ?? '')
  const foraDaFamilia = pessoaDoEscopo !== null && !pessoaDoEscopo.entra_na_familia
  const maisAntigo = precoMaisAntigo(cart.linhas)
  const atraso = maisAntigo ? diasEntre(maisAntigo, dataHoje()) : 0
  const resultadoBrl = cart.total.brl - cart.custo.brl
  const comPreco = cart.linhas.filter((l) => !l.semPreco)
  const valorComPreco = comPreco.reduce((a, l) => a + l.brl, 0)
  const custoComPreco = comPreco.reduce((a, l) => a + l.custoBrl, 0)
  const pctGeral = custoComPreco > 0 ? ((valorComPreco - custoComPreco) / custoComPreco) * 100 : null

  const abas = [
    { id: FAMILIA, nome: 'Família' },
    ...membros.map((m) => ({ id: m.id, nome: m.nome })),
    ...monitoradas.map((m) => ({ id: m.id, nome: `${m.nome} (monitor)` })),
  ]

  return (
    <Tela aoAtualizar={() => void atualizar()} atualizando={atualizando}>
      <Abas
        itens={abas}
        valor={escopo}
        aoMudar={(id) => {
          setEscopo(id)
          setForm(null)
        }}
      />

      {foraDaFamilia && <Aviso>{`${nomeEscopo} só aparece aqui, para acompanhamento. Não entra na soma da Família nem no Patrimônio.`}</Aviso>}

      <Hero>
        <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '700' }}>{`Carteira · ${nomeEscopo}`}</Text>
        {cart.linhas.length === 0 ? (
          <Text style={{ color: '#ffffff', fontSize: 15 }}>
            {editavel ? 'Nenhum ativo ainda. Use o botão abaixo para adicionar o primeiro.' : 'Nenhum ativo cadastrado. Escolha uma pessoa para adicionar.'}
          </Text>
        ) : (
          <>
            <ValorDuplo brl={cart.total.brl} usd={cart.total.usd} tamanho="hero" sobreHero />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
              <Text style={{ color: '#ffffff', fontSize: 14 }}>Investido: </Text>
              <Valor valor={cart.custo.brl} moeda="BRL" style={{ color: '#ffffff', fontSize: 14 }} />
              <Text style={{ color: '#ffffff', fontSize: 14 }}> · Resultado: </Text>
              <Valor valor={resultadoBrl} moeda="BRL" style={{ color: '#ffffff', fontSize: 14 }} />
              <Text style={{ color: '#ffffff', fontSize: 14 }}> (</Text>
              <Resultado valor={comPreco.length ? resultadoBrl : null} pct={pctGeral} sobreHero />
              <Text style={{ color: '#ffffff', fontSize: 14 }}>)</Text>
            </View>
            {cart.semPreco > 0 && (
              <Aviso>
                {`${cart.semPreco === 1 ? '1 ativo está sem preço' : `${cart.semPreco} ativos estão sem preço`}: valorizado${cart.semPreco === 1 ? '' : 's'} pelo preço médio até o primeiro preço chegar (a rotina roda toda noite).`}
              </Aviso>
            )}
            {atraso > 4 && maisAntigo && (
              <Aviso>{`Há preços de ${dataBR(maisAntigo)} (${atraso} dias). Confira a rotina em GitHub → Actions → Atualizar cotações.`}</Aviso>
            )}
            {taxa === null && cart.linhas.some((l) => l.moeda === 'USD') && <Aviso>Sem cotação do dólar: ativos em dólar estão sem conversão correta.</Aviso>}
          </>
        )}
        {editavel && !form && <Botao titulo="＋ Adicionar ativo" secundario aoPressionar={() => setForm({ chave: Date.now(), ativoId: '' })} />}
      </Hero>

      {editavel && form && pessoaDoEscopo && (
        <FormPosicao key={form.chave} pessoaId={pessoaDoEscopo.id} pessoaNome={pessoaDoEscopo.nome} ativoInicial={form.ativoId} aoFim={() => setForm(null)} />
      )}

      {cart.linhas.length > 0 && (
        <>
          <Cartao>
            <Texto negrito>Por tipo de ativo</Texto>
            <RoscaFatias fatias={classes} titulo={`R$ ${formatarCompacto(cart.total.brl)}`} subtitulo="Carteira" />
            <BarrasInstituicoes fatias={classes} todo="da carteira" />
          </Cartao>

          <Cartao>
            <Texto negrito>Por ativo</Texto>
            <BarrasInstituicoes fatias={fatiasAtivos.slice(0, 12)} todo="da carteira" />
            {fatiasAtivos.length > 12 && <Texto pequeno suave>{`Mostrando os 12 maiores de ${fatiasAtivos.length}.`}</Texto>}
          </Cartao>

          <Cartao>
            <Texto negrito>Posições</Texto>
            {cart.linhas.map((l, n) => (
              <View key={l.ativoId} style={{ gap: 4, paddingTop: n === 0 ? 0 : 12, borderTopWidth: n === 0 ? 0 : 1, borderTopColor: c.borda }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flexShrink: 1 }}>
                    <Text style={{ color: c.texto, fontWeight: '700', fontSize: 16 }}>
                      {l.ticker} <Text style={{ color: c.textoSuave, fontSize: 12, fontWeight: '600' }}>{ROTULO_CLASSE[l.classe]}</Text>
                    </Text>
                    {l.nome ? <Text style={{ color: c.textoSuave, fontSize: 13 }}>{l.nome}</Text> : null}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <ValorDuplo brl={l.brl} usd={l.usd} tamanho="pequeno" />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                  <Text style={{ color: c.textoSuave, fontSize: 13 }}>{`${numero(l.quantidade)} × PM `}</Text>
                  <Valor valor={l.precoMedio} moeda={l.moeda} style={{ color: c.textoSuave, fontSize: 13 }} />
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                  {l.preco !== null && l.dataPreco ? (
                    <>
                      <Text style={{ color: c.textoSuave, fontSize: 13 }}>Preço </Text>
                      <Valor valor={l.preco} moeda={l.moeda} style={{ color: c.textoSuave, fontSize: 13 }} />
                      <Text style={{ color: c.textoSuave, fontSize: 13 }}>{` em ${dataBR(l.dataPreco)}`}</Text>
                    </>
                  ) : (
                    <Text style={{ color: c.textoSuave, fontSize: 13 }}>Sem preço ainda</Text>
                  )}
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Resultado valor={l.resultado} pct={l.resultadoPct} />
                  {editavel && (
                    <Pressable onPress={() => setForm({ chave: Date.now(), ativoId: l.ativoId })} accessibilityRole="button" hitSlop={10}>
                      <Text style={{ color: c.marca, fontWeight: '700' }}>Editar</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ))}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.borda, paddingTop: 10 }}>
              <Text style={{ color: c.texto, fontWeight: '700' }}>Total</Text>
              <View style={{ flexDirection: 'row' }}>
                <Valor valor={cart.total.brl} moeda="BRL" style={{ fontWeight: '700' }} />
                <Text style={{ color: c.textoSuave }}>{' · '}</Text>
                <Valor valor={cart.total.usd} moeda="USD" style={{ fontWeight: '700' }} />
              </View>
            </View>
          </Cartao>
        </>
      )}
    </Tela>
  )
}
