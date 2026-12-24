import { planoDoUsuario, temRecurso } from '../../../../src/lib/planos'
import { useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { Tela } from '../../../src/components/ui'
import { useCores } from '../../../src/tema/cores'

function Icone({ nome, cor }: { nome: 'meta' | 'favorito' | 'comparar' | 'ajustes'; cor: string }) {
  const comum = { width: 26, height: 26, viewBox: '0 0 24 24', fill: 'none', stroke: cor, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  if (nome === 'meta')
    return (
      <Svg {...comum}>
        <Circle cx="12" cy="12" r="9" />
        <Circle cx="12" cy="12" r="5" />
        <Circle cx="12" cy="12" r="1.2" fill={cor} />
      </Svg>
    )
  if (nome === 'favorito')
    return (
      <Svg {...comum}>
        <Path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8L12 3.5z" />
      </Svg>
    )
  if (nome === 'comparar')
    return (
      <Svg {...comum}>
        <Path d="M3 17l5-6 4 3 8-9" />
        <Path d="M3 21l5-3 4 1 8-6" />
      </Svg>
    )
  return (
    <Svg {...comum}>
      <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <Circle cx="16" cy="7" r="2.2" />
      <Circle cx="8" cy="17" r="2.2" />
    </Svg>
  )
}

export default function Mais() {
  const router = useRouter()
  const c = useCores()
  const todos = [
    { rota: '/mais/metas', nome: 'Metas', desc: 'Quanto falta para cada objetivo, sem misturar com o patrimônio total.', icone: 'meta', cor: c.categorias[2] },
    { rota: '/mais/favoritos', nome: 'Favoritos', desc: 'Cotações ao vivo e notícias dos ativos que você acompanha.', icone: 'favorito', cor: c.categorias[3] },
    { rota: '/mais/comparar', nome: 'Comparar', desc: 'Compare de 2 a 5 ativos: preço em 12 meses, desempenho e indicadores.', icone: 'comparar', cor: c.categorias[5] },
    { rota: '/mais/ajustes', nome: 'Ajustes', desc: 'Conta, aparência (claro e escuro), dólar e atualização do app.', icone: 'ajustes', cor: c.categorias[0] },
  ] as const
  const itens = todos.filter((i) => i.rota !== '/mais/favoritos' || temRecurso(planoDoUsuario(), 'favoritos'))
  return (
    <Tela>
      {itens.map((i) => (
        <Pressable
          key={i.rota}
          onPress={() => router.push(i.rota)}
          accessibilityRole="button"
          accessibilityLabel={`${i.nome}. ${i.desc}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, backgroundColor: c.superficie, borderWidth: 1, borderColor: c.borda }}
        >
          <View style={{ width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: i.cor + '26' }}>
            <Icone nome={i.icone} cor={i.cor} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.texto, fontSize: 18, fontWeight: '800' }}>{i.nome}</Text>
            <Text style={{ color: c.textoSuave, fontSize: 14 }}>{i.desc}</Text>
          </View>
          <Text style={{ color: c.textoSuave, fontSize: 24 }}>›</Text>
        </Pressable>
      ))}
    </Tela>
  )
}
