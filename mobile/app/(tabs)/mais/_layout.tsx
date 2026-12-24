import { Stack } from 'expo-router'
import AcoesDoTopo from '../../../src/components/AcoesDoTopo'
import { useCores } from '../../../src/tema/cores'
import { useCabecalho } from '../../../src/tema/cabecalho'

export default function LayoutMais() {
  const c = useCores()
  const cab = useCabecalho()
  return (
    <Stack screenOptions={{ ...cab, headerRight: () => <AcoesDoTopo />, contentStyle: { backgroundColor: c.fundo }, headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: 'Mais' }} />
      <Stack.Screen name="metas" options={{ title: 'Metas' }} />
      <Stack.Screen name="favoritos" options={{ title: 'Favoritos' }} />
      <Stack.Screen name="comparar" options={{ title: 'Comparar' }} />
      <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
    </Stack>
  )
}
