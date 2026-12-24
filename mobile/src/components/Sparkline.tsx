import Svg, { Circle, Polyline } from 'react-native-svg'
import { useCores } from '../tema/cores'

/** Mini gráfico de linha (último mês); uma cor só. O texto ao lado dá a leitura exata. */
export default function Sparkline({ serie, rotulo, cor }: { serie: number[]; rotulo: string; cor: string }) {
  const c = useCores()
  const L = 84
  const A = 32
  if (serie.length < 2) return <Svg width={L} height={A} accessibilityLabel={rotulo} />
  const p = 3
  const min = Math.min(...serie)
  const max = Math.max(...serie)
  const faixa = max - min || 1
  const x = (i: number) => p + (i * (L - 2 * p)) / (serie.length - 1)
  const y = (v: number) => A - p - ((v - min) / faixa) * (A - 2 * p)
  const pontos = serie.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  return (
    <Svg width={L} height={A} accessibilityLabel={rotulo}>
      <Polyline points={pontos} fill="none" stroke={cor} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={x(serie.length - 1)} cy={y(serie[serie.length - 1])} r={3} fill={cor} stroke={c.superficie} strokeWidth={1.5} />
    </Svg>
  )
}
