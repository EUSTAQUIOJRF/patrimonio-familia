import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Svg, { G, Line, Text as SvgText } from 'react-native-svg'
import { usePreferencias } from '../contexts/PreferenciasContext'
import { marcasDoEixo } from '../../../src/lib/calculos'
import { formatarCompacto, formatarMoeda, rotuloMes, rotuloMesCurto, type Moeda } from '../../../src/lib/formato'
import type { PontoProvento } from '../../../src/lib/proventos'
import { useCores } from '../tema/cores'

const A = 200
const M = { e: 40, d: 4, t: 10, b: 24 }

/** Colunas mensais de uma cor só; toque numa coluna para ver o valor do mês. */
export default function GraficoBarrasMes({ pontos }: { pontos: PontoProvento[] }) {
  const { moedaPrincipal, privado } = usePreferencias()
  const c = useCores()
  const [L, setL] = useState(320)
  const [ativo, setAtivo] = useState<number | null>(null)
  const moeda: Moeda = moedaPrincipal
  const v = (p: PontoProvento) => (moeda === 'BRL' ? p.brl : p.usd)
  const maximo = Math.max(...pontos.map(v), 0)
  const marcas = marcasDoEixo(0, maximo || 1)
  const topo = marcas[marcas.length - 1] || 1
  const largura = (L - M.e - M.d) / pontos.length
  const y = (x: number) => M.t + (A - M.t - M.b) * (1 - x / topo)
  const sel = ativo !== null ? pontos[ativo] : null

  return (
    <View onLayout={(e) => setL(e.nativeEvent.layout.width)}>
      <Text style={{ color: c.textoSuave, fontSize: 14, minHeight: 20 }} accessibilityLiveRegion="polite">
        {sel ? `${rotuloMes(sel.mes)}: ${privado ? '••••••' : formatarMoeda(v(sel), moeda)}` : 'Toque numa coluna para ver o valor do mês.'}
      </Text>
      <View>
        <Svg width={L} height={A} accessibilityLabel="Proventos recebidos por mês">
          {marcas.map((m) => (
            <G key={m}>
              <Line x1={M.e} x2={L - M.d} y1={y(m)} y2={y(m)} stroke={c.borda} strokeWidth={1} />
              <SvgText x={M.e - 6} y={y(m) + 4} fontSize={11} fill={c.textoSuave} textAnchor="end">
                {privado ? '' : formatarCompacto(m)}
              </SvgText>
            </G>
          ))}
          {pontos.map((p, i) => {
            const x0 = M.e + i * largura
            const h = Math.max(0, y(0) - y(v(p)))
            return (
              <G key={p.mes}>
                {/* retângulos via Line grossa: a coluna fica de uma cor só, com ponta reta */}
                <Line
                  x1={x0 + largura / 2}
                  x2={x0 + largura / 2}
                  y1={y(0)}
                  y2={y(0) - Math.max(h, 0.0001)}
                  stroke={ativo === i ? c.marca : c.destaque}
                  strokeWidth={largura * 0.6}
                />
                {i % 2 === 0 && (
                  <SvgText x={x0 + largura / 2} y={A - 7} fontSize={11} fill={c.textoSuave} textAnchor="middle">
                    {rotuloMesCurto(p.mes)}
                  </SvgText>
                )}
              </G>
            )
          })}
          <Line x1={M.e} x2={L - M.d} y1={y(0)} y2={y(0)} stroke={c.textoSuave} strokeWidth={1} />
        </Svg>
        {/* faixas de toque, uma por mês, por cima do desenho */}
        <View style={{ position: 'absolute', left: M.e, top: 0, width: L - M.e - M.d, height: A, flexDirection: 'row' }}>
          {pontos.map((p, i) => (
            <Pressable
              key={p.mes}
              onPress={() => setAtivo(i === ativo ? null : i)}
              accessibilityRole="button"
              accessibilityLabel={`${rotuloMes(p.mes)}: ${privado ? 'oculto' : formatarMoeda(v(p), moeda)}`}
              style={{ flex: 1 }}
            />
          ))}
        </View>
      </View>
    </View>
  )
}
