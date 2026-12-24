import { useMemo, useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'
import { useAtivos } from '../../../../src/contexts/AtivosContext'
import { useCambio } from '../../../../src/contexts/CambioContext'
import { useDados } from '../../../../src/contexts/DadosContext'
import { CLASSES, ROTULO_CLASSE, ROTULO_CLASSE_UM } from '../../../../src/lib/ativos'
import { lerValor } from '../../../../src/lib/calculos'
import { mesAtual, rotuloMes, type Moeda } from '../../../../src/lib/formato'
import { andamentoMeta, type Meta, type Situacao, type TipoMeta } from '../../../../src/lib/metas'
import type { ClasseAtivo } from '../../../../src/lib/tipos'
import { Aviso, Botao, Campo, CampoMes, Cartao, Seletor, Tela, Texto } from '../../../src/components/ui'
import { Valor } from '../../../src/components/Valor'
import { usePreferencias } from '../../../src/contexts/PreferenciasContext'
import { supabase } from '../../../src/plataforma/supabase'
import { useCores } from '../../../src/tema/cores'

const FAMILIA = 'familia'

const ROTULO_SITUACAO: Record<Situacao, string> = {
  atingida: '✓ Meta atingida',
  no_ritmo: '● No ritmo',
  atrasada: '▲ Atrasada',
  acompanhando: '● Acompanhando',
  sem_prazo: '○ Sem prazo',
}

const TIPOS: { id: TipoMeta; nome: string }[] = [
  { id: 'patrimonio', nome: 'Patrimônio total' },
  { id: 'moeda', nome: 'Só uma moeda' },
  { id: 'classe', nome: 'Tipo de ativo' },
  { id: 'ativo', nome: 'Um ativo' },
]
const DESCRICAO_TIPO: Record<TipoMeta, string> = {
  patrimonio: 'Soma de tudo o que está nos saldos lançados.',
  moeda: 'Conta só o que está lançado nessa moeda (ex.: só os dólares). Não mistura com o resto do patrimônio.',
  classe: 'Conta só os ativos desse tipo na carteira (ex.: só FIIs).',
  ativo: 'Conta só esse ativo na carteira, em valor ou em quantidade de cotas.',
}
const MOEDAS: { id: Moeda; nome: string }[] = [
  { id: 'BRL', nome: 'Real (R$)' },
  { id: 'USD', nome: 'Dólar (US$)' },
]

const numero = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 8 })
const pctTxt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

function proximoAno(): string {
  const [a, m] = mesAtual().slice(0, 7).split('-').map(Number)
  return `${a + 1}-${String(m).padStart(2, '0')}`
}

export default function Metas() {
  const { pessoas, saldos, carregando: cp, erro: ep } = useDados()
  const { ativos, posicoes, cotacoes, metas, avisoMetas, carregando, erro, recarregar } = useAtivos()
  const { taxa } = useCambio()
  const { privado } = usePreferencias()
  const c = useCores()
  const [atualizando, setAtualizando] = useState(false)

  const membros = useMemo(() => pessoas.filter((p) => p.entra_na_familia), [pessoas])
  const nomePessoa = useMemo(() => new Map(pessoas.map((p) => [p.id, p.nome])), [pessoas])
  const mapaAtivo = useMemo(() => new Map(ativos.map((a) => [a.id, a])), [ativos])
  const dados = { pessoas, saldos, ativos, posicoes, cotacoes, taxa, hojeMes: mesAtual() }

  // formulário
  const [tipo, setTipo] = useState<TipoMeta>('moeda')
  const [escopo, setEscopo] = useState(FAMILIA)
  const [ativoId, setAtivoId] = useState('')
  const [listaAberta, setListaAberta] = useState(false)
  const [classe, setClasse] = useState<ClasseAtivo>('fii')
  const [alvoEm, setAlvoEm] = useState<'valor' | 'quantidade'>('valor')
  const [alvoTxt, setAlvoTxt] = useState('')
  const [moeda, setMoeda] = useState<Moeda>('USD')
  const [comPrazo, setComPrazo] = useState(false)
  const [prazoTxt, setPrazoTxt] = useState(proximoAno())
  const [nome, setNome] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [excluir, setExcluir] = useState<string | null>(null)

  function titulo(m: Meta): string {
    if (m.nome) return m.nome
    const quem = m.pessoa_id === null ? 'da Família' : `de ${nomePessoa.get(m.pessoa_id) ?? ''}`
    if (m.tipo === 'patrimonio') return `Patrimônio ${quem}`
    if (m.tipo === 'moeda') return `${m.moeda_alvo === 'USD' ? 'Dólares' : 'Reais'} ${quem}`
    if (m.tipo === 'classe') return `${m.classe ? ROTULO_CLASSE[m.classe] : 'Tipo'} ${quem}`
    return `${mapaAtivo.get(m.ativo_id ?? '')?.ticker ?? 'Ativo'} ${quem}`
  }

  async function criar() {
    setMsg(null)
    const alvo = lerValor(alvoTxt)
    if (alvo === null || alvo <= 0) return setMsg('Informe o valor da meta (maior que zero).')
    if (tipo === 'ativo' && !ativoId) return setMsg('Escolha o ativo da meta.')
    if (comPrazo && !/^\d{4}-(0[1-9]|1[0-2])$/.test(prazoTxt)) return setMsg('Prazo inválido (use AAAA-MM).')
    const porQuantidade = tipo === 'ativo' && alvoEm === 'quantidade'
    setSalvando(true)
    const { error } = await supabase.from('metas').insert({
      tipo,
      nome: nome.trim() || null,
      pessoa_id: escopo === FAMILIA ? null : escopo,
      ativo_id: tipo === 'ativo' ? ativoId : null,
      classe: tipo === 'classe' ? classe : null,
      alvo_valor: porQuantidade ? null : alvo,
      alvo_quantidade: porQuantidade ? alvo : null,
      moeda_alvo: moeda,
      prazo: comPrazo ? `${prazoTxt}-01` : null,
    })
    setSalvando(false)
    if (error) {
      const antigo = error.message.includes('metas_tipo_check') || error.message.includes('metas_check') || error.message.includes('classe')
      return setMsg(antigo ? 'Rode o arquivo supabase/07_metas_independentes.sql no Supabase para liberar esse tipo de meta.' : error.message)
    }
    await recarregar()
    setAlvoTxt('')
    setNome('')
  }

  async function remover(m: Meta) {
    setExcluir(null)
    const { error } = await supabase.from('metas').delete().eq('id', m.id)
    if (error) return setMsg(error.message)
    await recarregar()
  }

  async function atualizar() {
    setAtualizando(true)
    await recarregar()
    setAtualizando(false)
  }

  if ((carregando || cp) && metas.length === 0 && pessoas.length === 0) {
    return (
      <Tela semBarra>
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

  const porQuantidadeForm = tipo === 'ativo' && alvoEm === 'quantidade'
  const quemForm = [{ id: FAMILIA, nome: 'Família' }, ...(tipo === 'ativo' ? pessoas : membros).map((p) => ({ id: p.id, nome: p.nome }))]
  const ativoEscolhido = mapaAtivo.get(ativoId)

  return (
    <Tela aoAtualizar={() => void atualizar()} atualizando={atualizando}>
      {avisoMetas && <Aviso erro>{avisoMetas}</Aviso>}

      {metas.length === 0 && !avisoMetas && (
        <Cartao>
          <Texto negrito>Nenhuma meta ainda</Texto>
          <Texto suave>
            Crie uma meta (ex.: US$ 5.000 em dólar, ou R$ 100.000 em FIIs). Cada meta mede só o que ela diz, sem depender do patrimônio total.
          </Texto>
        </Cartao>
      )}

      {metas.map((m, n) => {
        const { av, formato, ritmo, semDados } = andamentoMeta(m, dados)
        const dinheiro = formato === 'dinheiro'
        const cor = av.situacao === 'atingida' ? c.ok : av.situacao === 'atrasada' ? c.alerta : c.categorias[n % c.categorias.length]
        const mostrar = (v: number, estilo?: object) =>
          dinheiro ? <Valor valor={v} moeda={m.moeda_alvo} style={estilo} /> : <Text style={estilo}>{privado ? '••••' : `${numero(v)} cotas`}</Text>
        const suave = { color: c.textoSuave, fontSize: 14 }
        return (
          <Cartao key={m.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <Text style={{ color: c.texto, fontSize: 18, fontWeight: '800', flexShrink: 1 }}>{titulo(m)}</Text>
              <Pressable
                onPress={() => setExcluir(excluir === m.id ? null : m.id)}
                accessibilityRole="button"
                accessibilityLabel={`Excluir meta ${titulo(m)}`}
                style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginTop: -8, marginRight: -8 }}
              >
                <Text style={{ color: c.textoSuave, fontSize: 24 }}>×</Text>
              </Pressable>
            </View>
            <Text style={{ color: av.situacao === 'atingida' ? c.ok : av.situacao === 'atrasada' ? c.alerta : c.textoSuave, fontWeight: '700', fontSize: 13 }}>
              {ROTULO_SITUACAO[av.situacao]}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={{ color: c.texto, fontSize: 34, fontWeight: '800' }}>{`${pctTxt(av.pct)}%`}</Text>
              <Text style={suave}>concluído</Text>
            </View>
            <View
              style={{ height: 14, borderRadius: 7, backgroundColor: c.superficie2, overflow: 'hidden' }}
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: Math.round(av.pct) }}
              accessibilityLabel={`${titulo(m)}: ${Math.round(av.pct)}% da meta`}
            >
              <View style={{ height: 14, borderRadius: 7, width: `${av.pct}%`, backgroundColor: cor }} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
              {mostrar(av.atual, { color: c.texto, fontWeight: '700', fontSize: 15 })}
              <Text style={suave}>{' de '}</Text>
              {mostrar(av.alvo, suave)}
            </View>
            {av.falta > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                <Text style={suave}>{`Faltam ${pctTxt(100 - av.pct)}% · `}</Text>
                {mostrar(av.falta, suave)}
              </View>
            )}
            {m.prazo && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                <Text style={suave}>
                  {`Prazo: ${rotuloMes(`${m.prazo.slice(0, 7)}-01`)}`}
                  {av.mesesRestantes !== null && av.mesesRestantes > 0 ? ` (${av.mesesRestantes} ${av.mesesRestantes === 1 ? 'mês' : 'meses'})` : ''}
                </Text>
                {av.aporteMensal !== null && (
                  <>
                    <Text style={suave}>{' · para chegar lá: '}</Text>
                    {mostrar(av.aporteMensal, suave)}
                    <Text style={suave}>{dinheiro ? ' por mês' : ' por mês'}</Text>
                  </>
                )}
              </View>
            )}
            {(m.tipo === 'patrimonio' || m.tipo === 'moeda') && av.situacao !== 'atingida' && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                {semDados ? (
                  <Text style={suave}>Ainda não há saldos lançados nessa moeda para calcular o ritmo.</Text>
                ) : ritmo === null ? (
                  <Text style={suave}>O ritmo aparece a partir do segundo mês com saldos lançados.</Text>
                ) : ritmo <= 0 ? (
                  <Text style={suave}>Nos últimos meses não cresceu; sem previsão.</Text>
                ) : av.previsaoMes ? (
                  <>
                    <Text style={suave}>{'No ritmo dos últimos meses (+'}</Text>
                    {mostrar(ritmo, suave)}
                    <Text style={suave}>{` por mês), você chega em ${rotuloMes(av.previsaoMes)}.`}</Text>
                  </>
                ) : (
                  <Text style={suave}>No ritmo atual a meta levaria mais de 50 anos.</Text>
                )}
              </View>
            )}
            {excluir === m.id && (
              <View style={{ gap: 8 }}>
                <Aviso>{`Excluir a meta "${titulo(m)}"?`}</Aviso>
                <Botao titulo="Sim, excluir" aoPressionar={() => void remover(m)} />
                <Botao titulo="Não" secundario aoPressionar={() => setExcluir(null)} />
              </View>
            )}
          </Cartao>
        )
      })}

      <Cartao>
        <Texto negrito>Nova meta</Texto>
        <Seletor
          rotulo="O que medir"
          itens={TIPOS}
          valor={tipo}
          aoMudar={(t) => {
            setTipo(t)
            setEscopo(FAMILIA)
            if (t === 'moeda') setMoeda('USD')
          }}
        />
        <Texto pequeno suave>{DESCRICAO_TIPO[tipo]}</Texto>
        <Seletor rotulo="De quem" itens={quemForm} valor={escopo} aoMudar={setEscopo} />
        {tipo === 'classe' && <Seletor rotulo="Tipo de ativo" itens={CLASSES.map((k) => ({ id: k, nome: ROTULO_CLASSE_UM[k] }))} valor={classe} aoMudar={setClasse} />}
        {tipo === 'ativo' && (
          <>
            <View style={{ gap: 4 }}>
              <Texto pequeno suave negrito>Ativo</Texto>
              <Botao titulo={ativoEscolhido?.ticker ?? 'Escolher…'} secundario aoPressionar={() => setListaAberta((v) => !v)} />
              {listaAberta && (
                <View style={{ borderWidth: 1, borderColor: c.borda, borderRadius: 12, overflow: 'hidden' }}>
                  {ativos.map((a, i) => (
                    <Pressable
                      key={a.id}
                      onPress={() => {
                        setAtivoId(a.id)
                        setListaAberta(false)
                      }}
                      accessibilityRole="button"
                      style={{ paddingVertical: 12, paddingHorizontal: 12, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.borda }}
                    >
                      <Text style={{ color: c.texto, fontSize: 15 }}>{a.ticker}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
            <Seletor
              rotulo="Meta em"
              itens={[
                { id: 'valor', nome: 'Valor (dinheiro)' },
                { id: 'quantidade', nome: 'Quantidade de cotas' },
              ]}
              valor={alvoEm}
              aoMudar={setAlvoEm}
            />
          </>
        )}
        {!porQuantidadeForm && <Seletor rotulo={tipo === 'moeda' ? 'Moeda' : 'Moeda da meta'} itens={MOEDAS} valor={moeda} aoMudar={setMoeda} />}
        <Campo
          rotulo={porQuantidadeForm ? 'Quantidade alvo' : `Valor alvo (${moeda === 'BRL' ? 'R$' : 'US$'})`}
          value={alvoTxt}
          onChangeText={setAlvoTxt}
          keyboardType="decimal-pad"
          placeholder={porQuantidadeForm ? '500' : '5.000,00'}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Switch value={comPrazo} onValueChange={setComPrazo} accessibilityLabel="Definir um prazo" />
          <Text style={{ color: c.texto, flex: 1, fontSize: 14 }}>Definir um prazo</Text>
        </View>
        {comPrazo && <CampoMes rotulo="Prazo" valor={prazoTxt} aoMudar={setPrazoTxt} />}
        <Campo rotulo="Nome (opcional)" value={nome} onChangeText={setNome} placeholder="Ex.: Reserva em dólar" />
        {msg && <Aviso erro>{msg}</Aviso>}
        <Botao titulo="Criar meta" aoPressionar={() => void criar()} carregando={salvando} />
      </Cartao>
    </Tela>
  )
}
