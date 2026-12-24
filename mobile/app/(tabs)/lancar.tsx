import { useEffect, useMemo, useState } from 'react'
import { Pressable, Switch, Text, TextInput, View } from 'react-native'
import { useCambio } from '../../../src/contexts/CambioContext'
import { useDados } from '../../../src/contexts/DadosContext'
import { lerValor } from '../../../src/lib/calculos'
import { mesAtual, rotuloMes, type Moeda } from '../../../src/lib/formato'
import { montarLinhas, prepararEnvio, type Linha } from '../../../src/lib/lancamento'
import type { TipoInstituicao } from '../../../src/lib/tipos'
import CambioInfo from '../../src/components/CambioInfo'
import { Abas, Aviso, Botao, Campo, Cartao, Seletor, Tela, Texto } from '../../src/components/ui'
import { Valor } from '../../src/components/Valor'
import { usePreferencias } from '../../src/contexts/PreferenciasContext'
import { supabase } from '../../src/plataforma/supabase'
import { useCores } from '../../src/tema/cores'

const NOVA = '__nova__'

const MOEDAS: { id: Moeda; nome: string }[] = [
  { id: 'BRL', nome: 'Real (R$)' },
  { id: 'USD', nome: 'Dólar (US$)' },
]
const TIPOS: { id: TipoInstituicao; nome: string }[] = [
  { id: 'banco', nome: 'Banco' },
  { id: 'corretora', nome: 'Corretora' },
  { id: 'exchange', nome: 'Exchange (cripto)' },
  { id: 'outro', nome: 'Outro' },
]
const PAISES = [
  { id: 'BR', nome: 'Brasil' },
  { id: 'US', nome: 'Estados Unidos' },
  { id: 'OUTRO', nome: 'Outro' },
]

/** Soma `delta` meses a um mês no formato AAAA-MM. */
function moverMes(mesTexto: string, delta: number): string {
  const [a, m] = mesTexto.split('-').map(Number)
  const d = new Date(a, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export default function Lancar() {
  const { pessoas, instituicoes, saldos, carregando, erro, recarregar, recarregarCadastro } = useDados()
  const { taxa } = useCambio()
  const { privado } = usePreferencias()
  const c = useCores()

  const membros = useMemo(() => pessoas.filter((p) => p.entra_na_familia), [pessoas])
  const [pessoaEscolhida, setPessoaEscolhida] = useState<string | null>(null)
  const pessoaId = pessoaEscolhida ?? membros[0]?.id ?? ''
  const [mesTexto, setMesTexto] = useState(mesAtual().slice(0, 7))
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(mesTexto) ? `${mesTexto}-01` : null

  const [linhas, setLinhas] = useState<Linha[]>([])
  const [cambioTxt, setCambioTxt] = useState('')
  const [cambioMexido, setCambioMexido] = useState(false)
  const [reaplicar, setReaplicar] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)
  const [excluir, setExcluir] = useState<string | null>(null)
  const [atualizando, setAtualizando] = useState(false)

  const [novaInst, setNovaInst] = useState('')
  const [listaInstAberta, setListaInstAberta] = useState(false)
  const [novaMoeda, setNovaMoeda] = useState<Moeda>('BRL')
  const [nomeInst, setNomeInst] = useState('')
  const [tipoInst, setTipoInst] = useState<TipoInstituicao>('banco')
  const [paisInst, setPaisInst] = useState('BR')

  useEffect(() => {
    if (!pessoaId || !mes) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLinhas([])
      return
    }
    setLinhas(montarLinhas(saldos, pessoaId, mes))
  }, [saldos, pessoaId, mes])

  useEffect(() => {
    if (!cambioMexido && taxa !== null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCambioTxt(String(taxa).replace('.', ','))
    }
  }, [taxa, cambioMexido])

  const nomes = useMemo(() => new Map(instituicoes.map((i) => [i.id, i.nome])), [instituicoes])
  const ordenadas = useMemo(
    () =>
      [...linhas].sort(
        (a, b) =>
          (nomes.get(a.instituicaoId) ?? '').localeCompare(nomes.get(b.instituicaoId) ?? '', 'pt-BR') || a.moeda.localeCompare(b.moeda),
      ),
    [linhas, nomes],
  )

  const cambio = lerValor(cambioTxt)
  const digitado = useMemo(() => {
    if (!cambio || cambio <= 0) return null
    let brl = 0
    let usd = 0
    for (const l of linhas) {
      const v = lerValor(l.texto)
      if (v === null) continue
      if (l.moeda === 'BRL') {
        brl += v
        usd += v / cambio
      } else {
        usd += v
        brl += v * cambio
      }
    }
    return { brl, usd }
  }, [linhas, cambio])

  function mudarTexto(chave: string, texto: string) {
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, texto } : l)))
  }

  async function adicionarLinha() {
    setMensagem(null)
    let instituicaoId = novaInst
    if (novaInst === NOVA) {
      const nome = nomeInst.trim()
      if (!nome) return setMensagem({ tipo: 'erro', texto: 'Dê um nome para a nova instituição.' })
      const { data, error } = await supabase.from('instituicoes').insert({ nome, tipo: tipoInst, pais: paisInst }).select('id').single()
      if (error) {
        const jaExiste = error.message.toLowerCase().includes('duplicate')
        return setMensagem({ tipo: 'erro', texto: jaExiste ? 'Já existe uma instituição com esse nome.' : error.message })
      }
      instituicaoId = data.id as string
      await recarregarCadastro()
      setNomeInst('')
    }
    if (!instituicaoId) return setMensagem({ tipo: 'erro', texto: 'Escolha a instituição.' })
    const chave = `${instituicaoId}|${novaMoeda}`
    if (linhas.some((l) => l.chave === chave)) {
      return setMensagem({ tipo: 'erro', texto: 'Essa instituição já está na lista nessa moeda.' })
    }
    setLinhas((ls) => [...ls, { chave, instituicaoId, moeda: novaMoeda, texto: '', saldoId: null, valorOriginal: null, cambioOriginal: null, anterior: null }])
    setNovaInst('')
  }

  async function remover(l: Linha) {
    setExcluir(null)
    if (!l.saldoId) {
      setLinhas((ls) => ls.filter((x) => x.chave !== l.chave))
      return
    }
    const { error } = await supabase.from('saldos').delete().eq('id', l.saldoId)
    if (error) return setMensagem({ tipo: 'erro', texto: error.message })
    await recarregar()
    setMensagem({ tipo: 'ok', texto: 'Saldo excluído.' })
  }

  async function salvar() {
    setMensagem(null)
    if (!mes || !pessoaId) return setMensagem({ tipo: 'erro', texto: 'Escolha a pessoa e o mês.' })
    if (!cambio || cambio <= 0) return setMensagem({ tipo: 'erro', texto: 'Informe a cotação do dólar (ex.: 5,35).' })
    const preparado = prepararEnvio(linhas, { pessoaId, mes, cambio, reaplicar, nomeDe: (id) => nomes.get(id) ?? 'instituição' })
    if ('erro' in preparado) return setMensagem({ tipo: 'erro', texto: preparado.erro })
    const envio = preparado.envio
    if (envio.length === 0) return setMensagem({ tipo: 'ok', texto: 'Nada novo para salvar.' })
    setSalvando(true)
    const { error } = await supabase.from('saldos').upsert(envio, { onConflict: 'pessoa_id,instituicao_id,mes,moeda' })
    if (error) {
      setSalvando(false)
      return setMensagem({ tipo: 'erro', texto: error.message })
    }
    await recarregar()
    setSalvando(false)
    setMensagem({ tipo: 'ok', texto: `${envio.length === 1 ? '1 saldo salvo' : `${envio.length} saldos salvos`} em ${rotuloMes(mes)}.` })
  }

  async function atualizar() {
    setAtualizando(true)
    await recarregar()
    setAtualizando(false)
  }

  if (carregando && saldos.length === 0 && pessoas.length === 0) {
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

  const instNova = instituicoes.find((i) => i.id === novaInst)
  const rotuloInst = novaInst === NOVA ? '＋ Nova instituição' : (instNova?.nome ?? 'Escolher…')

  return (
    <Tela aoAtualizar={() => void atualizar()} atualizando={atualizando}>
      <Texto suave pequeno>
        Informe quanto há em cada banco ou corretora no fim do mês. Os valores do mês anterior aparecem como referência.
      </Texto>

      <Abas
        itens={membros.map((p) => ({ id: p.id, nome: p.nome }))}
        valor={pessoaId}
        aoMudar={(id) => {
          setPessoaEscolhida(id)
          setMensagem(null)
        }}
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          onPress={() => setMesTexto(moverMes(mesTexto, -1))}
          accessibilityRole="button"
          accessibilityLabel="Mês anterior"
          disabled={!mes}
          style={{ width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: c.borda, alignItems: 'center', justifyContent: 'center', backgroundColor: c.superficie }}
        >
          <Text style={{ color: c.texto, fontSize: 22 }}>‹</Text>
        </Pressable>
        <TextInput
          value={mesTexto}
          onChangeText={(t) => {
            setMesTexto(t)
            setMensagem(null)
          }}
          placeholder="AAAA-MM"
          placeholderTextColor={c.textoSuave}
          accessibilityLabel="Mês (AAAA-MM)"
          keyboardType="numbers-and-punctuation"
          style={{ flex: 1, minHeight: 48, borderWidth: 1, borderColor: c.borda, borderRadius: 12, textAlign: 'center', fontSize: 16, color: c.texto, backgroundColor: c.superficie }}
        />
        <Pressable
          onPress={() => setMesTexto(moverMes(mesTexto, 1))}
          accessibilityRole="button"
          accessibilityLabel="Próximo mês"
          disabled={!mes}
          style={{ width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: c.borda, alignItems: 'center', justifyContent: 'center', backgroundColor: c.superficie }}
        >
          <Text style={{ color: c.texto, fontSize: 22 }}>›</Text>
        </Pressable>
      </View>
      {!mes && <Aviso erro>Escolha um mês válido (AAAA-MM).</Aviso>}

      <Cartao>
        <Texto negrito>Câmbio usado nos novos lançamentos</Texto>
        <CambioInfo />
        <Campo
          rotulo="US$ 1 = R$"
          value={cambioTxt}
          onChangeText={(t) => {
            setCambioTxt(t)
            setCambioMexido(true)
          }}
          keyboardType="decimal-pad"
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Switch value={reaplicar} onValueChange={setReaplicar} accessibilityLabel="Reaplicar câmbio nas linhas já salvas" />
          <Text style={{ color: c.texto, flex: 1, fontSize: 14 }}>Reaplicar este câmbio também nas linhas já salvas deste mês</Text>
        </View>
        <Texto pequeno suave>
          Cada saldo guarda o dólar do dia em que foi lançado, para a opção "cotação da época" no Patrimônio. Linhas já salvas mantêm o câmbio original, salvo se você marcar acima.
        </Texto>
      </Cartao>

      <Cartao>
        <Texto negrito>{`Saldos de ${mes ? rotuloMes(mes) : '—'}`}</Texto>
        {ordenadas.length === 0 ? (
          <Texto suave>Nenhuma instituição nesta lista ainda. Adicione abaixo.</Texto>
        ) : (
          ordenadas.map((l) => {
            const nome = nomes.get(l.instituicaoId) ?? '(sem nome)'
            return (
              <View key={l.chave} style={{ gap: 6, paddingVertical: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={{ color: c.texto, fontWeight: '700', fontSize: 16 }}>{nome}</Text>
                  <Text style={{ color: c.textoSuave, fontSize: 12, fontWeight: '600' }}>{l.moeda === 'BRL' ? 'R$' : 'US$'}</Text>
                  {l.saldoId ? (
                    <Text style={{ color: c.ok, fontSize: 12, fontWeight: '700' }}>salvo</Text>
                  ) : (
                    l.texto.trim() !== '' && <Text style={{ color: c.alerta, fontSize: 12, fontWeight: '700' }}>novo</Text>
                  )}
                </View>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <TextInput
                    value={l.texto}
                    onChangeText={(t) => mudarTexto(l.chave, t)}
                    secureTextEntry={privado}
                    keyboardType="decimal-pad"
                    autoComplete="off"
                    accessibilityLabel={`Saldo em ${nome} (${l.moeda})`}
                    placeholder="0,00"
                    placeholderTextColor={c.textoSuave}
                    style={{ flex: 1, minHeight: 48, borderWidth: 1, borderColor: c.borda, borderRadius: 12, paddingHorizontal: 12, fontSize: 16, color: c.texto, backgroundColor: c.superficie }}
                  />
                  <Pressable
                    onPress={() => (l.saldoId ? setExcluir(excluir === l.chave ? null : l.chave) : void remover(l))}
                    accessibilityRole="button"
                    accessibilityLabel={`Remover ${nome}`}
                    style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ color: c.textoSuave, fontSize: 24 }}>×</Text>
                  </Pressable>
                </View>
                {l.anterior !== null && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ color: c.textoSuave, fontSize: 13 }}>Último lançamento: </Text>
                    <Valor valor={l.anterior} moeda={l.moeda} style={{ color: c.textoSuave, fontSize: 13 }} />
                  </View>
                )}
                {excluir === l.chave && (
                  <View style={{ gap: 8 }}>
                    <Aviso>{`Excluir o saldo de ${nome} em ${mes ? rotuloMes(mes) : ''}?`}</Aviso>
                    <Botao titulo="Sim, excluir" aoPressionar={() => void remover(l)} />
                    <Botao titulo="Não" secundario aoPressionar={() => setExcluir(null)} />
                  </View>
                )}
              </View>
            )
          })
        )}

        {digitado && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.borda, paddingTop: 10, flexWrap: 'wrap' }}>
            <Text style={{ color: c.texto, fontWeight: '700' }}>Total desta lista</Text>
            <View style={{ flexDirection: 'row' }}>
              <Valor valor={digitado.brl} moeda="BRL" style={{ fontWeight: '700' }} />
              <Text style={{ color: c.textoSuave }}>{' · '}</Text>
              <Valor valor={digitado.usd} moeda="USD" style={{ fontWeight: '700' }} />
            </View>
          </View>
        )}

        {mensagem && (
          <Text style={{ color: mensagem.tipo === 'ok' ? c.ok : c.erro, fontSize: 14 }} accessibilityRole="alert">
            {mensagem.texto}
          </Text>
        )}
        <Botao titulo="Salvar saldos" aoPressionar={() => void salvar()} carregando={salvando} />
      </Cartao>

      <Cartao>
        <Texto negrito>Adicionar banco ou corretora à lista</Texto>
        <View style={{ gap: 4 }}>
          <Texto pequeno suave negrito>
            Instituição
          </Texto>
          <Botao titulo={rotuloInst} secundario aoPressionar={() => setListaInstAberta((v) => !v)} />
          {listaInstAberta && (
            <View style={{ borderWidth: 1, borderColor: c.borda, borderRadius: 12, overflow: 'hidden' }}>
              {[...instituicoes.map((i) => ({ id: i.id, nome: i.nome })), { id: NOVA, nome: '＋ Nova instituição…' }].map((i, n) => (
                <Pressable
                  key={i.id}
                  onPress={() => {
                    setNovaInst(i.id)
                    setListaInstAberta(false)
                  }}
                  accessibilityRole="button"
                  style={{ paddingVertical: 12, paddingHorizontal: 12, borderTopWidth: n === 0 ? 0 : 1, borderTopColor: c.borda }}
                >
                  <Text style={{ color: i.id === NOVA ? c.marca : c.texto, fontSize: 15, fontWeight: i.id === NOVA ? '700' : '400' }}>{i.nome}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
        <Seletor rotulo="Moeda do saldo" itens={MOEDAS} valor={novaMoeda} aoMudar={setNovaMoeda} />
        {novaInst === NOVA && (
          <>
            <Campo rotulo="Nome" value={nomeInst} onChangeText={setNomeInst} placeholder="Ex.: Banco X, Corretora Y" />
            <Seletor rotulo="Tipo" itens={TIPOS} valor={tipoInst} aoMudar={setTipoInst} />
            <Seletor rotulo="País" itens={PAISES} valor={paisInst} aoMudar={setPaisInst} />
          </>
        )}
        <Botao titulo="Adicionar à lista" secundario aoPressionar={() => void adicionarLinha()} />
      </Cartao>
    </Tela>
  )
}
