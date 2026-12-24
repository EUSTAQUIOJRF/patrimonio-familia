import { useCores } from './cores'

/** Estilo do cabeçalho das telas (título grande à esquerda, sem linha embaixo). */
export function useCabecalho() {
  const c = useCores()
  return {
    headerStyle: { backgroundColor: c.fundo, shadowColor: 'transparent', elevation: 0, borderBottomWidth: 0 },
    headerTitleStyle: { color: c.texto, fontWeight: '800' as const, fontSize: 22 },
    headerTintColor: c.marca,
    headerShadowVisible: false,
    headerTitleAlign: 'left' as const,
  }
}
