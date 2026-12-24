import { Text, View } from 'react-native'
import { usePreferencias } from '../contexts/PreferenciasContext'
import { formatarPercentual, type Moeda } from '../../../src/lib/formato'
import type { Fatia } from '../../../src/lib/calculos'
import { corDaCategoria, useCores } from '../tema/cores'
import { Valor } from './Valor'

/**
 * Participação de cada banco/corretora no patrimônio: barras horizontais de uma cor só, da maior para
 * a menor, com o nome escrito em cima (a identidade nunca depende de cor).
 */
export default function BarrasInstituicoes({ fatias, todo = 'do patrimônio' }: { fatias: Fatia[]; todo?: string }) {
  const { moedaPrincipal } = usePreferencias()
  const c = useCores()
  const secundaria: Moeda = moedaPrincipal === 'BRL' ? 'USD' : 'BRL'
  const maior = Math.max(...fatias.map((f) => f.pct), 1)
  const valorDe = (f: Fatia, m: Moeda) => (m === 'BRL' ? f.brl : f.usd)

  return (
    <View style={{ gap: 14 }}>
      {fatias.map((f) => (
        <View key={f.id} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: corDaCategoria(c, f.id) }} />
              <Text style={{ color: c.texto, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>
                {f.nome}
              </Text>
            </View>
            <Valor valor={valorDe(f, moedaPrincipal)} moeda={moedaPrincipal} style={{ fontWeight: '600' }} />
          </View>
          <View
            accessibilityRole="image"
            accessibilityLabel={`${f.nome}: ${formatarPercentual(f.pct)} ${todo}`}
            style={{ height: 10, borderRadius: 5, backgroundColor: c.superficie2, overflow: 'hidden' }}
          >
            <View style={{ height: 10, borderRadius: 5, backgroundColor: corDaCategoria(c, f.id), width: `${Math.max(0, (f.pct / maior) * 100)}%` }} />
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Text style={{ color: c.textoSuave, fontSize: 13 }}>{formatarPercentual(f.pct)}</Text>
            <Text style={{ color: c.textoSuave, fontSize: 13 }}>·</Text>
            <Valor valor={valorDe(f, secundaria)} moeda={secundaria} style={{ color: c.textoSuave, fontSize: 13 }} />
          </View>
        </View>
      ))}
    </View>
  )
}
