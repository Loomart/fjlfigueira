/**
 * Modo demonstração (LOJA_DEMO=1): para mostrar a loja a funcionar com dados
 * fictícios antes de abrir ao público. Mostra um aviso em todas as páginas,
 * usa o prestador de pagamentos simulado, não deixa os motores de pesquisa
 * indexar o site e mostra o código de dois passos na página de entrada do painel.
 * Nunca ligar numa loja aberta ao público.
 */
export function modoDemo(): boolean {
  return process.env.LOJA_DEMO === "1";
}

/** Conta de administração criada na demonstração (dados genéricos). */
export const EMAIL_ADMIN_DEMO = "admin@exemplo.pt";
