import { useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'
import { RAIO, useCores } from '../tema/cores'

/** Largura e altura reais de um bloco (para desenhar o degradê com tamanho em pixels, que o iPhone exige). */
function useMedida() {
  const [medida, setMedida] = useState({ w: 0, h: 0 })
  const aoMedir = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout
    setMedida((m) => (Math.abs(m.w - width) < 0.5 && Math.abs(m.h - height) < 0.5 ? m : { w: width, h: height }))
  }
  return { medida, aoMedir }
}

/** Fundo da tela: cor do tema com brilhos suaves coloridos no alto. */
function FundoBrilho() {
  const c = useCores()
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="b1" cx="0.1" cy="0" rx="0.75" ry="0.35">
          <Stop offset="0" stopColor={c.brilho[0]} stopOpacity={c.brilhoOpacidade} />
          <Stop offset="1" stopColor={c.brilho[0]} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="b2" cx="0.95" cy="0.05" rx="0.7" ry="0.3">
          <Stop offset="0" stopColor={c.brilho[1]} stopOpacity={c.brilhoOpacidade} />
          <Stop offset="1" stopColor={c.brilho[1]} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="b3" cx="0.5" cy="0.12" rx="0.6" ry="0.22">
          <Stop offset="0" stopColor={c.brilho[2]} stopOpacity={c.brilhoOpacidade * 0.7} />
          <Stop offset="1" stopColor={c.brilho[2]} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#b1)" />
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#b2)" />
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#b3)" />
    </Svg>
  )
}

/** Tela rolável com margens e fundo do tema. Puxar para baixo atualiza (se `aoAtualizar` for dado). */
export function Tela({ children, aoAtualizar, atualizando, semBarra }: { children: ReactNode; aoAtualizar?: () => void; atualizando?: boolean; semBarra?: boolean }) {
  const c = useCores()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: c.fundo }}>
      <FundoBrilho />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: semBarra ? 32 : 100 + Math.max(insets.bottom, 10), gap: 14 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={aoAtualizar ? <RefreshControl refreshing={Boolean(atualizando)} onRefresh={aoAtualizar} tintColor={c.marca} /> : undefined}
      >
        {children}
      </ScrollView>
    </View>
  )
}

/** Bloco principal colorido (gradiente azul, roxo, rosa e laranja) com texto branco. */
export function Hero({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useCores()
  const { medida, aoMedir } = useMedida()
  return (
    <View onLayout={aoMedir} style={[{ borderRadius: 26, overflow: 'hidden', padding: 20, gap: 8 }, style]}>
      {medida.w > 0 && (
      <Svg width={medida.w} height={medida.h} style={StyleSheet.absoluteFill} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="h" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c.hero[0]} />
            <Stop offset="0.4" stopColor={c.hero[1]} />
            <Stop offset="0.75" stopColor={c.hero[2]} />
            <Stop offset="1" stopColor={c.hero[3]} />
          </LinearGradient>
          <RadialGradient id="hb" cx="0.85" cy="0.1" rx="0.6" ry="0.7">
            <Stop offset="0" stopColor="#ffffff" stopOpacity={0.28} />
            <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={medida.w} height={medida.h} fill="url(#h)" />
        <Rect x="0" y="0" width={medida.w} height={medida.h} fill="url(#hb)" />
      </Svg>
      )}
      {children}
    </View>
  )
}

export function Cartao({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useCores()
  return (
    <View
      style={[
        {
          backgroundColor: c.superficie,
          borderRadius: RAIO,
          borderWidth: 1,
          borderColor: c.borda,
          padding: 16,
          gap: 8,
          shadowColor: c.sombra,
          shadowOpacity: 0.1,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 2,
        },
        style,
      ]}
    >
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
  const { medida, aoMedir } = useMedida()
  const inativo = desativado || carregando
  return (
    <Pressable
      onLayout={aoMedir}
      onPress={aoPressionar}
      disabled={inativo}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          minHeight: 48,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 16,
          overflow: 'hidden',
          backgroundColor: secundario ? 'transparent' : c.botao[0],
          borderWidth: secundario ? 1 : 0,
          borderColor: c.borda,
          opacity: inativo ? 0.55 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {!secundario && medida.w > 0 && (
        <Svg width={medida.w} height={medida.h} style={StyleSheet.absoluteFill} preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="bt" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={c.botao[0]} />
              <Stop offset="1" stopColor={c.botao[1]} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={medida.w} height={medida.h} fill="url(#bt)" />
        </Svg>
      )}
      {carregando ? (
        <ActivityIndicator color={secundario ? c.texto : '#ffffff'} />
      ) : (
        <Text style={{ color: secundario ? c.texto : '#ffffff', fontWeight: '700', fontSize: 16 }}>{titulo}</Text>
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
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -16, flexGrow: 0 }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
      accessibilityRole="tablist"
    >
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
            <Text style={{ color: ativa ? c.marcaSobre : c.texto, fontWeight: '700' }}>{i.nome}</Text>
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
