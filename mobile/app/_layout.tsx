import * as Linking from 'expo-linking'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from '../../src/contexts/AuthContext'
import { supabase, supabaseConfigurado } from '../src/plataforma/supabase'
import { Cartao, Texto } from '../src/components/ui'
import { PreferenciasProvider } from '../src/contexts/PreferenciasContext'
import { useCores, useEscuro } from '../src/tema/cores'

/** O link do e-mail "esqueci a senha" traz os tokens no endereço; aqui eles viram uma sessão de recuperação. */
function useLinkRecuperacao() {
  useEffect(() => {
    async function tratar(url: string | null) {
      if (!url || !url.includes('access_token=')) return
      const trecho = url.split('#')[1] ?? url.split('?')[1] ?? ''
      const p = new URLSearchParams(trecho)
      const access_token = p.get('access_token')
      const refresh_token = p.get('refresh_token')
      if (access_token && refresh_token) await supabase.auth.setSession({ access_token, refresh_token })
    }
    void Linking.getInitialURL().then(tratar)
    const assinatura = Linking.addEventListener('url', (e) => void tratar(e.url))
    return () => assinatura.remove()
  }, [])
}

function Porteiro() {
  const { estado, emRecuperacao } = useAuth()
  const c = useCores()
  useLinkRecuperacao()

  if (estado === 'carregando') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fundo }}>
        <ActivityIndicator color={c.marca} />
      </View>
    )
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fundo } }}>
      <Stack.Protected guard={estado === 'deslogado'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={estado === 'precisa_mfa'}>
        <Stack.Screen name="mfa" />
      </Stack.Protected>
      <Stack.Protected guard={estado !== 'deslogado' && emRecuperacao}>
        <Stack.Screen name="redefinir" />
      </Stack.Protected>
      <Stack.Protected guard={estado === 'logado' && !emRecuperacao}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
    </Stack>
  )
}

function Conteudo() {
  const c = useCores()
  const escuro = useEscuro()
  if (!supabaseConfigurado) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 16, backgroundColor: c.fundo }}>
        <Cartao>
          <Texto titulo>Configuração pendente</Texto>
          <Texto suave>Faltam EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY. Veja mobile/LEIA-ME.md.</Texto>
        </Cartao>
      </View>
    )
  }
  return (
    <AuthProvider>
      <StatusBar style={escuro ? 'light' : 'dark'} />
      <Porteiro />
    </AuthProvider>
  )
}

export default function RaizDoApp() {
  return (
    <SafeAreaProvider>
      <PreferenciasProvider>
        <Conteudo />
      </PreferenciasProvider>
    </SafeAreaProvider>
  )
}
