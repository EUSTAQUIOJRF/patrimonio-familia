import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { RAIO, useCores } from '../tema/cores'

/** Tela rolável com margens e fundo do tema. Puxar para baixo atualiza (se `aoAtualizar` for dado). */
export function Tela({ children, aoAtualizar, atualizando }: { children: ReactNode; aoAtualizar?: () => void; atualizando?: boolean }) {
  const c = useCores()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.fundo }}
      contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={aoAtualizar ? <RefreshControl refreshing={Boolean(atualizando)} onRefresh={aoAtualizar} tintColor={c.marca} /> : undefined}
    >
      {children}
    </ScrollView>
  )
}

export function Cartao({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useCores()
  return (
    <View style={[{ backgroundColor: c.superficie, borderRadius: RAIO, borderWidth: StyleSheet.hairlineWidth, borderColor: c.borda, padding: 16, gap: 8 }, style]}>
      {children}
    </View>
  )
}

interface PropsTexto {
  children: ReactNode
  suave?: boolean
  pequeno?: boolean
  negrito?: boolean
  titulo?: boolean
  cor?: string
  style?: StyleProp<TextStyle>
  numberOfLines?: number
}

export function Texto({ children, suave, pequeno, negrito, titulo, cor, style, numberOfLines }: PropsTexto) {
  const c = useCores()
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        { color: cor ?? (suave ? c.textoSuave : c.texto), fontSize: titulo ? 22 : pequeno ? 13 : 16 },
        (negrito || titulo) && { fontWeight: '700' },
        style,
      ]}
    >
      {children}
    </Text>
  )
}

export function Botao({
  titulo,
  aoPressionar,
  desativado,
  carregando,
  secundario,
}: {
  titulo: string
  aoPressionar: () => void
  desativado?: boolean
  carregando?: boolean
  secundario?: boolean
}) {
  const c = useCores()
  const inativo = desativado || carregando
  return (
    <Pressable
      onPress={aoPressionar}
      disabled={inativo}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          minHeight: 48,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 16,
          backgroundColor: secundario ? 'transparent' : c.marca,
          borderWidth: secundario ? 1 : 0,
          borderColor: c.borda,
          opacity: inativo ? 0.55 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={secundario ? c.texto : c.marcaSobre} />
      ) : (
        <Text style={{ color: secundario ? c.texto : c.marcaSobre, fontWeight: '600', fontSize: 16 }}>{titulo}</Text>
      )}
    </Pressable>
  )
}

export function Campo({ rotulo, ...resto }: { rotulo: string } & TextInputProps) {
  const c = useCores()
  return (
    <View style={{ gap: 4 }}>
      <Texto pequeno suave negrito>
        {rotulo}
      </Texto>
      <TextInput
        placeholderTextColor={c.textoSuave}
        style={{
          minHeight: 48,
          borderWidth: 1,
          borderColor: c.borda,
          borderRadius: 12,
          paddingHorizontal: 12,
          fontSize: 16,
          color: c.texto,
          backgroundColor: c.superficie,
        }}
        {...resto}
      />
    </View>
  )
}

export function Aviso({ children, erro }: { children: ReactNode; erro?: boolean }) {
  const c = useCores()
  return (
    <View style={{ backgroundColor: erro ? 'transparent' : c.avisoFundo, borderRadius: 10, padding: erro ? 0 : 12 }}>
      <Text style={{ color: erro ? c.erro : c.alerta, fontSize: 14 }} accessibilityRole={erro ? 'alert' : undefined}>
        {children}
      </Text>
    </View>
  )
}

/** Abas horizontais simples (Família / Eu / Esposa...). */
export function Abas<T extends string>({ itens, valor, aoMudar }: { itens: { id: T; nome: string }[]; valor: T; aoMudar: (id: T) => void }) {
  const c = useCores()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityRole="tablist">
      {itens.map((i) => {
        const ativa = i.id === valor
        return (
          <Pressable
            key={i.id}
            onPress={() => aoMudar(i.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: ativa }}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 16,
              borderRadius: 999,
              backgroundColor: ativa ? c.marca : c.superficie,
              borderWidth: 1,
              borderColor: ativa ? c.marca : c.borda,
            }}
          >
            <Text style={{ color: ativa ? c.marcaSobre : c.texto, fontWeight: '600' }}>{i.nome}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

/** Escolha uma opção entre poucas (tipo, moeda…): botões em linha, que quebram para a linha de baixo. */
export function Seletor<T extends string>({
  rotulo,
  itens,
  valor,
  aoMudar,
}: {
  rotulo: string
  itens: { id: T; nome: string }[]
  valor: T
  aoMudar: (id: T) => void
}) {
  const c = useCores()
  return (
    <View style={{ gap: 4 }}>
      <Texto pequeno suave negrito>
        {rotulo}
      </Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
        {itens.map((i) => {
          const ativa = i.id === valor
          return (
            <Pressable
              key={i.id}
              onPress={() => aoMudar(i.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: ativa }}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 10,
                backgroundColor: ativa ? c.marca : c.superficie,
                borderWidth: 1,
                borderColor: ativa ? c.marca : c.borda,
              }}
            >
              <Text style={{ color: ativa ? c.marcaSobre : c.texto, fontSize: 14, fontWeight: '600' }}>{i.nome}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** Soma `delta` meses a um mês no formato AAAA-MM. */
export function moverMes(mesTexto: string, delta: number): string {
  const [a, m] = mesTexto.split('-').map(Number)
  const d = new Date(a, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Mês em AAAA-MM com setas para o anterior e o próximo (no celular não há seletor de mês nativo). */
export function CampoMes({ rotulo, valor, aoMudar }: { rotulo: string; valor: string; aoMudar: (m: string) => void }) {
  const c = useCores()
  const valido = /^\d{4}-(0[1-9]|1[0-2])$/.test(valor)
  const seta = (txt: string, delta: number, nome: string) => (
    <Pressable
      onPress={() => valido && aoMudar(moverMes(valor, delta))}
      accessibilityRole="button"
      accessibilityLabel={nome}
      disabled={!valido}
      style={{ width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: c.borda, alignItems: 'center', justifyContent: 'center', backgroundColor: c.superficie }}
    >
      <Text style={{ color: c.texto, fontSize: 22 }}>{txt}</Text>
    </Pressable>
  )
  return (
    <View style={{ gap: 4 }}>
      <Texto pequeno suave negrito>
        {rotulo}
      </Texto>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {seta('‹', -1, 'Mês anterior')}
        <TextInput
          value={valor}
          onChangeText={aoMudar}
          placeholder="AAAA-MM"
          placeholderTextColor={c.textoSuave}
          accessibilityLabel={`${rotulo} (AAAA-MM)`}
          keyboardType="numbers-and-punctuation"
          style={{ flex: 1, minHeight: 48, borderWidth: 1, borderColor: c.borda, borderRadius: 12, textAlign: 'center', fontSize: 16, color: c.texto, backgroundColor: c.superficie }}
        />
        {seta('›', 1, 'Próximo mês')}
      </View>
    </View>
  )
}
