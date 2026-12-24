import Constants from 'expo-constants'
import * as Updates from 'expo-updates'
import { useState } from 'react'
import { Switch, View } from 'react-native'
import { useAuth } from '../../../../src/contexts/AuthContext'
import CambioInfo from '../../../src/components/CambioInfo'
import { Aviso, Botao, Cartao, Seletor, Tela, Texto } from '../../../src/components/ui'
import { usePreferencias } from '../../../src/contexts/PreferenciasContext'
import { useCores } from '../../../src/tema/cores'

export default function Ajustes() {
  const { email, sair, possuiMfa } = useAuth()
  const { privado, alternarPrivado, moedaPrincipal, alternarMoeda, tema, definirTema } = usePreferencias()
  const c = useCores()
  const [msg, setMsg] = useState<string | null>(null)
  const [buscando, setBuscando] = useState(false)

  async function procurarAtualizacao() {
    setMsg(null)
    if (!Updates.isEnabled) return setMsg('Atualizações pelo ar só funcionam no app instalado (não no modo de desenvolvimento).')
    setBuscando(true)
    try {
      const r = await Updates.checkForUpdateAsync()
      if (!r.isAvailable) setMsg('Você já está com a versão mais recente.')
      else {
        await Updates.fetchUpdateAsync()
        setMsg('Atualização baixada. O app vai reiniciar.')
        await Updates.reloadAsync()
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBuscando(false)
    }
  }

  return (
    <Tela>
      <Cartao>
        <Texto pequeno suave negrito>
          Conta
        </Texto>
        <Texto>{email}</Texto>
        <Texto pequeno suave>
          {possuiMfa ? 'Verificação em duas etapas: ativada.' : 'Verificação em duas etapas: desativada. Ative pelo site, em Ajustes.'}
        </Texto>
        <Botao titulo="Sair" secundario aoPressionar={() => void sair()} />
      </Cartao>

      <Cartao>
        <Texto pequeno suave negrito>
          Exibição
        </Texto>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Texto>Moeda principal: {moedaPrincipal === 'BRL' ? 'Real (R$)' : 'Dólar (US$)'}</Texto>
          <Switch value={moedaPrincipal === 'USD'} onValueChange={alternarMoeda} trackColor={{ true: c.marca }} accessibilityLabel="Usar dólar como moeda principal" />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Texto>Esconder valores</Texto>
          <Switch value={privado} onValueChange={alternarPrivado} trackColor={{ true: c.marca }} accessibilityLabel="Esconder valores" />
        </View>
        <Seletor
          rotulo="Aparência"
          itens={[
            { id: 'auto', nome: 'Automático' },
            { id: 'claro', nome: 'Claro' },
            { id: 'escuro', nome: 'Escuro' },
          ]}
          valor={tema}
          aoMudar={definirTema}
        />
      </Cartao>

      <Cartao>
        <Texto pequeno suave negrito>
          Dólar
        </Texto>
        <CambioInfo />
      </Cartao>

      <Cartao>
        <Texto pequeno suave negrito>
          Aplicativo
        </Texto>
        <Texto>Versão {Constants.expoConfig?.version ?? '—'}</Texto>
        <Texto pequeno suave>
          Pequenas correções chegam pelo ar, sem reinstalar. Você também pode procurar agora.
        </Texto>
        <Botao titulo="Procurar atualização" secundario carregando={buscando} aoPressionar={() => void procurarAtualizacao()} />
        {msg && <Aviso>{msg}</Aviso>}
      </Cartao>
    </Tela>
  )
}
