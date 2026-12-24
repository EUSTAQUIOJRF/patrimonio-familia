import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCores } from '../tema/cores'

/** Só o que usamos das propriedades que a navegação entrega à barra de abas. */
export interface PropsBarra {
  state: { index: number; routes: { key: string; name: string }[] }
  descriptors: Record<
    string,
    { options: { title?: string; tabBarLabel?: unknown; tabBarAccessibilityLabel?: string; tabBarIcon?: (p: { focused: boolean; color: string; size: number }) => ReactNode } }
  >
  navigation: {
    emit: (e: { type: 'tabPress' | 'tabLongPress'; target: string; canPreventDefault?: boolean }) => { defaultPrevented: boolean }
    navigate: (nome: string) => void
  }
}

/** Barra de abas flutuante: uma pílula solta do fundo, acima da área do gesto de início do iPhone. */
export default function BarraFlutuante({ state, descriptors, navigation }: PropsBarra) {
  const c = useCores()
  const insets = useSafeAreaInsets()
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingBottom: Math.max(insets.bottom, 10) }}>
      <View
        style={{
          flexDirection: 'row',
          height: 66,
          borderRadius: 33,
          paddingHorizontal: 6,
          backgroundColor: c.superficie,
          borderWidth: 1,
          borderColor: c.borda,
          shadowColor: c.sombra,
          shadowOpacity: 0.25,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 8,
        }}
      >
        {state.routes.map((rota, i) => {
          const { options } = descriptors[rota.key]
          const foco = state.index === i
          const cor = foco ? c.destaque : c.textoSuave
          const rotulo = typeof options.tabBarLabel === 'string' ? options.tabBarLabel : (options.title ?? rota.name)
          return (
            <Pressable
              key={rota.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: foco }}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? rotulo}
              onPress={() => {
                const e = navigation.emit({ type: 'tabPress', target: rota.key, canPreventDefault: true })
                if (!foco && !e.defaultPrevented) navigation.navigate(rota.name)
              }}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: rota.key })}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}
            >
              {options.tabBarIcon?.({ focused: foco, color: cor, size: 24 })}
              <Text style={{ color: cor, fontSize: 10, fontWeight: '700' }} numberOfLines={1}>
                {rotulo}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
