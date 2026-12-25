import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCores } from '../tema/cores'
import { MarcaNuvyo } from './MarcaNuvyo'
import { Cartao, Texto } from './ui'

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
