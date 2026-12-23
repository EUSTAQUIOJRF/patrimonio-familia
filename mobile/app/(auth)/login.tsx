import { Link } from 'expo-router'
import { useState } from 'react'
import { useAuth } from '../../../src/contexts/AuthContext'
import TelaAuth from '../../src/components/TelaAuth'
import { Aviso, Botao, Campo, Texto } from '../../src/components/ui'
import { useCores } from '../../src/tema/cores'

export default function Login() {
  const { entrar } = useAuth()
  const c = useCores()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function aoEnviar() {
    setErro(null)
    setEnviando(true)
    const msg = await entrar(email, senha)
    setEnviando(false)
    if (msg) setErro(msg)
  }

  return (
    <TelaAuth titulo="Patrimônio Família" subtitulo="Entre para ver o patrimônio.">
      <Campo rotulo="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="username" />
      <Campo rotulo="Senha" value={senha} onChangeText={setSenha} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" onSubmitEditing={() => void aoEnviar()} />
      {erro && <Aviso erro>{erro}</Aviso>}
      <Botao titulo={enviando ? 'Entrando…' : 'Entrar'} aoPressionar={() => void aoEnviar()} carregando={enviando} desativado={!email || !senha} />
      <Link href="/esqueci-senha" style={{ color: c.marca, textAlign: 'center', fontWeight: '600' }}>
        Esqueci minha senha
      </Link>
      <Texto pequeno suave style={{ textAlign: 'center' }}>
        {' '}
      </Texto>
    </TelaAuth>
  )
}
