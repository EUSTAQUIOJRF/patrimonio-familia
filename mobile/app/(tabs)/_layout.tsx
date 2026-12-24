import { Tabs } from 'expo-router'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { AtivosProvider } from '../../../src/contexts/AtivosContext'
import { CambioProvider } from '../../../src/contexts/CambioContext'
import { DadosProvider } from '../../../src/contexts/DadosContext'
import AcoesDoTopo from '../../src/components/AcoesDoTopo'
import { useCores } from '../../src/tema/cores'

const IconePatrimonio = ({ color }: { color: import("react-native").ColorValue }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill={color as string}>
    <Rect x="3" y="14" width="5" height="7" rx="1.2" />
    <Rect x="9.5" y="9" width="5" height="12" rx="1.2" />
    <Rect x="16" y="3" width="5" height="18" rx="1.2" />
  </Svg>
)

const IconeAtivos = ({ color }: { color: import("react-native").ColorValue }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color as string} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3 17l5-6 4 3 8-9" />
    <Path d="M15 5h5v5" />
  </Svg>
)

const IconeLancar = ({ color }: { color: import("react-native").ColorValue }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color as string} strokeWidth={2} strokeLinecap="round">
    <Path d="M12 5v14M5 12h14" />
  </Svg>
)

const IconeRendimentos = ({ color }: { color: import("react-native").ColorValue }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color as string} strokeWidth={2} strokeLinecap="round">
    <Circle cx="12" cy="12" r="8.5" />
    <Path d="M12 7v10M9.5 9.5c0-1 1-1.6 2.5-1.6s2.5.7 2.5 1.8-1 1.5-2.5 1.9-2.5.8-2.5 1.9 1 1.8 2.5 1.8 2.5-.6 2.5-1.6" />
  </Svg>
)

const IconeMais = ({ color }: { color: import("react-native").ColorValue }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill={color as string}>
    <Circle cx="5.5" cy="12" r="2" />
    <Circle cx="12" cy="12" r="2" />
    <Circle cx="18.5" cy="12" r="2" />
  </Svg>
)

export default function LayoutAbas() {
  const c = useCores()
  return (
    <DadosProvider>
      <CambioProvider>
        <AtivosProvider>
          <Tabs
            screenOptions={{
              headerStyle: { backgroundColor: c.fundo, shadowColor: 'transparent', elevation: 0, borderBottomWidth: 0 },
              headerTitleStyle: { color: c.texto, fontWeight: '800', fontSize: 22 },
              headerTitleAlign: 'left',
              headerRight: () => <AcoesDoTopo />,
              tabBarActiveTintColor: c.destaque,
              tabBarInactiveTintColor: c.textoSuave,
              tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
              // Barra flutuante, com cantos bem arredondados.
              tabBarStyle: {
                position: 'absolute',
                left: 12,
                right: 12,
                bottom: 14,
                height: 66,
                paddingTop: 6,
                paddingBottom: 8,
                borderRadius: 33,
                borderTopWidth: 1,
                borderWidth: 1,
                borderColor: c.borda,
                backgroundColor: c.superficie,
                shadowColor: c.sombra,
                shadowOpacity: 0.25,
                shadowRadius: 18,
                shadowOffset: { width: 0, height: 8 },
                elevation: 8,
              },
              tabBarItemStyle: { borderRadius: 26 },
            }}
          >
            <Tabs.Screen
              name="index"
              options={{ title: 'Patrimônio', tabBarIcon: ({ color }) => <IconePatrimonio color={color} /> }}
            />
            <Tabs.Screen
              name="lancar"
              options={{ title: 'Lançar', tabBarIcon: ({ color }) => <IconeLancar color={color} /> }}
            />
            <Tabs.Screen
              name="ativos"
              options={{ title: 'Ativos', tabBarIcon: ({ color }) => <IconeAtivos color={color} /> }}
            />
            <Tabs.Screen
              name="rendimentos"
              options={{ title: 'Rendimentos', tabBarLabel: 'Renda', tabBarIcon: ({ color }) => <IconeRendimentos color={color} /> }}
            />
            <Tabs.Screen
              name="mais"
              options={{ title: 'Mais', headerShown: false, tabBarIcon: ({ color }) => <IconeMais color={color} /> }}
            />
          </Tabs>
        </AtivosProvider>
      </CambioProvider>
    </DadosProvider>
  )
}
