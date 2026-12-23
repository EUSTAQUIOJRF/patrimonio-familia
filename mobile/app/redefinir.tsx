import { useState } from 'react'
import { useAuth } from '../../src/contexts/AuthContext'
import TelaAuth from '../src/components/TelaAuth'
import { Aviso, Botao, Campo } from '../src/components/ui'

export default function Redefinir() {
  const { definirNovaSenha } = useAuth()
  const [senha, setSenha] = useState('')
  const [repete, setRepete] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function aoEnviar() {
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
    if (senha !== repete) return setErro('As duas senhas não são iguais.')
    setErro(null)
    setEnviando(true)
    const msg = await definirNovaSenha(senha)
    setEnviando(false)
    if (msg) setErro(msg)
  }

  return (
    <TelaAuth titulo="Nova senha" subtitulo="Escolha uma senha com pelo menos 8 caracteres.">
      <Campo rotulo="Nova senha" value={senha} onChangeText={setSenha} secureTextEntry autoCapitalize="none" textContentType="newPassword" />
      <Campo rotulo="Repita a senha" value={repete} onChangeText={setRepete} secureTextEntry autoCapitalize="none" textContentType="newPassword" />
      {erro && <Aviso erro>{erro}</Aviso>}
      <Botao titulo={enviando ? 'Salvando…' : 'Salvar nova senha'} aoPressionar={() => void aoEnviar()} carregando={enviando} />
    </TelaAuth>
  )
}
