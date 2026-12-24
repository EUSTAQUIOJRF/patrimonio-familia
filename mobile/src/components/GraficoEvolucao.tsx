import { useState } from 'react'
import { PanResponder, Text, View } from 'react-native'
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg'
import { usePreferencias } from '../contexts/PreferenciasContext'
import { marcasDoEixo, type PontoMensal } from '../../../src/lib/calculos'
import { formatarCompacto, rotuloMes, rotuloMesCurto, type Moeda } from '../../../src/lib/formato'
import { useCores } from '../tema/cores'
import { Valor } from './Valor'

const MARGEM = { topo: 16, direita: 18, base: 28 }
const ALTURA = 220

/**
 * Evolução do patrimônio mês a mês: linha de 2px, área suave embaixo, marcadores com anel da cor da
 * superfície e leitura do mês ao tocar/arrastar o dedo.
 */
export default function GraficoEvolucao({ pontos }: { pontos: PontoMensal[] }) {
  const { moedaPrincipal: principal, privado } = usePreferencias()
  const c = useCores()
  const [largura, setLargura] = useState(320)
  const [ativo, setAtivo] = useState<number | null>(null)

  const secundaria: Moeda = principal === 'BRL' ? 'USD' : 'BRL'
  const esquerda = privado ? 14 : 62
  const valorDe = (p: PontoMensal, m: Moeda) => (m === 'BRL' ? p.brl : p.usd)
  const simbolo = (m: Moeda) => (m === 'BRL' ? 'R$' : 'US$')

  const n = pontos.length
  const valores = pontos.map((p) => valorDe(p, principal))
  const marcas = marcasDoEixo(Math.min(...valores), Math.max(...valores))
  const dominioMin = marcas[0]
  const dominioMax = marcas[marcas.length - 1]
  const areaW = largura - esquerda - MARGEM.direita
  const areaH = ALTURA - MARGEM.topo - MARGEM.base
  const x = (i: number) => (n === 1 ? esquerda + areaW / 2 : esquerda + (i / (n - 1)) * areaW)
  const y = (v: number) => MARGEM.topo + areaH - ((v - dominioMin) / (dominioMax - dominioMin || 1)) * areaH
  const base = MARGEM.topo + areaH

  const linha = pontos.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(valorDe(p, principal))}`).join(' ')
  const area = `${linha} L${x(n - 1)},${base} L${x(0)},${base} Z`

  const maxRotulos = Math.max(2, Math.floor(areaW / 56))
  const passo = Math.max(1, Math.ceil(n / maxRotulos))
  const mostrarRotulo = (i: number) => (n - 1 - i) % passo === 0

  function maisProximo(px: number): number {
    let melhor = 0
    for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(melhor) - px)) melhor = i
    return melhor
  }

  const dedo = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => setAtivo(maisProximo(e.nativeEvent.locationX)),
    onPanResponderMove: (e) => setAtivo(maisProximo(e.nativeEvent.locationX)),
    onPanResponderTerminationRequest: () => false,
  })

  const ultimo = pontos[n - 1]
  const mostrado = ativo !== null ? pontos[ativo] : ultimo

  return (
    <View style={{ gap: 8 }}>
      <View accessibilityRole="summary">
        <Text style={{ color: c.textoSuave, fontSize: 13 }}>{rotuloMes(mostrado.mes)}</Text>
        <Valor valor={valorDe(mostrado, principal)} moeda={principal} style={{ fontSize: 20, fontWeight: '700' }} />
        <Valor valor={valorDe(mostrado, secundaria)} moeda={secundaria} style={{ fontSize: 13, color: c.textoSuave }} />
      </View>
      <View
        onLayout={(e) => setLargura(Math.max(260, Math.floor(e.nativeEvent.layout.width)))}
        accessibilityRole="image"
        accessibilityLabel={`Evolução do patrimônio de ${rotuloMes(pontos[0].mes)} a ${rotuloMes(ultimo.mes)}`}
        {...dedo.panHandlers}
      >
        <Svg width={largura} height={ALTURA}>
          {marcas.map((m) => (
            <Line key={m} x1={esquerda} x2={largura - MARGEM.direita} y1={y(m)} y2={y(m)} stroke={c.borda} strokeWidth={1} />
          ))}
          {!privado &&
            marcas.map((m) => (
              <SvgText key={`t${m}`} x={esquerda - 8} y={y(m) + 4} fontSize={11} fill={c.textoSuave} textAnchor="end">
                {simbolo(principal)} {formatarCompacto(m)}
              </SvgText>
            ))}
          {pontos.map((p, i) =>
            mostrarRotulo(i) ? (
              <SvgText key={p.mes} x={x(i)} y={base + 18} fontSize={11} fill={c.textoSuave} textAnchor="middle">
                {rotuloMesCurto(p.mes)}
              </SvgText>
            ) : null,
          )}
          {n > 1 && <Path d={area} fill={c.destaque} fillOpacity={0.12} />}
          {n > 1 && <Path d={linha} fill="none" stroke={c.destaque} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
          {ativo !== null && <Line x1={x(ativo)} x2={x(ativo)} y1={MARGEM.topo} y2={base} stroke={c.textoSuave} strokeWidth={1} strokeDasharray="3 3" />}
          {pontos.map((p, i) =>
            n <= 12 || i === n - 1 || i === ativo ? (
              <Circle key={p.mes} cx={x(i)} cy={y(valorDe(p, principal))} r={ativo === i ? 6 : 4.5} fill={c.destaque} stroke={c.superficie} strokeWidth={2} />
            ) : null,
          )}
        </Svg>
      </View>
      <Text style={{ color: c.textoSuave, fontSize: 12 }}>Toque ou arraste sobre o gráfico para ver cada mês.</Text>
    </View>
  )
}
