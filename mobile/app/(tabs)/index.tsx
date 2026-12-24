import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useCambio } from '../../../src/contexts/CambioContext'
import { useDados } from '../../../src/contexts/DadosContext'
import { listaMeses, porInstituicao, porPessoa, retratoAte, serieMensal, totais, type ModoCambio } from '../../../src/lib/calculos'
import { formatarCompacto, formatarPercentual, rotuloMes } from '../../../src/lib/formato'
import BarrasInstituicoes from '../../src/components/BarrasInstituicoes'
import CambioInfo from '../../src/components/CambioInfo'
import GraficoEvolucao from '../../src/components/GraficoEvolucao'
import RoscaFatias from '../../src/components/RoscaFatias'
import { Aviso, Abas, Cartao, Hero, Texto, Tela } from '../../src/components/ui'
import { Valor, ValorDuplo } from '../../src/components/Valor'
import { corDaCategoria, useCores } from '../../src/tema/cores'

const FAMILIA = 'familia'

export default function Patrimonio() {
  const { pessoas, instituicoes, saldos, carregando, erro, recarregar } = useDados()
  const { taxa } = useCambio()
  const c = useCores()
  const [escopo, setEscopo] = useState<string>(FAMILIA)
  const [mesEscolhido, setMesEscolhido] = useState<string | null>(null)
  const [modoPedido, setModoPedido] = useState<ModoCambio>('hoje')
  const [atualizando, setAtualizando] = useState(false)

  // Só quem entra na soma da família aparece nas abas (a filha é só para monitorar ativos).
  const membros = useMemo(() => pessoas.filter((p) => p.entra_na_familia), [pessoas])
  const idsEscopo = useMemo(() => new Set(escopo === FAMILIA ? membros.map((m) => m.id) : [escopo]), [escopo, membros])
  const mesesDoEscopo = useMemo(() => listaMeses(saldos.filter((s) => idsEscopo.has(s.pessoa_id))), [saldos, idsEscopo])
  const mes = mesEscolhido && mesesDoEscopo.includes(mesEscolhido) ? mesEscolhido : (mesesDoEscopo[0] ?? null)

  // Sem cotação do dólar, só dá para usar o câmbio gravado em cada lançamento.
  const modo: ModoCambio = taxa === null ? 'epoca' : modoPedido
  const hoje = taxa ?? 1

  const calculo = useMemo(() => {
    if (!mes) return null
    const retrato = retratoAte(saldos, mes, idsEscopo)
    return {
      retrato,
      total: totais(retrato.itens, modo, hoje),
      instituicoes: porInstituicao(retrato.itens, instituicoes, modo, hoje),
      pessoas: porPessoa(retrato.itens, pessoas, modo, hoje),
      serie: serieMensal(saldos, idsEscopo, modo, hoje),
    }
  }, [mes, saldos, idsEscopo, instituicoes, pessoas, modo, hoje])

  async function atualizar() {
    setAtualizando(true)
    await recarregar()
    setAtualizando(false)
  }

  if (carregando && saldos.length === 0) {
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
          <Texto titulo>Não foi possível carregar os dados</Texto>
          <Aviso erro>{erro}</Aviso>
        </Cartao>
      </Tela>
    )
  }

  const nomeEscopo = escopo === FAMILIA ? 'Família' : (membros.find((m) => m.id === escopo)?.nome ?? '')
  const abas = [{ id: FAMILIA, nome: 'Família' }, ...membros.map((m) => ({ id: m.id, nome: m.nome }))]

  return (
    <Tela aoAtualizar={() => void atualizar()} atualizando={atualizando}>
      <Abas itens={abas} valor={escopo} aoMudar={setEscopo} />

      {!calculo || !mes ? (
        <Cartao>
          <Texto titulo>Ainda não há saldos lançados{escopo === FAMILIA ? '' : ` para ${nomeEscopo}`}</Texto>
          <Texto suave>Use a aba Lançar para informar os saldos de cada banco ou corretora.</Texto>
        </Cartao>
      ) : (
        <>
          <Hero>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '700' }}>{`Patrimônio · ${nomeEscopo} · ${rotuloMes(mes)}`}</Text>
            <ValorDuplo brl={calculo.total.brl} usd={calculo.total.usd} tamanho="hero" sobreHero />
            {calculo.retrato.repetidos > 0 && (
              <Text style={{ color: '#ffffff', fontSize: 13 }}>
                {calculo.retrato.repetidos === 1 ? '1 saldo não foi lançado' : `${calculo.retrato.repetidos} saldos não foram lançados`} em {rotuloMes(mes)}; está valendo o último valor informado.
              </Text>
            )}
            {taxa === null && <Text style={{ color: '#ffffff', fontSize: 13 }}>Sem cotação do dólar no momento: valores convertidos pelo câmbio da época de cada lançamento.</Text>}
          </Hero>

          <Cartao>
            <Texto pequeno suave negrito>
              Mês
            </Texto>
            <Abas itens={mesesDoEscopo.slice(0, 24).map((m) => ({ id: m, nome: rotuloMes(m) }))} valor={mes} aoMudar={setMesEscolhido} />
            <Texto pequeno suave negrito style={{ marginTop: 8 }}>
              Dólar pela cotação
            </Texto>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['hoje', 'epoca'] as const).map((m) => {
                const ativo = modo === m
                return (
                  <Pressable
                    key={m}
                    onPress={() => setModoPedido(m)}
                    disabled={m === 'hoje' && taxa === null}
                    accessibilityRole="button"
                    accessibilityState={{ selected: ativo, disabled: m === 'hoje' && taxa === null }}
                    style={{ flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: ativo ? c.marca : c.borda, backgroundColor: ativo ? c.marca : 'transparent', opacity: m === 'hoje' && taxa === null ? 0.5 : 1 }}
                  >
                    <Text style={{ color: ativo ? c.marcaSobre : c.texto, fontWeight: '600' }}>{m === 'hoje' ? 'de hoje' : 'da época'}</Text>
                  </Pressable>
                )
              })}
            </View>
            <CambioInfo />
          </Cartao>


          {escopo === FAMILIA && calculo.pessoas.length > 1 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {calculo.pessoas.map((f) => (
                <Cartao key={f.id} style={{ flexGrow: 1, flexBasis: '45%', borderTopWidth: 4, borderTopColor: corDaCategoria(c, f.id) }}>
                  <Texto pequeno suave negrito>
                    {f.nome}
                  </Texto>
                  <ValorDuplo brl={f.brl} usd={f.usd} tamanho="pequeno" />
                  <Texto pequeno suave>
                    {formatarPercentual(f.pct)} da família
                  </Texto>
                </Cartao>
              ))}
            </View>
          )}

          <Cartao>
            <Texto titulo style={{ fontSize: 18 }}>
              Por banco e corretora
            </Texto>
            <Texto suave pequeno>
              Participação de cada instituição no total de {rotuloMes(mes)}.
            </Texto>
            <RoscaFatias fatias={calculo.instituicoes} titulo={`R$ ${formatarCompacto(calculo.total.brl)}`} subtitulo="Total" />
            <BarrasInstituicoes fatias={calculo.instituicoes} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.borda, paddingTop: 8, marginTop: 4 }}>
              <Texto negrito>Total</Texto>
              <Valor valor={calculo.total.brl} moeda="BRL" style={{ fontWeight: '700' }} />
            </View>
          </Cartao>

          <Cartao>
            <Texto titulo style={{ fontSize: 18 }}>
              Evolução do patrimônio
            </Texto>
            {calculo.serie.length < 2 ? <Texto suave>O gráfico aparece a partir do segundo mês com saldos lançados.</Texto> : <GraficoEvolucao pontos={calculo.serie} />}
          </Cartao>
        </>
      )}
    </Tela>
  )
}
