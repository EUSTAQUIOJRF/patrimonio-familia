/**
 * Planos do app. Hoje todos os usuários usam o plano premium (uso da família).
 * Quando a venda começar, `planoDoUsuario` passa a ler o plano real da assinatura
 * e o resto do app não muda: cada tela só pergunta `temRecurso(plano, 'favoritos')`.
 */
export type Plano = 'basico' | 'premium'
export type Recurso = 'favoritos'

const RECURSOS: Record<Plano, readonly Recurso[]> = {
  basico: [],
  premium: ['favoritos'],
}

export function temRecurso(plano: Plano, recurso: Recurso): boolean {
  return RECURSOS[plano].includes(recurso)
}

export function planoDoUsuario(): Plano {
  return 'premium'
}
