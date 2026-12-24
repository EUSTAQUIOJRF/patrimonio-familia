// O código compartilhado da web (src/lib/supabase.ts) usa import.meta.env; no app ele nunca é carregado
// (o Metro o troca por src/plataforma/supabase.ts), mas o TypeScript ainda precisa conhecer o tipo.
interface ImportMetaEnv {
  readonly [chave: string]: string | undefined
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
