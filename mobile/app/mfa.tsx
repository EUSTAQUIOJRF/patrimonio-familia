import { useState } from 'react'
import { useAuth } from '../../src/contexts/AuthContext'
import TelaAuth from '../src/components/TelaAuth'
import { Aviso, Botao, Campo } from '../src/components/ui'

export default function VerificarMfa() {
  const { verificarMfa, sair } = useAuth()
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function aoEnviar() {
    setErro(null)
    setEnviando(true)
    const msg = await verificarMfa(codigo)
    setEnviando(false)
    if (msg) setErro(msg)
  }

  return (
    <TelaAuth titulo="Verificação em duas etapas" subtitulo="Digite o código de 6 dígitos do aplicativo autenticador.">
      <Campo rotulo="Código" value={codigo} onChangeText={setCodigo} keyboardType="number-pad" maxLength={7} autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus onSubmitEditing={() => void aoEnviar()} />
      {erro && <Aviso erro>{erro}</Aviso>}
      <Botao titulo={enviando ? 'Verificando…' : 'Verificar'} aoPressionar={() => void aoEnviar()} carregando={enviando} desativado={codigo.replace(/\s/g, '').length < 6} />
      <Botao titulo="Cancelar e sair" secundario aoPressionar={() => void sair()} />
    </TelaAuth>
  )
}
