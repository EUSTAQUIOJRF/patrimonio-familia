import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

// A sessão do login fica no cofre do aparelho (Keychain no iPhone, Keystore no Android).
// O cofre aceita ~2 KB por item e a sessão é maior, então o valor é dividido em pedaços.
const TAMANHO = 1500

async function ler(chave: string): Promise<string | null> {
  const n = await SecureStore.getItemAsync(`${chave}.n`)
  if (n === null) return null
  const partes: string[] = []
  for (let i = 0; i < Number(n); i++) {
    const p = await SecureStore.getItemAsync(`${chave}.${i}`)
    if (p === null) return null
    partes.push(p)
  }
  return partes.join('')
}

async function apagar(chave: string): Promise<void> {
  const n = await SecureStore.getItemAsync(`${chave}.n`)
  if (n !== null) {
    for (let i = 0; i < Number(n); i++) await SecureStore.deleteItemAsync(`${chave}.${i}`)
  }
  await SecureStore.deleteItemAsync(`${chave}.n`)
}

async function gravar(chave: string, valor: string): Promise<void> {
  await apagar(chave)
  const partes = valor.match(new RegExp(`.{1,${TAMANHO}}`, 'gs')) ?? ['']
  for (let i = 0; i < partes.length; i++) await SecureStore.setItemAsync(`${chave}.${i}`, partes[i])
  await SecureStore.setItemAsync(`${chave}.n`, String(partes.length))
}

// Chaves do SecureStore só aceitam letras, números, ".", "-" e "_".
const limpa = (chave: string) => chave.replace(/[^A-Za-z0-9._-]/g, '_')

/** Armazenamento para o Supabase: cofre no celular; na web (só para testes) o AsyncStorage. */
export const armazenamentoSeguro =
  Platform.OS === 'web'
    ? AsyncStorage
    : {
        getItem: (chave: string) => ler(limpa(chave)),
        setItem: (chave: string, valor: string) => gravar(limpa(chave), valor),
        removeItem: (chave: string) => apagar(limpa(chave)),
      }
