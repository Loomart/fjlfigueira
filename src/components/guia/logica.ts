/**
 * Regras do guia passo a passo, sem React, para se poderem testar.
 *
 * O guia guarda a escolha da pessoa no próprio navegador:
 * - "concluido": viu o guia até ao fim. Não volta a abrir sozinho.
 * - "nunca": carregou em "Não mostrar mais". Não volta a abrir sozinho.
 * - "Ver mais tarde" só vale para esta visita (sessionStorage): na próxima
 *   visita o guia volta a abrir sozinho.
 * Em todos os casos o guia pode ser aberto à mão, no botão "Ver o guia".
 */

export type EstadoGuardado = "concluido" | "nunca" | null;

export function lerEstado(valor: string | null): EstadoGuardado {
  return valor === "concluido" || valor === "nunca" ? valor : null;
}

/** O guia abre sozinho se a pessoa nunca o concluiu nem o recusou, e não o adiou nesta visita. */
export function deveAbrirSozinho(guardado: EstadoGuardado, adiadoNestaVisita: boolean): boolean {
  return guardado === null && !adiadoNestaVisita;
}

export interface Retangulo {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Posicao {
  top: number;
  left: number;
  /** "baixo" no telemóvel ou quando o passo não aponta para nada no ecrã. */
  modo: "junto" | "centro" | "baixo";
}

const MARGEM = 12;
const LARGURA_TELEMOVEL = 600;

/**
 * Onde pôr o cartão do guia. Prefere a direita do elemento (menu lateral),
 * depois por baixo, depois por cima; nunca sai do ecrã.
 */
export function posicionarCartao(
  alvo: Retangulo | null,
  cartao: { width: number; height: number },
  ecra: { width: number; height: number },
): Posicao {
  if (!alvo) {
    return {
      top: Math.max(MARGEM, (ecra.height - cartao.height) / 2),
      left: Math.max(MARGEM, (ecra.width - cartao.width) / 2),
      modo: "centro",
    };
  }
  if (ecra.width < LARGURA_TELEMOVEL) {
    // No telemóvel o cartão fica em baixo (ou em cima, se o elemento estiver em baixo).
    const alvoEmBaixo = alvo.top + alvo.height / 2 > ecra.height / 2;
    return {
      top: alvoEmBaixo ? MARGEM : Math.max(MARGEM, ecra.height - cartao.height - MARGEM),
      left: Math.max(MARGEM, (ecra.width - cartao.width) / 2),
      modo: "baixo",
    };
  }

  const limitarTopo = (t: number) => Math.min(Math.max(MARGEM, t), Math.max(MARGEM, ecra.height - cartao.height - MARGEM));
  const limitarEsquerda = (l: number) => Math.min(Math.max(MARGEM, l), Math.max(MARGEM, ecra.width - cartao.width - MARGEM));

  const direita = alvo.left + alvo.width + MARGEM * 1.5;
  if (direita + cartao.width + MARGEM <= ecra.width) {
    return { top: limitarTopo(alvo.top + alvo.height / 2 - cartao.height / 2), left: direita, modo: "junto" };
  }
  const baixo = alvo.top + alvo.height + MARGEM * 1.5;
  if (baixo + cartao.height + MARGEM <= ecra.height) {
    return { top: baixo, left: limitarEsquerda(alvo.left + alvo.width / 2 - cartao.width / 2), modo: "junto" };
  }
  const cima = alvo.top - cartao.height - MARGEM * 1.5;
  if (cima >= MARGEM) {
    return { top: cima, left: limitarEsquerda(alvo.left + alvo.width / 2 - cartao.width / 2), modo: "junto" };
  }
  return { top: limitarTopo(ecra.height - cartao.height - MARGEM), left: limitarEsquerda(alvo.left), modo: "junto" };
}
