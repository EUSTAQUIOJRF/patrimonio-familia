import { useMemo, useRef, useState } from 'react'
import { PanResponder, Text, View } from 'react-native'
import Svg, { Circle, G, Line, Polyline, Text as SvgText } from 'react-native-svg'
import { espalharRotulos } from '../../../src/lib/indicadores'
import { useCores } from '../tema/cores'

export interface SerieComparada {
  id: string
  nome: string
  cor: string
  pontos: { t: number; v: number }[]
}

const A = 250
const M = { e: 34, d: 58, t: 10, b: 24 }
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
const mesAno = (t: number) => new Date(t).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit', timeZone: 'UTC' }).replace('.', '')

/** Linhas na base 100 (o ponto de partida vale 100). Nome no fim de cada linha; arraste o dedo para ler os valores. */
export default function GraficoComparacao({ series }: { series: SerieComparada[] }) {
  const c = useCores()
  const [L, setL] = useState(340)
  const [cursor, setCursor] = useState<number | null>(null)
  const larguraRef = useRef(L)
  larguraRef.current = L

  const g = useMemo(() => {
    const todos = series.flatMap((s) => s.pontos)
    if (todos.length === 0) return null
    const t0 = Math.min(...todos.map((p) => p.t))
    const t1 = Math.max(...todos.map((p) => p.t))
    let min = Math.min(...todos.map((p) => p.v), 100)
    let max = Math.max(...todos.map((p) => p.v), 100)
    const folga = (max - min) * 0.08 || 5
    min -= folga
    max += folga
    const x = (t: number) => M.e + ((t - t0) / (t1 - t0 || 1)) * (L - M.e - M.d)
    const y = (v: number) => M.t + (1 - (v - min) / (max - min)) * (A - M.t - M.b)
    const fim = series.map((s) => (s.pontos.length ? y(s.pontos[s.pontos.length - 1].v) : 0))
    const rotulos = espalharRotulos(fim, 13, M.t + 6, A - M.b)
    const marcas = [0, 1, 2, 3].map((i) => t0 + ((t1 - t0) * i) / 3)
    const grade = [min, 100, max].map((v) => Math.round(v))
    return { t0, t1, x, y, fim, rotulos, marcas, grade }
  }, [series, L])

  const gRef = useRef(g)
  gRef.current = g
  const pan = useMemo(() => {
    const mover = (px: number) => {
      const gg = gRef.current
      if (!gg) return
      const frac = Math.min(1, Math.max(0, (px - M.e) / (larguraRef.current - M.e - M.d)))
      setCursor(gg.t0 + frac * (gg.t1 - gg.t0))
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => mover(e.nativeEvent.locationX),
      onPanResponderMove: (e) => mover(e.nativeEvent.locationX),
      onPanResponderRelease: () => setCursor(null),
      onPanResponderTerminate: () => setCursor(null),
    })
  }, [])

  if (!g) return <Text style={{ color: c.textoSuave }}>Sem histórico de preço para desenhar.</Text>

  const valorEm = (s: SerieComparada, t: number) => {
    let ref: { t: number; v: number } | null = null
    for (const p of s.pontos) {
      if (p.t <= t) ref = p
      else break
    }
    return ref
  }

  return (
    <View onLayout={(e) => setL(e.nativeEvent.layout.width)} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }} accessibilityLabel="Legenda">
        {series.map((s) => (
          <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: s.cor }} />
            <Text style={{ color: c.texto, fontWeight: '700' }}>{s.nome}</Text>
          </View>
        ))}
      </View>
      <Text style={{ color: c.textoSuave, fontSize: 13, minHeight: 34 }} accessibilityLiveRegion="polite">
        {cursor === null
          ? 'Arraste o dedo sobre o gráfico para ver os valores. 100 = preço de 12 meses atrás.'
          : `${new Date(cursor).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}: ` +
            series
              .map((s) => {
                const p = valorEm(s, cursor)
                return p ? `${s.nome} ${fmt(p.v)}` : null
              })
              .filter(Boolean)
              .join(' · ')}
      </Text>
      <View {...pan.panHandlers}>
        <Svg width={L} height={A} accessibilityLabel="Evolução do preço de cada ativo em 12 meses, com o preço inicial igual a 100">
          {g.grade.map((v, i) => (
            <G key={`${v}-${i}`}>
              <Line x1={M.e} x2={L - M.d} y1={g.y(v)} y2={g.y(v)} stroke={v === 100 ? c.textoSuave : c.borda} strokeWidth={1} strokeDasharray={v === 100 ? '3 3' : undefined} />
              <SvgText x={M.e - 5} y={g.y(v) + 4} fontSize={11} fill={c.textoSuave} textAnchor="end">
                {String(v)}
              </SvgText>
            </G>
          ))}
          {g.marcas.map((t, i) => (
            <SvgText key={t} x={g.x(t)} y={A - 7} fontSize={11} fill={c.textoSuave} textAnchor={i === 0 ? 'start' : i === g.marcas.length - 1 ? 'end' : 'middle'}>
              {mesAno(t)}
            </SvgText>
          ))}
          {series.map((s) => (
            <Polyline key={s.id} points={s.pontos.map((p) => `${g.x(p.t).toFixed(1)},${g.y(p.v).toFixed(1)}`).join(' ')} fill="none" stroke={s.cor} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {series.map((s, i) => {
            const ult = s.pontos[s.pontos.length - 1]
            if (!ult) return null
            return (
              <G key={s.id}>
                <Circle cx={g.x(ult.t)} cy={g.fim[i]} r={4} fill={s.cor} stroke={c.superficie} strokeWidth={2} />
                <SvgText x={g.x(ult.t) + 8} y={g.rotulos[i] + 4} fontSize={12} fontWeight="700" fill={c.texto}>
                  {s.nome}
                </SvgText>
              </G>
            )
          })}
          {cursor !== null && <Line x1={g.x(cursor)} x2={g.x(cursor)} y1={M.t} y2={A - M.b} stroke={c.textoSuave} strokeWidth={1} />}
        </Svg>
      </View>
    </View>
  )
}
