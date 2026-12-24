import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { useCores } from '../tema/cores'
import { Cartao, Texto } from './ui'

/** Símbolo da marca Nuvyo (mesmo desenho do ícone do app). */
export function MarcaNuvyo({ tamanho = 48 }: { tamanho?: number }) {
  const barras: [number, number, number, string, string][] = [
    [238, 560, 150, '#ffffff', '#cfe2ff'],
    [352, 480, 230, '#bfe0ff', '#6fb4ff'],
    [466, 395, 315, '#5ec4ff', '#2f8cf0'],
    [580, 300, 410, '#3fe0c4', '#1aa6c4'],
    [694, 205, 505, '#c6f56a', '#43d48a'],
  ]
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 1024 1024">
      <Defs>
        <LinearGradient id="fundo" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#0c3a86" />
          <Stop offset="1" stopColor="#061a4a" />
        </LinearGradient>
        <LinearGradient id="sw" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor="#14a8c8" />
          <Stop offset="0.55" stopColor="#3fdc9a" />
          <Stop offset="1" stopColor="#d4ff63" />
        </LinearGradient>
        {barras.map((b, i) => (
          <LinearGradient key={i} id={`b${i}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={b[3]} />
            <Stop offset="1" stopColor={b[4]} />
          </LinearGradient>
        ))}
      </Defs>
      <Rect width="1024" height="1024" rx="230" fill="url(#fundo)" />
      <Path d="M150 725 C 380 905 830 870 912 242 C 905 310 875 400 820 490 C 700 685 450 810 150 725 Z" fill="url(#sw)" />
      {barras.map((b, i) => (
        <Rect key={i} x={b[0]} y={b[1] - 20} width={92} height={b[2]} rx={22} fill={`url(#b${i})`} />
      ))}
    </Svg>
  )
}

/** Moldura das telas de login, verificação e recuperação de senha. */
export default function TelaAuth({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: ReactNode }) {
  const c = useCores()
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.fundo }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginBottom: 16 }}>
          <MarcaNuvyo tamanho={72} />
          <Texto negrito style={{ fontSize: 26, color: c.texto, marginTop: 6, letterSpacing: 1 }}>
            NUVYO
          </Texto>
        </View>
        <Cartao style={{ gap: 12 }}>
          <Texto titulo>{titulo}</Texto>
          {subtitulo && <Texto suave>{subtitulo}</Texto>}
          {children}
        </Cartao>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
