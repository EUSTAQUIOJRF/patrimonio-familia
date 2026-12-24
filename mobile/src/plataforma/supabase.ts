import 'react-native-url-polyfill/auto'
import { createClient } from '@supabase/supabase-js'
import { Platform } from 'react-native'
import { armazenamentoSeguro } from './armazenamentoSeguro'

const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

/** true quando as variáveis do Supabase estão preenchidas. */
export const supabaseConfigurado = Boolean(url && anonKey)

// Só a chave PÚBLICA (anon/publishable). A segurança real vem do login + regras RLS no banco.
// A chave secreta (service_role) NUNCA entra no app.
export const supabase = createClient(url ?? 'http://localhost:54321', anonKey ?? 'chave-nao-configurada', {
  auth: {
    storage: armazenamentoSeguro,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: Platform.OS === 'web',
  },
})
