import { useRouter } from 'expo-router'
import { useState } from 'react'
import { useAuth } from '../../../src/contexts/AuthContext'
import TelaAuth from '../../src/components/TelaAuth'
import { Aviso, Botao, Campo, Texto } from '../../src/components/ui'

export default function EsqueciSenha() {
  const { enviarRecuperacao } = useAuth()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function aoEnviar() {
    setErro(null)
    setEnviando(true)
    const msg = await enviarRecuperacao(email)
    setEnviando(false)
    if (msg) setErro(msg)
    else setEnviado(true)
  }

  return (
    <TelaAuth titulo="Recuperar senha" subtitulo="Enviaremos um link para o seu e-mail. Abra-o neste celular.">
      {enviado ? (
        <Texto>Se o e-mail estiver cadastrado, o link chegará em instantes.</Texto>
      ) : (
        <>
          <Campo rotulo="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          {erro && <Aviso erro>{erro}</Aviso>}
          <Botao titulo={enviando ? 'Enviando…' : 'Enviar link'} aoPressionar={() => void aoEnviar()} carregando={enviando} desativado={!email} />
        </>
      )}
      <Botao titulo="Voltar" secundario aoPressionar={() => router.back()} />
    </TelaAuth>
  )
}
