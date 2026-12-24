import { Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { usePreferencias } from '../contexts/PreferenciasContext'
import type { Fatia } from '../../../src/lib/calculos'
import { formatarPercentual } from '../../../src/lib/formato'
import { corDaCategoria, useCores } from '../tema/cores'

const TAM = 176
const ESP = 26

/** Rosca colorida com a participação de cada item (as mesmas cores das barras). Nomes ficam na legenda. */
export default function RoscaFatias({ fatias, titulo, subtitulo }: { fatias: Fatia[]; titulo: string; subtitulo?: string }) {
  const c = useCores()
  const { privado } = usePreferencias()
  const r = (TAM - ESP) / 2
  const circ = 2 * Math.PI * r
  const soma = fatias.reduce((a, f) => a + f.pct, 0) || 1
  const inicios = fatias.map((_, i) => fatias.slice(0, i).reduce((a, f) => a + (f.pct / soma) * circ, 0))
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <View style={{ width: TAM, height: TAM, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={TAM} height={TAM} accessibilityLabel={`Participação: ${fatias.map((f) => `${f.nome} ${formatarPercentual(f.pct)}`).join(', ')}`}>
          <Circle cx={TAM / 2} cy={TAM / 2} r={r} stroke={c.superficie2} strokeWidth={ESP} fill="none" />
          {fatias.map((f, i) => {
            const parte = (f.pct / soma) * circ
            const folga = fatias.length > 1 ? 3 : 0
            const tracado = Math.max(parte - folga, 0.5)
            return (
              <Circle
                key={f.id}
                cx={TAM / 2}
                cy={TAM / 2}
                r={r}
                stroke={corDaCategoria(c, f.id)}
                strokeWidth={ESP}
                fill="none"
                strokeDasharray={`${tracado} ${circ - tracado}`}
                strokeDashoffset={-inicios[i]}
                strokeLinecap="butt"
                transform={`rotate(-90 ${TAM / 2} ${TAM / 2})`}
              />
            )
          })}
        </Svg>
        <View style={{ position: 'absolute', alignItems: 'center', maxWidth: TAM - ESP * 2 - 8 }}>
          <Text style={{ color: c.textoSuave, fontSize: 12, fontWeight: '600' }}>{subtitulo}</Text>
          <Text style={{ color: c.texto, fontSize: 17, fontWeight: '800' }} numberOfLines={1} adjustsFontSizeToFit>
            {privado ? '••••' : titulo}
          </Text>
        </View>
      </View>
    </View>
  )
}
