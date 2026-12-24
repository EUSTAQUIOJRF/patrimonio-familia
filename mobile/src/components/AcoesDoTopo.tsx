import { Pressable, Text, View } from 'react-native'
import { usePreferencias } from '../contexts/PreferenciasContext'
import { useCores } from '../tema/cores'

/** Chips do topo: trocar a moeda principal e esconder os valores. */
export default function AcoesDoTopo() {
  const { privado, alternarPrivado, moedaPrincipal, alternarMoeda } = usePreferencias()
  const c = useCores()
  const chip = (ativo: boolean) => ({
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: ativo ? c.marca : c.borda,
    backgroundColor: ativo ? c.marca : c.superficie,
  })
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginRight: 12 }}>
      <Pressable onPress={alternarMoeda} accessibilityRole="button" accessibilityLabel="Inverter moeda principal entre real e dólar" style={chip(false)}>
        <Text style={{ color: c.texto, fontSize: 13, fontWeight: '600' }}>{moedaPrincipal === 'BRL' ? 'R$ → US$' : 'US$ → R$'}</Text>
      </Pressable>
      <Pressable onPress={alternarPrivado} accessibilityRole="button" accessibilityState={{ selected: privado }} accessibilityLabel="Esconder ou mostrar valores" style={chip(privado)}>
        <Text style={{ color: privado ? c.marcaSobre : c.texto, fontSize: 13, fontWeight: '700' }}>{privado ? 'Oculto' : 'Visível'}</Text>
      </Pressable>
    </View>
  )
}
