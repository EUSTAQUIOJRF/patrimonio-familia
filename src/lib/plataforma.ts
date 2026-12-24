// Pontos em que a web e o app do celular se diferenciam.
// No app (Expo), o Metro troca este arquivo por mobile/src/plataforma/plataforma.ts.

/** Endereço do servidor das funções (cotações, notícias...). Vazio = o mesmo site. */
export const API_BASE = ''

/** Para onde o link do e-mail de "esqueci a senha" deve levar. */
export function urlRetorno(): string {
  return `${window.location.origin}/`
}
