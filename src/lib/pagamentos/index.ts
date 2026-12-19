import { modoDemo } from "@/lib/demo";
import { prestadorSimulado } from "./simulado";
import type { PrestadorPagamentos } from "./tipos";

const prestadores: Record<string, PrestadorPagamentos> = {
  simulado: prestadorSimulado,
};

/**
 * Prestador escolhido pela variável PAGAMENTOS_PRESTADOR. Em produção o
 * simulado só é aceite se for pedido de forma explícita (ou em modo
 * demonstração), para nunca se abrir a loja ao público sem pagamentos reais
 * por engano.
 */
export function prestadorAtual(): PrestadorPagamentos {
  const omissao = process.env.NODE_ENV !== "production" || modoDemo() ? "simulado" : "";
  const nome = process.env.PAGAMENTOS_PRESTADOR ?? omissao;
  const prestador = prestadores[nome];
  if (!prestador) {
    throw new Error(
      `Prestador de pagamentos não configurado ("${nome}"). Defina PAGAMENTOS_PRESTADOR (ver README).`,
    );
  }
  return prestador;
}

export function pagamentosSimulados(): boolean {
  try {
    return prestadorAtual().nome === "simulado";
  } catch {
    return false;
  }
}

export type { MetodoOnline } from "./tipos";
