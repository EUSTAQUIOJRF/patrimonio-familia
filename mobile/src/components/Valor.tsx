import { Text, View, type TextStyle } from 'react-native'
import { usePreferencias } from '../contexts/PreferenciasContext'
import { formatarMoeda, type Moeda } from '../../../src/lib/formato'
import { useCores } from '../tema/cores'

const MASCARA = '••••••'

/** Um valor em uma moeda. Respeita o modo privacidade. */
export function Valor({ valor, moeda, style }: { valor: number; moeda: Moeda; style?: TextStyle }) {
  const { privado } = usePreferencias()
  const c = useCores()
  return <Text style={[{ color: c.texto }, style]}>{privado ? MASCARA : formatarMoeda(valor, moeda)}</Text>
}

/** Valor grande na moeda principal e valor pequeno na outra (o botão BRL/USD inverte). */
export function ValorDuplo({ brl, usd, tamanho = 'normal', sobreHero }: { brl: number; usd: number; tamanho?: 'hero' | 'normal' | 'pequeno'; sobreHero?: boolean }) {
  const { moedaPrincipal } = usePreferencias()
  const c = useCores()
  const secundaria: Moeda = moedaPrincipal === 'BRL' ? 'USD' : 'BRL'
  const valores: Record<Moeda, number> = { BRL: brl, USD: usd }
  const grande = tamanho === 'hero' ? 34 : tamanho === 'normal' ? 22 : 18
  return (
    <View>
      <Valor valor={valores[moedaPrincipal]} moeda={moedaPrincipal} style={{ fontSize: grande, fontWeight: '800', ...(sobreHero ? { color: '#ffffff' } : {}) }} />
      <Valor valor={valores[secundaria]} moeda={secundaria} style={{ fontSize: 14, color: sobreHero ? 'rgba(255,255,255,0.88)' : c.textoSuave }} />
    </View>
  )
}
