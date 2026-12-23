import * as Linking from 'expo-linking'

/** Endereço do servidor das funções (cotações, notícias...). */
export const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'https://itmalia.netlify.app').replace(/\/$/, '')

/** Para onde o link do e-mail de "esqueci a senha" deve levar. */
export function urlRetorno(): string {
  return Linking.createURL('/')
}
