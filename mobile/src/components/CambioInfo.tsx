import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useCambio } from '../../../src/contexts/CambioContext'
import { lerValor } from '../../../src/lib/calculos'
import { useCores } from '../tema/cores'
import { Aviso, Botao, Campo, Texto } from './ui'

function dataBR(iso: string): string {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

/** Mostra a cotação do dólar em uso, com opção de atualizar ou digitar manualmente. */
export default function CambioInfo() {
  const { taxa, data, fonte, carregando, atualizar, definirManual } = useCambio()
  const c = useCores()
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  async function salvar() {
    const v = lerValor(texto)
    if (v === null || v <= 0) return setErro('Digite um valor maior que zero, por exemplo 5,35.')
    await definirManual(v)
    setEditando(false)
    setErro(null)
  }

  const origem =
    fonte === 'online' ? 'cotação de hoje' : fonte === 'manual' ? 'digitada por você' : data ? `último valor guardado (${dataBR(data)})` : ''

  return (
    <View style={{ gap: 8 }}>
      {taxa !== null ? (
        <Text style={{ color: c.textoSuave, fontSize: 14 }}>
          <Text style={{ color: c.texto, fontWeight: '700' }}>US$ 1 = R$ {taxa.toLocaleString('pt-BR', { minimumFractionDigits: 4 })}</Text> · {origem}
        </Text>
      ) : (
        <Texto suave pequeno>
          {carregando ? 'Buscando a cotação do dólar…' : 'Cotação do dólar indisponível.'}
        </Texto>
      )}
      {fonte === 'salvo' && <Aviso>Sem conexão com a cotação online.</Aviso>}
      {!editando ? (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Pressable onPress={() => void atualizar()} accessibilityRole="button">
            <Text style={{ color: c.marca, fontWeight: '600' }}>{carregando ? 'Atualizando…' : 'Atualizar dólar'}</Text>
          </Pressable>
          <Pressable onPress={() => setEditando(true)} accessibilityRole="button">
            <Text style={{ color: c.marca, fontWeight: '600' }}>Digitar manualmente</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Campo rotulo="Reais por US$ 1" value={texto} onChangeText={setTexto} keyboardType="decimal-pad" placeholder="5,35" />
          {erro && <Aviso erro>{erro}</Aviso>}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Botao titulo="Salvar" aoPressionar={() => void salvar()} />
            </View>
            <View style={{ flex: 1 }}>
              <Botao titulo="Cancelar" secundario aoPressionar={() => setEditando(false)} />
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
