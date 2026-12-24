import type { ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useCores } from '../tema/cores'

export interface ColunaTabela {
  id: string
  titulo: string
  cor: string
}
export interface LinhaTabela {
  chave: string
  rotulo: string
  /** Título de um grupo (linha só com o nome do grupo, sem valores). */
  grupo?: boolean
  celulas?: { texto: string; melhor?: boolean }[]
}

const LARG_ROTULO = 118
const LARG_COL = 104
const ALTURA = 48

/** Tabela com a coluna de rótulos fixa e as colunas dos ativos rolando para o lado. */
export default function TabelaComparativa({ colunas, linhas }: { colunas: ColunaTabela[]; linhas: LinhaTabela[] }): ReactNode {
  const c = useCores()
  const celula = (conteudo: ReactNode, largura: number, chave: string, opcoes?: { fundo?: string }) => (
    <View
      key={chave}
      style={{ width: largura, height: ALTURA, justifyContent: 'center', paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: c.borda, backgroundColor: opcoes?.fundo }}
    >
      {conteudo}
    </View>
  )
  return (
    <View style={{ flexDirection: 'row' }}>
      <View style={{ width: LARG_ROTULO }}>
        {celula(<Text style={{ color: c.textoSuave, fontSize: 12, fontWeight: '700' }}>Indicador</Text>, LARG_ROTULO, 'cab')}
        {linhas.map((l) =>
          celula(
            <Text numberOfLines={2} style={{ color: l.grupo ? c.marca : c.texto, fontSize: l.grupo ? 12 : 13, fontWeight: l.grupo ? '800' : '600' }}>
              {l.rotulo}
            </Text>,
            LARG_ROTULO,
            l.chave,
            l.grupo ? { fundo: c.superficie2 } : undefined,
          ),
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator accessibilityLabel="Tabela comparativa, role para o lado">
        <View>
          <View style={{ flexDirection: 'row' }}>
            {colunas.map((col) =>
              celula(
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: col.cor }} />
                  <Text style={{ color: c.texto, fontWeight: '800', fontSize: 13 }} numberOfLines={1}>
                    {col.titulo}
                  </Text>
                </View>,
                LARG_COL,
                col.id,
              ),
            )}
          </View>
          {linhas.map((l) => (
            <View key={l.chave} style={{ flexDirection: 'row' }}>
              {colunas.map((col, i) => {
                const cel = l.celulas?.[i]
                return celula(
                  l.grupo ? null : (
                    <Text numberOfLines={2} style={{ color: cel?.melhor ? c.ok : c.texto, fontSize: 13, fontWeight: cel?.melhor ? '800' : '400' }}>
                      {cel?.texto ?? '—'}
                      {cel?.melhor ? ' ★' : ''}
                    </Text>
                  ),
                  LARG_COL,
                  `${l.chave}-${col.id}`,
                  l.grupo ? { fundo: c.superficie2 } : undefined,
                )
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  )
}
