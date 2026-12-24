import { useEffect, useMemo, useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'
import { useAtivos } from '../../../src/contexts/AtivosContext'
import { useCambio } from '../../../src/contexts/CambioContext'
import { useDados } from '../../../src/contexts/DadosContext'
import { lerValor } from '../../../src/lib/calculos'
import { mesAtual, rotuloMes, type Moeda } from '../../../src/lib/formato'
import { ROTULO_TIPO, filtrar, mediaAnual, porAtivoProvento, somaPorMes, totalDe, totaisPorAno, valoresDe } from '../../../src/lib/proventos'
import type { TipoProvento } from '../../../src/lib/tipos'
import BarrasInstituicoes from '../../src/components/BarrasInstituicoes'
import GraficoBarrasMes from '../../src/components/GraficoBarrasMes'
import { Abas, Aviso, Botao, Campo, CampoMes, Cartao, Seletor, Tela, Texto } from '../../src/components/ui'
import { Valor, ValorDuplo } from '../../src/components/Valor'
import { supabase } from '../../src/plataforma/supabase'
import { useCores } from '../../src/tema/cores'

const FAMILIA = 'familia'
const TODOS = 'todos'

const MOEDAS: { id: Moeda; nome: string }[] = [
  { id: 'BRL', nome: 'Real (R$)' },
  { id: 'USD', nome: 'Dólar (US$)' },
]

export default function Rendimentos() {
  const { pessoas, carregando: cp, erro: ep } = useDados()
  const { ativos, posicoes, proventos, carregando, erro, recarregar } = useAtivos()
  const { taxa } = useCambio()
  const c = useCores()
  const [escopo, setEscopo] = useState(FAMILIA)
  const [ano, setAno] = useState<string>(TODOS)
  const [atualizando, setAtualizando] = useState(false)

  const membros = useMemo(() => pessoas.filter((p) => p.entra_na_familia), [pessoas])
  const ids = useMemo(() => new Set(escopo === FAMILIA ? membros.map((m) => m.id) : [escopo]), [escopo, membros])
  const doEscopo = useMemo(() => filtrar(proventos, ids), [proventos, ids])
  const agora = mesAtual()

  const anos = useMemo(() => totaisPorAno(doEscopo), [doEscopo])
  const anoNum = ano === TODOS ? null : Number(ano)
  const doPeriodo = useMemo(() => (anoNum === null ? doEscopo : doEscopo.filter((p) => p.mes.startsWith(`${anoNum}-`))), [doEscopo, anoNum])
  const totalPeriodo = useMemo(() => totalDe(doPeriodo), [doPeriodo])
  const media = useMemo(() => mediaAnual(doEscopo, agora), [doEscopo, agora])
  const meses = useMemo(() => somaPorMes(doEscopo, agora, 12), [doEscopo, agora])
  const porAtivo = useMemo(() => porAtivoProvento(doEscopo, ativos, agora, anoNum), [doEscopo, ativos, agora, anoNum])
  const nomeAtivo = useMemo(() => new Map(ativos.map((a) => [a.id, a])), [ativos])
  const nomePessoa = useMemo(() => new Map(pessoas.map((p) => [p.id, p.nome])), [pessoas])

  // Formulário
  const [pessoaForm, setPessoaForm] = useState('')
  const pessoaId = pessoaForm || (escopo !== FAMILIA ? escopo : (membros[0]?.id ?? ''))
  const [ativoId, setAtivoId] = useState('')
  const [listaAtivosAberta, setListaAtivosAberta] = useState(false)
  const [mesTxt, setMesTxt] = useState(agora.slice(0, 7))
  const [tipo, setTipo] = useState<TipoProvento>('dividendo')
  const [valorTxt, setValorTxt] = useState('')
  const [moedaForm, setMoedaForm] = useState<Moeda | ''>('')
  const [cambioTxt, setCambioTxt] = useState('')
  const [cambioMexido, setCambioMexido] = useState(false)
  const [verTodos, setVerTodos] = useState(false)
  const [obs, setObs] = useState('')
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [excluir, setExcluir] = useState<string | null>(null)

  useEffect(() => {
    if (!cambioMexido && taxa !== null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCambioTxt(String(taxa).replace('.', ','))
    }
  }, [taxa, cambioMexido])

  const opcoesAtivo = useMemo(() => {
    const dela = new Set(posicoes.filter((p) => p.pessoa_id === pessoaId).map((p) => p.ativo_id))
    return verTodos || dela.size === 0 ? ativos : ativos.filter((a) => dela.has(a.id))
  }, [ativos, posicoes, pessoaId, verTodos])
  const ativoEscolhido = nomeAtivo.get(ativoId) ?? null
  const moeda: Moeda = moedaForm || ativoEscolhido?.moeda || 'BRL'

  async function salvar() {
    setMsg(null)
    const v = lerValor(valorTxt)
    const cb = lerValor(cambioTxt)
    if (!pessoaId) return setMsg({ tipo: 'erro', texto: 'Escolha a pessoa.' })
    if (!ativoId) return setMsg({ tipo: 'erro', texto: 'Escolha o ativo.' })
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mesTxt)) return setMsg({ tipo: 'erro', texto: 'Escolha o mês.' })
    if (v === null || v <= 0) return setMsg({ tipo: 'erro', texto: 'Informe o valor recebido (ex.: 123,45).' })
    if (cb === null || cb <= 0) return setMsg({ tipo: 'erro', texto: 'Informe a cotação do dólar do dia.' })
    setSalvando(true)
    const { error } = await supabase.from('proventos').insert({
      pessoa_id: pessoaId,
      ativo_id: ativoId,
      mes: `${mesTxt}-01`,
      tipo,
      valor: Math.round(v * 100) / 100,
      moeda,
      cambio_usd_brl: cb,
      observacao: obs.trim() || null,
    })
    if (error) {
      setSalvando(false)
      return setMsg({ tipo: 'erro', texto: error.message })
    }
    await recarregar()
    setSalvando(false)
    setValorTxt('')
    setObs('')
    setMsg({ tipo: 'ok', texto: `Provento de ${ativoEscolhido?.ticker ?? ''} salvo em ${rotuloMes(`${mesTxt}-01`)}.` })
  }

  async function remover(id: string) {
    setExcluir(null)
    const { error } = await supabase.from('proventos').delete().eq('id', id)
    if (error) return setMsg({ tipo: 'erro', texto: error.message })
    await recarregar()
  }

  async function atualizar() {
    setAtualizando(true)
    await recarregar()
    setAtualizando(false)
  }

  if ((carregando || cp) && ativos.length === 0 && pessoas.length === 0) {
    return (
      <Tela>
        <Texto suave>Carregando…</Texto>
      </Tela>
    )
  }
  if (erro || ep) {
    return (
      <Tela aoAtualizar={() => void atualizar()} atualizando={atualizando}>
        <Cartao>
          <Texto negrito>Não foi possível carregar os dados</Texto>
          <Aviso erro>{erro ?? ep ?? ''}</Aviso>
        </Cartao>
      </Tela>
    )
  }

  const nomeEscopo = escopo === FAMILIA ? 'Família' : (nomePessoa.get(escopo) ?? '')
  const recentes = doEscopo.slice(0, 15)
  const linhaSimples = { flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } as const
  const suave = { color: c.textoSuave, fontSize: 14 }

  return (
    <Tela aoAtualizar={() => void atualizar()} atualizando={atualizando}>
      <Abas
        itens={[{ id: FAMILIA, nome: 'Família' }, ...membros.map((m) => ({ id: m.id, nome: m.nome }))]}
        valor={escopo}
        aoMudar={(id) => {
          setEscopo(id)
          setAno(TODOS)
        }}
      />

      {doEscopo.length === 0 ? (
        <Cartao>
          <Texto negrito>{`Nenhum provento lançado${escopo === FAMILIA ? '' : ` para ${nomeEscopo}`}`}</Texto>
          <Texto suave>Lance abaixo os dividendos, JCP e rendimentos de FIIs que cair na conta.</Texto>
        </Cartao>
      ) : (
        <>
          <Abas itens={[{ id: TODOS, nome: 'Tudo' }, ...anos.map((a) => ({ id: String(a.ano), nome: String(a.ano) }))]} valor={ano} aoMudar={setAno} />

          <Cartao>
            <Texto pequeno suave negrito>{`Recebido · ${nomeEscopo} · ${anoNum ?? 'total'}`}</Texto>
            <ValorDuplo brl={totalPeriodo.brl} usd={totalPeriodo.usd} tamanho="normal" />
          </Cartao>
          <Cartao>
            <Texto pequeno suave negrito>Média anual</Texto>
            <ValorDuplo brl={media.brl} usd={media.usd} tamanho="normal" />
            <Texto pequeno suave>todo o histórico, em base de 12 meses</Texto>
          </Cartao>

          <Cartao>
            <Texto negrito>Últimos 12 meses</Texto>
            <GraficoBarrasMes pontos={meses} />
          </Cartao>

          <Cartao>
            <Texto negrito>{`Por ativo · ${anoNum ?? 'todo o histórico'}`}</Texto>
            {porAtivo.length === 0 ? (
              <Texto suave>Nenhum provento neste período.</Texto>
            ) : (
              <>
                <BarrasInstituicoes fatias={porAtivo} todo="dos proventos" />
                <Texto pequeno suave negrito>Média anual de cada ativo</Texto>
                {[...porAtivo]
                  .sort((a, b) => b.media.brl - a.media.brl)
                  .map((f) => (
                    <View key={f.id} style={linhaSimples}>
                      <Text style={{ color: c.texto, fontWeight: '600' }}>{f.nome}</Text>
                      <View style={{ flexDirection: 'row' }}>
                        <Valor valor={f.media.brl} moeda="BRL" style={suave} />
                        <Text style={suave}>{' · '}</Text>
                        <Valor valor={f.media.usd} moeda="USD" style={suave} />
                      </View>
                    </View>
                  ))}
              </>
            )}
          </Cartao>

          <Cartao>
            <Texto negrito>Ano a ano</Texto>
            {anos.map((a) => (
              <View key={a.ano} style={linhaSimples}>
                <Text style={{ color: c.texto, fontWeight: '600' }}>{a.ano}</Text>
                <View style={{ flexDirection: 'row' }}>
                  <Valor valor={a.brl} moeda="BRL" style={suave} />
                  <Text style={suave}>{' · '}</Text>
                  <Valor valor={a.usd} moeda="USD" style={suave} />
                </View>
              </View>
            ))}
            <Texto pequeno suave>
              Dólar convertido pelo câmbio do dia em que cada provento foi lançado. A média anual divide o total pelo tempo de histórico (mínimo de 12 meses, para não inflar quem começou há pouco).
            </Texto>
          </Cartao>
        </>
      )}

      <Cartao>
        <Texto negrito>Lançar provento</Texto>
        <Seletor
          rotulo="Pessoa"
          itens={membros.map((p) => ({ id: p.id, nome: p.nome }))}
          valor={pessoaId}
          aoMudar={(id) => {
            setPessoaForm(id)
            setAtivoId('')
          }}
        />
        <View style={{ gap: 4 }}>
          <Texto pequeno suave negrito>Ativo</Texto>
          <Botao titulo={ativoEscolhido?.ticker ?? 'Escolher…'} secundario aoPressionar={() => setListaAtivosAberta((v) => !v)} />
          {listaAtivosAberta && (
            <View style={{ borderWidth: 1, borderColor: c.borda, borderRadius: 12, overflow: 'hidden' }}>
              {opcoesAtivo.map((a, n) => (
                <Pressable
                  key={a.id}
                  onPress={() => {
                    setAtivoId(a.id)
                    setMoedaForm('')
                    setListaAtivosAberta(false)
                  }}
                  accessibilityRole="button"
                  style={{ paddingVertical: 12, paddingHorizontal: 12, borderTopWidth: n === 0 ? 0 : 1, borderTopColor: c.borda }}
                >
                  <Text style={{ color: c.texto, fontSize: 15 }}>{a.ticker}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Switch value={verTodos} onValueChange={setVerTodos} accessibilityLabel="Mostrar todos os ativos" />
          <Text style={{ color: c.texto, flex: 1, fontSize: 14 }}>Mostrar todos os ativos, não só os da carteira desta pessoa</Text>
        </View>
        <CampoMes rotulo="Mês do recebimento" valor={mesTxt} aoMudar={setMesTxt} />
        <Seletor
          rotulo="Tipo"
          itens={(Object.keys(ROTULO_TIPO) as TipoProvento[]).map((t) => ({ id: t, nome: ROTULO_TIPO[t] }))}
          valor={tipo}
          aoMudar={setTipo}
        />
        <Campo rotulo={`Valor líquido recebido (${moeda === 'BRL' ? 'R$' : 'US$'})`} value={valorTxt} onChangeText={setValorTxt} keyboardType="decimal-pad" placeholder="0,00" />
        <Seletor rotulo="Moeda" itens={MOEDAS} valor={moeda} aoMudar={setMoedaForm} />
        <Campo
          rotulo="Dólar do dia (R$)"
          value={cambioTxt}
          onChangeText={(t) => {
            setCambioTxt(t)
            setCambioMexido(true)
          }}
          keyboardType="decimal-pad"
        />
        <Campo rotulo="Observação (opcional)" value={obs} onChangeText={setObs} />
        {msg && (
          <Text style={{ color: msg.tipo === 'ok' ? c.ok : c.erro, fontSize: 14 }} accessibilityRole="alert">
            {msg.texto}
          </Text>
        )}
        <Botao titulo="Salvar provento" aoPressionar={() => void salvar()} carregando={salvando} />
      </Cartao>

      {recentes.length > 0 && (
        <Cartao>
          <Texto negrito>Últimos lançamentos</Texto>
          {recentes.map((p) => {
            const a = nomeAtivo.get(p.ativo_id)
            const v = valoresDe(p)
            return (
              <View key={p.id} style={{ gap: 6 }}>
                <View style={linhaSimples}>
                  <Text style={{ color: c.texto, flexShrink: 1 }}>
                    {`${rotuloMes(p.mes)} · `}
                    <Text style={{ fontWeight: '700' }}>{a?.ticker ?? '?'}</Text>
                    {` · ${ROTULO_TIPO[p.tipo]}`}
                    {escopo === FAMILIA ? <Text style={{ color: c.textoSuave }}>{` · ${nomePessoa.get(p.pessoa_id) ?? ''}`}</Text> : null}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Valor valor={p.moeda === 'BRL' ? v.brl : v.usd} moeda={p.moeda} />
                    <Pressable
                      onPress={() => setExcluir(excluir === p.id ? null : p.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Excluir provento de ${a?.ticker ?? ''}`}
                      style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Text style={{ color: c.textoSuave, fontSize: 22 }}>×</Text>
                    </Pressable>
                  </View>
                </View>
                {excluir === p.id && (
                  <View style={{ gap: 8 }}>
                    <Aviso>{`Excluir este provento de ${a?.ticker ?? ''}?`}</Aviso>
                    <Botao titulo="Sim, excluir" aoPressionar={() => void remover(p.id)} />
                    <Botao titulo="Não" secundario aoPressionar={() => setExcluir(null)} />
                  </View>
                )}
              </View>
            )
          })}
        </Cartao>
      )}
    </Tela>
  )
}
